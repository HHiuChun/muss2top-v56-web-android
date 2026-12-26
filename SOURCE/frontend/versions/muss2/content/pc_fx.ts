import { powerWave } from '../../shared/skills/dark_wizard/power_wave';
import { poisonCloud } from '../../shared/skills/dark_wizard/poison';
import { waveReach, poisonPuff, stormPuff } from './pc_lighting';
import { iceStormTrail } from '../../shared/skills/dark_wizard/ice_storm';
import { createInferno } from '../../shared/skills/dark_wizard/inferno';
import { BODY_SMOKE } from '@/controllers/fx/recipes';
import { delay } from '@/controllers/fx/core';
import { particles } from '@/controllers/skills/visuals';
import { dw2AtAttackTime } from '../../shared/skills/dark_wizard/_shared';
import { groundAt, lightAt, lightFollow, dw2Sfx } from '../../shared/skills/_shared';
import { heroSkillEffect } from '@/controllers/fx/model';
import { entityPos, entityYaw, fxNow, type ParticleRecipe } from '@/controllers/fx/core';
import { facing } from '@/controllers/skills/visuals';
import { Vector3 } from '@/controllers/render/babylon/exports';
import { lighting } from '@/controllers/lighting';
import { SKILL_LIGHTS, EFFECT_LUMINOSITY } from '@/controllers/lighting/skills';
import { effects } from '@/controllers/fx';
import { bonePos, entityGone, followEntity, type PointSource } from '@/controllers/fx/core';
import { ENERGY_CHIPS, MODEL, TEX, RGBS } from '@/controllers/fx/recipes';
import { SKILL_VISUALS, after, atCaster, repeat, skillModel, model, weaponBone, ticks, TICK, type Step } from '@/controllers/skills/visuals';

// ZzzEffect.cpp:2335-2367,10926-11025. BlendMeshLight saturates at one.
export const ageTicks = (seconds:number) => Math.floor(seconds * 25 + 1e-7);
export const ringWeight = (progress:number) => Math.min(1,Math.max(0,45-ageTicks(progress*1.8))/10);
export const glowWeight = (progress:number) => {
  const age = ageTicks(progress*1.6);
  return Math.min(1,age/10,Math.max(0,40-age)/10);
};
export const arcSteps = (length:number) => Math.max(1,Math.min(50,Math.ceil(length/.5)));
export const pcSpells = {
  jump:{ticks:15,bones:10}, scroll:-.4,
  light:{color:[1,.8,.2],range:4,seconds:ticks(40),release:TICK,flicker:EFFECT_LUMINOSITY,flickerSmoothing:1},
  bolts:[.5,.1].map(width=>({width,seconds:ticks(2),forks:0})),
} as const;

// ZzzCharacter.cpp:6102. Ten separate animated bone anchors per native tick.
const ignite:Step = repeat(pcSpells.jump.ticks,TICK,(_at,c)=>{
  if (entityGone(c.caster)) return;
  const count = c.caster.modelObject?.gltf?.skeleton?.bones.length ?? 0;
  if (!count) return;
  for (let n=0;n<pcSpells.jump.bones;n++) {
    const p = bonePos(c.caster,Math.floor(Math.random()*count),new Vector3());
    effects.spawn('sprite',c.scene,p,{texture:TEX.fire,cells:{w:64,h:64,count:4},colour:RGBS.fire,size:.5,seconds:ticks(8),fadeTail:.6});
  }
});

const ring = skillModel({model:MODEL.circle,seconds:ticks(45),scale:.9,blendMesh:0,colour:RGBS.white,life:ringWeight});
const glow = model({model:MODEL.circle2,seconds:ticks(40),scale:.9,blendMesh:0,colour:RGBS.white,life:glowWeight,uvStart:pcSpells.scroll,uvScroll:.01});
const fragments = repeat(40,TICK,(at,c)=>{
  if (entityGone(c.caster) || Math.random() >= .25) return;
  const r = Math.floor(Math.random()*300)/100, angle = Math.floor(Math.random()*360)*Math.PI/180;
  const p = new Vector3(at.x+r*Math.sin(angle),at.y,at.z+r*Math.cos(angle));
  effects.spawn('debris',c.scene,p,{model:Math.random()<.5 ? MODEL.stone : MODEL.stone2,colour:RGBS.white});
});
const land = after(ticks(15),atCaster((at,c)=>{
  if (entityGone(c.caster)) return;
  ring(at,c);
  glow(at,c);
  fragments(at,c);
  lighting.skillLand(c.scene,10,at);
},.05));

// ZzzCharacter.cpp:2504-2508, ZzzEffectJoint.cpp:1049-1059, ZzzEffectParticle.cpp:4311-4318.
const lightning=(desktop:boolean):Step => (at,c)=>{
  const from = weaponBone(c.caster);
  const to:PointSource = c.target ? followEntity(c.target,.8) : out=>out.copyFrom(at);
  const a = new Vector3(), b = new Vector3();
  repeat(5,ticks(2),(_,ctx)=>{
    if (entityGone(ctx.caster) || (ctx.target && entityGone(ctx.target))) return;
    const segments = arcSteps(Vector3.Distance(from(a),to(b)));
    for (const bolt of pcSpells.bolts) {
      effects.spawn('joint',ctx.scene,at,{...bolt,from,to,segments,texture:TEX.jointThunder,colour:RGBS.white,
        jitter:.1,fadeTail:0,textureRepeats:2,textureScroll:1});
    }
  })(at,c);
  effects.spawn('particles',c.scene,at,{recipe:ENERGY_CHIPS,rate:25,seconds:ticks(10),follow:from});
  // Both terrain samples belong to the same bolt. Its negative outer pool
  // already follows the victim via lightTargetedSkill. Keep the blue core
  // with it when the victim runs or is knocked back during those ten ticks.
  const target=c.target;
  if(desktop && target?.transform) {
    const chest=followEntity(target,.9);
    lighting.skillLand(c.scene,3,chest(b),out=>{
      if(entityGone(target)) return;
      chest(b);
      out.x=b.x; out.y=b.y; out.z=b.z;
    });
  } else lighting.skillLand(c.scene,3,at);
};


// ZzzEffect.cpp:1209,8785 and ZzzEffectParticle.cpp:571. The original
// FLAME sprite is one image. FIRE is a different four-cell bitmap.
export const flameStats=(sizeRoll:number,speedRoll:number)=>({
  size:(64+sizeRoll)/100,rise:(128+speedRoll)*.0375
});
const min=flameStats(0,0), max=flameStats(63,127);
const flameRecipe:ParticleRecipe={
  texture:TEX.flame,colour:RGBS.white,colourEnd:[0,0,0],life:ticks(20),lifeJitter:0,
  size:(min.size+max.size)/2,sizeJitter:(max.size-min.size)/(max.size+min.size),
  box:[.25,0,.25],dir1:[0,1,0],dir2:[0,1,0],power:max.rise,
  powerJitter:1-min.rise/max.rise,gravity:0,capacity:512,blend:'add',
};
const flame:Step=(at,c)=>{
  lighting.skillSpot(c.scene,5,'column',lightAt(at));
  effects.spawn('column',c.scene,at,{recipe:flameRecipe,seconds:ticks(40),rate:6/TICK});
  repeat(40,TICK,(p,ctx)=>{
    if(Math.random()<.125) effects.spawn('debris',ctx.scene,p,{model:Math.random()<.5?MODEL.stone:MODEL.stone2});
  })(at,c);
};

// ZzzEffect.cpp:2182,10582. Bind the scrolling UV to this storm's age.
export const stormPhase=(age:number)=>Math.min(0,age-59)*.1;
const stormSmoke:ParticleRecipe={
  texture:TEX.smoke,colour:[.8,.8,1],colourEnd:[0,0,0],life:ticks(10),
  size:.61,sizeJitter:.16,dir1:[-1,-.7,-1],dir2:[1,.7,1],power:1.75,
  gravity:0,endScale:2,spin:1,blend:'add',
};
// Fixed pools per cast. The old cards continue for their full lifetime after
// the mesh expires. During catch-up each new puff uses its own tick's position.
type SmokePath = (tick:number, out:Vector3)=>void;
const blueSmoke = [.8,.8,1] as const, venom = [.5,1,.8] as const;
function smokeTrail(scene:Parameters<Step>[1]['scene'], at:Vector3, path:SmokePath, kind:'storm'|'wave'|'poison') {
  const poison=kind==='poison', wave=kind==='wave';
  const life=poison?50:10, batch=poison?10:wave?4:1, end=poison?1:wave?20:59;
  const capacity=batch*Math.min(life,end);
  const particles=Array.from({length:capacity},()=>({x:0,y:0,z:0,dx:0,dy:0,dz:0,size:0,speed:0,born:0}));
  const state={travel:0,width:0,light:0}, pos=new Vector3();
  const sample=poison?poisonPuff:stormPuff, tint=poison?venom:blueSmoke;
  let cursor=0, count=0;
  effects.spawn('ticked',scene,at,{
    tick(fx,tick) {
      if(tick>=end+life-1) return false;
      if(tick<end) {
        path(tick,pos);
        for(let j=0;j<batch;j++) {
          const p=particles[cursor];
          cursor=(cursor+1)%capacity;
          count=Math.min(count+1,capacity);
          const pitch=(Math.floor(Math.random()*90)-45)*Math.PI/180;
          const yaw=Math.floor(Math.random()*360)*Math.PI/180;
          p.x=pos.x+(poison?(Math.floor(Math.random()*64)-32)/100:0);
          p.y=pos.y+(poison?(Math.floor(Math.random()*64)+32)/100:0);
          p.z=pos.z+(poison?(Math.floor(Math.random()*64)-32)/100:0);
          p.dx=Math.sin(yaw)*Math.cos(pitch);
          p.dy=Math.sin(pitch);
          p.dz=Math.cos(yaw)*Math.cos(pitch);
          p.size=(80+Math.floor(Math.random()*32))*.01;
          p.speed=(40+Math.floor(Math.random()*8))*.01;
          p.born=tick;
        }
      }
      for(let i=0;i<count;i++) {
        const p=particles[i], age=tick-p.born;
        if(age>=life) continue;
        sample(age,p.size,p.speed,state);
        const {travel,width,light}=state;
        fx.sprite(TEX.smoke,tint,p.x+p.dx*travel,p.y+p.dy*travel,p.z+p.dz*travel,width,width,0,light);
      }
      return true;
    },
  });
}

const venomCloud:Step=(at,c)=>smokeTrail(c.scene,at,(_,out)=>out.copyFrom(at),'poison');
const wave=powerWave(undefined,{
  reach:waveReach,
  trail(c,feet,dx,dz) {
    smokeTrail(c.scene,feet,(n,out)=>out.set(feet.x+dx*n*.6,feet.y,feet.z+dz*n*.6),'wave');
  },
});

const twister=(desktop:boolean):Step=>dw2AtAttackTime((_at,c)=>{
  const start=entityPos(c.caster,0,new Vector3()), dir=facing(c), born=fxNow();
  const onTick:SmokePath=(tick,out)=>{
    const d=tick*.1;
    out.set(start.x+dir.x*d,0,start.z+dir.z*d);
    out.y=groundAt(out.x,out.z,start.y);
    return out;
  };
  const path:PointSource=out=>{onTick(ageTicks(fxNow()-born),out);return out;};
  const aim:PointSource=out=>{path(out);out.y+=.8;return out;};
  const p=path(new Vector3());
  effects.spawn('model',c.scene,p,heroSkillEffect({model:MODEL.storm,blendMesh:0,scale:.9,seconds:ticks(59),
    // The double-sided funnel overlaps itself in the additive browser pass.
    // Keep the texture visible under the lightning. Never tint the smoke or bolts.
    colour:desktop?[.4,.4,.4]:RGBS.white,follow:path,yaw:-entityYaw(c.caster),fadeTail:10/59,uvStart:stormPhase(0),uvScroll:.1},c.caster));
  if (desktop) smokeTrail(c.scene,p,onTick,'storm');
  else effects.spawn('particles',c.scene,p,{recipe:stormSmoke,rate:25,seconds:ticks(59),follow:path});
  lighting.skillSpot(c.scene,8,'storm',lightFollow(path));
  dw2Sfx('Sound/sTornado',p);
  repeat(59,TICK,(here,ctx)=>{
    if(entityGone(ctx.caster)) return;
    path(here);
    for (let side=-2;side<=2;side+=4) {
      if(Math.random()>=.5) continue;
      const from=new Vector3(here.x+side,here.y+7,here.z);
      effects.spawn('joint',ctx.scene,from,{to:aim,colour:RGBS.white,width:.1,seconds:ticks(2),forks:0,
        segments:arcSteps(Math.hypot(side,6.2)),jitter:.1,fadeTail:0,texture:TEX.jointThunder,textureRepeats:2,textureScroll:1});
    }
    if(Math.random()<.25) effects.spawn('debris',ctx.scene,here,{model:Math.random()<.5?MODEL.stone:MODEL.stone2});
  })(p,c);
});

// ZzzEffect.cpp:1527,6692,9800. Preserve eight bombs and quantize BlendMeshLight.
export const infernoGain=(progress:number)=>Math.max(0,15-Math.floor(progress*15+1e-7))/20;
const inferno=dw2AtAttackTime((_at,c)=>{
  const p=entityPos(c.caster,0,new Vector3());
  createInferno(p,c);
  effects.spawn('model',c.scene,p,heroSkillEffect({model:MODEL.inferno,seconds:ticks(15),scale:.9,
    colour:[.8,.8,.8],yaw:-entityYaw(c.caster),keysPerTick:.5,life:infernoGain},c.caster));
  lighting.skillSpot(c.scene,14,'inferno',lightAt(p));
});

// ZzzEffect.cpp:12889-12928. Per flight tick, one smoke and exactly one energy or fire.
export const frostChoice=(roll:number)=>roll<.5?'chip':'fire';
const frostSmoke:ParticleRecipe={...BODY_SMOKE,colour:RGBS.white,size:BODY_SMOKE.size*1.5};
const iceStorm=dw2AtAttackTime(iceStormTrail((shard,count,c,chips,fire)=>{
  const origin=shard(new Vector3());
  effects.spawn('particles',c.scene,origin,{recipe:frostSmoke,rate:25,seconds:ticks(count),follow:shard});
  const emitChip=particles({recipe:chips,count:1}), emitFire=particles({recipe:fire,count:1});
  const start=fxNow();
  let emitted=0;
  const emit=()=>{
    if (c.scene.isDisposed) return;
    const due=Math.min(count,ageTicks(fxNow()-start));
    if (due>emitted) shard(origin);
    while (emitted<due) {
      (frostChoice(Math.random())==='chip'?emitChip:emitFire)(origin,c);
      emitted++;
    }
    if (emitted<count) delay(Math.max(.001,(emitted+1)*TICK-(fxNow()-start)),emit);
  };
  delay(TICK,emit);
}));

export function installPcSpells(desktop: boolean) {
  if(desktop) {
    SKILL_VISUALS[1]={...SKILL_VISUALS[1],impact:poisonCloud(undefined,venomCloud)};
    SKILL_VISUALS[11]={...SKILL_VISUALS[11],impact:wave};
  }
  SKILL_VISUALS[14]={...SKILL_VISUALS[14],area:inferno};
  SKILL_VISUALS[39]={...SKILL_VISUALS[39],area:iceStorm};
  SKILL_VISUALS[5] = {...SKILL_VISUALS[5],area:flame,enhanced:SKILL_VISUALS[5]?.enhanced ?? {area:SKILL_VISUALS[5]?.area}};
  SKILL_VISUALS[8] = {...SKILL_VISUALS[8],area:twister(desktop)};

  // Assign replacement rows, never change the shared skill definitions in place.
  SKILL_VISUALS[10] = {...SKILL_VISUALS[10],cast:ignite,area:land};
  SKILL_LIGHTS[10] = {land:pcSpells.light};
  SKILL_VISUALS[3] = {...SKILL_VISUALS[3],impact:lightning(desktop)};
  SKILL_LIGHTS[3] = {impact:{color:[-1.2,-1.2,-1.2],range:6,seconds:.4,release:.4},
    land:{color:[.4,.8,2],range:4,seconds:.4,release:.4}};
}

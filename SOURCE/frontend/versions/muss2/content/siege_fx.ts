import { Vector3 } from '@/controllers/render/babylon/exports';
import { effects } from '@/controllers/fx';
import { MODEL, TEX } from '@/controllers/fx/recipes';
import { TICK, delay, fxNow, type RGB, type ParticleRecipe } from '@/controllers/fx/core';
import type { World, NetEntity } from '@/ecs/world';
import { TW_NOMOVE } from '@/controllers/terrain/consts';
import { registerTerrainLight } from '@/controllers/terrain/terrainDynamicLight';
import { MonsterActionType } from '@versions/shared/objects/enum';

type Point=[number,number,number];
// NewUICatapultWindow.cpp:373-430 and ZzzEffect.cpp:4186,4233,13906,14051.
// The PC advances in 100 cm tiles. Keep unbounded vertical position for the collision test.
export function trajectory(x:number,z:number,tx:number,tz:number,ground:(x:number,z:number)=>number){
  const route:Point[]=[[x,5,z]];
  const dx=(tx-x)*.001,dz=(tz-z)*.001;
  let y=5,speed=29,lift=.05,gravity=.02;
  for(let i=1;i<=300;i++){
    x+=dx*speed;z+=dz*speed;y+=lift;
    speed=Math.max(5,speed-.45);
    lift+=gravity;gravity-=.001;
    const h=ground(x,z);
    route.push([x,Math.max(h,y),z]);
    if(y<h)break;
  }
  return route;
}

export function artillery(world:World,type:number,x:number,z:number,source:number,own:boolean,preview=false){
  if(type!==1&&type!==2)return;
  const at=source>=0?world.getByNetId(source)?.transform?.pos:null;
  const startX=preview?x-4:at?.x??(type===1?92:94);
  const startZ=preview?z+4:at?.z??(type===1?30:190);
  const route=trajectory(startX,startZ,x,z,(a,b)=>world.getTerrainHeight(a,b));
  const born=fxNow(),duration=(route.length-1)*TICK;
  const frame=(t:number)=>route[Math.min(route.length-1,Math.max(0,Math.floor(t/TICK)))];
  const follow=(out:Vector3)=>{
    const [a,b,c]=frame(fxNow()-born);
    // A shorter demonstration arc keeps the entire shot under the Lorencia camera.
    const h=preview?world.getTerrainHeight(a,c):0;
    return out.set(a,preview?h+Math.max(0,b-h)*.39:Math.min(own?8:10,b),c);
  };
  const scene=world.scene,origin=follow(new Vector3());
  const colour:RGB=type===1?[1,.5,.1]:[.7,.72,.75];
  const trail:ParticleRecipe={
    texture:type===1?TEX.fire:TEX.smoke,colour,colourEnd:[.12,.1,.1],life:.46,lifeJitter:.1,
    size:.85,sizeJitter:.35,box:[.12,.12,.12],dir1:[-.3,.8,-.3],dir2:[.3,1,.3],
    power:.75,powerJitter:.35,gravity:0,capacity:40,blend:'add',
  };
  effects.spawn('model',scene,origin,{model:'Skill/Flybigstone'+type+'.glb',follow,seconds:duration,
    spin:5*Math.PI/180/TICK,scale:2,colour:[1,1,1],fadeTail:0});
  effects.spawn('particles',scene,origin,{recipe:trail,follow,seconds:duration,rate:25});
  if(source<0)effects.spawn('ring',scene,new Vector3(x,world.getTerrainHeight(x,z)+.03,z),
    {texture:TEX.shockwave,scale:1,colour:[1,.3,.1],grow:3,seconds:.6,fadeTail:1});
  const [ix,iy,iz]=route[route.length-1];
  delay(duration,()=>{
    if(scene.isDisposed)return;
    const hit=new Vector3(ix,iy+.05,iz);
    effects.spawn('ring',scene,hit,{texture:TEX.crater,scale:3.5,seconds:1.6,colour:[.55,.45,.4],fadeTail:.45});
    effects.spawn('ring',scene,hit,{texture:TEX.shockwave,scale:1,colour:[1,.3,.1],grow:6,seconds:15*TICK,fadeTail:.9});
    for(let i=0;i<12;i++)effects.spawn('debris',scene,hit,{model:i%2?MODEL.stone:MODEL.stone2,colour});
    effects.spawn('particles',scene,hit,{recipe:{...trail,texture:TEX.smoke,size:1.25,box:[1.5,.3,1.5],power:2},rate:90,seconds:.35});
  });
  return route.findIndex(([a,b,c],i)=>(type===2||i>50)&&b<world.getTerrainHeight(a,c)+3);
}

// GMBattleCastle.cpp:42,241-263. Only server-confirmed gates in the valley
// can update the four occupied tiles. A switch is not the gate entity.
const gates = [[67,114],[93,114],[119,114],[81,161],[107,161],[93,204]];
export function updateLorenGate(world:World, id:number, open:boolean) {
  if(world.mapIndex!==30)return false;
  const entity=world.getByNetId(id);
  if(entity?.npcType!==277||entity.objOutOfScope||entity.dying)return false;
  const pos=entity.transform.pos;
  const x=Math.floor(pos.x),y=Math.floor(pos.z);
  if(!gates.some(([a,b])=>x===a&&y===b))return false;
  entity.siegeGateOpen=open;
  world.setTerrainFlags(x-1,y+1,4,1,TW_NOMOVE,!open);
  if(entity.monsterAnimation)entity.monsterAnimation.action=open?MonsterActionType.Stop2:MonsterActionType.Stop1;
  return true;
}

export function guardianLight(ms:number) {
  const light=Math.sin(ms*.0005)*.58+.42;
  return {r:.2*light,g:.7*light,b:light};
}

// GMBattleCastle.cpp RenderAurora, MoveBattleCastleMonsterVisual and
// RenderBattleCastleMonsterVisual. Keep a pair of counter-rotating projections per statue.
export function statueAura(world:World,p:{x:number;y:number;z:number},battle:boolean,demo=false,stone=false){
  const position=new Vector3(p.x,world.getTerrainHeight(p.x,p.z)+.025,p.z);
  const unregister=stone?()=>{}:registerTerrainLight({position,range:2,color:guardianLight});
  let disposed=false;
  const release=()=>{
    if(disposed)return;
    disposed=true;
    unregister();
  };
  const seconds=demo?4:3600;
  for(const direction of [-1,1]){
    effects.spawn('ring',world.scene,position,{
      texture:TEX.magicGround2,scale:battle?9:5.5,maxScale:9,seconds,
      blend:battle?'additive':'subtract',colour:battle?[.3,.2,0]:[1,1,1],
      spin:10*direction,spinFrom:fxNow()*10*direction,until:()=>disposed,
      alphaAt:()=>{
        const pulse=Math.sin(fxNow()*1.5)*.3+.7;
        return battle||direction===1?pulse:(1-pulse)*pulse;
      },
    });
  }
  if(demo)delay(seconds,release);
  return release;
}

function lightsOn(e:NetEntity){
  return e.npcType===283||(e.npcType===278&&(e.siegeStone?.stage??0)>=5);
}
const lit=new Map<NetEntity,{battle:boolean;world:World;release:()=>void;at:number}>();
export function updateStatues(world:World|undefined,battle:boolean){
  const valley=world?.mapIndex===30&&!world.scene.isDisposed?world:undefined;
  const tick=fxNow();
  for(const [entity,aura] of lit){
    if(aura.world===valley&&aura.battle===battle&&tick-aura.at<3599&&lightsOn(entity)&&
       !entity.dying&&!entity.objOutOfScope&&valley.getByNetId(entity.netId)===entity)continue;
    aura.release();
    lit.delete(entity);
  }
  if(!valley)return;
  for(const e of valley.netObjsQuery.entities){
    if(!lightsOn(e)||e.dying||e.objOutOfScope||lit.has(e))continue;
    lit.set(e,{battle,world:valley,at:tick,release:statueAura(valley,e.transform.pos,battle||!!e.siegeStone,false,!!e.siegeStone)});
  }
}

// Short-lived ground cues only at confirmed actors. Do not place a lost target at (0,0).
export function eventLight(world:World,id:number,kind:number) {
  const obj=world.getByNetId(id);
  if(!obj?.transform||obj.objOutOfScope||obj.dying||world.scene.isDisposed)return;
  const {x,z}=obj.transform.pos;
  if(!Number.isFinite(x)||!Number.isFinite(z))return;
  const center=new Vector3(x,world.getTerrainHeight(x,z)+.05,z);
  const colour:RGB=kind===210?[.2,.7,1]:kind===211?[.7,.4,1]:kind===212?[.1,1,.75]:
    kind===213?[1,.22,.15]:kind===1?[.9,.68,.2]:[.65,.25,.1];
  const release=registerTerrainLight({position:center,range:2,color:()=>({r:colour[0],g:colour[1],b:colour[2]})});
  const seconds=kind>200?1.15:.65;
  delay(seconds,release);
  effects.spawn('ring',world.scene,center,{texture:TEX.shockwave,scale:.6,colour,grow:2.6,seconds,fadeTail:1});
  effects.spawn('ring',world.scene,center,{texture:TEX.magicGround2,scale:2.1,colour,spin:kind===211?-3:3,seconds,fadeTail:.85});
}

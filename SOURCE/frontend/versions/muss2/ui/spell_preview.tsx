import { isMobileDevice } from '@/controllers/interface/mobile';
import { siege } from '../features/net';
import { runInAction } from 'mobx';
import { artillery, statueAura } from '../content/siege_fx';
import { showQuestReward } from '../content/quest_fx';
import { playUiSound } from '@/controllers/sound/sfx';
import { attackPoseOf } from '@/modules/combat/clips';
import { chooseSkillAction } from '@/modules/skills/skillCasting';
import { isFemaleClass } from '@/controllers/actors/mapPlayerNetClassToModelClass';
import { skillDefinition } from '@versions/shared/skills/skillsDatabase';
import { combat } from '@/controllers/combat';
import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Session } from '@/modules/session';
import { Ecs } from '@/ecs/current';
import { playAreaSkillVisual, playTargetedSkillVisual } from '@/controllers/skills/visuals';

const extraSkills = [[17,'Energy Ball'],[11,'Power Wave']] as const;
const pages = [
  [[10,'Hellfire'],[3,'Lightning'],[8,'Twister'],[9,'Evil Spirit'],[5,'Flame'],[14,'Inferno']],
  [[2,'Meteorite'],[4,'Fire Ball'],[7,'Ice'],[12,'Aqua Beam'],[38,'Decay'],[39,'Ice Storm']],
  [[19,'Falling Slash'],[22,'Cyclone'],[23,'Slash'],[41,'Twisting Slash'],[42,'Rageful Blow'],[43,'Death Stab']],
  [[24,'Triple Shot'],[26,'Heal'],[27,'Defense'],[28,'Damage'],[51,'Ice Arrow'],[52,'Penetration']],
  [[55,'Fire Slash'],[56,'Power Slash'],[60,'Force'],[61,'Fire Burst'],[62,'Earthshake'],[78,'Fire Scream']],
  ...(isMobileDevice() ? [] : [extraSkills]),
  [[-312,'Quản thành'],[-313,'Lính gác'],[-332,'Delgado'],[-337,'Julia'],[-338,'David'],[-402,'Bãi Săn']],
  [[-221,'Máy bắn đá công'],[-222,'Máy bắn đá thủ'],[-283,'Tượng khi hòa bình'],[-284,'Tượng khi giao chiến']],
  [[-200,'Điểm thưởng'],[-201,'Chuyển nghề II'],[-202,'Anh hùng'],[-203,'Combo'],[-204,'Chuyển nghề III']],
] as const;
const targeted = new Set([2,3,4,7,11,12,17,19,22,23,24,43,51,52,55,56,60,61,78]);

// Offline visual inspection. No learned skills, combat state, packets or inventory changes.
function show(id:number) {
  const world=Ecs.world, caster=world?.playerEntity;
  if (!Session.isOffline || !world || !caster?.transform) return;
  if(id<=-300){
    // Offline display fixture only. No packet injection or changes to player data.
    const idNpc=-id-300;
    if(idNpc!==12&&idNpc!==13&&idNpc!==32&&idNpc!==37&&idNpc!==38&&idNpc!==102)return;
    runInAction(()=>{
      siege.reset();
      siege.npc=idNpc;
      if(idNpc===102)siege.hunt={role:3,available:true,price:50000,max:300000,unit:10000};
      if(idNpc===13)siege.status={stage:1,from:'-',until:'-',start:'-',guild:'Demo',master:'DemoDK',left:-1,at:0};
      if(idNpc===12)siege.forts=[277,283].map((kind,i)=>({kind,id:1,def:1,regen:0,max:2500000,hp:2000000,x:128,y:140+i*60,live:true}));
    });
    return;
  }
  if(id===-283||id===-284){
    statueAura(world,caster.transform.pos,id===-284,true);
    return;
  }
  if(id===-221||id===-222){
    const p=caster.transform.pos;
    artillery(world,-id-220,p.x+1,p.z+1,-1,false,true);
    return;
  }
  if (id < 0) {
    showQuestReward(world.scene,caster,-id);
    playUiSound('changeUp');
    return;
  }
  const pos = caster.transform.pos;
  // Let animationSystem play and retire the one-shot clip. No attack, costs or cooldowns.
  if(caster.playerAnimation && caster.modelObject?.Ready){
    const def=skillDefinition(id);
    const ctx={world:world.mapIndex,isFemale:isFemaleClass(caster.charAppearance?.charClass ?? 0)};
    const action=def?chooseSkillAction(def,attackPoseOf(caster),ctx):combat.skillClip(id,ctx)??combat.magicClip(ctx);
    if(caster.playerAnimation.action===action) caster.modelObject.restartAction();
    caster.playerAnimation.action=action;
  }
  const target=world.netObjsQuery.entities.find(e=>e!==caster && !!e.transform && !e.dying &&
    Math.hypot(e.transform.pos.x-pos.x,e.transform.pos.z-pos.z)<6);
  if (id===26 || id===27 || id===28) {
    playTargetedSkillVisual(world.scene,id,caster,caster);
  } else if (targeted.has(id)) {
    // Offline Lorencia has no network targets. Give travelling spells a point to follow,
    // without adding a network object, applying damage or altering the skill list.
    const x=pos.x+3, z=pos.z+2;
    const anchor=target ?? {transform:{pos:{x,y:world.getTerrainHeight(x,z),z},rot:{x:0,y:0,z:0},scale:1}};
    playTargetedSkillVisual(world.scene,id,caster,anchor);
  } else {
    playAreaSkillVisual(world.scene,id,caster,null,(x,z)=>world.getTerrainHeight(x,z));
  }
}

export const SpellPreview = observer(()=>{
  const [page,select]=useState(()=>new URLSearchParams(location.search).get('pcpreview')==='1'?pages.length-3:0);
  const switchTo=(n:number)=>{if(Session.isOffline&&siege.npc)siege.reset();select(n);};
  const [visible,setVisible]=useState(()=>new URLSearchParams(location.search).get('fxpreview')==='1');
  if (!visible || !Session.isOffline) return null;
  return <nav className="spell-preview" aria-label="Thử hiệu ứng ngoại tuyến" onPointerDown={e=>e.stopPropagation()}>
    <button aria-label="Trang kỹ năng trước" onClick={()=>switchTo((page+pages.length-1)%pages.length)}>‹</button>
    {pages[page].map(([id,name])=><button data-skill={id} key={id} onClick={()=>show(id)}>{name}</button>)}
    <button aria-label="Trang kỹ năng sau" onClick={()=>switchTo((page+1)%pages.length)}>{page+1}/{pages.length} ›</button>
    <button aria-label="Đóng thanh thử skill"  onClick={()=>{switchTo(0);setVisible(false);}}>×</button>
  </nav>;
});

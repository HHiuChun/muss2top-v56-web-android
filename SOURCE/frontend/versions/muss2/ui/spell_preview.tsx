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

const pages = [
  [[10,'Hellfire'],[3,'Lightning'],[8,'Twister'],[9,'Evil Spirit'],[5,'Flame'],[14,'Inferno']],
  [[2,'Meteorite'],[4,'Fire Ball'],[7,'Ice'],[12,'Aqua Beam'],[38,'Decay'],[39,'Ice Storm']],
  [[19,'Falling Slash'],[22,'Cyclone'],[23,'Slash'],[41,'Twisting Slash'],[42,'Rageful Blow'],[43,'Death Stab']],
  [[24,'Triple Shot'],[26,'Heal'],[27,'Defense'],[28,'Damage'],[51,'Ice Arrow'],[52,'Penetration']],
  [[55,'Fire Slash'],[56,'Power Slash'],[60,'Force'],[61,'Fire Burst'],[62,'Earthshake'],[78,'Fire Scream']],
] as const;
const targeted = new Set([2,3,4,7,12,19,22,23,24,43,51,52,55,56,60,61,78]);

// Offline visual inspection. No learned skills, combat state, packets or inventory changes.
function show(id:number) {
  const world=Ecs.world, caster=world?.playerEntity;
  if (!Session.isOffline || !world || !caster?.transform) return;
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
  const [page,select]=useState(0);
  const [visible,setVisible]=useState(()=>new URLSearchParams(location.search).get('fxpreview')==='1');
  if (!visible || !Session.isOffline) return null;
  return <nav className="spell-preview" aria-label="Thử hiệu ứng ngoại tuyến" onPointerDown={e=>e.stopPropagation()}>
    <button aria-label="Trang kỹ năng trước" onClick={()=>select((page+pages.length-1)%pages.length)}>‹</button>
    {pages[page].map(([id,name])=><button data-skill={id} key={id} onClick={()=>show(id)}>{name}</button>)}
    <button aria-label="Trang kỹ năng sau" onClick={()=>select((page+1)%pages.length)}>{page+1}/{pages.length} ›</button>
    <button aria-label="Đóng thanh thử skill"  onClick={()=>setVisible(false)}>×</button>
  </nav>;
});

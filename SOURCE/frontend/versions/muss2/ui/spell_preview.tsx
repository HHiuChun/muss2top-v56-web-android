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
const desktopPages = [extraSkills,
  [[1,'Poison'],[6,'Teleport'],[13,'Cometfall'],[15,'Teleport Ally'],[16,'Soul Barrier']],
  [[40,'Nova'],[45,'Lance'],[233,'Expansion of Wizardry'],[495,'Earth Prison']],
  [[18,'Defense'],[20,'Lunge'],[21,'Uppercut'],[44,'Crescent Moon Slash'],[47,'Impale']],
  [[48,'Swell Life'],[49,'Fire Breath'],[59,'Combo'],[232,'Strike of Destruction'],[344,'Blood Storm']],
  [[30,'Summon Goblin'],[31,'Summon Stone Golem'],[32,'Summon Assassin'],[33,'Summon Elite Yeti'],[34,'Summon Dark Knight']],
  [[35,'Summon Bali'],[36,'Summon Soldier'],[46,'Starfall'],[77,'Infinity Arrow'],[234,'Recovery']],
  [[235,'Multi-Shot'],[425,'Cure'],[426,'Party Healing'],[427,'Poison Arrow'],[430,'Bless']],
  [[432,'Summon Satyros']],
  [[57,'Spiral Slash'],[73,'Mana Rays'],[236,'Flame Strike'],[237,'Gigantic Storm']],
  [[63,'Summon'],[64,'Increase Critical Damage'],[65,'Electric Spike'],[66,'Force Wave'],[72,'Abolish Magic']],
  [[74,'Fire Blast'],[75,'Brand of Skill'],[238,'Chaotic Diseier'],[521,'Iron Defense']],
  [[214,'Drain Life'],[215,'Chain Lightning'],[216,'Lightning Orb'],[217,'Damage Reflection'],[218,'Berserker']],
  [[219,'Sleep'],[220,'Blind'],[221,'Weakness'],[222,'Innovation'],[223,'Explosion']],
  [[224,'Requiem'],[225,'Pollution'],[230,'Lightning Shock']],
  [[260,'Killing Blow'],[261,'Beast Uppercut'],[262,'Chain Drive'],[263,'Dark Side'],[264,'Dragon Roar']],
  [[265,'Dragon Slasher'],[266,'Ignore Defense'],[267,'Increase Health'],[268,'Increase Block'],[269,'Charge']],
  [[270,'Phoenix Shot']],
  [[53,'Improve AG'],[67,'Stun'],[68,'Cancel Stun'],[69,'Swell Mana'],[70,'Invisibility']],
  [[71,'Cancel Invisibility'],[76,'Plasma Storm'],[210,'Spell of Protection'],[211,'Spell of Restriction'],[212,'Spell of Pursuit']],
  [[213,'Shield-Burn'],[323,'Iron Defense']],
] as const;
const pages = [
  [[10,'Hellfire'],[3,'Lightning'],[8,'Twister'],[9,'Evil Spirit'],[5,'Flame'],[14,'Inferno']],
  [[2,'Meteorite'],[4,'Fire Ball'],[7,'Ice'],[12,'Aqua Beam'],[38,'Decay'],[39,'Ice Storm']],
  [[19,'Falling Slash'],[22,'Cyclone'],[23,'Slash'],[41,'Twisting Slash'],[42,'Rageful Blow'],[43,'Death Stab']],
  [[24,'Triple Shot'],[26,'Heal'],[27,'Defense'],[28,'Damage'],[51,'Ice Arrow'],[52,'Penetration']],
  [[55,'Fire Slash'],[56,'Power Slash'],[60,'Force'],[61,'Fire Burst'],[62,'Earthshake'],[78,'Fire Scream']],
  ...(isMobileDevice() ? [] : desktopPages),
  [[-312,'Quản thành'],[-313,'Lính gác'],[-332,'Delgado'],[-337,'Julia'],[-338,'David'],[-402,'Bãi Săn']],
  [[-221,'Máy bắn đá công'],[-222,'Máy bắn đá thủ'],[-283,'Tượng khi hòa bình'],[-284,'Tượng khi giao chiến']],
  [[-200,'Điểm thưởng'],[-201,'Chuyển nghề II'],[-202,'Anh hùng'],[-203,'Combo'],[-204,'Chuyển nghề III']],
] as const;
const targeted = new Set([2,3,4,7,11,12,17,19,22,23,24,43,51,52,55,56,60,61,78]);
const selfCast = new Set([16,18,26,27,28,48,53,64,68,69,70,71,72,75,77,210,211,212,217,218,233,266,267,268,323,425,426,430,521]);
const directed = new Set([1,6,15,20,21,44,45,46,47,49,57,59,66,73,74,213,214,215,216,219,220,221,222,223,224,225,234,235,236,260,261,262,263,265,269,270,427,495]);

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
  if (selfCast.has(id)) {
    playTargetedSkillVisual(world.scene,id,caster,caster);
  } else if (targeted.has(id) || directed.has(id)) {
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
  const [page,select]=useState(()=>{
    const search=new URLSearchParams(location.search);
    if(search.get('pcpreview')==='1') return pages.length-3;
    const id=Number(search.get('skill'));
    return isMobileDevice() || id<=0 ? 0 : Math.max(0,pages.findIndex(p=>p.some(([n])=>n===id)));
  });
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

import { runInAction } from 'mobx';
import { playTargetedSkillVisual, playAreaSkillVisual } from '@/controllers/skills/visuals';
import { MuHelperState } from '@/modules/mu_helper/state';
import { EventBus } from '@/core/eventBus';
import { Ecs } from '@/ecs/current';
import { TWFlags } from '@/controllers/terrain/consts';
import { Hero } from '@/modules/hero';
import { HeroSkills } from '@/modules/skills';
import { Session } from '@/modules/session';
import { addNpcToScope, removeNetObject } from '@/modules/scope/objects';
import { MoneyDroppedExtendedPacket } from '@versions/shared/packets/ServerToClientPackets';

const SAMPLE_DROP = 0x6ff0;
export function isPractice() {
  return Session.isOffline && typeof location !== 'undefined' &&
    new URLSearchParams(location.search).get('practice') === '1';
}

/** Opt-in offline button test. Keep normal offline town and all server sessions untouched. */
export function setupPractice() {
  const world = Ecs.world;
  const hero = world?.playerEntity;
  if (!world) return;
  world.offlineCast = undefined;
  if (!isPractice() || !hero || world.mapIndex !== 0) return;
  // Find a walkable clearing outside the town in this version's actual terrain.
  const free = (x:number, y:number) => world.isWalkable(x,y) && !(world.getTerrainFlag(x,y) & TWFlags.SafeZone);
  for (let radius = 10; radius < 75; radius++) {
    for (let shift = -radius; shift <= radius; shift++) {
      const x = 135 + shift, y = 131 - radius;
      let clear = true;
      for (let i = -3; i <= 3 && clear; i++)
        for (let j = -3; j <= 3; j++) if (!free(x+i,y+j)) { clear = false; break; }
      if (!clear) continue;
      Object.assign(hero.transform.pos, {x, y:world.getTerrainHeight(x,y), z:y});
      runInAction(() => {
        Hero.level = 200;
        Hero.eng = 1000;
        if (!MuHelperState.config.skills[0]) MuHelperState.config.skills[0] = 4;
        Hero.currentMP = Hero.maxMP = 2000;
        Hero.currentAG = Hero.maxAG = 300;
        [4,9,10,3,8,14].forEach((number,i) => HeroSkills.addSkill({ number, index:80+i, level:0 }));
      });
      for (const [i,dx,dy] of [[0,1,0],[1,3,2],[2,-3,2]]) {
        addNpcToScope(world,{ Id:0x6fe0+i, TypeNumber:i===1 ? 2 : 3, CurrentPositionX:x+dx, CurrentPositionY:y+dy,
          TargetPositionX:x+dx, TargetPositionY:y+dy, Rotation:4 });
      }
      world.offlineCast = (number, caster, target, area, tx, ty) => {
        if (!isPractice() || Ecs.world !== world || world.mapIndex !== 0) return;
        if (area) playAreaSkillVisual(world.scene, number, caster, {x:tx,y:ty}, (a,b)=>world.getTerrainHeight(a,b), target);
        else playTargetedSkillVisual(world.scene,number,caster,target);
      };
      const coin = MoneyDroppedExtendedPacket.createPacket();
      coin.Id = SAMPLE_DROP;
      coin.PositionX = x-1;
      coin.PositionY = y;
      coin.Amount = 100;
      EventBus.emit('MoneyDroppedExtended',coin.buffer);
      return;
    }
  }
}

/** The offline client has no pickup reply. Remove its single sample, with no credit to a balance. */
export function clearPracticeDrop() {
  const world = Ecs.world;
  if (!world || !isPractice() || world.mapIndex !== 0) return;
  if (world.getByNetId(SAMPLE_DROP)?.droppedItem?.pickupAsked) removeNetObject(world,SAMPLE_DROP);
}

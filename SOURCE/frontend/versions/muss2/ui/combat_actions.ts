import type { Entity, World } from '@/ecs/world';
import { isAttackableEntity } from '@/ecs/systems/attackSystem';
import { isSliding } from '@/ecs/systems/positionSlideSystem';
import { Commands } from '@/modules/chat/commands';
import { Bag } from '@/modules/inventory';

/** Same ten-tile acquisition range as TargetCycleSystem. Do not pick players or their summons. */
export function padTargets(world: World): Entity[] {
  const hero = world.playerEntity;
  if (!hero || hero.dying) return [];
  const origin = hero.transform.pos;
  const found = [];
  for (const e of world.netObjsQuery.entities) {
    if (e.worldIndex !== world.mapIndex || e.summonedBy || e.droppedItem || world.getByNetId(e.netId) !== e) continue;
    const pos = e.transform.pos;
    const dx = Math.floor(pos.x) - Math.floor(origin.x), dy = Math.floor(pos.z) - Math.floor(origin.z);
    if (Math.max(Math.abs(dx),Math.abs(dy)) > 10 || !isAttackableEntity(world,e)) continue;
    found.push({ e, d: dx*dx + dy*dy });
  }
  return found.sort((a,b) => a.d-b.d || a.e.netId-b.e.netId).map(row => row.e);
}

export function padAttack(world: World, target: Entity, repeat: boolean) {
  if (Bag.pickedItem || Bag.pendingItemMove || isSliding(world.playerEntity) || !padTargets(world).includes(target)) return false;
  Commands.stopFollowing();
  world.talkTarget = world.pickupTarget = world.castRequest = null;
  world.attackTarget = target;
  world.singleHitTarget = repeat ? null : target;
  return true;
}

export function endPadAttack(world: World, target: Entity) {
  if (world.attackTarget === target) world.attackTarget = world.singleHitTarget = null;
}

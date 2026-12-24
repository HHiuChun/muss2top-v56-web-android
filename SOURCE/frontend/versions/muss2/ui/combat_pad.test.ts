import { describe, expect, it, vi } from 'vitest';
import type { Entity, World } from '@/ecs/world';
vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href:'http://localhost/', search:'', hostname:'localhost', protocol:'http:' };
});
await import('@versions/shared/skills/skillVisuals');
const { padTargets, padAttack, endPadAttack } = await import('./combat_actions');
const actor = (id: number, x: number, npcType?: number, worldIndex=0) =>
  ({ netId:id, npcType, worldIndex, transform:{pos:{x,y:0,z:20}} } as unknown as Entity);

function fixture() {
  const near=actor(1,11,2), far=actor(2,15,3);
  const entities=[far,actor(6,10,251),actor(7,10),actor(8,11,2,1),actor(9,23,2),near];
  const world={mapIndex:0,netObjsQuery:{entities}, getByNetId:(id:number)=>entities.find(e=>e.netId===id),
    getTerrainFlag:()=>0, playerEntity:{...actor(0,10), attributeSystem:{isAboveZero:()=>false}},
    attackTarget:null, talkTarget:{}, pickupTarget:{}, castRequest:{} } as unknown as World;
  return {world,near,far,entities};
}

describe('MUSS2 combat buttons',()=>{
  it('never selects a player, vendor, stale, dead, distant or wrong-map target',()=>{
    const {world,near,far,entities}=fixture();
    expect(padTargets(world)).toEqual([near,far]);
    expect(padAttack(world,entities[2],false)).toBe(false);
    entities.pop();
    expect(padAttack(world,near,true)).toBe(false);
    Object.assign(far, {dying:{}});
    expect(padTargets(world)).toEqual([]);
  });
  it('honours the safe zone and never disturbs an unrelated action',()=>{
    const {world,near}=fixture();
    if(world.playerEntity) world.playerEntity.attributeSystem.isAboveZero=()=>true;
    expect(padTargets(world)).toEqual([]);
    expect(padAttack(world,near,true)).toBe(false);
    expect(world.pickupTarget).toBeTruthy();
  });
  it('isolates a tap, a continuous hold and a subsequent desktop command',()=>{
    const {world,near,far}=fixture();
    expect(padAttack(world,near,false)).toBe(true);
    expect(world.attackTarget).toBe(near);
    expect(world.singleHitTarget).toBe(near);
    expect([world.talkTarget,world.castRequest,world.pickupTarget]).toEqual([null,null,null]);
    expect(padAttack(world,near,true)).toBe(true);
    expect(world.singleHitTarget).toBeNull();
    endPadAttack(world,near);
    expect(world.attackTarget).toBeNull();
    world.attackTarget=far;
    endPadAttack(world,near);
    expect(world.attackTarget).toBe(far);
  });
});

import { expect,it,vi } from 'vitest';
import { guardianLight,updateLorenGate } from '../content/siege_fx';
import type { World } from '@/ecs/world';
import { TW_NOMOVE } from '@/controllers/terrain/consts';

it('raises and lowers only the four tiles of a recognized Valley of Loren gate',()=>{
  const entity = {npcType:277,transform:{pos:{x:67.5,z:114.5}},monsterAnimation:{action:0}};
  const flags=vi.fn();
  const world={mapIndex:30,getByNetId:(id:number)=>id===800?entity:undefined,setTerrainFlags:flags};
  const change=(id:number,open:boolean)=>updateLorenGate(world as unknown as World,id,open);
  expect(change(800,true)).toBe(true);
  expect(flags).toHaveBeenCalledWith(66,115,4,1,TW_NOMOVE,false);
  expect(entity.monsterAnimation.action).toBe(1);
  expect(change(800,false)).toBe(true);
  expect(flags).toHaveBeenLastCalledWith(66,115,4,1,TW_NOMOVE,true);
  expect(entity.monsterAnimation.action).toBe(0);
  expect(change(801,true)).toBe(false);
  entity.npcType=219;expect(change(800,true)).toBe(false);
  entity.npcType=277;world.mapIndex=0;expect(change(800,true)).toBe(false);
  world.mapIndex=30;entity.transform.pos.z=121;expect(change(800,true)).toBe(false);
  expect(flags).toHaveBeenCalledTimes(2);
});
it('uses the PC guardian statue terrain pulse and RGB proportions',()=>{
  expect(guardianLight(0).b).toBe(.42);
  expect(guardianLight(Math.PI*1000)).toEqual({r:.2,g:.7,b:1});
});

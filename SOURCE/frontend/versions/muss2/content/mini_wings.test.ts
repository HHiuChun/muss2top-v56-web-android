import {expect,it} from 'vitest';
import {rewardWingModel} from './mini_wings';
import data from './native_data.json';
import {rewardIcons} from '../features/live_services';
import {BaseClass} from '@/core/types';
it('resolves all current PC reward wing models without inventing inactive equipment',()=>{
  const cases=[
    [BaseClass.Wizard,'Item/ingameshop/angel_wing.glb'],
    [BaseClass.Knight,'Item/ingameshop/devil_wing.glb'],
    [BaseClass.MagicGladiator,'Item/ingameshop/devil_wing.glb'],
    [BaseClass.Elf,'Item/ingameshop/elf_wing.glb'],
    [BaseClass.DarkLord,'Item/DarkLordRobe.glb'],
  ] as const;
  for(const [cls,name] of cases){
    const id=rewardIcons(cls)[2][0];
    expect(data.items.some(row=>row.Group*512+row.Index===id)).toBe(true);
    expect(rewardWingModel(id,false)).toBe(name);
    expect(rewardWingModel(id,true)).toBeUndefined();
  }
  expect(rewardWingModel(6275,false)).toBeUndefined();
});

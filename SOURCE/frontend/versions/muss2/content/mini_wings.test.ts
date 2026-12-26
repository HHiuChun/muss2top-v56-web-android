import {expect,it} from 'vitest';
import {rewardWingModel} from './mini_wings';
import { assetUrl } from '@/controllers/assets/resolveUrlToDataFolder';
import { nativeData } from '../data';
import { gameVersion as season6 } from '@versions/season6';
import data from './native_data.json';
import {rewardIcons} from '../features/live_services';
import {BaseClass} from '@/core/types';
it('resolves all current PC reward wing models without inventing inactive equipment',()=>{
  const cases=[
    [BaseClass.Wizard,'Item/Ingameshop/angel_wing.glb'],
    [BaseClass.Knight,'Item/Ingameshop/devil_wing.glb'],
    [BaseClass.MagicGladiator,'Item/Ingameshop/devil_wing.glb'],
    [BaseClass.Elf,'Item/Ingameshop/elf_wing.glb'],
    [BaseClass.DarkLord,'Item/DarkLordRobe.glb'],
  ] as const;
  for(const [cls,name] of cases){
    const id=rewardIcons(cls)[2][0];
    expect(data.items.some(row=>row.Group*512+row.Index===id)).toBe(true);
    const model=rewardWingModel(id,false);
    expect(model).toBe(name);
    if (!model) throw new Error('Missing reward model');
    expect(assetUrl(nativeData,model)).toBe('./game-assets-muss2/'+name.replace('Ingameshop','ingameshop'));
    expect(assetUrl(season6.data,model)).toBe('./game-assets/'+model);
    expect(rewardWingModel(id,true)).toBeUndefined();
  }
  expect(rewardWingModel(6275,false)).toBeUndefined();
});

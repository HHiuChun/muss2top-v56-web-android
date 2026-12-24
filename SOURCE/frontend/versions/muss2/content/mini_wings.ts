// ZzzOpenData.cpp:911-915. Only rows in V56's common table are eligible.
const rewardWings:Readonly<Record<number,string>>={
  6274:'Item/DarkLordRobe.glb',
  6276:'Item/ingameshop/elf_wing.glb',
  6277:'Item/ingameshop/angel_wing.glb',
  6278:'Item/ingameshop/devil_wing.glb',
};
export function rewardWingModel(id:number,mobile:boolean):string|undefined{
  return mobile?undefined:rewardWings[id];
}

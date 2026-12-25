import { isMobileDevice } from '@/controllers/interface/mobile';
import { rewardWingModel } from './mini_wings';
import { installDesktopLighting } from './pc_lighting';
import { installPcSpells } from './pc_fx';
import { items } from '../../shared/items/all';
import { registerMonsters,monsterRegistry } from '@/controllers/monsters';
import { registerItemChromeColours } from '@/controllers/item_fx';
import wingLights from './wing_lights.json';
import { registerWingItems, type WingSprite, type Rgb } from '@/controllers/actors/wings';
import data from './native_data.json';
import {registerAppearanceWingDecoder} from '@/controllers/actors/deserializeAppearance';
import {nativeWingFromAppearance} from './appearance';
import {installCEffects} from './ceffect';

let installed=false;
export function installNativeContent(){
 if(installed)return;installed=true;
 const mobile=isMobileDevice();
 const overrides=new Map(data.overrides.map(r=>[r.index,r]));
 items.add(data.items.map(row=>{
  const old=items.get(row.Group,row.Index),override=overrides.get(row.Group*512+row.Index),model=override?.model??rewardWingModel(row.Group*512+row.Index,mobile);
  const slash=model?.lastIndexOf('/')??-1;
  return {...old,...row,szModelFolder:model?model.slice(0,slash+1):old?.szModelFolder??'Empty',szModelName:model?model.slice(slash+1):old?.szModelName??''};
 }));
 registerItemChromeColours(data.overrides.filter((r):r is typeof r&{color:number[]}=>'color' in r&&Array.isArray(r.color)).map(r=>[r.index,[r.color[0],r.color[1],r.color[2]]]));
 // ZzzCharacter.cpp:7351-7374 uses the current animated object bones.
 // The paired subtype 1 particle starts at size zero and only decays.
 const sprites: Record<number,WingSprite[]> = {};
 for(const row of wingLights) {
  const rgb: Rgb = [row.light[0],row.light[1],row.light[2]];
  (sprites[row.item] ??= []).push({
   bones:row.bones,texture:'flare01',blend:'add',light:()=>rgb,scale:()=>row.scale,
  });
 }
 registerWingItems([6294,6295,6296,6299,6300],[6299,6300],Object.fromEntries(data.overrides.flatMap(r=>r.model?[[r.index,r.model]]:[])),sprites);
 registerAppearanceWingDecoder(nativeWingFromAppearance);
 installCEffects();
 installPcSpells(!mobile);
 if(!mobile) installDesktopLighting();
 registerMonsters(data.monsters.map(r=>({...monsterRegistry.def(r.index),Numb:r.index,Name:r.name,model:{type:Number(r.file.replace(/^Monster/i,''))-1,scale:r.scale}})));
}

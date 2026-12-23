import {expect,it} from 'vitest';
import {installNativeContent} from './install';
import {items} from '../../shared/items/all';
import {wingSpec} from '@/controllers/actors/wings';
import {legacyItemColours} from '@/controllers/item_fx/itemLegacyEffects';
it('registers visual models even when the current common item table has no corresponding row',()=>{
 installNativeContent();
 for(const num of [150,151,152,155,156])expect(wingSpec({group:12,num})?.modelPath).toMatch(/\.glb$/i);
});
it('installs the official custom cape, item metadata, tint and wing recognition once',()=>{
 installNativeContent();const cape=items.get(12,156);expect(cape?.ItemName).toContain('Chúa');expect(cape?.szModelName.toLowerCase()).toBe('canhcap1chuate.glb');expect(wingSpec({group:12,num:156})?.cape).toBe('emperor');
 expect(legacyItemColours(2,22).chrome[0]).toBeCloseTo(184/255);const count=items.all().length;installNativeContent();expect(items.all()).toHaveLength(count);
});

it('attaches the supplied light sprites to their actual wing bones only',()=>{
 installNativeContent();
 for (const [num,count] of [[150,22],[151,22],[152,20],[155,0],[156,0]]) {
  const defs=wingSpec({group:12,num})?.sprites??[];
  expect(defs.flatMap(def=>def.bones)).toHaveLength(count);
  for(const def of defs){
   expect(def.texture).toBe('flare01');
   expect(def.scale(0)).toBe(1.5);
   expect(def.blend).toBe('add');
  }
 }
 expect(wingSpec({group:12,num:150})?.sprites?.[0].light(0)).toEqual([1,0,0]);
 expect(wingSpec({group:12,num:151})?.sprites?.some(s=>s.light(0)[0]===1.5)).toBe(true);
 expect(wingSpec({group:12,num:152})?.sprites).toHaveLength(3);
});

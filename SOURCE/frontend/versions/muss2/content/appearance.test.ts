import {expect,it} from 'vitest';
import {nativeWingFromAppearance} from './appearance';
import {deserializeAppearance,emptyAppearance,registerAppearanceWingDecoder} from '@/controllers/actors/deserializeAppearance';
import {CharacterClassNumber} from '@/core/types';
it('decodes the GS custom-wing ordinal without confusing small wings or gold Fenrir',()=>{
 const p=emptyAppearance(CharacterClassNumber.DarkLord);p.setUint8(5,p.getUint8(5)|12);p.setUint8(17,10);
 expect(nativeWingFromAppearance(p)).toEqual({group:12,num:156,lvl:0});registerAppearanceWingDecoder(nativeWingFromAppearance);expect(deserializeAppearance(p).wings?.num).toBe(156);
 p.setUint8(17,32);expect(nativeWingFromAppearance(p)).toBeUndefined();p.setUint8(17,1);expect(nativeWingFromAppearance(p)).toBeUndefined();registerAppearanceWingDecoder(undefined);
});

import { expect, it } from 'vitest';
import { nativeMaps } from './maps';
import { FULL_TILES } from '../../shared/maps/recipes';
it('registers the native world folders and exact tile slots without borrowing another map', () => {
 expect(nativeMaps.map(m=>m.worlds[0])).toEqual([86,88,89]);
 expect(nativeMaps.map(m=>m.assetWorld)).toEqual([87,89,90]);
 for(const map of nativeMaps) expect(map.tiles).toEqual(FULL_TILES);
});

import { pcLoginMap, pcLoginCamera, pcLoginRider } from './login';
import { assetUrl, hasAsset } from '@/controllers/assets/resolveUrlToDataFolder';
import { nativeData } from '../data';
it('clamps native hair sheets with the desktop-only PC sampler',()=>{
 const art=nativeData.classicArt;
 for(const file of ['hair_r.jpg','HQhair_R','iui06.OZJ','player/hair_R.webp']){
   expect(art?.nearestClamp?.(file)).toBe(true);
 }
 for(const other of ['hair_r_2','iui07','wing01','headhair']) expect(art?.nearestClamp?.(other)).toBe(false);
 expect(art?.spriteHz).toBe(25);
});
it('attenuates overlapping hair layers without dimming capes or castle lighting', () => {
 const gain = nativeData.classicArt?.additiveGain;
 expect(gain?.('player/HQhair_R')).toBe(.2);
 expect(gain?.('Monster/iui06.OZJ')).toBe(.2);
 expect(gain?.('Player/DarklordRobe.OZT')).toBe(1);
 expect(gain?.('sunlights_R')).toBe(1);
});

it('loads the installed PC login castle with its own fixed view and sky',()=>{
 const first = pcLoginRider();
 const second = pcLoginRider();
 expect(first.scale).toBe(1.6);
 expect(first.mountScale).toBe(first.scale);
 expect(first.position).toEqual([106.03,5.8,141.12]);
 expect(first.appearance).toEqual({
   helm:{group:7,num:28,lvl:7},armor:{group:8,num:28,lvl:7},pants:{group:9,num:28,lvl:7},
   gloves:{group:10,num:28,lvl:7},boots:{group:11,num:28,lvl:7},wings:{group:13,num:30,lvl:0},
   leftHand:{group:2,num:14,lvl:13},rightHand:{group:13,num:5,lvl:0},pet:{group:13,num:4,lvl:0},
 });
 expect(first.appearance.helm).not.toBe(second.appearance.helm);
 expect(pcLoginMap.worlds).toEqual([55]);
 expect(pcLoginMap.assetWorld).toBe(56);
 expect(hasAsset(nativeData,'World56/TileGrass01.OZT')).toBe(true);
 expect(hasAsset(nativeData,'World56/TileGrass02.OZT')).toBe(true);
 expect(hasAsset(nativeData,'World56/TileGrass03.OZT')).toBe(false);
 expect(hasAsset(nativeData,'World1/TileGrass03.OZT')).toBe(true);
 expect(pcLoginMap.effectOnly).toEqual([82,84,85,87,89]);
 expect(pcLoginMap.emissions?.[84]?.[0].kinds).toEqual(['cloud10']);
 expect(pcLoginCamera.eye).toEqual([127.78,5.79,126.78]);
 expect(pcLoginCamera.fov).toBe(35);
 expect(pcLoginCamera.frameForAspect(16 / 9).fov).toBe(35);
 expect(pcLoginCamera.frameForAspect(0).fov).toBe(35);
 for (const aspect of [1.6, 4 / 3, 5 / 4, 1]) {
   const { fov, forward } = pcLoginCamera.frameForAspect(aspect);
   expect(Math.hypot(...forward)).toBeCloseTo(1);
   expect(Math.asin(forward[1]) - fov * Math.PI / 360).toBeGreaterThanOrEqual(-11 * Math.PI / 180 - 1e-8);
   expect(Math.tan(fov * Math.PI / 360) * aspect).toBeCloseTo(Math.tan(35 * Math.PI / 360) * 1.6);
 }
 expect(pcLoginCamera.forward[0]).toBeCloseTo(-0.584,2);
 expect(pcLoginCamera.forward[1]).toBeCloseTo(0.113,2);
 expect(pcLoginCamera.forward[2]).toBeCloseTo(0.804,2);
 for (const ext of ['att','map','obj']) {
   expect(assetUrl(nativeData,'World56/EncTerrain56.'+ext)).toBe('./game-assets-muss2/World56/encterrain56.'+ext);
 }
 expect(nativeData.worlds).toContain(56);
});

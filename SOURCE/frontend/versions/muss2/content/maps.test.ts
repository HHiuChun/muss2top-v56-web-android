import { expect, it } from 'vitest';
import { nativeMaps } from './maps';
import { FULL_TILES } from '../../shared/maps/recipes';
it('registers the native world folders and exact tile slots without borrowing another map', () => {
 expect(nativeMaps.map(m=>m.worlds[0])).toEqual([86,88,89]);
 expect(nativeMaps.map(m=>m.assetWorld)).toEqual([87,89,90]);
 for(const map of nativeMaps) expect(map.tiles).toEqual(FULL_TILES);
});

import { pcLoginMap, pcLoginCamera } from './login';
import { assetUrl } from '@/controllers/assets/resolveUrlToDataFolder';
import { nativeData } from '../data';
it('loads the installed PC login castle with its own fixed view and sky',()=>{
 expect(pcLoginMap.worlds).toEqual([55]);
 expect(pcLoginMap.assetWorld).toBe(56);
 expect(pcLoginMap.effectOnly).toEqual([82,84,85,87,89]);
 expect(pcLoginMap.emissions?.[84]?.[0].kinds).toEqual(['cloud10']);
 expect(pcLoginCamera.eye).toEqual([127.78,5.79,126.78]);
 expect(pcLoginCamera.fov).toBe(35);
 expect(pcLoginCamera.forward[0]).toBeCloseTo(-0.584,2);
 expect(pcLoginCamera.forward[1]).toBeCloseTo(0.113,2);
 expect(pcLoginCamera.forward[2]).toBeCloseTo(0.804,2);
 for (const ext of ['att','map','obj']) {
   expect(assetUrl(nativeData,'World56/EncTerrain56.'+ext)).toBe('./game-assets-muss2/World56/encterrain56.'+ext);
 }
 expect(nativeData.worlds).toContain(56);
});

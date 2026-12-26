import {expect,it} from 'vitest';
import {nativeData} from './index';
import {assetUrl} from '@/controllers/assets/resolveUrlToDataFolder';
it('owns the custom terrain and tile files instead of borrowing absent Season 6 maps',()=>{
 for(const world of [87,89,90]){
  expect(assetUrl(nativeData,`World${world}/EncTerrain${world}.att`)).toBe(`./game-assets-muss2/World${world}/encterrain${world}.att`);
  expect(assetUrl(nativeData,`World${world}/TileGrass01.OZJ`)).toBe(`./game-assets-muss2/World${world}/tilegrass01.ozj`);
 }
});

it('uses the PC Lorencia ground and Arena flags, retaining all used texture slots',()=>{
 for(const file of ['EncTerrain1.att','EncTerrain1.map','EncTerrain1.obj','TerrainLight.OZJ','TerrainHeight.OZB','TileGround02.OZJ','TileGround03.OZJ','TileGrass02.OZT','TileRock04.OZJ']){
  expect(assetUrl(nativeData,'World1/'+file)).toBe('./game-assets-muss2/World1/'+file.toLowerCase());
 }
 expect(assetUrl(nativeData,'World7/EncTerrain7.att')).toBe('./game-assets-muss2/World7/encterrain7.att');
 expect(nativeData.terrainTiles?.[0]?.[10]).toBe('TileRock04');
 expect(nativeData.classicVisuals).toBe(true);
});
it('uses the main PC camera, the visible 432 lines and the high density drawing buffer',()=>{
 expect(nativeData.desktopView).toEqual({distance:1000,backoff:100,tilt:48.5,fov:35,sceneHeight:432/480,maxRatio:2,mapTitleTop:220/480,
   wheelZoom:{min:15,max:70,step:5,tilt:1.5,backoff:30},sampleFloor:1.25,moveTable:'Local/Eng/MoveReq_eng.bmd'});
});

it('pins the current PC MoveReq table to the shipped file',async()=>{
 const { nativeData }=await import('./index');
 expect(nativeData.desktopView?.moveTable).toBe('Local/Eng/MoveReq_eng.bmd');
});

it('selects the supplied V56 skill, command and buff sheets only on PC',()=>{
 const sheets=nativeData.linearInterfaceSheets;
 expect(sheets?.['newui_skill.OZJ']).toBe('partCharge1/Look-2/Skill.OZJ');
 expect(sheets?.['newui_non_skill2.OZJ']).toBe('partCharge1/Look-2/Skill2_Non.OZJ');
 expect(sheets?.['newui_command.OZJ']).toBe(sheets?.['newui_non_command.OZJ']);
 expect(sheets?.['newui_statusicon3.OZJ']).toBe('partCharge1/Look-2/newui_statusicon3.OZJ');
 expect(sheets?.['newui_skill3.OZJ']).toBe('newui_skill3.OZJ');
 expect(sheets?.['newui_scrollbar_up.OZT']).toBeUndefined();
});

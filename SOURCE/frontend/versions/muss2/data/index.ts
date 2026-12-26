import type {VersionData} from '@/version/contract';
import { previewSpawns } from '../content/maps';
import { FULL_TILES } from '../../shared/maps/recipes';
import {season6Data} from '../../season6/data';
import { isMobileDevice } from '@/controllers/interface/mobile';
import {nativeAssets,nativeAssetPaths} from './assets';
import samplers from './effect_samplers.json';

// LoadData.cpp:119-126. The converter marks OZT layers BLEND except for
// these nine fully opaque TGA images in the supplied model inventory.
const opaqueTga = new Set(['volcano_of_stone','angelscroll01','sub_jerent_body','sub_jerent_colth',
  'deasuler_hear2','big_magiction_cloth','big_magiction_accessories','tuls_bug','dkfurop']);
const effectSamplers:Readonly<Record<string,string>> = samplers;
const isHairSheet = (name:string) => /(?:^|[\\/])(?:(?:hq)?hair_r|iui06)(?:\.(?:webp|ozj|jpg))?$/i.test(name);
export const nativeData:VersionData={...season6Data,
  // CGMCameraWorld.cpp:53-56, ZzzScene.cpp:1371-1397,1474,1532,1668,1900.
  // ZzzOpenglUtil.cpp:608-618 applies the view tilt after positioning the camera.
  desktopView: isMobileDevice() ? undefined : {
    distance:1000, backoff:100, tilt:48.5, fov:35, sceneHeight:432/480, maxRatio:2, mapTitleTop:220/480,
    // CGMCameraWorld.cpp:43-58,217-266. Wheel changes FOV, not the level ladder.
    wheelZoom:{min:15,max:70,step:5,tilt:1.5,backoff:30}, sampleFloor:1.25,
  },
  desktopPreviews: previewSpawns,
  classicVisuals: true,
  classicArt: {
    // ZzzBMD.cpp:2308-2366. RenderPartObjectEffect:10128 reduces the shadow in Atlans.
    shadow:{lift:5/100,opacity:world=>world===7?.2:1},
    // ZzzObject.cpp:11065-11088. The first chrome sheet is drawn twice at +13.
    chromeGains:[.2,.6,2],
    // The bright helmet, twin hair sheets and 30 vertex lights overlap on a
    // small area of the browser framebuffer. Keep detail below white clipping.
    additiveGain: name => isHairSheet(name) ? .2 : 1,
    // ZzzOpenData.cpp:460,5145 use the default GL_NEAREST/GL_CLAMP.
    nearestClamp:isMobileDevice()?undefined:isHairSheet,
    spriteHz:isMobileDevice()?undefined:25,
    maxSamples:16,maxAnisotropy:32,
    linearModel:(name,alpha)=>!alpha && !opaqueTga.has(name.toLowerCase().replace(/\.(?:webp|ozt|tga)$/,'')),
    effectSampler:file=>effectSamplers[file.toLowerCase().replaceAll('\\','/')],
  },
  // QeffectsGL.ini [Generic], Hue 0, Saturation 15, Lightness 3.
  classicHsl: [0, .15, .03],
  terrainTiles: { 0: FULL_TILES },
  sceneArt: { loading: '/muss2/loading.png', hall: '/muss2/hall.png', characterMap: 74 },
  assets:'./game-assets-muss2/',worlds:[...season6Data.worlds,56,87,89,90],borrows:{
    assets:season6Data.assets,ownAssets:new Set(nativeAssets),casePaths:nativeAssetPaths,
    // The login castle has two grass cards. No third card in either resource tree.
    lacks:new Set(['world56/tilegrass03.ozt']),
  }};

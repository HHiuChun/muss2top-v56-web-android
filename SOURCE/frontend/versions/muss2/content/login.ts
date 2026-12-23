import type { MapLayer } from '@/controllers/maps';
import { ENUM_WORLD } from '@/core/types';
import { FULL_TILES } from '../../shared/maps/recipes';

// ZzzScene.cpp:1093-1095,1393,1598-1604. The installed camera is the S3 pair.
const pitch = -96.5 * Math.PI / 180;
const yaw = -36 * Math.PI / 180;
export const pcLoginCamera = {
  eye: [127.78,5.79,126.78],
  forward: [-Math.sin(pitch)*Math.sin(yaw),-Math.cos(pitch),-Math.sin(pitch)*Math.cos(yaw)],
  fov: 35,
} as const;

export const pcLoginMap: MapLayer = {
  name:'muss2Login', worlds:[ENUM_WORLD.WD_55LOGINSCENE], assetWorld:56, tiles:FULL_TILES,
  // ZzzObject.cpp:3265,4300,4882. No Object83 in the installed set.
  effectOnly:[82,84,85,87,89],
  emissions:{84:[{kinds:['cloud10'],every:5}]},
  blendMeshes:{86:-2,90:-2},
  sound:{music:'Music/login_theme'},
  create:world=>import('./castle').then(m=>m.createCastle(world)),
};

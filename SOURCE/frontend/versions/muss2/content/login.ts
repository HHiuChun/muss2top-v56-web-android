import type { MapLayer } from '@/controllers/maps';
import { BaseClass, ENUM_WORLD, getBaseClass, type CharacterClassNumber } from '@/core/types';
import { FULL_TILES } from '../../shared/maps/recipes';

// ZzzCharacter.cpp:12601, SELECT_SERVER_S3. Both skin branches agree.
export function lineupScale(cls: CharacterClassNumber): number {
  return getBaseClass(cls) === BaseClass.RageFighter ? 1.35 : 1.2;
}

// ZzzScene.cpp:1093-1095,1393,1598-1604. The installed camera is the S3 pair.
const pitch = -96.5 * Math.PI / 180;
const yaw = -36 * Math.PI / 180;
function cameraFrame(fov: number) {
  // Widen towards the sky so the camera cannot look below the foreground.
  // The extra 5% keeps the ends of the grass cards below the lower edge.
  const angle = pitch - (fov - 35) * .55 * Math.PI / 180;
  return {
    fov,
    forward: [-Math.sin(angle) * Math.sin(yaw), -Math.cos(angle), -Math.sin(angle) * Math.cos(yaw)],
  } as const;
}
const wide = cameraFrame(35);
export const pcLoginCamera = {
  eye: [127.78,5.79,126.78],
  ...wide,
  // Preserve a 16:10 horizontal span on 4:3 and 5:4 monitors.
  frameForAspect(aspect: number) {
    if (!Number.isFinite(aspect) || aspect <= 0 || aspect >= 1.6) return wide;
    const half = Math.atan(Math.tan(wide.fov * Math.PI / 360) * 1.6 / Math.max(1, aspect));
    return cameraFrame(half * 360 / Math.PI);
  },
} as const;

// ZzzScene.cpp:1118, ZzzCharacter.cpp:15690 and GOBoid.cpp:827.
// Only the castle tableau enlarges the horse. Keep gameplay mounts at their own size.
export function pcLoginRider() {
  const scale = 1.6;
  return {
    position: [106.03, 5.8, 141.12] as const,
    scale,
    mountScale: scale,
    appearance: {
      helm: { group: 7, num: 28, lvl: 7 },
      armor: { group: 8, num: 28, lvl: 7 },
      pants: { group: 9, num: 28, lvl: 7 },
      gloves: { group: 10, num: 28, lvl: 7 },
      boots: { group: 11, num: 28, lvl: 7 },
      wings: { group: 13, num: 30, lvl: 0 },
      leftHand: { group: 2, num: 14, lvl: 13 },
      rightHand: { group: 13, num: 5, lvl: 0 },
      pet: { group: 13, num: 4, lvl: 0 },
    },
  };
}

export const pcLoginMap: MapLayer = {
  name:'muss2Login', worlds:[ENUM_WORLD.WD_55LOGINSCENE], assetWorld:56, tiles:FULL_TILES,
  // ZzzObject.cpp:3265,4300,4882. No Object83 in the installed set.
  effectOnly:[82,84,85,87,89],
  emissions:{84:[{kinds:['cloud10'],every:5}]},
  blendMeshes:{86:-2,90:-2},
  sound:{music:'Music/login_theme'},
  create:world=>import('./castle').then(m=>m.createCastle(world)),
};

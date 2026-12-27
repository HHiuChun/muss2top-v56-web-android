import { Quaternion, Vector3, type Animation } from '../render/babylon/exports';

type Keys = ReturnType<Animation['getKeys']>;
function same(a: Vector3 | Quaternion, b: Vector3 | Quaternion) {
  return Object.is(a.x,b.x) && Object.is(a.y,b.y) && Object.is(a.z,b.z) &&
    (a instanceof Quaternion ? b instanceof Quaternion && Object.is(a.w,b.w) : b instanceof Vector3);
}

// Babylon already shares source key objects with its clones. Reuse identical
// linear source tracks within this rig only. Keep per-track arrays, targets,
// current frames, playback and animation instances independent.
export function shareRigKeys(tracks: Animation[]) {
  const buckets = new Map<string, Keys[]>();
  for (const track of tracks) {
    const keys = track.getKeys();
    if (!keys.length || !keys.every(k =>
      (k.value instanceof Vector3 || k.value instanceof Quaternion) &&
      k.interpolation == null && k.inTangent == null && k.outTangent == null && k.lockedTangent == null &&
      k.easingFunction == null)) continue;
    const v = keys[0].value;
    const tag = [track.targetProperty, keys.length, v.x, v.y, v.z, v.w].join('/');
    const candidates = buckets.get(tag);
    if (!candidates) {
      buckets.set(tag,[keys]);
      continue;
    }
    const equal = candidates.find(row => row.every((k,i) =>
      Object.is(k.frame,keys[i].frame) && same(k.value,keys[i].value)));
    if (equal) track.setKeys(equal);
    else candidates.push(keys);
  }
}

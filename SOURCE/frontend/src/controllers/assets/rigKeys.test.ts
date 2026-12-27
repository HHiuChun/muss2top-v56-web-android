import { expect, it } from 'vitest';
import { Animation, Vector3 } from '../render/babylon/exports';
import { shareRigKeys } from './rigKeys';
it('shares only exact linear keys, preserving every frame, sign, tangent and value', () => {
  const make = (x = 1, frame = 0, step = false) => {
    const a = new Animation('test','position',30,Animation.ANIMATIONTYPE_VECTOR3);
    a.setKeys([{frame, value: new Vector3(x,0,0), ...(step ? {interpolation: 1} : {})},
      {frame: 1, value: new Vector3(2,2,2)}]);
    return a;
  };
  const a = make(), copy = make(), variants = [make(1.00000001), make(1,0.1), make(1,0,true),make(0),make(-0)];
  const tracks = [a,copy,...variants];
  const before = JSON.stringify(tracks.map(t => t.getKeys()));
  shareRigKeys(tracks);
  expect(copy.getKeys()[0]).toBe(a.getKeys()[0]);
  for (const v of variants) expect(v.getKeys()[0]).not.toBe(a.getKeys()[0]);
  expect(variants[3].getKeys()[0]).not.toBe(variants[4].getKeys()[0]);
  expect(JSON.stringify(tracks.map(t => t.getKeys()))).toBe(before);
});

import { expect, it } from 'vitest';
import { parseVitals } from './vitals';
it.each([true, false])('reads native 32-bit pools and padding for character=%s', character => {
  const p = new DataView(new ArrayBuffer(character ? 112 : 72));
  [0xc1, p.byteLength, 0xf3, character ? 0xe0 : 0xe1].forEach((v, i) => p.setUint8(i, v));
  for (let i = 0; i < 8; i++) p.setUint32((character ? 60 : 4) + 4 * i, 100000 + i, true);
  expect(parseVitals(p, character)).toEqual({ currentHP: 100000, maxHP: 100001, currentMP: 100002,
    maxMP: 100003, currentAG: 100004, maxAG: 100005, currentSD: 100006, maxSD: 100007 });
  p.setUint8(3, 0); expect(parseVitals(p, character)).toBeNull();
});

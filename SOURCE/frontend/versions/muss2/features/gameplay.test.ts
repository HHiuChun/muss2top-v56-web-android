import { expect, it } from 'vitest';
import { parseLevel, parsePoint, parseExperience, parseParty } from './gameplay';

function frame(size: number, head: number, sub?: number) { const p = new DataView(new ArrayBuffer(size)); p.setUint8(0, 0xc1); p.setUint8(1, size); p.setUint8(2, head); if (sub !== undefined) p.setUint8(3, sub); return p; }
it('keeps 32-bit level-up pools and experience instead of the saturated legacy fields', () => {
  const p = frame(52, 0xf3, 5); p.setUint16(4, 400, true); p.setUint32(24, 100000, true); p.setUint32(28, 70000000, true); p.setUint32(44, 3500000000, true); p.setUint32(48, 4000000000, true);
  expect(parseLevel(p)).toMatchObject({ points: 100000, exp: 3500000000, next: 4000000000, vitals: { maxHP: 70000000 } });
});
it('ignores uninitialized native point fields on refusal and reads all five stats on success', () => {
  const p = frame(52, 0xf3, 6); new Uint8Array(p.buffer).fill(0xee, 5);
  expect(parsePoint(p)).toEqual({ success: false, result: 0 });
  p.setUint8(4, 0x14); p.setUint32(12, 123456, true); [100000, 200000, 300000, 400000, 500000].forEach((n, i) => p.setUint32(32 + i * 4, n, true));
  expect(parsePoint(p)).toMatchObject({ success: true, result: 0x14, points: 123456, stats: [100000, 200000, 300000, 400000, 500000] });
});
it('decodes native high/low WORD experience in host byte order with a 32-bit last hit', () => {
  const p = frame(16, 0x9c); p.setUint16(3, 123); p.setUint16(6, 0x1234, true); p.setUint16(8, 0x5678, true); p.setUint32(12, 90000000, true);
  expect(parseExperience(p)).toEqual({ object: 123, experience: 0x12345678, damage: 90000000 });
});
it('reads ten native party rows with floats and sparse native member indices', () => {
  const p = new DataView(new ArrayBuffer(326)); p.setUint8(0, 0xc2); p.setUint16(1, 326); p.setUint8(3, 0x42); p.setUint8(4, 0); p.setUint8(5, 10);
  for (let i = 0; i < 10; i++) { const at = 6 + i * 32; new Uint8Array(p.buffer).set(new TextEncoder().encode(`Player${i}`), at); p.setUint8(at + 10, i); p.setUint8(at + 11, 0); p.setUint8(at + 12, 134); p.setUint8(at + 13, 131); p.setUint8(at + 14, 1); p.setInt32(at + 16, 400, true); p.setInt32(at + 20, 1000, true); p.setFloat32(at + 24, 1000000, true); p.setFloat32(at + 28, 2000000, true); }
  const rows = parseParty(p); expect(rows).toHaveLength(10); expect(rows?.[9]).toMatchObject({ name: 'Player9', index: 9, currentHealth: 1000000, maximumHealth: 2000000, level: 400, resets: 1000 });
  p.setFloat32(30, NaN, true); expect(parseParty(p)).toBeNull();
});
it('rejects all partial gameplay structures without throwing', () => {
  for (let size = 0; size < 330; size++) { const p = new DataView(new ArrayBuffer(size)); expect(() => { expect(parseLevel(p)).toBeNull(); expect(parsePoint(p)).toBeNull(); expect(parseExperience(p)).toBeNull(); expect(parseParty(p)).toBeNull(); }).not.toThrow(); }
});

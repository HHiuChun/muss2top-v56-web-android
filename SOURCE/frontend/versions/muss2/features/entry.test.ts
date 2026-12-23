import { expect, it } from 'vitest';
import { CharacterInformationPacket } from '../../shared/packets/ServerToClientPackets';
import { parseEntry } from './entry';
it.each([132, 136])('normalizes the native %i-byte entry while preserving 32-bit stats and VIP', size => {
  const p = new DataView(new ArrayBuffer(size));
  [0xc3, size, 0xf3, 3, 133, 140, 0, 2].forEach((v, i) => p.setUint8(i, v));
  p.setBigUint64(8, 123456789n); p.setBigUint64(16, 234567890n); p.setUint32(52, 987654321, true);
  p.setUint8(56, 3); p.setUint8(69, 1); p.setUint32(72, 500, true); p.setUint32(76, 120000, true);
  for (let i = 0; i < 8; i++) p.setUint32(80 + 4 * i, 200000 + i, true);
  for (let i = 0; i < 5; i++) p.setUint32(112 + 4 * i, 90000 + i, true);
  const value = parseEntry(p); expect(value).not.toBeNull();
  expect(value?.reset).toBe(500); expect(value?.points).toBe(120000); expect(value?.accountLevel).toBe(1);
  expect(value?.stats).toEqual([90000, 90001, 90002, 90003, 90004]);
  expect(value?.vitals.currentHP).toBe(200000);
  const normalized = new CharacterInformationPacket(value?.base);
  expect(normalized.Money).toBe(987654321); expect(normalized.CurrentExperience).toBe(123456789n);
  expect(normalized.X).toBe(133); expect(normalized.Y).toBe(140);
});

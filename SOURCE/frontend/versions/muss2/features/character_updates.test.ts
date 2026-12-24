import { expect, it } from 'vitest';
import { advancedStats, bagUpdate, partyLocations, rosterVault } from './character_updates';
import { parseEntry } from './entry';

function frame(size: number, head: number[]) {
  const bytes = new Uint8Array(size + 14);
  bytes.set(head, 7);
  return new DataView(bytes.buffer, 7, size);
}

it('matches the V56 displayed stat order and stops reading at the expiry terminator', () => {
  const p = frame(104, [193, 104, 243, 243, 2]);
  new Uint8Array(p.buffer, p.byteOffset + 8, 20).set(new TextEncoder().encode('2027-03-14 09:26:53'));
  for (let i = 0; i < 19; i++) p.setUint32(28 + i * 4, 65536 + i, true);
  expect(advancedStats(p)).toEqual({ level: 2, expires: '2027-03-14 09:26:53', values: [7,5,6,1,3,8,9,11].map(i => 65536 + i) });
  p.setUint8(8, 0); expect(advancedStats(p)?.expires).toBe('');
  p.setUint8(4, 4); expect(advancedStats(p)).toBeNull();
  expect(advancedStats(frame(103, [193,103,243,243]))).toBeNull();
});

it('allows only whole, bounded F3/F9 lists with unique names', () => {
  const p = frame(34, [194,0,34,243,249,2,65]);
  p.setUint8(20, 66); p.setUint8(31, 88); p.setUint8(32, 255);
  expect(partyLocations(p)?.get('B')).toEqual({ mapId: 88, x: 255, y: 0 });
  p.setUint8(20, 65); expect(partyLocations(p)).toBeNull();
  p.setUint8(20, 255); expect(partyLocations(p)).toBeNull();
  p.setUint8(5, 1); expect(partyLocations(p)).toBeNull();
  expect(partyLocations(frame(160, [194,0,160,243,249,11]))).toBeNull();
});

it('accepts the entry variants and refuses invalid capacity or a partial roster', () => {
  for (const size of [132, 136]) {
    const p = frame(size, [193, size, 243, 3]);
    p.setUint8(68, 4); expect(parseEntry(p)?.extensions).toBe(4);
    p.setUint8(68, 5); expect(parseEntry(p)?.extensions).toBe(0);
  }
  expect(rosterVault(frame(8, [193,8,243,0,0,0,0,1]))).toBe(true);
  expect(rosterVault(frame(8, [193,8,243,0,0,0,1,1]))).toBe(false);
  expect(rosterVault(frame(42, [193,42,243,0,0,0,1,255]))).toBe(false);
  expect(bagUpdate(frame(12, [193,12,78,26,5]))).toBeNull();
  expect(bagUpdate(frame(12, [193,12,78,26,4,0,0,0,0,1]))).toEqual({count:4,price:256});
});

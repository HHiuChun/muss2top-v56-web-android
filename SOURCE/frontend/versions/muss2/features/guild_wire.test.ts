import { expect, it } from 'vitest';
import { guildRequest, parseGuild } from './guild_wire';

function packet(sub: number, length: number) { const p = new DataView(new ArrayBuffer(length)); p.setUint8(0, 0xc2); p.setUint16(1, length); p.setUint8(3, 0xfb); p.setUint8(4, sub); return p; }
function text(p: DataView, at: number, value: string) { new Uint8Array(p.buffer).set(new TextEncoder().encode(value), at); }
it('encodes the native guild command with the required padding before value', () => {
  expect([...new Uint8Array(guildRequest(5, 47).buffer)]).toEqual([193, 12, 248, 76, 5, 0, 0, 0, 47, 0, 0, 0]);
  expect(() => guildRequest(7, 0)).toThrow(); expect(() => guildRequest(5, -1)).toThrow();
});
it('accepts full ten-byte names and native sixteen-byte member rows', () => {
  const p = packet(2, 40); p.setInt32(8, 1, true); p.setInt32(12, 12000, true); p.setInt32(16, 15000, true); p.setInt16(20, 3, true);
  text(p, 24, '1234567890'); p.setUint8(34, 1); p.setInt32(36, 4567, true);
  expect(parseGuild(p)).toEqual({ kind: 'members', total: 12000, next: 15000, level: 3, rows: [{ name: '1234567890', status: 1, devote: 4567 }] });
  p.setInt32(8, 2, true); expect(parseGuild(p)).toBeNull();
});
it('reads rank rows, shop fees, guild level and item rewards from the server', () => {
  const rank = packet(1, 40); rank.setInt32(8, 1, true); text(rank, 12, 'MUSS2TOP'); text(rank, 22, 'TestDK'); rank.setInt32(32, 25000, true); rank.setInt16(36, 5, true);
  expect(parseGuild(rank)).toEqual({ kind: 'ranking', rows: [{ name: 'MUSS2TOP', master: 'TestDK', devote: 25000, level: 5 }] });
  const shop = packet(4, 36); shop.setInt32(8, 1, true); [6159, 0, 3, 1000, 2000, 300000].forEach((v, i) => shop.setInt32(12 + i * 4, v, true));
  expect(parseGuild(shop)).toEqual({ kind: 'shop', rows: [{ item: 6159, level: 0, requiredLevel: 3, devote: 1000, wc: 2000, zen: 300000 }] });
});
it('bounds every variable frame before reading rows', () => {
  for (let i = 0; i < 200; i++) expect(() => expect(parseGuild(new DataView(new ArrayBuffer(i)))).toBeNull()).not.toThrow();
  const p = packet(4, 12); p.setInt32(8, 2147483647, true); expect(parseGuild(p)).toBeNull();
});

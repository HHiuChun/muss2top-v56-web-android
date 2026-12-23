import { describe, expect, it } from 'vitest';
import { parseRewards } from './rewards_wire';

function packet(code: number, sub: number, body: number) {
  const p = new DataView(new ArrayBuffer(body + 8));
  p.setUint8(0, 0xc2); p.setUint16(1, p.byteLength); p.setUint8(3, 0x35); p.setUint16(4, code, true); p.setUint16(6, sub, true); return p;
}
describe('V56 reward catalogs', () => {
  it('reads online requirements with x86 padding', () => {
    const p = packet(9, 1, 20); p.setUint8(8, 1); p.setUint8(9, 1); p.setInt32(12, 10, true);
    [5, 15, 30, 60, 120, 240].forEach((n, i) => p.setInt16(16 + 2 * i, n, true));
    expect(parseRewards(p)).toEqual({ kind: 'online', vip: 1, guild: true, reset: 10, times: [5, 15, 30, 60, 120, 240] });
    p.setInt16(16, -1, true); expect(parseRewards(p)).toBeNull();
  });
  it('keeps legacy four-tier and current six-tier purchase catalogs distinct', () => {
    for (const tiers of [4, 6]) {
      const p = packet(24, 0x11, tiers * 8 + 32); p.setInt32(8, 1000, true); p.setInt32(8 + tiers * 4, 1, true);
      p.setInt32(8 + tiers * 8, 6159, true); p.setInt32(12 + tiers * 8, 15, true);
      const result = parseRewards(p); expect(result?.kind).toBe('purchase');
      if (result?.kind === 'purchase') { expect(result.rows).toHaveLength(tiers); expect(result.rows[0]).toMatchObject({ amount: 1000, items: [{ index: 6159, level: 15 }] }); }
      p.setInt32(8 + tiers * 4, 2, true); expect(parseRewards(p)).toBeNull();
    }
  });
  it('checks nested daily gift lengths before reading items', () => {
    const p = packet(24, 0x60, 44); p.setInt32(8, 1, true); p.setInt32(12, 1, true); p.setInt32(16, 50000, true); p.setInt32(20, 7179, true);
    expect(parseRewards(p)).toMatchObject({ kind: 'daily', rows: [{ amount: 50000, items: [{ index: 7179 }] }] });
    p.setInt32(12, 2, true); expect(parseRewards(p)).toBeNull();
  });
  it('reads referral names in the full ten-byte native field', () => {
    const p = packet(24, 4, 60); p.setInt32(8, 10, true); p.setInt32(12, 1, true); p.setInt32(16, 20, true); p.setInt32(20, 1, true);
    new Uint8Array(p.buffer).set(new TextEncoder().encode('REF123'), 24);
    p.setInt32(48, 20, true); p.setInt32(52, 1700000000, true); new Uint8Array(p.buffer).set(new TextEncoder().encode('1234567890'), 56);
    expect(parseRewards(p)).toMatchObject({ kind: 'referral', code: 'REF123', withdrawn: 10, invited: 1, total: 20, rows: [{ name: '1234567890', amount: 20 }] });
  });
  it('parses weekly reward lists with padded headers and ten-byte items', () => {
    const p = packet(10, 0, 22); p.setUint8(8, 2); p.setInt32(12, 5000, true); p.setUint8(16, 1); p.setUint8(20, 1); p.setUint8(21, 15); p.setInt16(26, 6159, true);
    expect(parseRewards(p)).toMatchObject({ kind: 'weekly', rows: [{ id: 2, amount: 5000, items: [{ index: 6159, level: 15, luck: 1 }] }] });
  });
  it('rejects all truncated nested frames without exceptions or partial catalogs', () => {
    for (let size = 0; size < 200; size++) { const p = new DataView(new ArrayBuffer(size)); expect(() => expect(parseRewards(p)).toBeNull()).not.toThrow(); }
    const p = packet(24, 0x60, 4); p.setInt32(8, 2147483647, true); expect(parseRewards(p)).toBeNull();
  });
});

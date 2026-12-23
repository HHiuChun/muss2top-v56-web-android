import { describe, expect, it } from 'vitest';
import { bankRequest, customPayloadRequest, parseBank, parseRanking, parseRecall, parseSwap, parseGacha, parseDonateHistory, passwordRequest } from './extras_wire';

function frame(size: number, code: number, sub: number, wide = false) {
  const p = new DataView(new ArrayBuffer(size));
  if (wide) { p.setUint8(0, 0xc2); p.setUint16(1, size); p.setUint8(3, code); p.setUint8(4, sub); }
  else { p.setUint8(0, 0xc1); p.setUint8(1, size); p.setUint8(2, code); p.setUint8(3, sub); }
  return p;
}
function custom(size: number, code: number, sub = 0) { const p = frame(size, 0x35, code, true); p.setUint16(4, code, true); p.setUint16(6, sub, true); return p; }
function text(p: DataView, at: number, value: string) { new Uint8Array(p.buffer).set(new TextEncoder().encode(value), at); }

describe('V56 bank interoperability', () => {
  it('keeps the ten independent signed native bank balances', () => {
    const p = frame(44, 0xf3, 0xf5);
    [0, 1, 10, 99, 100, 1000, 123456789, 30, 20, 2147483647].forEach((n, i) => p.setInt32(4 + 4 * i, n, true));
    expect(parseBank(p)).toEqual([0, 1, 10, 99, 100, 1000, 123456789, 30, 20, 2147483647]);
    p.setInt32(4, -1, true); expect(parseBank(p)).toBeNull();
  });
  it('uses F3:F5 for a deposit and F3:F6 for a withdrawal, never Star FC:6A', () => {
    expect([...new Uint8Array(bankRequest('deposit', 47).buffer)]).toEqual([193, 8, 243, 245, 47, 0, 0, 0]);
    expect([...new Uint8Array(bankRequest('withdraw', 9, 99).buffer)]).toEqual([193, 12, 243, 246, 9, 0, 0, 0, 99, 0, 0, 0]);
    for (const value of [-1, 10, NaN, 1.5]) expect(() => bankRequest('withdraw', value, 1)).toThrow();
    for (const count of [0, 31, 98, 100]) expect(() => bankRequest('withdraw', 0, count)).toThrow();
  });
});

describe('native extended custom request', () => {
  it('appends payload after the entire 116-byte request, not after the 8-byte reply prefix', () => {
    const p = customPayloadRequest(26, 1, new Uint8Array([7, 8, 9]));
    expect(p.byteLength).toBe(119); expect(p.getUint8(1)).toBe(119);
    expect(p.getUint16(4, true)).toBe(26); expect(p.getUint16(6, true)).toBe(1);
    expect([...new Uint8Array(p.buffer).slice(8, 116)]).toEqual(Array(108).fill(0));
    expect([...new Uint8Array(p.buffer).slice(116)]).toEqual([7, 8, 9]);
    expect(() => customPayloadRequest(26, 1, new Uint8Array(140))).toThrow();
  });
  it('writes password fields at native offsets without storing them', () => {
    const p = passwordRequest('old123', 'new123', '1234567');
    expect(p.byteLength).toBe(146); expect(p.getUint8(116 + 11)).toBe(110); expect(p.getUint8(116 + 22)).toBe(49);
    expect(() => passwordRequest('a'.repeat(11), 'new123', '1234567')).toThrow();
    expect(() => passwordRequest('old123', 'new123', '12\0')).toThrow();
  });
});

describe('native variable replies', () => {
  it('reads the padded ranking header and all ten 44-byte rows', () => {
    const p = frame(116 + 44, 0xf3, 0xe6, true); p.setInt32(8, 2, true); text(p, 12, 'Top Reset'); text(p, 72, 'Reset'); text(p, 92, 'Guild'); p.setInt32(112, 1, true);
    text(p, 116, 'TestDK'); p.setInt32(136, 123456, true); text(p, 140, 'NORIA');
    expect(parseRanking(p)).toEqual({ index: 2, name: 'Top Reset', column1: 'Reset', column2: 'Guild', rows: [{ name: 'TestDK', value: 123456, extra: 'NORIA' }] });
    p.setInt32(112, 11, true); expect(parseRanking(p)).toBeNull();
    p.setInt32(112, 0, true); expect(parseRanking(p)).toBeNull();
  });
  it('keeps the native recall expiry and map coordinates', () => {
    const p = custom(28, 8); text(p, 8, 'Leader'); p.setUint8(19, 0); p.setUint8(20, 134); p.setUint8(21, 131); p.setUint32(24, 30000, true);
    expect(parseRecall(p)).toEqual({ inviter: 'Leader', map: 0, x: 134, y: 131, timeout: 30000 });
    p.setUint32(24, 0xffffffff, true); expect(parseRecall(p)).toBeNull();
  });
  it('bounds swap recipe rows and preserves raw item data and fees', () => {
    const p = custom(56, 26); [5, 1, 100, 200, 300, 1].forEach((n, i) => p.setInt32(8 + 4 * i, n, true));
    p.setInt16(32, 17, true); p.setInt16(34, 12, true); p.setUint8(36, 255); p.setUint8(37, 19); p.setInt32(52, 86400, true);
    expect(parseSwap(p)).toMatchObject({ id: 5, vip: 1, wc: 100, wp: 200, zen: 300, rows: [{ index: 17, type: 12, durability: 255, duration: 86400 }] });
    expect(parseSwap(p)?.rows[0].item).toHaveLength(12);
    p.setInt32(28, 0x7fffffff, true); expect(parseSwap(p)).toBeNull();
  });
  it('distinguishes the 56-byte gacha state from fourteen-byte gifts', () => {
    const p = custom(64, 13); p.setUint16(8, 321); p.setUint16(10, 123); p.setUint8(12, 5); p.setUint16(13, 999);
    const store = parseGacha(p); expect(store?.kind).toBe('store'); expect(store?.rows).toHaveLength(8);
    expect(store?.rows[0]).toEqual({ turns: 321, benefit: 123, bonus: 5, rolled: 999 });
    const gift = custom(22, 13, 1); gift.setUint8(8, 1); gift.setUint8(9, 3);
    expect(parseGacha(gift)).toMatchObject({ kind: 'gifts', rows: [{ isItem: true, slot: 3 }] });
    gift.setUint8(8, 2); expect(parseGacha(gift)).toBeNull();
  });
  it('reads padded donate rows without accepting a truncated financial history', () => {
    const p = frame(28, 0xfb, 0x21, true); p.setInt32(8, 1, true); p.setInt32(12, 17, true); p.setInt32(16, 50000, true); p.setUint8(20, 1); p.setUint32(24, 1700000000, true);
    expect(parseDonateHistory(p)).toEqual([{ id: 17, money: 50000, success: true, createdAt: 1700000000 }]);
    p.setInt32(8, 2, true); expect(parseDonateHistory(p)).toBeNull();
  });
  it('rejects every truncated bank and ranking frame without throwing', () => {
    for (let i = 0; i < 160; i++) {
      const p = new DataView(new ArrayBuffer(i));
      expect(() => { expect(parseBank(p)).toBeNull(); expect(parseRanking(p)).toBeNull(); expect(parseRecall(p)).toBeNull(); expect(parseSwap(p)).toBeNull(); expect(parseGacha(p)).toBeNull(); expect(parseDonateHistory(p)).toBeNull(); }).not.toThrow();
    }
  });
});

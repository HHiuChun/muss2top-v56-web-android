import { describe, expect, it } from 'vitest';
import { customRequest, parseCustom, parseResetQuote, parseStar, resetQuery, starRequest } from './wire';

function star() {
  const p = new DataView(new ArrayBuffer(44));
  [0xc2, 0, 44, 0xf3, 0xe2, 0].forEach((v, i) => p.setUint8(i, v));
  p.setUint32(6, 0x31525453, true); p.setUint8(10, 1); p.setUint8(11, 6);
  p.setUint16(13, 12, true); p.setUint32(21, 1200, true); p.setUint32(25, 123, true);
  new Uint8Array(p.buffer).set(new TextEncoder().encode('TestDK'), 33);
  return p;
}

describe('V56 star wire', () => {
  it('reads packed native offsets without truncating points/session', () => {
    expect(parseStar(star())).toEqual({ rank: 6, result: 0, jewels: [12, 0, 0, 0], points: 1200, session: 123, serial: 0, character: 'TestDK' });
  });
  it.each([0, 1, 3, 4, 5, 6, 10, 33, 43])('rejects malformed field at %i', offset => {
    const p = star(); p.setUint8(offset, 255); expect(parseStar(p)).toBeNull();
  });
  it('rejects oversized inventory, rank, result and points', () => {
    for (const corrupt of [(p: DataView) => p.setUint16(13, 193, true), (p: DataView) => p.setUint8(11, 21),
      (p: DataView) => p.setUint8(12, 10), (p: DataView) => p.setUint32(21, 0x80000000, true)]) {
      const p = star(); corrupt(p); expect(parseStar(p)).toBeNull();
    }
  });
  it('serializes the exact 21-byte deposit request', () => {
    expect([...new Uint8Array(starRequest(1, 3, 17, 123, 9).buffer)]).toEqual([
      0xc1, 21, 0xfc, 0x6a, 83, 84, 82, 49, 1, 1, 3, 17, 0, 123, 0, 0, 0, 9, 0, 0, 0]);
    expect(() => starRequest(1, 4, 1, 1, 1)).toThrow();
    expect(() => starRequest(1, 0, -1, 1, 1)).toThrow();
  });
});

describe('V56 reset and VIP wire', () => {
  it('requests the patched server quote with capability marker', () => {
    expect([...new Uint8Array(resetQuery(true).buffer)]).toEqual([0xc1, 6, 0xfc, 0x69, 1, 0xa7]);
  });
  it('reads x86 padding and the ResetRules marker, rejects legacy fee ambiguity', () => {
    const p = new DataView(new ArrayBuffer(36));
    [0xc1, 36, 0xfc, 0x69].forEach((v, i) => p.setUint8(i, v));
    p.setInt16(4, 400, true); p.setInt32(12, 10000, true); p.setUint32(16, 0x528007d0, true);
    p.setInt32(20, 1000, true); p.setInt32(24, 500, true); p.setInt32(32, 1, true);
    expect(parseResetQuote(p)).toEqual({ vip: true, level: 400, cost: 10000, delayMs: 2000, points: 1000, cap: 500, normalAuto: false, vipAuto: true });
    p.setUint32(16, 1, true); expect(parseResetQuote(p)).toBeNull();
  });
  it('serializes custom requests with zero-filled native fields', () => {
    const p = customRequest(16, 0, 1);
    expect(p.byteLength).toBe(116); expect([...new Uint8Array(p.buffer).slice(0, 12)]).toEqual([0xc1, 116, 0xf8, 0x4d, 16, 0, 0, 0, 1, 0, 0, 0]);
    expect([...new Uint8Array(p.buffer).slice(12)].every(v => v === 0)).toBe(true);
    const reply = new Uint8Array(p.buffer.slice(0)); reply.set([0xc2, 0, 116, 0x35]);
    expect(parseCustom(new DataView(reply.buffer))?.value).toBe(1);
    expect(() => customRequest(16, 0, 0, 0, 'a'.repeat(100))).toThrow();
  });
});

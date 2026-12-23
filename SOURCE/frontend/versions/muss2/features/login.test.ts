import { expect, it } from 'vitest';
import { nativeLoginPacket } from './login';

it('places the already encoded login fields at the exact supplied GS offsets', () => {
  const username = new Uint8Array(10).fill(1), password = new Uint8Array(20).fill(2), version = [52, 48, 48, 48, 49], serial = Array(16).fill(3);
  const p = nativeLoginPacket({ username, password, version, serial, tick: 123456789 });
  expect(p.byteLength).toBe(69); expect([...new Uint8Array(p.buffer).slice(0, 4)]).toEqual([195, 69, 241, 0x21]);
  expect([...new Uint8Array(p.buffer).slice(4, 14)]).toEqual([...username]);
  expect([...new Uint8Array(p.buffer).slice(14, 24)]).toEqual([...username]);
  expect([...new Uint8Array(p.buffer).slice(24, 44)]).toEqual([...password]);
  expect(p.getUint32(44, true)).toBe(123456789); expect([...new Uint8Array(p.buffer).slice(48, 53)]).toEqual(version); expect([...new Uint8Array(p.buffer).slice(53)]).toEqual(serial);
  expect([...username]).toEqual(Array(10).fill(1)); expect([...password]).toEqual(Array(20).fill(2));
});
it('rejects mismatched field lengths without truncating or changing auth checks', () => {
  expect(() => nativeLoginPacket({ username: new Uint8Array(11), password: new Uint8Array(20), version: [1, 2, 3, 4, 5], serial: Array(16).fill(3), tick: 0 })).toThrow();
});

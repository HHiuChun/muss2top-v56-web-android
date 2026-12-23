import { expect, it } from 'vitest';
import { alchemyRequest, parseAlchemy } from './alchemy';

it('uses FF:F5, not the obsolete A7 header comment, and two distinct inventory slots', () => {
  expect([...new Uint8Array(alchemyRequest(0, 12, 13).buffer)]).toEqual([193, 7, 255, 245, 0, 12, 13]);
  expect([...new Uint8Array(alchemyRequest(1, 12, 13).buffer)]).toEqual([193, 7, 255, 245, 1, 12, 13]);
  expect(() => alchemyRequest(1, 12, 12)).toThrow(); expect(() => alchemyRequest(1, 0, 13)).toThrow();
});
it('reads native alchemist quote fees, options and explicit server outcome', () => {
  const bytes = new Uint8Array([193, 16, 255, 245, 0, 2, 6, 1, 1, 0, 1, 75, 0, 0, 0, 0]), p = new DataView(bytes.buffer); p.setInt32(12, 1000000, true);
  expect(parseAlchemy(p)).toEqual({ type: 0, result: 2, maxExcellent: 6, luck: true, skill: false, option: true, rate: 75, money: 1000000 });
  bytes[8] = 2; expect(parseAlchemy(p)).toBeNull(); bytes[8] = 1; bytes[2] = 0xa7; expect(parseAlchemy(p)).toBeNull();
});
it('ignores fields the native server does not initialize instead of displaying their bytes', () => {
  const bytes = new Uint8Array(16).fill(0xaa); bytes.set([193, 16, 255, 245, 1, 1]);
  expect(parseAlchemy(new DataView(bytes.buffer))).toEqual({ type: 1, result: 1 });
});
it('rejects every partial alchemist frame before reading its money field', () => {
  for (let i = 0; i < 40; i++) expect(() => expect(parseAlchemy(new DataView(new ArrayBuffer(i)))).toBeNull()).not.toThrow();
});

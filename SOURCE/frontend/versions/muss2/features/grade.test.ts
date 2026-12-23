import { expect, it } from 'vitest';
import { gradeRecipe, gradeRequest, parseGradeCatalog } from './grade';
import type { InventoryChoice } from './extras';

const config = '0\n0 1\n1 2\n2 3\nend\n1\n7 0 3 75 100000 1000 9 1 9 1 2 6737 1 6159 1\nend';
const item = (slot: number, type: number): InventoryChoice => ({ slot, type, level: 9, excellent: 1, fingerprint: `item${slot}` });
it('reads the native fifteen-column grade recipe without confusing character stars', () => {
  const catalog = parseGradeCatalog(config); expect(catalog.recipes[0]).toMatchObject({ id: 7, source: 0, target: 3, rate: 75, zen: 100000, wc: 1000, guard: 6737, guardCount: 1, material: 6159, materialCount: 1 });
  const selected = [item(12, 0), item(13, 1), item(14, 2)]; expect(gradeRecipe(catalog, selected)?.id).toBe(7);
  const packet = gradeRequest(catalog, selected, true); if (!packet) throw new Error('Valid native grade request missing');
  expect(packet.byteLength).toBe(126); expect(packet.getUint16(4, true)).toBe(11); expect(packet.getInt16(116, true)).toBe(7);
  expect([packet.getInt16(118, true), packet.getInt16(120, true), packet.getInt16(122, true)]).toEqual([12, 13, 14]); expect(packet.getUint8(124)).toBe(1); expect(packet.getUint8(125)).toBe(0);
});
it('requires three distinct bag slots, correct grades and unchanged item conditions', () => {
  const c = parseGradeCatalog(config);
  expect(gradeRequest(c, [item(12, 0), item(12, 1), item(14, 2)], true)).toBeNull();
  expect(gradeRequest(c, [item(0, 0), item(13, 1), item(14, 2)], true)).toBeNull();
  expect(gradeRecipe(c, [item(12, 0), item(13, 0), item(14, 2)])).toBeNull();
  expect(gradeRecipe(c, [item(12, 0), { ...item(13, 1), level: 8 }, item(14, 2)])).toBeNull();
});
it('refuses truncated catalogs and invalid item, fee and rate data', () => {
  expect(() => parseGradeCatalog(config.replace('75 100000', '101 100000'))).toThrow();
  expect(() => parseGradeCatalog(config.replace('100000 1000', '-100 1000'))).toThrow();
  expect(() => parseGradeCatalog(config.replace('6159 1', '6159'))).toThrow();
});

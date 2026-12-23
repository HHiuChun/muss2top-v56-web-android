import { describe, expect, it } from 'vitest';
import { MixFeatures, parseMix, mixType, materialCount } from './mix';
import type { InventoryChoice } from './extras';

function quote(context: number, slot = 12, mode = 2) {
  const p = new DataView(new ArrayBuffer(68)); p.setUint8(0, 0xc2); p.setUint16(1, 68); p.setUint8(3, 0x35); p.setUint16(4, 21, true); p.setUint16(6, 0x12 + mode, true);
  p.setUint32(8, context, true); p.setUint32(12, slot, true); p.setUint8(16, 12); p.setUint8(17, 6); p.setUint8(18, 75);
  for (let i = 0; i < 5; i++) p.setInt16(28 + 2 * i, -1, true);
  p.setInt16(28, 6159, true); p.setInt8(38, -1); p.setUint8(43, 6); p.setUint8(49, 2); p.setUint32(60, 1, true); p.setUint8(64, 4); p.setInt16(66, 7, true);
  if (mode !== 2) { const bytes = new Uint8Array(p.buffer).slice(0, 64); bytes[2] = 64; new DataView(bytes.buffer).setUint32(60, 0, true); return new DataView(bytes.buffer); }
  return p;
}
function setup() {
  const sent: DataView[] = [], items: InventoryChoice[] = [{ slot: 12, type: 0, level: 15, fingerprint: 'weapon' }, { slot: 13, type: 6285, level: 0, fingerprint: 'chaos-bundle' }];
  const f = new MixFeatures(p => { sent.push(p); return true; }, (p, _item) => { sent.push(p); return true; }, () => items, () => false);
  f.context('TestDK', true, {}); return { f, sent, items };
}
describe('official V56 Hanzo preservation', () => {
  it('parses padded 32-byte recipes, context token, five materials and result class', () => {
    const p = parseMix(quote(0x10001));
    expect(p).toMatchObject({ kind: 'quote', mode: 2, context: 0x10001, slot: 12, recipe: { id: 12, rate: 75 }, levelLoss: 2, results: [{ cls: 4, index: 7 }] });
    if (p?.kind === 'quote') { expect(p.recipe.materials).toHaveLength(5); expect(p.recipe.materials[0]).toEqual({ index: 6159, level: -1, count: 6 }); }
  });
  it('never accepts an old uncorrelated preview or a replaced item', () => {
    const { f, sent, items } = setup(); f.open(2); f.receive({ kind: 'capability', clean: true }); f.select(12, 'weapon');
    const context = sent[1].getUint32(8, true);
    const stale = parseMix(quote(context - 1)), current = parseMix(quote(context)); if (!stale || !current) throw new Error('Valid native quotes missing');
    expect(f.receive(stale)).toBe(false); expect(f.ready).toBe(false);
    items[0].fingerprint = 'replacement'; expect(f.receive(current)).toBe(false); expect(f.upgrade(0)).toBe(false);
  });
  it('keeps clean-upgrade KeepSlot=-1 and uses the confirmed recipe and class, not the query category', () => {
    const { f, sent, items } = setup(); f.open(2); expect(f.select(12, 'weapon')).toBe(false);
    f.receive({ kind: 'capability', clean: true }); f.select(12, 'weapon'); const pQuote = parseMix(quote(sent[1].getUint32(8, true))); if (!pQuote) throw new Error('Valid native quote missing'); f.receive(pQuote);
    expect(f.ready).toBe(true); expect(f.upgrade(0, -1, { ...items[0], fingerprint: 'another' })).toBe(false); expect(f.upgrade(0, -1, items[0])).toBe(true);
    const p = sent[2]; expect(p.byteLength).toBe(128); expect(p.getUint16(6, true)).toBe(4);
    expect(p.getUint8(116)).toBe(4); expect(p.getInt16(118, true)).toBe(12); expect(p.getInt16(120, true)).toBe(-1); expect(p.getInt32(124, true)).toBe(12);
  });
  it('bounds result counts and refuses partial layouts', () => {
    const p = quote(65537); p.setUint32(60, 8, true); expect(parseMix(p)).toBeNull();
    for (let i = 0; i < 68; i++) expect(() => expect(parseMix(new DataView(new ArrayBuffer(i)))).toBeNull()).not.toThrow();
  });
  it('keeps the native categories and removed excellent targets', () => {
    expect(mixType(5 * 512 + 22, 2)).toBe(2); expect(mixType(13 * 512 + 190, 0)).toBe(6);
    expect(mixType(12 * 512 + 1, 0)).toBe(0); expect(mixType(12 * 512 + 130, 1)).toBe(0);
  });
  it('counts only bag materials, with native bundle equivalence only for any-level requirements', () => {
    const { f, sent, items } = setup();
    expect(materialCount(items, 6159, -1, 12)).toBe(10); expect(materialCount(items, 6159, 0, 12)).toBe(0);
    expect(materialCount([{ ...items[1], slot: 0 }], 6159, -1, 12)).toBe(0);
    f.open(2); f.receive({ kind: 'capability', clean: true }); f.select(12, 'weapon');
    const p = parseMix(quote(sent[1].getUint32(8, true))); if (!p) throw new Error('Missing quote'); f.receive(p);
    expect(f.ready).toBe(true); expect(f.materialsReady).toBe(true); items.pop(); expect(f.materialsReady).toBe(false); expect(f.upgrade(0, -1, items[0])).toBe(false);
  });
});

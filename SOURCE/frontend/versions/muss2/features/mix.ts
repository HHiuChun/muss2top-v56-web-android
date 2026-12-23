import { makeAutoObservable } from 'mobx';
import { customEnvelope, customPayloadRequest } from './extras_wire';
import { customRequest } from './wire';
import type { InventoryChoice } from './extras';

export type MixRecipe = { id: number; maxExcellent: number; rate: number; allowSet: boolean; level: number; excellent: number; resets: number; materials: { index: number; level: number; count: number }[] };
export type MixReply = { kind: 'capability'; clean: boolean } | { kind: 'recipes'; rows: MixRecipe[] }
  | { kind: 'quote'; mode: number; context: number; slot: number; recipe: MixRecipe; luckLoss: boolean; levelLoss: number; excellentLoss: number; bonus: number; results: { cls: number; index: number }[] };
const bundleOf = new Map([[7181, 6174], [7182, 6175], [7184, 6280], [7190, 6281], [7199, 6282], [7209, 6283], [7210, 6284], [6159, 6285], [7211, 6286], [7212, 6287]]);
/** Native SimCountItem: the bag only; bundles represent 10*(level+1) loose jewels. */
export function materialCount(items: InventoryChoice[], index: number, level: number, source: number): number {
  let count = 0;
  for (const item of items) {
    if (item.slot < 12 || item.slot >= 236 || item.slot === source) continue;
    if (item.type === index && (level === -1 || level === item.level)) count++;
    if (level === -1 && item.type === bundleOf.get(index) && item.level >= 0 && item.level <= 13) count += 10 * (item.level + 1);
  }
  return count;
}
function recipe(p: DataView, at: number): MixRecipe | null {
  const id = p.getUint8(at), maxExcellent = p.getUint8(at + 1), rate = p.getUint8(at + 2), allow = p.getUint8(at + 3);
  const level = p.getUint8(at + 4), excellent = p.getUint8(at + 5), resets = p.getInt32(at + 8, true);
  if (id !== 255 && (id > 254 || maxExcellent > 6 || rate > 100 || allow > 1 || level > 15 || excellent > 6 || resets < 0)) return null;
  const materials: MixRecipe['materials'] = [];
  for (let i = 0; i < 5; i++) {
    const index = p.getInt16(at + 12 + i * 2, true), level = p.getInt8(at + 22 + i), count = p.getUint8(at + 27 + i);
    if (index < -1 || index > 8191 || level < -1 || level > 15) return null;
    materials.push({ index, level, count });
  }
  return { id, maxExcellent, rate, allowSet: !!allow, level, excellent, resets, materials };
}
/** Exact current HanzoUI.dll source: hanzo_bridge.cpp and BimNewUIItemMix.h. */
export function parseMix(p: DataView): MixReply | null {
  if (!customEnvelope(p, 21)) return null;
  const sub = p.getUint16(6, true);
  if (sub === 0x11 && p.byteLength === 116 && p.getUint32(8, true) === 0x485a4f31 && p.getUint32(12, true) === 1) return { kind: 'capability', clean: p.getUint32(16, true) === 0x4e41454c };
  if (sub === 0 && (p.byteLength - 8) % 32 === 0 && p.byteLength <= 264) {
    const rows: MixRecipe[] = [];
    for (let at = 8; at < p.byteLength; at += 32) { const r = recipe(p, at); if (!r || r.id > 7 || rows.some(row => row.id === r.id)) return null; rows.push(r); }
    return { kind: 'recipes', rows };
  }
  if (sub < 0x12 || sub > 0x14 || p.byteLength < 64) return null;
  const count = p.getUint32(60, true), mode = sub - 0x12, r = recipe(p, 16);
  if (!r || count > 7 || (mode !== 2 && count) || p.byteLength !== 64 + 4 * count || p.getUint8(48) > 1) return null;
  const excellentLoss = p.getInt32(52, true), bonus = p.getInt32(56, true);
  if (excellentLoss < 0 || excellentLoss > 6 || bonus < 0 || bonus > 100 || p.getUint8(49) > 15) return null;
  const results: Extract<MixReply, { kind: 'quote' }>['results'] = [];
  for (let at = 64; at < p.byteLength; at += 4) {
    const cls = p.getUint8(at), index = p.getInt16(at + 2, true); if (cls > 6 || index < -1 || index > 8191) return null; results.push({ cls, index });
  }
  return { kind: 'quote', mode, context: p.getUint32(8, true), slot: p.getUint32(12, true), recipe: r, luckLoss: !!p.getUint8(48), levelLoss: p.getUint8(49), excellentLoss, bonus, results };
}
export function mixType(index: number, mode: number): number {
  if (index === 5 * 512 + 22 && mode === 2) return 2;
  if (index < 6 * 512) return 1;
  if (index < 7 * 512) return 2;
  if (index < 12 * 512) return 3;
  if ((index >= 6147 && index <= 6150) || index === 6686 || (index >= 6180 && index <= 6187) || index === 6193 || index === 6194) return 4;
  if (index === 6846 || index === 6848) return 6;
  if (index === 6847 || index === 6849) return 7;
  if ((mode === 0 && index >= 6144 && index <= 6146) || (index >= 6274 && index <= 6278)) return 0;
  return 5;
}
export class MixFeatures {
  private connection: unknown;
  private character = '';
  online = false;
  mode = 2;
  capability = false;
  clean = false;
  rows: MixRecipe[] = [];
  quote: Extract<MixReply, { kind: 'quote' }> | null = null;
  selected: InventoryChoice | null = null;
  private token = 0;
  private contextToken = 0;
  private awaiting = false;
  constructor(private readonly send: (p: DataView) => boolean, private readonly commit: (p: DataView, item: InventoryChoice) => boolean,
    private readonly inventory: () => InventoryChoice[], private readonly blocked: () => boolean) {
    makeAutoObservable<MixFeatures, 'connection'>(this, { connection: false }, { autoBind: true });
  }
  context(character: string, online: boolean, connection: unknown) {
    if (this.character === character && this.online === online && this.connection === connection) return;
    this.character = character; this.online = online; this.connection = connection; this.token = 0; this.clear();
  }
  private clear() { this.capability = this.clean = this.awaiting = false; this.quote = null; this.rows = []; this.selected = null; }
  open(mode: number) {
    if (!this.online || this.blocked() || !Number.isInteger(mode) || mode < 0 || mode > 2) return false;
    this.clear(); this.mode = mode; return this.send(customRequest(21, 0, mode));
  }
  select(slot: number, fingerprint: string) {
    if (!this.online || !this.capability || this.blocked() || this.token >= 65535) return false;
    const item = this.inventory().find(i => i.slot === slot && i.fingerprint === fingerprint && i.slot >= 12);
    if (!item) return false;
    const category = mixType(item.type, this.mode); if (!category) return false;
    this.contextToken = ((++this.token << 16) | category) >>> 0;
    this.quote = null; this.selected = { ...item }; this.awaiting = true;
    return this.send(customRequest(21, this.mode === 2 ? 3 : this.mode === 0 ? 5 : 7, this.contextToken | 0, slot));
  }
  get ready() {
    return this.online && this.capability && !this.awaiting && !!this.quote && this.quote.recipe.id !== 255 && !!this.selected
      && this.inventory().some(i => i.slot === this.selected?.slot && i.fingerprint === this.selected.fingerprint) && !this.blocked();
  }
  get materialsReady() {
    return !!this.quote && !!this.selected && this.quote.recipe.materials.every(r => r.index < 0 || materialCount(this.inventory(), r.index, r.level, this.selected?.slot ?? -1) >= r.count);
  }
  receive(p: MixReply) {
    if (!this.online) return false;
    if (p.kind === 'capability') { this.capability = true; this.clean = p.clean; return true; }
    if (p.kind === 'recipes') { if (!this.selected) this.rows = p.rows; return true; }
    if (!this.awaiting || p.mode !== this.mode || p.context !== this.contextToken || p.slot !== this.selected?.slot
        || !this.inventory().some(i => i.slot === p.slot && i.fingerprint === this.selected?.fingerprint)) return false;
    this.quote = p; this.awaiting = false; return true;
  }
  upgrade(result: number, keep = -1, choice?: InventoryChoice) {
    if (!choice || choice.slot !== this.selected?.slot || choice.fingerprint !== this.selected.fingerprint
        || !this.ready || !this.materialsReady || !this.selected || !this.quote || !Number.isInteger(result) || result < 0 || (this.clean && keep !== -1) || keep < -1 || keep > 6 || !Number.isInteger(keep)) return false;
    let packet: DataView;
    if (this.mode === 2) {
      const row = this.quote.results[result]; if (!row || row.index < 0) return false;
      const p = new DataView(new ArrayBuffer(12)); p.setUint8(0, row.cls); p.setInt16(2, this.quote.recipe.id, true); p.setInt16(4, keep, true); p.setInt32(8, this.selected.slot, true);
      packet = customPayloadRequest(21, 4, new Uint8Array(p.buffer));
    } else packet = customRequest(21, this.mode === 0 ? 1 : 2, this.quote.recipe.id, this.selected.slot);
    if (!this.commit(packet, this.selected)) return false;
    this.quote = null; return true;
  }
}

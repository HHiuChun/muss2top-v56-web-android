import { customEnvelope } from './extras_wire';
import { nativeText } from './wire';

export type RewardItem = { index: number; level: number; skill: number; luck: number; option: number; excellent: number; set: number; duration: number };
export type GiftTier = { amount: number; items: RewardItem[] };
export type RewardReply = { kind: 'online'; vip: number; guild: boolean; reset: number; times: number[] }
  | { kind: 'purchase' | 'daily'; rows: GiftTier[] }
  | { kind: 'referral'; code: string; withdrawn: number; invited: number; total: number; rows: { name: string; amount: number; at: number }[] }
  | { kind: 'reset'; current: number; limit: number; claimed: number; total: number }
  | { kind: 'resetGift'; amount: number; items: RewardItem[] }
  | { kind: 'weekly'; rows: (GiftTier & { id: number })[] };

class Reader {
  at = 8;
  constructor(readonly p: DataView) {}
  need(size: number) { if (size < 0 || this.at + size > this.p.byteLength) throw new Error('Truncated native catalog'); }
  int() { this.need(4); const n = this.p.getInt32(this.at, true); this.at += 4; return n; }
  count(max = 100) { const n = this.int(); if (n < 0 || n > max) throw new Error('Invalid catalog count'); return n; }
  nonnegative() { const n = this.int(); if (n < 0) throw new Error('Invalid catalog value'); return n; }
  item(): RewardItem {
    const [index, level, skill, luck, option, excellent, set, duration] = Array.from({ length: 8 }, () => this.int());
    if (index < -1 || index > 8191 || level < 0 || level > 15 || skill < 0 || skill > 1 || luck < 0 || luck > 1
        || option < 0 || option > 7 || excellent < 0 || excellent > 63 || set < 0 || set > 255 || duration < 0) throw new Error('Invalid gift item');
    return { index, level, skill, luck, option, excellent, set, duration };
  }
  items(count: number) { this.need(count * 32); return Array.from({ length: count }, () => this.item()); }
  end() { if (this.at !== this.p.byteLength) throw new Error('Trailing catalog bytes'); }
}

/** BimNewUIBenefit, BimNewUIOnline and BimNewUIEvents native x86 structures. */
export function parseRewards(p: DataView): RewardReply | null {
  if (!customEnvelope(p)) return null;
  const code = p.getUint16(4, true), sub = p.getUint16(6, true), r = new Reader(p);
  try {
    let result: RewardReply;
    if (code === 9 && sub === 1) {
      if (p.byteLength !== 28 || p.getUint8(8) > 3 || p.getUint8(9) > 1) return null;
      r.at = 12; const reset = r.nonnegative();
      const times = Array.from({ length: 6 }, (_, i) => p.getInt16(16 + i * 2, true));
      return times.some(n => n < 0) ? null : { kind: 'online', vip: p.getUint8(8), guild: !!p.getUint8(9), reset, times };
    } else if (code === 24 && sub === 0x11) {
      const candidates: GiftTier[][] = [];
      for (const tiers of [4, 6]) {
        try {
          const c = new Reader(p), amounts = Array.from({ length: tiers }, () => c.nonnegative());
          const counts = Array.from({ length: tiers }, () => c.count());
          const rows = amounts.map((amount, i) => ({ amount, items: c.items(counts[i]) })); c.end(); candidates.push(rows);
        } catch { /* The other supplied client group has a different header. */ }
      }
      return candidates.length === 1 ? { kind: 'purchase', rows: candidates[0] } : null;
    } else if (code === 24 && sub === 0x60) {
      const count = r.count(); const rows: GiftTier[] = [];
      for (let i = 0; i < count; i++) { const size = r.count(), amount = r.nonnegative(); rows.push({ amount, items: r.items(size) }); }
      result = { kind: 'daily', rows };
    } else if (code === 24 && sub === 4) {
      const withdrawn = r.nonnegative(), invited = r.nonnegative(), total = r.nonnegative(), count = r.count();
      const promo = nativeText(p, 24, 21); if (promo === null) return null;
      r.at = 48; r.need(count * 20);
      const rows = Array.from({ length: count }, () => {
        const amount = r.nonnegative(), at = r.int(); r.need(12);
        const bytes = new Uint8Array(p.buffer, p.byteOffset + r.at, 10), end = bytes.indexOf(0);
        const name = new TextDecoder('utf-8', { fatal: true }).decode(end < 0 ? bytes : bytes.subarray(0, end)); r.at += 12;
        return { amount, at, name };
      });
      result = { kind: 'referral', withdrawn, invited, total, code: promo, rows };
    } else if (code === 24 && sub === 0x50) {
      result = { kind: 'reset', current: r.nonnegative(), limit: r.nonnegative(), claimed: r.nonnegative(), total: r.nonnegative() };
    } else if (code === 24 && sub === 0x51) {
      const amount = r.nonnegative(), count = r.count(); result = { kind: 'resetGift', amount, items: r.items(count) };
    } else if (code === 10 && sub === 0) {
      const rows: (GiftTier & { id: number })[] = [];
      while (r.at < p.byteLength) {
        r.need(12); const id = p.getUint8(r.at), amount = p.getInt32(r.at + 4, true), count = p.getUint8(r.at + 8); r.at += 12;
        if (amount < 0 || id > 31 || rows.length >= 32 || count > 100 || rows.some(row => row.id === id)) return null;
        r.need(10 * count);
        const items: RewardItem[] = [];
        for (let i = 0; i < count; i++) {
          const at = r.at, luck = p.getUint8(at), level = p.getUint8(at + 1), index = p.getInt16(at + 6, true); r.at += 10;
          if (luck > 1 || level > 15 || index < -1 || index > 8191) return null;
          items.push({ index, level, luck, skill: 0, option: 0, excellent: p.getUint8(at + 3), set: p.getUint8(at + 4), duration: 0 });
        }
        rows.push({ id, amount, items });
      }
      result = { kind: 'weekly', rows };
    } else return null;
    r.end(); return result;
  } catch { return null; }
}

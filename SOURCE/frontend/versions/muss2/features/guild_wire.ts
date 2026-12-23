import { isFrame } from './wire';
import { shortRequest } from './extras_wire';

export type GuildReply = { kind: 'me'; level: number; devote: number }
  | { kind: 'ranking'; rows: { name: string; master: string; devote: number; level: number }[] }
  | { kind: 'members'; total: number; next: number; level: number; rows: { name: string; status: number; devote: number }[] }
  | { kind: 'materials'; rows: { item: number; level: number; devote: number }[] }
  | { kind: 'shop'; rows: { item: number; level: number; requiredLevel: number; devote: number; wc: number; zen: number }[] }
  | { kind: 'result'; result: number };
const decoder = new TextDecoder('utf-8', { fatal: true });
function fixed(p: DataView, at: number, length: number): string {
  const bytes = new Uint8Array(p.buffer, p.byteOffset + at, length), end = bytes.indexOf(0);
  return decoder.decode(end < 0 ? bytes : bytes.subarray(0, end));
}
export function guildRequest(type: number, value = 0): DataView {
  if (!Number.isInteger(type) || type < 0 || type > 6 || !Number.isInteger(value) || value < 0 || value > 2147483647) throw new Error('Invalid guild request');
  const body = new DataView(new ArrayBuffer(8)); body.setUint8(0, type); body.setInt32(4, value, true);
  return shortRequest(0xf8, 0x4c, new Uint8Array(body.buffer));
}
/** WSclient.h and NewUIGuildUpgrade.h; x86 member rows are 16 bytes. */
export function parseGuild(p: DataView): GuildReply | null {
  if (p.byteLength < 12 || !isFrame(p, p.byteLength, 0xfb) || p.getUint8(0) !== 0xc2) return null;
  const sub = p.getUint8(4), count = p.getInt32(8, true);
  if (count < 0) return null;
  if (sub === 0) {
    if (p.byteLength !== 16) return null;
    const devote = p.getInt32(12, true); return devote < 0 ? null : { kind: 'me', level: count, devote };
  }
  if (sub === 5) return p.byteLength === 12 && count <= 2 ? { kind: 'result', result: count } : null;
  const size = sub === 1 ? 28 : sub === 2 ? 16 : sub === 3 ? 12 : sub === 4 ? 24 : 0, start = sub === 2 ? 24 : 12;
  if (!size || count > (sub === 1 ? 50 : sub === 2 ? 80 : 1000) || p.byteLength !== start + size * count) return null;
  try {
    if (sub === 1) {
      const rows: Extract<GuildReply, { kind: 'ranking' }>['rows'] = [];
      for (let at = start; at < p.byteLength; at += size) {
        const name = fixed(p, at, 10), master = fixed(p, at + 10, 10), devote = p.getInt32(at + 20, true), level = p.getInt16(at + 24, true);
        if (!name || !master || devote < 0 || level < 0) return null; rows.push({ name, master, devote, level });
      }
      return { kind: 'ranking', rows };
    }
    if (sub === 2) {
      const total = p.getInt32(12, true), next = p.getInt32(16, true), level = p.getInt16(20, true);
      if (total < 0 || next < 0 || level < 0) return null;
      const rows: Extract<GuildReply, { kind: 'members' }>['rows'] = [];
      for (let at = start; at < p.byteLength; at += size) {
        const name = fixed(p, at, 10), status = p.getUint8(at + 10), devote = p.getInt32(at + 12, true);
        if (!name || devote < 0) return null; rows.push({ name, status, devote });
      }
      return { kind: 'members', total, next, level, rows };
    }
    const items = [];
    for (let at = start; at < p.byteLength; at += size) {
      const item = p.getInt32(at, true), level = p.getInt32(at + 4, true), a = p.getInt32(at + 8, true);
      if (item < 0 || item > 8191 || level < 0 || level > 15 || a < 0) return null;
      if (sub === 3) items.push({ item, level, devote: a });
      else {
        const devote = p.getInt32(at + 12, true), wc = p.getInt32(at + 16, true), zen = p.getInt32(at + 20, true);
        if (devote < 0 || wc < 0 || zen < 0) return null; items.push({ item, level, requiredLevel: a, devote, wc, zen });
      }
    }
    return sub === 3 ? { kind: 'materials', rows: items } : { kind: 'shop', rows: items as Extract<GuildReply, { kind: 'shop' }>['rows'] };
  } catch { return null; }
}

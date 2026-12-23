import { isFrame } from './wire';
import type { Vitals } from './vitals';

export type LevelReply = { base: DataView; points: number; exp: number; next: number; vitals: Partial<Vitals> };
export type PointReply = { success: false; result: number } | { success: true; result: number; base: DataView; points: number; stats: number[]; vitals: Partial<Vitals> };
function prefix(p: DataView, size: number): DataView { const b = new Uint8Array(size); b.set(new Uint8Array(p.buffer, p.byteOffset, size)); b[0] = 0xc1; b[1] = size; return new DataView(b.buffer); }
/** Native Protocol.h level/point extensions, compiled x86 offsets in web_v03/native_abi.json. */
export function parseLevel(p: DataView): LevelReply | null {
  if (!isFrame(p, 52, 0xf3, 5) || !p.getUint16(4, true)) return null;
  return { base: prefix(p, 24), points: p.getUint32(24, true), exp: p.getUint32(44, true), next: p.getUint32(48, true),
    vitals: { maxHP: p.getUint32(28, true), maxMP: p.getUint32(32, true), maxAG: p.getUint32(36, true), maxSD: p.getUint32(40, true) } };
}
export function parsePoint(p: DataView): PointReply | null {
  if (!isFrame(p, 52, 0xf3, 6)) return null;
  const result = p.getUint8(4);
  if (!result) return { success: false, result };
  if (result < 16 || result > 20) return null;
  return { success: true, result, base: prefix(p, 12), points: p.getUint32(12, true), stats: Array.from({ length: 5 }, (_, i) => p.getUint32(32 + 4 * i, true)),
    vitals: { maxHP: p.getUint32(16, true), maxMP: p.getUint32(20, true), maxAG: p.getUint32(24, true), maxSD: p.getUint32(28, true) } };
}
export function parseExperience(p: DataView): { object: number; experience: number; damage: number } | null {
  if (!isFrame(p, 16, 0x9c)) return null;
  return { object: p.getUint16(3), experience: p.getUint16(6, true) * 65536 + p.getUint16(8, true), damage: p.getUint32(12, true) };
}
export type PartyMember = { name: string; index: number; mapId: number; x: number; y: number; classId: number; level: number; resets: number; currentHealth: number; maximumHealth: number; healthStep: number };
export function parseParty(p: DataView): PartyMember[] | null {
  if (p.byteLength < 6 || !isFrame(p, p.byteLength, 0x42, 0) || p.getUint8(0) !== 0xc2) return null;
  const count = p.getUint8(5); if (count > 10 || p.byteLength !== 6 + 32 * count) return null;
  const rows: PartyMember[] = [], decoder = new TextDecoder('utf-8', { fatal: true });
  try {
    for (let at = 6; at < p.byteLength; at += 32) {
      const bytes = new Uint8Array(p.buffer, p.byteOffset + at, 10), end = bytes.indexOf(0), name = decoder.decode(end < 0 ? bytes : bytes.subarray(0, end));
      const index = p.getUint8(at + 10), classId = p.getUint8(at + 14), level = p.getInt32(at + 16, true), resets = p.getInt32(at + 20, true);
      const hp = p.getFloat32(at + 24, true), maximumHealth = p.getFloat32(at + 28, true);
      if (!name || index > 9 || classId > 6 || level < 1 || resets < 0 || !Number.isFinite(hp) || !Number.isFinite(maximumHealth) || maximumHealth < 0 || rows.some(r => r.index === index || r.name === name)) return null;
      rows.push({ name, index, mapId: p.getUint8(at + 11), x: p.getUint8(at + 12), y: p.getUint8(at + 13), classId, level, resets,
        currentHealth: Math.max(0, Math.min(hp, maximumHealth)), maximumHealth, healthStep: -1 });
    }
    return rows;
  } catch { return null; }
}

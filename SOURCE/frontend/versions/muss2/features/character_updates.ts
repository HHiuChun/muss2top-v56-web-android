import { isFrame } from './wire';

function short(p: DataView) { return p.getUint8(0) === 0xc1 || p.getUint8(0) === 0xc3; }

/** DSProtocol.cpp sends the account's warehouse flag even on an empty roster. */
export function rosterVault(p: DataView) {
  if (p.byteLength < 8 || !short(p) || !isFrame(p, 8 + 34 * p.getUint8(6), 0xf3, 0)) return false;
  return p.getUint8(7) === 1;
}

/** PMSG_CREATE_INVENTARIO_SEND includes three bytes of alignment before the price. */
export function bagUpdate(p: DataView) {
  if (!isFrame(p, 12, 0x4e, 0x1a) || !short(p)) return null;
  const count = p.getUint8(4);
  return count <= 4 ? { count, price: p.getUint32(8, true) } : null;
}

function field(p: DataView, at: number, length: number) {
  const bytes = new Uint8Array(p.buffer, p.byteOffset + at, length);
  const end = bytes.indexOf(0);
  return new TextDecoder('utf-8', { fatal: true }).decode(end < 0 ? bytes : bytes.subarray(0, end));
}

/** CharacterAdvance.h has 19 DWORDs. The V56 character window displays eight in this order. */
export function advancedStats(p: DataView) {
  if (!isFrame(p, 104, 0xf3, 0xf3) || !short(p)) return null;
  const level = p.getInt32(4, true);
  if (level < 0 || level > 3) return null;
  let expires = '';
  if (level) {
    try {
      const date = field(p, 8, 20).trim();
      if (/^[0-9:/ .-]{8,19}$/.test(date)) expires = date;
    } catch { /* A non-text expiry never replaces the numeric stats. */ }
  }
  const values = [7, 5, 6, 1, 3, 8, 9, 11].map(i => p.getUint32(28 + i * 4, true));
  return { level, expires, values };
}

export function partyLocations(p: DataView) {
  if (p.byteLength < 6 || p.getUint8(0) !== 0xc2) return null;
  const count = p.getUint8(5);
  if (count > 10 || !isFrame(p, 6 + count * 14, 0xf3, 0xf9)) return null;
  const rows = new Map<string, { mapId: number; x: number; y: number }>();
  try {
    for (let at = 6; at < p.byteLength; at += 14) {
      const name = field(p, at, 10);
      if (!name || Array.from(name).some(c => c.charCodeAt(0) < 32 || c.charCodeAt(0) === 127) || rows.has(name)) return null;
      rows.set(name, { mapId: p.getUint8(at + 11), x: p.getUint8(at + 12), y: p.getUint8(at + 13) });
    }
    return rows;
  } catch { return null; }
}

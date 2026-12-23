/** Native V56 star_client_wire.h and ResetRules/server.cpp quote offsets. */
export type StarSnapshot = { rank: number; result: number; jewels: number[]; points: number; session: number; serial: number; character: string };
export type ResetQuote = { vip: boolean; level: number; cost: number; delayMs: number; points: number; cap: number; normalAuto: boolean; vipAuto: boolean };
export type CustomReply = { code: number; sub: number; value: number; extra: number; text: string };
const STAR_MAGIC = 0x31525453;
const utf8 = new TextDecoder('utf-8', { fatal: true });
const encoder = new TextEncoder();

export function nativeText(p: DataView, at: number, length: number): string | null {
  if (at + length > p.byteLength) return null;
  const bytes = new Uint8Array(p.buffer, p.byteOffset + at, length);
  const end = bytes.indexOf(0);
  if (end < 0) return null;
  try { return utf8.decode(bytes.subarray(0, end)); } catch { return null; }
}

export function isFrame(p: DataView, size: number, head: number, sub?: number): boolean {
  if (p.byteLength !== size || size < 4) return false;
  const kind = p.getUint8(0), wide = kind === 0xc2 || kind === 0xc4;
  if (!wide && kind !== 0xc1 && kind !== 0xc3) return false;
  return (wide ? p.getUint16(1) : p.getUint8(1)) === size && p.getUint8(wide ? 3 : 2) === head
    && (sub === undefined || p.getUint8(wide ? 4 : 3) === sub);
}

export function parseStar(p: DataView): StarSnapshot | null {
  if (!isFrame(p, 44, 0xf3, 0xe2) || p.getUint8(0) !== 0xc2 || p.getUint8(5)
      || p.getUint32(6, true) !== STAR_MAGIC || p.getUint8(10) !== 1) return null;
  const rank = p.getUint8(11), result = p.getUint8(12), points = p.getUint32(21, true);
  const jewels = Array.from({ length: 4 }, (_, i) => p.getUint16(13 + 2 * i, true));
  const session = p.getUint32(25, true), character = nativeText(p, 33, 11);
  if (rank > 20 || result > 9 || points > 0x7fffffff || !session || !character || p.getUint8(43)
      || jewels.reduce((a, b) => a + b, 0) > 192) return null;
  return { rank, result, jewels, points, session, serial: p.getUint32(29, true), character };
}

function uint(n: number, max: number) { return Number.isInteger(n) && n >= 0 && n <= max; }

export function starRequest(action: number, jewel: number, quantity: number, session: number, serial: number): DataView {
  if (!uint(action, 2) || !uint(jewel, 3) || !uint(quantity, 192) || !uint(session, 0xffffffff)
      || !session || !uint(serial, 0xffffffff) || !serial || (action === 1 && !quantity)
      || (action !== 1 && (quantity || jewel))) throw new Error('Invalid star request');
  const p = new DataView(new ArrayBuffer(21));
  [0xc1, 21, 0xfc, 0x6a].forEach((b, i) => p.setUint8(i, b));
  p.setUint32(4, STAR_MAGIC, true); p.setUint8(8, 1); p.setUint8(9, action); p.setUint8(10, jewel);
  p.setUint16(11, quantity, true); p.setUint32(13, session, true); p.setUint32(17, serial, true);
  return p;
}

export function resetQuery(vip: boolean): DataView {
  return new DataView(new Uint8Array([0xc1, 6, 0xfc, 0x69, vip ? 1 : 0, 0xa7]).buffer);
}

export function parseResetQuote(p: DataView): ResetQuote | null {
  if (!isFrame(p, 36, 0xfc, 0x69) || p.getUint8(0) !== 0xc1) return null;
  const marker = p.getUint32(16, true), vip = !!(marker & 0x800000), delayMs = marker & 0x7fffff;
  const level = p.getInt16(4, true), zen = p.getInt32(8, true), coin = p.getInt32(12, true);
  const points = p.getInt32(20, true), cap = p.getInt32(24, true);
  const normalAuto = p.getInt32(28, true), vipAuto = p.getInt32(32, true);
  if ((marker >>> 24) !== 0x52 || delayMs < 667 || delayMs > 3600000 || level < 1 || zen < 0 || coin < 0
      || points < 0 || cap < 0 || (vip ? zen !== 0 || coin === 0 : coin !== 0)
      || !uint(normalAuto, 1) || !uint(vipAuto, 1) || (normalAuto && vipAuto)) return null;
  return { vip, level, cost: vip ? coin : zen, delayMs, points, cap, normalAuto: !!normalAuto, vipAuto: !!vipAuto };
}

/** CustomPacketData.cpp:362, F8:4D native request, x86 struct is 116 bytes. */
export function customRequest(code: number, sub = 0, value = 0, extra = 0, text = ''): DataView {
  const bytes = encoder.encode(text);
  if (!uint(code, 27) || !uint(sub, 0xffff) || !Number.isInteger(value) || value < -2147483648 || value > 2147483647
      || !uint(extra, 0xffffffff) || bytes.length > 99 || text.includes('\0')) throw new Error('Invalid custom request');
  const p = new DataView(new ArrayBuffer(116));
  [0xc1, 116, 0xf8, 0x4d].forEach((b, i) => p.setUint8(i, b));
  p.setUint16(4, code, true); p.setUint16(6, sub, true); p.setInt32(8, value, true); p.setUint32(12, extra, true);
  new Uint8Array(p.buffer).set(bytes, 16);
  return p;
}

export function parseCustom(p: DataView): CustomReply | null {
  if (!isFrame(p, 116, 0x35) || p.getUint8(0) !== 0xc2) return null;
  const text = nativeText(p, 16, 100);
  return text === null ? null : { code: p.getUint16(4, true), sub: p.getUint16(6, true), value: p.getInt32(8, true), extra: p.getUint32(12, true), text };
}

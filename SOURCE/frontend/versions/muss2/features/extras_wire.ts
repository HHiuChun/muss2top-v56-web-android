import { customRequest, isFrame, nativeText } from './wire';

const integer = (n: number, lo: number, hi: number) => Number.isInteger(n) && n >= lo && n <= hi;
export const BANK_JEWELS = ['Ước Nguyện', 'Tâm Linh', 'Sinh Mệnh', 'Sáng Tạo', 'Hộ Mệnh', 'Đá Nguyên Thủy', 'Hài Hòa', 'Hỗn Nguyên', 'Đá Cấp Thấp', 'Đá Cấp Cao'];

export function shortRequest(head: number, sub: number, body: Uint8Array = new Uint8Array()): DataView {
  if (body.length > 251 || !integer(head, 0, 255) || !integer(sub, 0, 255)) throw new Error('Invalid short frame');
  const bytes = new Uint8Array(4 + body.length); bytes.set([0xc1, bytes.length, head, sub]); bytes.set(body, 4);
  return new DataView(bytes.buffer);
}
export function intBody(...values: number[]): Uint8Array {
  const p = new DataView(new ArrayBuffer(values.length * 4));
  values.forEach((n, i) => { if (!integer(n, -2147483648, 2147483647)) throw new Error('Invalid integer'); p.setInt32(4 * i, n, true); });
  return new Uint8Array(p.buffer);
}
/** CustomPacketData.cpp:385 appends after PMSG_CUSTOM_PACKET_REQUEST_SEND (116). */
export function customPayloadRequest(code: number, sub: number, payload: Uint8Array): DataView {
  if (payload.length > 139) throw new Error('Native C1 payload too large');
  const bytes = new Uint8Array(116 + payload.length); bytes.set(new Uint8Array(customRequest(code, sub).buffer));
  bytes[1] = bytes.length; bytes.set(payload, 116); return new DataView(bytes.buffer);
}
export function passwordRequest(current: string, next: string, personalCode: string): DataView {
  if (![current, next].every(s => /^[\x21-\x7e]{4,10}$/.test(s)) || !/^\d{7}$/.test(personalCode)) throw new Error('Invalid password fields');
  const body = new Uint8Array(30), encode = new TextEncoder();
  body.set(encode.encode(current)); body.set(encode.encode(next), 11); body.set(encode.encode(personalCode), 22);
  return customPayloadRequest(18, 0, body);
}
export function bankRequest(kind: 'deposit' | 'withdraw', index: number, count = 1): DataView {
  if (!integer(index, 0, kind === 'deposit' ? 255 : 9) || (kind === 'withdraw' && !integer(count, 1, 30) && count !== 99)) throw new Error('Invalid bank request');
  return shortRequest(0xf3, kind === 'deposit' ? 0xf5 : 0xf6, intBody(...(kind === 'deposit' ? [index] : [index, count])));
}
export function parseBank(p: DataView): number[] | null {
  if (!isFrame(p, 44, 0xf3, 0xf5)) return null;
  const rows = Array.from({ length: 10 }, (_, i) => p.getInt32(4 + 4 * i, true));
  return rows.some(n => n < 0) ? null : rows;
}
export function customEnvelope(p: DataView, code?: number, sub?: number): boolean {
  return p.byteLength >= 8 && isFrame(p, p.byteLength, 0x35) && p.getUint8(0) === 0xc2
    && (code === undefined || p.getUint16(4, true) === code) && (sub === undefined || p.getUint16(6, true) === sub);
}
export type Ranking = { index: number; name: string; column1: string; column2: string; rows: { name: string; value: number; extra: string }[] };
/** CGMRankingGame.h: padded x86 header 116, row 44. */
export function parseRanking(p: DataView): Ranking | null {
  if (p.byteLength < 116 || !isFrame(p, p.byteLength, 0xf3, 0xe6)) return null;
  const count = p.getInt32(112, true), index = p.getInt32(8, true);
  if (!integer(count, 0, 10) || !integer(index, 0, 255) || p.byteLength !== 116 + 44 * count) return null;
  const name = nativeText(p, 12, 60), column1 = nativeText(p, 72, 20), column2 = nativeText(p, 92, 20);
  if (name === null || column1 === null || column2 === null) return null;
  const rows: Ranking['rows'] = [];
  for (let i = 0; i < count; i++) {
    const at = 116 + i * 44, name = nativeText(p, at, 20), extra = nativeText(p, at + 24, 20), value = p.getInt32(at + 20, true);
    if (name === null || extra === null || value < 0) return null;
    rows.push({ name, value, extra });
  }
  return { index, name, column1, column2, rows };
}
export type Recall = { inviter: string; map: number; x: number; y: number; timeout: number };
export function parseRecall(p: DataView): Recall | null {
  if (!customEnvelope(p, 8, 0) || p.byteLength !== 28) return null;
  const inviter = nativeText(p, 8, 11), timeout = p.getUint32(24, true);
  if (!inviter || timeout < 1 || timeout > 120000) return null;
  return { inviter, map: p.getUint8(19), x: p.getUint8(20), y: p.getUint8(21), timeout };
}
export type Swap = { id: number; vip: number; wc: number; wp: number; zen: number; rows: { index: number; type: number; durability: number; item: number[]; duration: number }[] };
export function parseSwap(p: DataView): Swap | null {
  if (!customEnvelope(p, 26, 0) || p.byteLength < 32) return null;
  const [id, vip, wc, wp, zen, count] = Array.from({ length: 6 }, (_, i) => p.getInt32(8 + i * 4, true));
  if (id < 0 || !integer(vip, 0, 3) || wc < 0 || wp < 0 || zen < 0 || !integer(count, 0, 100) || p.byteLength !== 32 + 24 * count) return null;
  const rows: Swap['rows'] = [];
  for (let i = 0; i < count; i++) {
    const at = 32 + i * 24, index = p.getInt16(at, true), type = p.getInt16(at + 2, true), duration = p.getInt32(at + 20, true);
    if (index < 0 || type < 0 || duration < 0) return null;
    rows.push({ index, type, duration, durability: p.getUint8(at + 4), item: Array.from(new Uint8Array(p.buffer, p.byteOffset + at + 5, 12)) });
  }
  return { id, vip, wc, wp, zen, rows };
}
export type GachaReply = { kind: 'store'; rows: { turns: number; benefit: number; bonus: number; rolled: number }[] }
  | { kind: 'gifts'; rows: { isItem: boolean; slot: number; item: number[] }[] };
export function parseGacha(p: DataView): GachaReply | null {
  if (!customEnvelope(p, 13)) return null;
  const sub = p.getUint16(6, true);
  if (sub === 0 && p.byteLength === 64) return { kind: 'store', rows: Array.from({ length: 8 }, (_, i) => {
    const at = 8 + 7 * i; return { turns: p.getUint16(at), benefit: p.getUint16(at + 2), bonus: p.getUint8(at + 4), rolled: p.getUint16(at + 5) };
  }) };
  if (sub !== 1 || (p.byteLength - 8) % 14 || p.byteLength > 148) return null;
  const rows: Extract<GachaReply, { kind: 'gifts' }>['rows'] = [];
  for (let at = 8; at < p.byteLength; at += 14) {
    if (p.getUint8(at) > 1) return null;
    rows.push({ isItem: !!p.getUint8(at), slot: p.getUint8(at + 1), item: Array.from(new Uint8Array(p.buffer, p.byteOffset + at + 2, 12)) });
  }
  return { kind: 'gifts', rows };
}
export type Donation = { id: number; money: number; success: boolean; createdAt: number };
export function parseDonateHistory(p: DataView): Donation[] | null {
  if (p.byteLength < 12 || !isFrame(p, p.byteLength, 0xfb, 0x21)) return null;
  const count = p.getInt32(8, true);
  if (!integer(count, 0, 9999) || p.byteLength !== 12 + 16 * count) return null;
  const rows: Donation[] = [];
  for (let i = 0; i < count; i++) {
    const at = 12 + 16 * i, id = p.getInt32(at, true), money = p.getInt32(at + 4, true), status = p.getUint8(at + 8);
    if (id < 0 || money < 0 || status > 1) return null;
    rows.push({ id, money, success: !!status, createdAt: p.getUint32(at + 12, true) });
  }
  return rows;
}

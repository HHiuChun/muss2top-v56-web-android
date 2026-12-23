import { isFrame, nativeText } from './wire';

export type WarKind = 'bsv' | 'tm';
export type EventTime = { index: number; time: number };
export type WarTime = { kind: WarKind; time: number; map: number; state: number };
export type WarRanks = { kind: WarKind; open: boolean; blue: number; red: number; rows: { name: string; kills: number; team: number }[] };
/** CGMEventTime.h, CBInterface.h and native BEventThanMa.h. */
export function parseEventTimes(p: DataView): EventTime[] | null {
  if (p.byteLength < 12 || !isFrame(p, p.byteLength, 0xf3, 0xe8)) return null;
  const count = p.getInt32(8, true);
  if (count < 0 || count > 128 || p.byteLength !== 12 + 8 * count) return null;
  const rows: EventTime[] = [];
  for (let at = 12; at < p.byteLength; at += 8) {
    const index = p.getInt32(at, true), time = p.getInt32(at + 4, true);
    if (index < 0 || index > 127 || time < -1 || time > 2678400 || rows.some(r => r.index === index)) return null;
    rows.push({ index, time });
  }
  return rows;
}
export function parseWarTime(p: DataView): WarTime | null {
  if (p.byteLength !== 16 || (!isFrame(p, 16, 0xfc, 0x62) && !isFrame(p, 16, 0xfc, 0x65))) return null;
  const time = p.getInt32(4, true), map = p.getInt32(8, true), state = p.getInt32(12, true);
  if (time < 0 || time > 86400 || map < 0 || map > 255 || state < 0 || state > 4) return null;
  return { kind: p.getUint8(3) === 0x65 ? 'tm' : 'bsv', time, map, state };
}
export function parseWarRanks(p: DataView): WarRanks | null {
  if (p.byteLength < 16 || (!isFrame(p, p.byteLength, 0xfc, 0x63) && !isFrame(p, p.byteLength, 0xfc, 0x66))) return null;
  const tm = p.getUint8(4) === 0x66, count = p.getInt32(8, true), size = tm ? 20 : 16, start = tm ? 24 : 16;
  if (count < 0 || count > 10 || p.byteLength !== start + size * count) return null;
  const open = p.getUint8(tm ? 20 : 12), blue = tm ? p.getInt32(12, true) : 0, red = tm ? p.getInt32(16, true) : 0;
  if (open > 1 || blue < 0 || red < 0) return null;
  const rows: WarRanks['rows'] = [];
  for (let at = start; at < p.byteLength; at += size) {
    const name = nativeText(p, at, 11), kills = p.getInt32(at + 12, true), team = tm ? p.getInt32(at + 16, true) : 0;
    if (!name || kills < 0 || team < 0 || team > 2 || rows.some(r => r.name === name)) return null;
    rows.push({ name, kills, team });
  }
  return { kind: tm ? 'tm' : 'bsv', open: !!open, blue, red, rows };
}

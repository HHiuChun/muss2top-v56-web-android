import { isFrame } from './wire';
import { shortRequest } from './extras_wire';

export type AlchemyReply = { type: 0; result: number; maxExcellent: number; luck: boolean; skill: boolean; option: boolean; rate: number; money: number }
  | { type: 1; result: number };
export function alchemyRequest(type: number, main: number, sub: number): DataView {
  if ((type !== 0 && type !== 1) || ![main, sub].every(i => Number.isInteger(i) && i >= 12 && i < 236) || main === sub) throw new Error('Invalid alchemy request');
  return shortRequest(0xff, 0xf5, new Uint8Array([type, main, sub]));
}
/** Alchemist.cpp sends FF:F5; unused native bytes are deliberately not interpreted. */
export function parseAlchemy(p: DataView): AlchemyReply | null {
  if (!isFrame(p, 16, 0xff, 0xf5)) return null;
  const type = p.getUint8(4), result = p.getUint8(5);
  if (type === 1) return result <= 1 ? { type: 1, result } : null;
  if (type !== 0 || result > 11 || p.getUint8(6) > 6 || [8, 9, 10].some(at => p.getUint8(at) > 1) || p.getUint8(11) > 100 || p.getInt32(12, true) < 0) return null;
  return { type: 0, result, maxExcellent: p.getUint8(6), luck: !!p.getUint8(8), skill: !!p.getUint8(9), option: !!p.getUint8(10), rate: p.getUint8(11), money: p.getInt32(12, true) };
}

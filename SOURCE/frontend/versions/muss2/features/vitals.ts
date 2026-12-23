import { isFrame } from './wire';
export type Vitals = { currentHP: number; maxHP: number; currentMP: number; maxMP: number;
  currentAG: number; maxAG: number; currentSD: number; maxSD: number };
const fields = ['currentHP', 'maxHP', 'currentMP', 'maxMP', 'currentAG', 'maxAG', 'currentSD', 'maxSD'] as const;
export function parseVitals(p: DataView, character: boolean): Vitals | null {
  if (!isFrame(p, character ? 112 : 72, 0xf3, character ? 0xe0 : 0xe1) || p.getUint8(0) !== 0xc1) return null;
  const result = {} as Vitals, at = character ? 60 : 4;
  fields.forEach((key, i) => result[key] = p.getUint32(at + i * 4, true));
  if (fields.some(key => result[key] > 0x7fffffff)) return null;
  return result;
}

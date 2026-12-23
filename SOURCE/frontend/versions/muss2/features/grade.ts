import { customPayloadRequest } from './extras_wire';
import type { InventoryChoice } from './extras';

export type GradeRecipe = { id: number; source: number; target: number; rate: number; zen: number; wc: number; level: number; excellent: number; subLevel: number; subExcellent: number; subGrade: number; guard: number; guardCount: number; material: number; materialCount: number };
export type GradeCatalog = { grades: Map<number, number>; recipes: GradeRecipe[] };
export function parseGradeCatalog(text: string): GradeCatalog {
  if (text.length > 1048576) throw new Error('Grade catalog too large');
  const tokens = text.replace(/\/\/[^\r\n]*/g, '').trim().split(/\s+/), grades = new Map<number, number>(), recipes: GradeRecipe[] = [];
  let at = 0;
  const number = (max = 2147483647, min = 0) => { const t = tokens[at++], n = Number(t); if (!/^-?\d+$/.test(t ?? '') || !Number.isInteger(n) || n < min || n > max) throw new Error('Invalid grade catalog'); return n; };
  while (at < tokens.length) {
    const section = number(1);
    while (tokens[at] !== 'end') {
      if (at >= tokens.length) throw new Error('Truncated grade catalog');
      if (!section) { const index = number(8191), grade = number(255); if (!grades.has(index)) grades.set(index, grade); }
      else {
        const id = number(32767), source = number(8191), target = number(8191), rate = number(100), zen = number(), wc = number();
        const level = number(15), excellent = number(6), subLevel = number(15), subExcellent = number(6), subGrade = number(255);
        const guard = number(8191, -1), guardCount = number(255), material = number(8191, -1), materialCount = number(255);
        if (recipes.length >= 2048 || recipes.some(r => r.id === id)) throw new Error('Duplicate grade recipe');
        recipes.push({ id, source, target, rate, zen, wc, level, excellent, subLevel, subExcellent, subGrade, guard, guardCount, material, materialCount });
      }
    }
    at++;
  }
  return { grades, recipes };
}
/** BimNewUIStar.cpp chooses the first matching main recipe and two same-group sacrifices. */
export function gradeRecipe(catalog: GradeCatalog, items: InventoryChoice[]): GradeRecipe | null {
  if (items.length !== 3 || new Set(items.map(i => i.slot)).size !== 3 || items.some(i => i.slot < 12 || i.slot >= 236)) return null;
  const [main, ...subs] = items;
  const recipe = catalog.recipes.find(r => r.source === main.type && main.level >= r.level && (main.excellent ?? 0) >= r.excellent);
  if (!recipe || subs.some(i => Math.floor(i.type / 512) !== Math.floor(main.type / 512) || i.level < recipe.subLevel || (i.excellent ?? 0) < recipe.subExcellent || (catalog.grades.get(i.type) ?? 0) < recipe.subGrade)) return null;
  return recipe;
}
export function gradeRequest(catalog: GradeCatalog, items: InventoryChoice[], guard: boolean): DataView | null {
  const recipe = gradeRecipe(catalog, items); if (!recipe) return null;
  const body = new DataView(new ArrayBuffer(10)); body.setInt16(0, recipe.id, true);
  items.forEach((i, n) => body.setInt16(2 + n * 2, i.slot, true)); body.setUint8(8, guard ? 1 : 0);
  return customPayloadRequest(11, 0, new Uint8Array(body.buffer));
}

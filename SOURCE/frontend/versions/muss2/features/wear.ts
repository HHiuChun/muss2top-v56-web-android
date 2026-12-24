import type { Item } from '@/ecs/world';
import { InventoryConstants } from '@/core/inventoryConstants';
import { calcMaxDurability, itemDef } from '@/controllers/item_rules';

// NewUIItemEnduranceInfo.cpp, in native equipment-slot order. Both rings share one icon.
const sprites = ['weapon','shield','cap','upper','lower','gloves','boots','wing',null,'necklace','ring','ring'];
type Wear = { slot: number; item: Item; current: number; max: number; color: string };
export function wearColor(current: number, max: number) {
  if (max <= 0 || current < 0 || current * 2 > max) return null;
  if (current === 0) return '#ff0000';
  if (current * 5 <= max) return '#ff3300';
  return current * 10 <= max * 3 ? '#ff8000' : '#ffff00';
}

export function wearWarnings(items: readonly (Item | null)[]) {
  const result: { sprite: string; parts: Wear[] }[] = [];
  for (const [slot, sprite] of sprites.entries()) {
    const item = items[slot];
    if (!sprite || !item || item.durability == null) continue;
    const level = item.lvl ?? 0;
    // NewUIItemMng.cpp: an active period item has bit 1 set and bit 2 clear.
    if (((item.raw?.[5] ?? 0) & 6) === 2) continue;
    if (item.group === 4 && ((slot === 0 && item.num === 15) || (slot === 1 && item.num === 7))) continue;
    if (slot >= 10 && (level === 2 || (item.group === 13 && item.num === 20 && level === 1))) continue;
    const def = itemDef(item.group, item.num);
    if (!def) continue;
    const max = calcMaxDurability(def, level, !!item.isExcellent, !!item.isAncient);
    const color = wearColor(item.durability, max);
    if (!color) continue;
    const part = { slot, item, current: item.durability, max, color };
    const last = result[result.length - 1];
    if (slot === 11 && last?.sprite === 'ring') last.parts.push(part);
    else result.push({ sprite, parts: [part] });
  }
  return result;
}

// CharacterManager.cpp GetEquipedBowType(). The reserve is the number of bundles.
export function ammunition(items: readonly (Item | null)[]) {
  const [right, left] = items;
  const bow = left?.group === 4 && left.num !== 7;
  if (!bow && !(right?.group === 4 && right.num >= 8 && right.num !== 15)) return null;
  const hand = bow ? right : left;
  const isAmmo = (i?: Item | null) => i?.group === 4 && i.num === (bow ? 15 : 7);
  const reserve = items.slice(12, InventoryConstants.FirstStoreItemSlotIndex).filter(isAmmo).length;
  if (!isAmmo(hand) && !reserve) return null;
  return { bow, count: isAmmo(hand) ? hand?.durability ?? 0 : 0, reserve };
}

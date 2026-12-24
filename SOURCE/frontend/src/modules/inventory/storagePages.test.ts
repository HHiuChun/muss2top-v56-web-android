import { afterEach, expect, it } from 'vitest';
import { storagePages as pages } from './storagePages';
import { StorageKind as Kind } from './storageKind';
import { countHotkeyItems, findHotkeyItem, UNBOUND_HOTKEY } from './itemHotkeys';
import type { Item } from '@/ecs/world';

afterEach(() => pages.reset());

it.each([0,1,2,3,4])('keeps %i bag extensions disjoint from equipment and personal shop', count => {
  pages.setBag(count);
  pages.selectBag(count);
  const grids = pages.destinations(Kind.Inventory);
  expect(grids).toHaveLength(1 + count);
  expect(grids[0].first).toBe(count ? 76 + (count - 1) * 32 : 12);
  const slots = grids.flatMap(g => Array.from({ length: g.rows * 8 }, (_, i) => i + g.first));
  expect(new Set(slots).size).toBe(64 + 32 * count);
  expect(Math.max(...slots)).toBe(pages.bagEnd - 1);
  expect(Math.max(...slots)).toBeLessThan(204);
  pages.selectBag(count + 1);
  expect(pages.inventoryPage).toBe(count);
});

it('bounds the second vault and always returns a new character to the first bag page', () => {
  pages.toggleVault(); expect(pages.vaultPage).toBe(0);
  pages.setVault(true); pages.toggleVault();
  expect(pages.destinations(Kind.Vault)).toEqual([{ first: 120, rows: 15 }, { first: 0, rows: 15 }]);
  expect(pages.vaultEnd).toBe(240);
  pages.setBag(4); pages.selectBag(4); pages.setBag(1);
  expect(pages.inventoryPage).toBe(0); expect(pages.vaultPage).toBe(1);
  pages.reset(); expect(pages.vaultEnd).toBe(120); expect(pages.bagEnd).toBe(76);
});

it('uses potions in the last unlocked extension but never personal shop stock', () => {
  const items = new Array<Item | null>(236).fill(null);
  for (const index of [12, 203, 204]) items[index] = { group: 14, num: 3, durability: 8 } as Item;
  expect(countHotkeyItems(items, 0, UNBOUND_HOTKEY)).toBe(8);
  pages.setBag(4);
  expect(findHotkeyItem(items, 0, UNBOUND_HOTKEY)).toBe(203);
  expect(countHotkeyItems(items, 0, UNBOUND_HOTKEY)).toBe(16);
});

it('never packs a two-row result across an extension boundary', () => {
  pages.setBag(1);
  const occupied = [{slot:12, width:8, height:7}, {slot:84, width:8, height:3}];
  expect(pages.bagSpace(occupied, 2, 2)).toBe(-1);
  expect(pages.bagSpace(occupied, 1, 1)).toBe(68);
  pages.setBag(2); expect(pages.bagSpace(occupied, 2, 2)).toBe(108);
  pages.selectBag(1); expect(pages.bagSpace(occupied, 1, 1)).toBe(76);
});

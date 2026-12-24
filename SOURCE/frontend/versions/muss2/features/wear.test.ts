import { describe, expect, it, vi } from 'vitest';
import type { Item } from '@/ecs/world';
import { InventoryConstants } from '@/core/inventoryConstants';
import { ammunition, wearColor, wearWarnings } from './wear';

vi.mock('@/controllers/item_rules', () => ({
  itemDef: (group: number) => group === 99 ? null : {},
  calcMaxDurability: () => 100,
}));
const item = (group: number, num: number, durability = 20): Item => ({ group, num, durability });
const bag = () => Array<Item | null>(InventoryConstants.FirstStoreItemSlotIndex + 1).fill(null);

describe('MUSS2 desktop equipment indicators', () => {
  it('uses the non-rounded cutoffs from NewUIItemEnduranceInfo', () => {
    expect([51,50,31,30,21,20,1,0].map(d => wearColor(d,100))).toEqual([
      null,'#ffff00','#ffff00','#ff8000','#ff8000','#ff3300','#ff3300','#ff0000'
    ]);
    expect(wearColor(10, 19)).toBeNull();
    expect(wearColor(0,0)).toBeNull();
  });
  it('uses one ring sprite with independent warnings for each half', () => {
    const a = bag();
    a[10] = item(13, 8, 42);
    a[11] = item(13, 9, 0);
    expect(wearWarnings(a).map(icon => icon.parts.map(p => p.color))).toEqual([['#ffff00','#ff0000']]);
    a[10].durability = 99;
    expect(wearWarnings(a)[0].parts[0].slot).toBe(11);
    a[11].lvl = 2;
    expect(wearWarnings(a)).toEqual([]);
  });
  it('keeps active timed items, ammunition, helpers and missing definitions out of the warning stack', () => {
    const a = bag();
    a[0] = item(4,15);
    a[1] = item(4,7);
    a[2] = { ...item(7,1), raw:[0,0,10,0,0,0x72] };
    a[3] = item(99,1);
    a[8] = item(13,1);
    expect(wearWarnings(a)).toEqual([]);
    a[2].raw = [0,0,10,0,0,0x76];
    expect(wearWarnings(a).map(i => i.sprite)).toEqual(['cap']);
  });
  it('counts arrow bundles in the bag, excluding items on sale', () => {
    const a = bag();
    a[0] = item(4,15,99);
    a[1] = item(4,0);
    a[12] = item(4,15);
    a[InventoryConstants.FirstStoreItemSlotIndex] = item(4,15);
    expect(ammunition(a)).toEqual({bow:true,count:99,reserve:1});
    a[0] = null;
    expect(ammunition(a)).toEqual({bow:true,count:0,reserve:1});
  });
  it('only counts bolts with a crossbow', () => {
    const a = bag();
    a[0] = item(4,8);
    a[1] = item(4,7,15);
    a[12] = item(4,15);
    expect(ammunition(a)).toEqual({bow:false,count:15,reserve:0});
    a[0] = null;
    expect(ammunition(a)).toBeNull();
  });
});

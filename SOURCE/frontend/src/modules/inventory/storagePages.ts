import { findFreeSlot, type Footprint } from './inventoryFit';
import { makeAutoObservable } from 'mobx';
import { InventoryConstants as C } from '@/core/inventoryConstants';
import { StorageKind, gridFirstIndex, storageRows } from './itemStorage';

/** A page is a separate placement rectangle. A tall item cannot straddle two pages. */
export class StoragePages {
  extensions = 0;
  canExpand = false;
  offer: (() => void) | null = null;
  vaultExtended = false;
  inventoryPage = 0;
  vaultPage = 0;

  constructor() { makeAutoObservable(this); }

  get expansionKey() { return this.extensions > 0 || this.canExpand; }

  reset() {
    this.canExpand = false;
    this.setBag(0);
    this.setVault(false);
  }

  setBag(count: number) {
    this.extensions = Number.isInteger(count) && count >= 0 && count <= C.MaximumNumberOfExtensions ? count : 0;
    this.inventoryPage = 0;
  }

  setVault(extended: boolean) {
    this.vaultExtended = extended;
    this.vaultPage = 0;
  }

  selectBag(page: number) {
    if (Number.isInteger(page) && page >= 0 && page <= this.extensions) this.inventoryPage = page;
  }

  toggleVault() { this.vaultPage = this.vaultExtended && !this.vaultPage ? 1 : 0; }

  get bagEnd() { return C.FirstExtensionItemSlotIndex + this.extensions * C.RowsOfOneExtension * C.RowSize; }
  get vaultEnd() { return C.WarehouseSize * (this.vaultExtended ? 2 : 1); }

  page(storage: StorageKind) {
    if (storage === StorageKind.Inventory) return this.inventoryPage;
    if (storage === StorageKind.Vault) return this.vaultPage;
    return 0;
  }

  grid(storage: StorageKind, page = this.page(storage)) {
    if (storage === StorageKind.Inventory && page > 0 && page <= this.extensions) {
      return { first: C.FirstExtensionItemSlotIndex + (page - 1) * C.RowsOfOneExtension * C.RowSize, rows: C.RowsOfOneExtension };
    }
    if (storage === StorageKind.Vault && page === 1 && this.vaultExtended) {
      return { first: C.WarehouseSize, rows: C.WarehouseRows };
    }
    return { first: gridFirstIndex(storage), rows: storageRows(storage) };
  }

  bagSpace(occupied: readonly Footprint[], width: number, height: number) {
    for (const grid of this.destinations(StorageKind.Inventory)) {
      const slot = findFreeSlot(occupied, grid.rows, width, height, grid.first);
      if (slot !== -1) return slot;
    }
    return -1;
  }

  /** A quick transfer prefers the visible page, then searches each other unlocked page independently. */
  destinations(storage: StorageKind) {
    const active = this.page(storage);
    const last = storage === StorageKind.Inventory ? this.extensions : Number(storage === StorageKind.Vault && this.vaultExtended);
    const grids = [this.grid(storage)];
    for (let page = 0; page <= last; page++) {
      const grid = this.grid(storage, page);
      if (page !== active) grids.push(grid);
    }
    return grids;
  }
}

export const storagePages = new StoragePages();

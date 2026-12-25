import type { MapLayer } from '@/controllers/maps';
import { FULL_TILES } from '../../shared/maps/recipes';
import type { ENUM_WORLD } from '@/core/types';

/** Current GetMain CustomMapList.txt and MapManager.cpp's world+1 loader. */
export const nativeMaps: readonly MapLayer[] = [
 { name: 'muss2Arena', worlds: [86 as ENUM_WORLD], assetWorld: 87, tiles: FULL_TILES, outdoor: true },
 { name: 'muss2Castle', worlds: [88 as ENUM_WORLD], assetWorld: 89, tiles: FULL_TILES, outdoor: true },
 { name: 'muss2GuildBoss', worlds: [89 as ENUM_WORLD], assetWorld: 90, tiles: FULL_TILES, outdoor: true },
];
// Centre clearings verified against the V56 256 x 256 attributes.
// For local previews only. Online positions always come from the server.
export const previewSpawns: Readonly<Record<number, { x: number; y: number }>> = {
  86: { x: 229, y: 225 },
  88: { x: 166, y: 100 },
  89: { x: 22, y: 101 },
};

export const nativeMapNames: Readonly<Record<number,string>> = {86:'Loạn Đấu',88:'Công Thành Chiến',89:'Boss Guild'};

import { ENUM_WORLD } from '../../core/types';
import { gameVersion } from '../../version';
import { maps } from '../maps';

/**
 * Tile textures by slot for a world - `MapLayer.tiles`, declared on each
 * entry in `versions/shared/maps/<name>/index.ts`. Kept under its old name for the
 * terrain loaders; the facade's `maps.tiles(world)` is the same reader.
 */
export function getTilesList(map: ENUM_WORLD): string[] {
  return [...(gameVersion?.data?.terrainTiles?.[map] ?? maps.tiles(map))];
}

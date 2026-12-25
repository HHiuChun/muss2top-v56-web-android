import type { ENUM_WORLD } from '@/core/types';
import { consumeTerrainFile, terrainFilesFor } from '@/controllers/assets/prefetchWorld';
import { registerWorldMinimap, type WorldMinimap } from '@/controllers/terrain/minimap';
import { parseTerrainAttribute } from '@/controllers/terrain/parseTerrainAttribute';
import { parseTerrainHeight } from '@/controllers/terrain/parseTerrainHeight';
import { parseTerrainMapping } from '@/controllers/terrain/parseTerrainMapping';
import { TERRAIN_SIZE, TW_NOGROUND, TW_NOMOVE, TW_SAFEZONE, TW_WATER } from '@/controllers/terrain/consts';
import { nativeMaps } from './maps';

type Layers = Awaited<ReturnType<typeof parseTerrainMapping>>;
type Color = readonly [number, number, number];
const STEP = 4;
export const MAP_PIXELS = TERRAIN_SIZE * STEP;
const water: Color = [44, 96, 115];
const sanctuary: Color = [100, 163, 144];
const rock: Color = [151, 131, 103];

// FULL_TILES order. Muted V56 grass, paving and masonry, lifted for the dark HUD.
const palettes: Readonly<Record<number, readonly Color[]>> = {
  86: [
    [125,120,66], [190,200,207], [73,153,177], [173,194,207], [127,171,176], water, [143,119,83],
    [113,111,80], [174,152,112], [157,147,114], [210,179,136], [79,110,91], [86,115,89], [133,129,98],
  ],
  88: [
    [114,90,62], [133,122,96], [133,103,69], [151,125,89], [152,144,128], water, [139,96,56],
    [150,139,117], [162,151,129], [132,127,112], [138,132,116], [162,124,88], [137,61,51], [145,68,53],
  ],
  89: [
    [85,109,63], [81,97,65], [132,100,73], [138,132,121], [134,77,51], water, [149,106,78],
    [99,104,115], [121,111,101], [116,109,96], [108,99,91], [103,122,98], [155,137,95], [99,88,70],
  ],
};

function grain(x: number, y: number) {
  const seed = Math.imul(x, 13933) + Math.imul(y, 51239);
  return ((Math.imul(seed ^ (seed >>> 6), 1973) >>> 8) & 31) - 16;
}

// NewUIMiniMap.cpp: Tx = PositionY, Ty = PositionX. Leave rotation to the HUD.
// Do not crop or mirror disjoint islands. Both displays and all markers use the
// same 256 by 256 texture space, even when only a small arena is playable.
export function paintTerrainMap(map: number, flags: Uint16Array, layers: Layers, heights: Float32Array) {
  const colors = palettes[map];
  const size = TERRAIN_SIZE;
  const pixels = new Uint8ClampedArray(MAP_PIXELS * MAP_PIXELS * 4);
  const inside = (i: number) => (flags[i] & (TW_NOGROUND | TW_NOMOVE)) === 0;
  // All three native grids have three trailing all-zero rows and columns.
  // They pad the terrain file and mustn't create a road around the arena.
  const end = size - 3;
  for (let y = 0; y < end; y++) for (let x = 0; x < end; x++) {
    const i = y * size + x;
    const tile = flags[i];
    if (tile & TW_NOGROUND) continue;
    const open = inside(i);
    const low = colors[layers.layer1[i]] ?? rock;
    const high = colors[layers.layer2[i]] ?? low;
    const mix = layers.alpha[i] / 255;
    const special = tile & TW_WATER ? water : tile & TW_SAFEZONE ? sanctuary : undefined;
    const r = special ? special[0] : low[0] + (high[0] - low[0]) * mix;
    const g = special ? special[1] : low[1] + (high[1] - low[1]) * mix;
    const b = special ? special[2] : low[2] + (high[2] - low[2]) * mix;
    const north = x > 0 ? i - 1 : i;
    const south = x < end - 1 ? i + 1 : i;
    const west = y > 0 ? i - size : i;
    const east = y < end - 1 ? i + size : i;
    const slope = heights[north] + heights[west] - heights[south] - heights[east];
    const relief = Math.max(-28, Math.min(26, slope * 72)) + grain(x, y) * .45;
    const gain = open ? 1 : .29;
    for (let v = 0; v < STEP; v++) for (let u = 0; u < STEP; u++) {
      const px = y * STEP + u, py = x * STEP + v;
      const p = (py * MAP_PIXELS + px) * 4;
      // A lit rim on the accessible side, a narrow shadow on the other.
      const rim = (v === 0 && inside(north) !== open) || (u === 0 && inside(west) !== open)
        || (v === STEP - 1 && inside(south) !== open) || (u === STEP - 1 && inside(east) !== open);
      const shade = relief + grain(px, py) * .8 + (rim ? open ? 50 : -45 : 0);
      pixels[p] = (r + shade) * gain;
      pixels[p + 1] = (g + shade * .91) * gain;
      pixels[p + 2] = (b + shade * .77) * gain;
      pixels[p + 3] = open ? 255 : 225;
    }
  }
  return pixels;
}

async function drawMinimap(map: ENUM_WORLD): Promise<WorldMinimap> {
  const [att, height, mapping] = terrainFilesFor(map);
  const [flags, heights, layers] = await Promise.all([
    consumeTerrainFile(att).then(bytes => parseTerrainAttribute(bytes, map)),
    consumeTerrainFile(height).then(parseTerrainHeight),
    consumeTerrainFile(mapping).then(parseTerrainMapping),
  ]);
  const page = document.createElement('canvas');
  page.width = page.height = MAP_PIXELS;
  const ctx = page.getContext('2d');
  if (!ctx) throw new Error('Cannot draw terrain map');
  const image = ctx.createImageData(MAP_PIXELS, MAP_PIXELS);
  image.data.set(paintTerrainMap(map, flags, layers, heights));
  ctx.putImageData(image, 0, 0);
  return { image: { url: page.toDataURL('image/png'), width: MAP_PIXELS, height: MAP_PIXELS }, markers: [] };
}

export function installDesktopMinimaps() {
  for (const layer of nativeMaps) for (const map of layer.worlds) {
    if (palettes[map]) registerWorldMinimap(map, () => drawMinimap(map));
  }
}

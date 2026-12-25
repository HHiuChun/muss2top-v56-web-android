import { describe, expect, it } from 'vitest';
import { readFileSync } from 'node:fs';
import { parseTerrainAttribute } from '@/controllers/terrain/parseTerrainAttribute';
import { parseTerrainMapping } from '@/controllers/terrain/parseTerrainMapping';
import { parseTerrainHeight } from '@/controllers/terrain/parseTerrainHeight';
import { TW_NOGROUND, TW_NOMOVE, TW_SAFEZONE } from '@/controllers/terrain/consts';
import { nativeMaps, previewSpawns } from './maps';
import { paintTerrainMap, MAP_PIXELS } from './minimaps';
import { CharacterClassNumber as Class } from '@/core/types';
import { lineupScale } from './login';

describe('V56 character scene', () => {
  it('uses selection scale only for the PC line-up', () => {
    for (const cls of [Class.DarkWizard, Class.DarkKnight, Class.FairyElf, Class.MagicGladiator, Class.DarkLord, Class.Summoner]) {
      expect(lineupScale(cls)).toBe(1.2);
    }
    expect(lineupScale(Class.RageFighter)).toBe(1.35);
  });
});

describe('map art for V56 desktop', () => {
  it.each(nativeMaps)('maps the whole $name grid with U along Y and V along X', async layer => {
    const map = layer.worlds[0];
    const world = map + 1;
    const read = (file: string) => new Uint8Array(readFileSync('public/game-assets-muss2/World' + world + '/' + file));
    const flags = await parseTerrainAttribute(read('encterrain' + world + '.att'), map);
    const layers = await parseTerrainMapping(read('encterrain' + world + '.map'));
    const heights = await parseTerrainHeight(read('terrainheight.ozb'));
    const preview = previewSpawns[map];
    expect(flags[preview.y * 256 + preview.x] & (TW_NOGROUND | TW_NOMOVE)).toBe(0);
    const pixels = paintTerrainMap(map, flags, layers, heights);
    expect(pixels.length).toBe(MAP_PIXELS * MAP_PIXELS * 4);
    let mismatches = 0, ground = 0, safe = 0;
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) {
      const attr = flags[y * 256 + x];
      const center = ((x * 4 + 2) * MAP_PIXELS + y * 4 + 2) * 4;
      const alpha = pixels[center + 3];
      if (x >= 253 || y >= 253 || (attr & TW_NOGROUND)) {
        if (alpha > 0) mismatches++;
      } else if (attr & TW_NOMOVE) {
        if (alpha === 0 || alpha === 255) mismatches++;
      } else {
        ground++;
        if (alpha !== 255) mismatches++;
        if (attr & TW_SAFEZONE) safe++;
      }
    }
    expect(mismatches).toBe(0);
    expect(ground).toBeGreaterThan(2700);
    if (Number(map) !== 89) expect(safe).toBeGreaterThan(0);
  });
});

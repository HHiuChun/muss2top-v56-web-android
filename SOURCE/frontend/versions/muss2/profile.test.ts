import { describe, expect, it } from 'vitest';
import { gameVersion } from './index';

describe('MUSS2 supplied client profile', () => {
  it('uses the configured Windows client version and padded serial', () => {
    expect(gameVersion.id).toBe('muss2');
    expect(gameVersion.label).toBe('Muss2.top');
    expect(gameVersion.useLabelAsPageTitle).toBe(true);
    expect(gameVersion.listTag).toBe('MUSS2');
    expect([...gameVersion.clientVersionBytes]).toEqual([...new TextEncoder().encode('40001')]);
    expect(gameVersion.serialBytes.length).toBe(16);
    expect(new TextDecoder().decode(new Uint8Array(gameVersion.serialBytes)).replace(/\0+$/, '')).toBe('MuKiUCT6');
    expect(gameVersion.features.summoner).toBe(false);
    expect(gameVersion.features.rageFighter).toBe(false);
  });
});

it('uses the current V56 loading poster and character hall only on their own screens', () => {
  expect(gameVersion.data.sceneArt).toEqual({
    loading: '/muss2/loading.png',
    hall: '/muss2/hall.png',
    characterMap: 74,
  });
});

import { describe, expect, it } from 'vitest';
import { VERSION_REGISTRY, DEFAULT_VERSION_ID } from './registry';
import { gameVersion as season6 } from './season6';

/**
 * Two guards: the registry stays consistent with the version bodies, and
 * Season 6 keeps every wire-visible value it had before 0.97d was added.
 */
describe('version registry', () => {
  it('carries MUSS2, the season6 default and 0.97d', () => {
    expect(DEFAULT_VERSION_ID).toBe('season6');
    expect(VERSION_REGISTRY.map(v => v.id)).toEqual(['muss2', 'season6', 'v097d']);
  });

  it('keeps entry metadata in step with each version body', async () => {
    for (const entry of VERSION_REGISTRY) {
      const { gameVersion: body } = await entry.load();
      expect(entry.label).toBe(body.label);
      expect(entry.listTag).toBe(body.listTag);
      expect(entry.id).toBe(body.id);
    }
  });

  it('gives every version a distinct list tag', () => {
    const tags = VERSION_REGISTRY.map(v => v.listTag.toLowerCase());
    expect(new Set(tags).size).toBe(tags.length);
  });
});

describe('season6 is untouched', () => {
  it('keeps its login bytes', () => {
    expect(String.fromCharCode(...season6.clientVersionBytes)).toBe('10404');
    expect(String.fromCharCode(...season6.serialBytes)).toBe('k1Pk2jcET48mxL3b');
  });

  it('keeps the Season 6 Xor keys', () => {
    expect([...season6.protocol.encryption.xor32Key.slice(0, 4)]).toEqual([0xab, 0x11, 0xcd, 0xfe]);
    expect([...season6.protocol.encryption.xor3Key]).toEqual([0xfc, 0xcf, 0xab]);
  });

  it('still prefers the classic layout over every variant', () => {
    const rank = season6.protocol.variantRank;
    expect(rank('AddCharactersToScope')).toBeLessThan(rank('AddCharactersToScope095'));
    expect(rank('AddCharactersToScope')).toBeLessThan(rank('AddCharactersToScope075'));
    expect(rank('AddCharactersToScope')).toBeLessThan(rank('AddCharacterToScopeExtended'));
    expect(rank('CharacterInformation')).toBeLessThan(rank('CharacterInformation097'));
  });
});

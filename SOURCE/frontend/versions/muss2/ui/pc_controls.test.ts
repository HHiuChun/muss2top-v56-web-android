import { describe, it, expect } from 'vitest';
import { desktopAction, heldCast, guideSections, lowEffects, poolDisplay } from './pc_controls';
import { GameOptions, setSessionOptions, setGameOption } from '@/controllers/settings';
import { LocalStorage } from '@/core/localStorage';
import { vi } from 'vitest';

describe('V56 desktop controls', () => {
  it('maps the native shortcuts and respects inventory, remaps and the credits chord', () => {
    const keys = ['F1','F9','F10','F11','End','KeyX','KeyH','F8'];
    expect(keys.map(code => desktopAction(code,false,false))).toEqual(
      ['guide','reduce','camera','restore','hold','cash','events','rank']);
    for (const key of keys) expect(desktopAction(key,true,false)).toBeNull();
    for (const key of ['KeyH','F8','F9','End']) expect(desktopAction(key,false,true)).toBeNull();
    expect(desktopAction('F10',false,true)).toBe('camera');
    expect(desktopAction('Control+F8',false,false)).toBeNull();
    expect(desktopAction('F12',false,false)).toBeNull();
  });
  it('shows truncated native HP and SD percentages without changing the pools', () => {
    expect([NaN, -1, 0, .015, .788, 1, 1.4].map(poolDisplay)).toEqual([0,0,0,1,78,100,100]);
  });
  it('opens the native eight topics with readable text and no old contact details', () => {
    expect(guideSections).toHaveLength(8);
    expect(guideSections[0].lines.join(' ')).toContain('117,141');
    expect(guideSections[5].label).toContain('Công Thành');
    for (const section of guideSections) {
      expect(section.lines.length).toBeGreaterThan(0);
      expect(section.lines.join(' ')).not.toMatch(/\uFFFD|[0-9]{9,}|https?:|undefined/);
    }
  });
  it('releases the right button on a blocked frame and never targets a player', () => {
    expect(heldCast(false,false,false,false)).toBe('stop');
    expect(heldCast(true,true,true,true)).toBe('stop');
    expect(heldCast(true,false,true,false)).toBe('idle');
    expect(heldCast(true,false,true,true)).toBe('monster');
    expect(heldCast(true,false,false,false)).toBe('ground');
  });
  it('restores previous effects without persisting the PC changes into mobile options', () => {
    const before = { ...GameOptions };
    const save = vi.spyOn(LocalStorage,'save').mockImplementation(()=>{});
    try {
      setSessionOptions(lowEffects);
      expect(GameOptions.itemEffects).toBe(0);
      expect(GameOptions.ambientParticles).toBe(false);
      expect(save).not.toHaveBeenCalled();
      setGameOption('whisperBeep',!before.whisperBeep);
      const stored = JSON.parse(save.mock.calls[0][1] as string);
      expect(stored.itemEffects).toBe(before.itemEffects);
      expect(stored.ambientParticles).toBe(before.ambientParticles);
      setSessionOptions({});
      expect(GameOptions.itemEffects).toBe(before.itemEffects);
      expect(GameOptions.ambientParticles).toBe(before.ambientParticles);
      expect(GameOptions.whisperBeep).toBe(!before.whisperBeep);
    } finally {
      setSessionOptions({});
      setGameOption('whisperBeep',before.whisperBeep);
      save.mockRestore();
    }
  });
});

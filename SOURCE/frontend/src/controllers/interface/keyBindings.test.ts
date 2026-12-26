import { describe, expect, it, vi } from 'vitest';

const store = vi.hoisted(() => {
  const data = new Map<string, string>();
  const g = globalThis as Record<string, unknown>;
  g.localStorage = { getItem: (k: string) => data.get(k) ?? null, setItem: (k: string, v: string) => void data.set(k, v), removeItem: (k: string) => void data.delete(k) };
  // A profile saved before the window menu took U: every action written out, the session panel on U.
  data.set('mu_keys:Saved', JSON.stringify({ sessionStats: 'KeyU', inventory: 'KeyI' }));
  return data;
});

const { KeyBindings, setKeyProfile, configureDefaultKeys, actionOfKey } = await import('./keyBindings');

// NewUIHotKey.cpp:243-247: U toggles INTERFACE_WINDOW_MENU. The session panel is ours and takes
// F6, a key no handler of the original reads (NewUIHotKey.cpp, ZzzInterface.cpp).
describe('the window menu key', () => {
  it('is U, and the session panel is F6', () => {
    expect(KeyBindings.windowMenu).toBe('KeyU');
    expect(KeyBindings.sessionStats).toBe('F6');
  });

  it('moves a saved session panel off U', () => {
    setKeyProfile('Saved');
    expect(KeyBindings.sessionStats).toBe('F6');
    expect(KeyBindings.windowMenu).toBe('KeyU');
    expect(KeyBindings.inventory).toBe('KeyI');
    setKeyProfile('');
    expect(store.size).toBe(1);
  });
});

describe('version key defaults', () => {
  it('keeps custom assignments on profile changes without overwriting saved keys', () => {
    const before = JSON.stringify({ inventory: 'KeyZ', hideUi: 'KeyH', muHelperConfig: 'End' });
    store.set('mu_keys:Custom', before);
    try {
      configureDefaultKeys({ hideUi: 'Backslash', muHelperConfig: 'KeyZ' });
      expect(actionOfKey('KeyH')).toBeNull();
      expect(actionOfKey('KeyZ')).toBe('muHelperConfig');
      setKeyProfile('Custom');
      expect(KeyBindings.inventory).toBe('KeyZ');
      expect(KeyBindings.muHelperConfig).toBe('End');
      expect(KeyBindings.hideUi).toBe('Backslash');
      expect(store.get('mu_keys:Custom')).toBe(before);
    } finally {
      setKeyProfile('');
      configureDefaultKeys({});
      store.delete('mu_keys:Custom');
    }
    expect(KeyBindings.hideUi).toBe('KeyH');
    expect(KeyBindings.muHelperConfig).toBe('End');
  });
});

it('drops removed actions and keeps the native move key on old character profiles',async()=>{
 const {configureDefaultKeys,setKeyBinding}=await import('./keyBindings');
 store.set('mu_keys:Legacy',JSON.stringify({masterSkills:'KeyM',warpList:'KeyB',inventory:'KeyI'}));
 try {
   configureDefaultKeys({masterSkills:'',warpList:'KeyM'},['masterSkills','warpList']);
   setKeyProfile('Legacy');
   expect(actionOfKey('KeyA')).not.toBe('masterSkills');
   expect(actionOfKey('KeyM')).toBe('warpList');
   expect(KeyBindings.masterSkills).toBe('');
   expect(setKeyBinding('masterSkills','KeyA')).toBe(false);
   expect(setKeyBinding('inventory','KeyM')).toBe(false);
   expect(KeyBindings.inventory).toBe('KeyI');
 }finally{setKeyProfile('');configureDefaultKeys({});store.delete('mu_keys:Legacy');}
});

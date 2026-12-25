import type { LightRecipe } from '@/controllers/lighting/lightSource';
import { configureClassicSkillLight, SKILL_LIGHTS } from '@/controllers/lighting/skills';

// MoveEffect, ZzzEffect.cpp:6872-6880 and BITMAP_ENERGY:956,8952.
// All time-dependent state is private to one live effect, never a shared skill row.
const tickAt = (seconds: number) => Math.floor(Math.max(0, seconds) * 25 + 1e-7);
export const energyStrength = (seconds: number) => Math.max(0, 20 - tickAt(seconds)) * .2;

export function nativeLight(recipe: LightRecipe, random = Math.random): LightRecipe {
  const f = recipe.flicker;
  if (!f || recipe.intensityAt || f.min !== .7 || f.max !== 1 || f.steps !== 4) return recipe;
  let tick = -1, value = 1;
  return { ...recipe, flicker: undefined, intensityAt: seconds => {
    const now = tickAt(seconds);
    if (tick !== now) {
      tick = now;
      value = (7 + Math.floor(random() * 4)) * .1;
    }
    return value;
  }};
}

// ZzzEffectParticle.cpp:1242-1248,5353-5359. One 64px smoke card, ten ticks.
export function stormPuff(age: number, scale: number, velocity: number) {
  return {
    travel: velocity * (1 - .4 ** (age + 1)) / .6,
    width: .64 * (scale + .1 * (age + 1)),
    light: (10 - age) / 8,
  };
}

export function installDesktopLighting() {
  configureClassicSkillLight(nativeLight);
  SKILL_LIGHTS[17] = { ...SKILL_LIGHTS[17], land: {
    color: [.2,.4,1], range: 2, seconds: .8, release: .04, intensityAt: energyStrength,
  }};
  // MODEL_ICE sub0, ZzzEffect.cpp:12319. Negative contribution to the baked floor.
  const ice = SKILL_LIGHTS[7];
  if (ice?.land) SKILL_LIGHTS[7] = { ...ice, land: { ...ice.land, floorGain: 1 } };
}

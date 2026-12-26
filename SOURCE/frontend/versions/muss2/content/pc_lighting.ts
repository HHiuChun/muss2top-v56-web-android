import type { LightRecipe } from '@/controllers/lighting/lightSource';
import { configureClassicSkillLight, SKILL_LIGHTS } from '@/controllers/lighting/skills';

// MoveEffect, ZzzEffect.cpp:6872-6880 and BITMAP_ENERGY:956,8952.
// All time-dependent state is private to one live effect, never a shared skill row.
const tickAt = (seconds: number) => Math.floor(Math.max(0, seconds) * 25 + 1e-7);
export const energyStrength = (seconds: number) => Math.max(0, 20 - tickAt(seconds)) * .2;

export function nativeLight(recipe: LightRecipe, random = Math.random): LightRecipe {
  const f = recipe.flicker;
  if (!f || recipe.intensityAt || recipe.pulse) {
    return recipe.seconds || recipe.attack || recipe.release ? { ...recipe, sampleHz:25 } : recipe;
  }
  // AddTerrainLight applies the final sample at full strength before removal.
  const step = (f.max - f.min) / Math.max(1, f.steps - 1);
  let tick = -1, value = 1;
  return { ...recipe, sampleHz:25, release:0, flicker: undefined, intensityAt: seconds => {
    const now = tickAt(seconds);
    if (tick !== now) {
      tick = now;
      value = f.min + Math.floor(random() * f.steps) * step;
    }
    return value;
  }};
}

// ZzzEffectParticle.cpp:1242-1248,5353-5359. One 64px smoke card, ten ticks.
const travel = Array.from({length:50},(_,i)=>(1 - .4 ** (i+1)) / .6);
export function stormPuff(age:number, scale:number, velocity:number, out={travel:0,width:0,light:0}) {
  out.travel = velocity * travel[age];
  out.width = .64 * (scale + .1 * (age + 1));
  out.light = (10 - age) / 8;
  return out;
}

// ZzzEffectParticle.cpp:1268-1278,5385-5389.
export function poisonPuff(age:number, scale:number, velocity:number, out={travel:0,width:0,light:0}) {
  out.travel = velocity * travel[age];
  out.width = .64 * (scale + .05 * (age+1));
  out.light = (50-age) / 50;
  return out;
}

export const waveReach = (seconds:number) => Math.min(20,tickAt(seconds)) * .6;

export function installDesktopLighting() {
  configureClassicSkillLight(nativeLight);
  SKILL_LIGHTS[17] = { ...SKILL_LIGHTS[17], land: {
    color: [.2,.4,1], range: 2, seconds: .8, release: .04, intensityAt: energyStrength,
  }};
  // MODEL_ICE sub0, ZzzEffect.cpp:12319. Negative contribution to the baked floor.
  const ice = SKILL_LIGHTS[7];
  if (ice?.land) SKILL_LIGHTS[7] = { ...ice, land: { ...ice.land, floorGain: 1 } };
}

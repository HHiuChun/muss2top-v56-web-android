import { it, expect } from 'vitest';
import { nativeData } from '../data';
import { poisonPuff, waveReach, nativeLight, energyStrength, stormPuff } from './pc_lighting';
import { pcSpells, ringWeight, glowWeight, ageTicks, arcSteps } from './pc_fx';

it('uses all fifty poison samples, keeping the first and last frame in the native bounds',()=>{
 const start=poisonPuff(0,.8,.4), end=poisonPuff(49,.8,.4);
 expect(start.width).toBeCloseTo(.64*.85);
 expect(end.width).toBeCloseTo(.64*3.3);
 expect(start.light).toBe(1);
 expect(end.light).toBeCloseTo(.02);
 expect(end.travel).toBeCloseTo(2/3);
 expect(poisonPuff(1,.8,.4).travel-start.travel).toBeCloseTo(.16);
});
it('locks every Power Wave sample to the mesh and caps it at 20 * 60 cm',()=>{
 expect([0,.02,.04,.03999,.4,.8,.99].map(waveReach)).toEqual([0,0,.6,0,6,12,12]);
});
it('holds all classic luminosity palettes at 25 Hz and does not fade twice',()=>{
 const light=nativeLight({color:[1,1,1],range:2,seconds:1.6,release:.2,flicker:{min:.4,max:.7,steps:4}},()=>.99);
 expect(light.release).toBe(0);
 expect(light.intensityAt?.(.019)).toBeCloseTo(.7);
 const timed=nativeLight({color:[1,1,1],range:2,seconds:.4,release:.4});
 expect(timed.sampleHz).toBe(25);
 expect(timed.release).toBe(.4);
});

it('follows the 20 lifetime samples of the native Energy Ball, including the last live tick',()=>{
 for(let i=0;i<=20;i++) expect(energyStrength(i/25)).toBeCloseTo((20-i)*.2);
 expect(energyStrength(2)).toBe(0);
});

it('holds a single move-effect light sample through frames of the same tick',()=>{
 let samples=0;
 const recipe={color:[1,.1,0] as const,range:2,flicker:{min:.7,max:1,steps:4}};
 const light=nativeLight(recipe,()=>[0,.3,.55,.99][samples++]);
 expect([0,.02,.039,.04,.08,.12].map(t=>Number(light.intensityAt?.(t).toFixed(2)))).toEqual([.7,.7,.7,.8,.9,1]);
 expect(samples).toBe(4);
 expect(recipe.flicker.steps).toBe(4);
 const fixed={color:[1,.8,.2] as const,range:4};
 expect(nativeLight(fixed)).toBe(fixed);
});

it('applies sub-3 smoke travel, size and light at native ticks',()=>{
 const a=stormPuff(0,.8,.4), b=stormPuff(1,.8,.4), last=stormPuff(9,1.11,.47);
 expect(a.travel).toBeCloseTo(.4);
 expect(b.travel-a.travel).toBeCloseTo(.16);
 expect(a.width).toBeCloseTo(.64*.9);
 expect(last.width).toBeCloseTo(.64*2.11);
 expect(last.light).toBeCloseTo(.125);
 expect(last.travel).toBeCloseTo(.47*(1-.4**10)/.6);
});

it('keeps the V56 HSL offsets on this profile',()=>{
 expect(nativeData.classicHsl).toEqual([0,.15,.03]);
});
it('times the two native Hellfire meshes independently and scrolls from birth',()=>{
 expect([0,35,40,45].map(t=>ringWeight(t/45))).toEqual([1,1,.5,0]);
 expect([0,5,10,25,35,40].map(t=>glowWeight(t/40))).toEqual([0,.5,1,1,.5,0]);
 expect(pcSpells.jump).toEqual({ticks:15,bones:10});
 expect(pcSpells.light.range).toBe(4);
 expect(pcSpells.light.color).toEqual([1,.8,.2]);
 expect(pcSpells.light.seconds).toBeCloseTo(1.6);
 expect(pcSpells.scroll).toBeCloseTo(-.4);
});
it('uses two 2-tick thunder ribbons with a 50-tail cap and no decorative forks',()=>{
 expect(pcSpells.bolts.map(b=>b.width)).toEqual([.5,.1]);
 expect(pcSpells.bolts.every(b=>b.seconds===.08 && b.forks===0)).toBe(true);
 expect([0,1,5,40].map(arcSteps)).toEqual([1,2,10,50]);
 expect(ageTicks(0)).toBe(0);
 expect(ageTicks(1.6)).toBe(40);
});

import { it, expect } from 'vitest';
import { nativeData } from '../data';
import { nativeLight, energyStrength, stormPuff } from './pc_lighting';
import { pcSpells, ringWeight, glowWeight, ageTicks, arcSteps } from './pc_fx';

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

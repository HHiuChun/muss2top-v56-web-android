import { it, expect } from 'vitest';
import { nativeData } from '../data';
import { pcSpells, ringWeight, glowWeight, ageTicks, arcSteps } from './pc_fx';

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

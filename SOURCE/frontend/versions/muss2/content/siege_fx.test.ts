import {it,expect} from 'vitest';
import { trajectory } from './siege_fx';

it('uses the PC flight recurrence, including the lower horizontal speed limit',()=>{
  const route=trajectory(92,30,95,116,()=>0);
  expect(route[0]).toEqual([92,5,30]);
  expect(route[1][0]).toBeCloseTo(92.087);
  expect(route[1][1]).toBeCloseTo(5.05);
  expect(route[1][2]).toBeCloseTo(32.494);
  expect(route.length).toBeGreaterThan(51);
  expect(route.at(-1)?.[1]).toBe(0);
  expect(route.every(v=>v.every(Number.isFinite))).toBe(true);
});
it('stops at raised terrain and carries the actual landing position',()=>{
  const points=trajectory(94,190,94,90,()=>2);
  expect(points.at(-1)?.[1]).toBe(2);
  expect(points.at(-1)?.[2]).toBeLessThan(190);
  expect(points.length).toBeLessThanOrEqual(301);
});

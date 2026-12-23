import { describe, expect, it } from 'vitest';
import { steering } from './steering';

describe('MUSS2 mobile joystick', () => {
  it('rests inside the Takumi dead zone, including its edge', () => {
    expect(steering(0, 0, 58).forward).toBe(0);
    expect(steering(10, 0, 58).strafe).toBe(0);
    expect(steering(9, 0, 58).x).toBe(9);
  });
  it('maps screen up to forward and clamps a drag past the rim', () => {
    const v = steering(300, -400, 58);
    expect(v.forward).toBeCloseTo(.8); expect(v.strafe).toBeCloseTo(.6);
    expect(Math.hypot(v.x,v.y)).toBeCloseTo(58);
    expect(steering(-120,0,42).strafe).toBe(-1);
  });
  it('keeps the same dead zone on a scaled display and rejects invalid geometry', () => {
    for (const r of [29, 58, 116]) {
      expect(steering(0, r * .16, r).forward).toBe(0);
      expect(steering(0, r * .20, r).forward).toBe(-1);
    }
    expect(steering(NaN, 10, 45).forward).toBe(0);
    expect(steering(12, -20, 0).strafe).toBe(0);
  });
});

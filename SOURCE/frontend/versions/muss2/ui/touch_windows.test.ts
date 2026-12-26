import { describe, expect, it } from 'vitest';
import { windowSpace, tileItems, fitFrame } from './touch_windows';

const edges = {left:0,right:0,top:0,bottom:0};
describe('Muss2 phone window placement', () => {
  it('uses the intersection of the visible keyboard viewport and cutout insets', () => {
    const a = windowSpace(844,390,{left:48,right:32,top:0,bottom:20},{x:0,y:45,w:844,h:211});
    expect(a.x).toBeGreaterThanOrEqual(48);
    expect(a.y).toBeGreaterThanOrEqual(45);
    expect(a.x+a.w).toBeLessThanOrEqual(812);
    expect(a.y+a.h).toBeLessThanOrEqual(256);
  });

  for(const [w,h] of [[320,568],[390,844],[568,320],[844,390],[360,206],[768,1024]]) {
    it('fits an isolated third column, paired inventory and larger stacks at '+w+'x'+h, () => {
      const a=windowSpace(w,h,edges);
      for(const count of [1,2,3,4]) for(const pref of [.7,1,2]) {
        const rects=tileItems(a,count,pref);
        expect(rects).toHaveLength(count);
        for(const [i,r] of rects.entries()) {
          expect(r.x).toBeGreaterThanOrEqual(a.x-.01);
          expect(r.y).toBeGreaterThanOrEqual(a.y-.01);
          expect(r.x+r.w).toBeLessThanOrEqual(a.x+a.w+.01);
          expect(r.y+r.h).toBeLessThanOrEqual(a.y+a.h+.01);
          expect(r.w/r.h).toBeCloseTo(190/429);
          for(const b of rects.slice(0,i)) {
            expect(r.x>=b.x+b.w || b.x>=r.x+r.w || r.y>=b.y+b.h || b.y>=r.y+r.h).toBe(true);
          }
        }
      }
      for(const [width,height] of [[446,474],[230,460],[312,200],[760,500]]) {
        const r=fitFrame(a,width,height,1.6);
        expect(r.w).toBeLessThanOrEqual(a.w+.01);
        expect(r.h).toBeLessThanOrEqual(a.h+.01);
        expect(r.x+r.w/2).toBeCloseTo(a.x+a.w/2);
        expect(r.y+r.h/2).toBeCloseTo(a.y+a.h/2);
      }
    });
  }
});

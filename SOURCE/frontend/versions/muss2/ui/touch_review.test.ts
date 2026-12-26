import { describe, expect, it } from 'vitest';
import { gridMatches, outside, overlaps, stock } from './touch_review';

describe('mobile V56 artwork and hit targets', () => {
  const panel = {x:17,y:24,w:190,h:429};
  it('compares the native grids at one uniform scale with subpixel rounding', () => {
    for (const k of [.65,.75,1,1.5,2]) {
      const view = {...panel,w:190*k,h:429*k};
      for (const grid of Object.values(stock)) {
        const rect={x:view.x+grid.x*k,y:view.y+grid.y*k,w:grid.w*k,h:grid.h*k};
        expect(gridMatches(view,rect,grid)).toBe(true);
        expect(gridMatches(view,{...rect,y:rect.y+3},grid)).toBe(false);
        expect(gridMatches(view,{...rect,w:rect.w*1.03},grid)).toBe(false);
        expect(gridMatches({...view,h:view.h-6},rect,grid)).toBe(false);
      }
    }
  });
  it('keeps the exact column and row counts from the client', () => {
    expect(stock.partner).toEqual({x:16,y:68,w:160,h:80});
    expect(stock.player).toEqual({x:16,y:274,w:160,h:80});
    expect(stock.npc).toEqual({x:15,y:50,w:160,h:300});
    expect(stock.vault).toEqual({x:15,y:36,w:160,h:300});
  });
  it('identifies a warning covering the confirmation and a panel in the cutout', () => {
    const button={x:146,y:186,w:36,h:29};
    expect(overlaps(button,{x:20,y:185,w:179,h:14})).toBe(true);
    expect(overlaps(button,{x:20,y:185,w:126,h:14})).toBe(false);
    expect(outside(panel,{x:20,y:0,w:380,h:650})).toBe(true);
    expect(outside(panel,{x:0,y:0,w:380,h:650})).toBe(false);
  });
});

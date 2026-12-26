import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { TouchMetals, TouchFrame, type Frame } from './touch_art';
import { QuickIcon, type SymbolName } from './quick_icons';

describe('touch HUD decorations', () => {
  const frames: Frame[] = ['dial', 'boss', 'rim', 'blade'];
  const icons: SymbolName[] = [
    'up','down','left','right','settings','move','shop','gift','menu','mail','rank',
    'bag','hero','guild','party','friends','bank','reset','quest','calendar',
    'sword','stop','target','loot','pad','play','plus','heading',
  ];
  const defs = renderToStaticMarkup(createElement(TouchMetals));
  const art = [...frames.map(name => renderToStaticMarkup(createElement(TouchFrame, {name}))),
    ...icons.map(name => renderToStaticMarkup(createElement(QuickIcon, {name})))];

  it('uses tarnished silver across the idle controls, with dark recesses and light edges', () => {
    const swatches = Array.from((defs+art.join('')).matchAll(/(?:fill|stroke|stop-color)="#([0-9a-f]{6})"/gi),
      m => [0,2,4].map(i => parseInt(m[1].slice(i,i+2),16)));
    expect(swatches.length).toBeGreaterThan(20);
    expect(swatches.every(c => Math.max(...c)-Math.min(...c) <= 22)).toBe(true);
    expect(swatches.some(c => Math.max(...c) < 40)).toBe(true);
    expect(swatches.some(c => Math.min(...c) > 220)).toBe(true);
  });

  it('keeps the original buttons as the only touch and accessibility targets', () => {
    for (const svg of [defs,...art]) {
      expect(svg).toContain('aria-hidden="true"');
      expect(svg).toContain('pointer-events="none"');
      expect(svg).not.toMatch(/tabindex|<button|<title|<a /i);
    }
  });

  it('resolves every ornament inside one shared set of metal and jewel definitions', () => {
    const markup = defs + art.join('') + art.join('');
    const ids = Array.from(markup.matchAll(/ id="([^"]+)"/g), m => m[1]);
    expect(new Set(ids).size).toBe(ids.length);
    for (const [,ref] of markup.matchAll(/(?:href="#|url\(#)([^")]+)/g)) expect(ids).toContain(ref);
    for (const svg of art) expect(svg).toMatch(/<(path|use|circle|g) /);
  });
});

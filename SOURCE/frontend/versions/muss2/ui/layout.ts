import type { CalendarChunk } from '../features/boards';

// NoriaHUD V56 portraitDraw uses slot zero past the last of five portraits.
// Browser classes group the base and promotions in consecutive blocks of four.
export function portraitIndex(charClass: number, touch: boolean): number {
  const group = Math.floor(charClass / 4);
  return touch ? Math.min(4, group) : (group >= 0 && group <= 4 ? group : 0);
}

// NoriaHUD V56 resetChoiceTop and calendar_approved.h:24-42, 211-219.
export const resetY = (index: number) => index < 2 ? 51 + index * 17 : 101 + (index - 2) * 15;

export function boardScale(width: number, height: number, boardHeight: number): number {
  return Math.min(Math.max(.85, width / 1600), width * .92 / 800, height * 414 / 480 / boardHeight, 4096 / Math.max(800,boardHeight));
}

export function calendarRows(rows: readonly CalendarChunk[]) {
  return rows.filter(r => !r.name.startsWith('Công Thành Chiến')).map(r => {
    const times = (r.hours.match(/(?:[01]\d|2[0-3]):[0-5]\d/g) ?? []).slice(0,64);
    const lines: string[][] = [];
    for (let i = 0; i < times.length || !i; i += 6) lines.push(times.slice(i, i + 6));
    return { index:r.index, name:r.name, rule:r.rule === 'Mỗi ngày' ? '' : r.rule, lines };
  });
}

// client_boss.h:64-78 keeps two decimals and promotes a rounded 1000.
export function bossNumber(value: number): string {
  if (value < 1000) return String(Math.max(0,Math.round(value)));
  let n = value / 1000, i = 0;
  while (i < 2 && n >= 999.995) { n /= 1000; i++; }
  return String(Number(n.toFixed(2))).replace('.',',') + ['k','m','B'][i];
}

// HUDPaintChoiceIcon: idle, hovered and checked states for each group.
export const choiceTile = (index: number, selected: boolean, hover: boolean) =>
  (index < 2 ? 0 : 3) + (selected ? 2 : hover ? 1 : 0);


// BimNewUI*::Create and SetPos. Columns are 640x480 logical pixels.
// Weekly shares Benefit. Grade and Alchemy use the item pane.
export const pcWindows={
  expansion:[260,220,0],advanced:[250,267,0],vip:[250,150,80],ranking:[300,220,80],account:[240,270,80],
  benefits:[420,325,115],weekly:[420,325,115],buff:[220,195,0],
  donate:[250,240,80],events:[250,240,80],gacha:[420,270,80],
  mix:[270,270,80],loa:[240,190,0],npc:[190,200,0],online:[190,240,0],
  swap:[190,429,0],refine:[190,429,0],grade:[190,429,0],alchemy:[190,429,0],
  bank:[190,260,0],guild:[400,255,0],
} as const;

export function pcPane(kind:keyof typeof pcWindows,w:number,h:number) {
  const [width,height] = pcWindows[kind];
  const scale = Math.min(w*.94/width,h*.92/height,Math.max(1.6,Math.min(w/640,h/480)));
  return {width,height,scale};
}

// 960x540 is the landscape test viewport. Keep the 640x480 art square.
export function snapCssPixel(offset: number, ratio: number): number {
  return Math.round(offset * ratio) / ratio;
}

// V56 noria_hud_hd.c:219-223. Folding swaps the atlas crop, not the face size.
// The rest of the interface still observes the player's compact UI preference.
export const portraitScale = (factor:number, compact:boolean) =>
  Math.min(1.25, factor / (compact ? .85 : 1));

// GetScreenWidth, ZzzInventory.cpp:8524-8632.
export const pcRightColumns = (bag:boolean, stats:boolean, pair:boolean) =>
  (pair || (bag && stats) ? 380 : bag || stats ? 190 : 0) / 640;

export function screenFactor(width:number,height:number):number {
  return Math.max(.7,Math.min(1,width/960,height/540));
}

// Winmain.cpp:935-950, NewUIMainFrameWindow.cpp:171,490 and NewUIBuffWindow.cpp:14-18.
// The screen rates are independent. The 20x28 texture cell is not its drawing rectangle.
export function pcStage(width:number,height:number,preference:number) {
  const fit=Math.min(1,preference);
  return {sx:width/640*fit,sy:height/480*fit,iconWidth:15,iconHeight:19,gap:5};
}

// NewUIMoveCommandWindow.cpp:109-150, .h:32 and Winmain.cpp:1699-1725.
// Use the V56 config.ini font sizes and pixel-align the 27 row baselines.
export function pcMoveLayout(w: number, h: number, preference: number) {
  const font = [800,1024,1280].includes(w) ? 15 : [1360,1440,1600,1680,1920].includes(w) ? 16 : 18;
  const lines = 27;
  const row = Math.floor(font * 480 / w) + 2;
  const height = 60 + row * lines;
  const width = w === 800 ? 210 : w === 1024 ? 190 : 170;
  const cols = w === 800 ? [69,129,174] : w === 1024 ? [64,119,159] : [59,104,139];
  const stage = pcStage(w,h,preference);
  const sx = stage.sx;
  const sy = Math.min(stage.sy,(h - 2)/(height+1));
  const text = Math.floor(Math.min(font, row * sy, sx * 9));
  return { width, height, cols, lines, row, sx, sy, text };
}

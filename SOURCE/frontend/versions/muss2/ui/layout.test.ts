import { it, expect } from 'vitest';
import { bossNumber, calendarRows, choiceTile, resetY, boardScale, snapCssPixel, portraitIndex } from './layout';

it('snaps the original PC HUD anchors and the 640-wide frame to physical pixels', () => {
 for (const ratio of [1,1.25,1.5,2]) {
  for (const x of [8,17,(1365-640)/2,(961-640*.85)/2]) {
   const actual = snapCssPixel(x,ratio);
   expect(actual*ratio).toBeCloseTo(Math.round(x*ratio));
   expect(Math.abs(actual-x)*ratio).toBeLessThanOrEqual(.500001);
  }
 }
});

it('uses the V56 first portrait fallback on PC, retaining the touch layout for every promotion', () => {
  for (const stage of [0, 1, 2, 3]) {
    const classes = Array.from({ length: 7 }, (_, group) => group * 4 + stage);
    expect(classes.map(c => portraitIndex(c, false))).toEqual([0, 1, 2, 3, 4, 0, 0]);
    expect(classes.map(c => portraitIndex(c, true))).toEqual([0, 1, 2, 3, 4, 4, 4]);
  }
});

it('preserves native clock groups and draws six valid times on each row', () => {
 const row = { index:0, revision:1,total:2, name:'Blood Castle', rule:'Mỗi ngày', hours:'00:00 03:00 06:00 09:00 12:00 15:00 18:00 24:00' };
 const rows = calendarRows([row,{ ...row, name:'Công Thành Chiến T7',index:1 }]);
 expect(rows).toHaveLength(1);
 expect(rows[0].lines.map(l=>l.length)).toEqual([6,1]);
 expect(rows[0].rule).toBe('');
 expect(calendarRows([{ ...row, hours:'' }])[0].lines).toEqual([[]]);
 expect(row.rule).toBe('Mỗi ngày');
});
it('uses the native reset row positions and boss number rules',()=>{
 expect([0,1,2,3,4,5].map(resetY)).toEqual([51,68,101,116,131,146]);
 expect([754,1250,1000000,1830000000].map(bossNumber)).toEqual(['754','1,25k','1m','1,83B']);
 expect(boardScale(1600,900,450)).toBe(1);
 expect(boardScale(844,390,450)*450).toBeLessThan(337);
});

it('uses the selected sprites in preference to the hover tiles',()=>{
  expect([choiceTile(0,false,false),choiceTile(1,false,true),choiceTile(1,true,true)]).toEqual([0,1,2]);
  expect([choiceTile(2,false,false),choiceTile(3,false,true),choiceTile(5,true,false)]).toEqual([3,4,5]);
});

import { pcPane } from './layout';
it('fits BimNewUIVIP and BimNewUIRanking within the viewport',()=>{
  expect(pcPane('vip',1280,720)).toEqual({width:250,height:150,scale:1.6});
  const {width,height,scale}=pcPane('ranking',844,390);
  expect([width,height]).toEqual([300,220]);
  expect(scale*height).toBeLessThanOrEqual(365);
  expect(pcPane('vip',320,240).scale*250).toBeLessThanOrEqual(310);
});

import { portraitScale, pcRightColumns } from './layout';
it('retains the same 90 px face in both native frames at each preference',()=>{
  for(const scale of [.8,1,1.25]){
    expect(portraitScale(scale,false)).toBeCloseTo(scale);
    expect(portraitScale(scale*.85,true)).toBeCloseTo(scale);
  }
});
it('reserves 190 of 640 per side panel without counting the same slot twice',()=>{
  expect(pcRightColumns(false,false,false)).toBe(0);
  expect(pcRightColumns(true,false,false)).toBe(190/640);
  expect(pcRightColumns(false,true,false)).toBe(190/640);
  expect(pcRightColumns(true,true,false)).toBe(380/640);
  expect(pcRightColumns(true,false,true)).toBe(380/640);
  expect(pcRightColumns(true,true,true)).toBe(380/640);
});

import { screenFactor } from './layout';
it('reduces a short or narrow playfield uniformly, keeping the screen edges usable',()=>{
 expect(screenFactor(1280,720)).toBe(1);
 expect(screenFactor(960,540)).toBe(1);
 expect(screenFactor(768,432)).toBeCloseTo(.8);
 expect(screenFactor(844,390)).toBeCloseTo(390/540);
 expect(screenFactor(320,200)).toBeGreaterThan(.6);
});

it('ports Winmain screen rates and NewUIBuffWindow display cells',async()=>{
 const { pcStage }=await import('./layout');
 for(const [w,h] of [[1914,909],[1920,1080],[1366,768],[1280,720],[960,540],[800,600]]) {
   const b=pcStage(w,h,1);
   expect(640*b.sx).toBeCloseTo(w);
   expect(51*b.sy).toBeCloseTo(h*51/480);
   expect([b.iconWidth,b.iconHeight,b.gap]).toEqual([15,19,5]);
   expect(pcStage(w,h,.85).sy).toBeCloseTo(.85*b.sy);
   expect(pcStage(w,h,1.5).sx).toBeCloseTo(b.sx);
 }
});

it('matches V56 MoveCommand columns and rows without clipping the last row',async()=>{
 const {pcMoveLayout}=await import('./layout');
 for(const [w,h,width,map,level,zen,font] of [
  [800,600,210,69,129,174,15],[1024,768,190,64,119,159,15],[1280,720,170,59,104,139,15],
  [1360,768,170,59,104,139,16],[1914,909,170,59,104,139,18],[1920,1080,170,59,104,139,16],
 ]){
  const p=pcMoveLayout(w,h,1);
  expect(p.cols).toEqual([map,level,zen]);
  expect(p.width).toBe(width);
  expect(p.lines).toBe(27);
  expect(p.row).toBe(Math.floor(font*480/w)+2);
  expect(p.height).toBe(60+27*p.row);
  expect(p.sy*p.height).toBeLessThan(h);
  expect(p.text).toBeLessThanOrEqual(p.row*p.sy);
  expect(p.sx*width).toBeCloseTo(w/640*width);
 }
});

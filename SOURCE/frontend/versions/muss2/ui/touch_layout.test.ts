import {expect, it} from 'vitest';
import { mobileDock, stickFrame } from './touch_layout';

it('keeps movement and attack large enough while scaling them with the HUD',()=>{
  for(const [w,h,s] of [[320,568,.7],[360,640,.7],[568,320,.7],[640,360,.7],[844,390,.722],[1024,768,1],[1280,720,1]]){
    const {stick,pad,chrome}=mobileDock(w,h,s);
    expect(stick).toBeGreaterThanOrEqual(100);
    expect(88*pad).toBeGreaterThanOrEqual(70);
    expect(52*pad).toBeGreaterThanOrEqual(41);
    expect(stick+222*pad+30).toBeLessThanOrEqual(w);
    expect(chrome).toBeLessThanOrEqual(1.25);
  }
  const small=mobileDock(844,390,.7), normal=mobileDock(844,390,1);
  expect(normal.stick).toBeGreaterThan(small.stick);
  expect(normal.pad).toBeGreaterThan(small.pad);
});
it('reserves the enlarged belt, home indicator and room for at least one event row',()=>{
  for(const [width,height,belt] of [[812,375,99],[844,390,103],[932,430,110]]) {
    const {pad,chrome,stick}=mobileDock(width,height,1.5,belt);
    expect(16+157*chrome+157*pad+6).toBeLessThanOrEqual(height-belt);
    expect(13+183*chrome+stick+6).toBeLessThanOrEqual(height-belt);
  }
  for(const [w,h,b] of [[812,375,99],[844,390,103],[568,320,58],[360,640,37]]){
    const {chrome,stick,listHeight}=mobileDock(w,h,1.4,b);
    expect(listHeight).toBeGreaterThanOrEqual(68);
    expect((listHeight-42)%26).toBe(0);
    expect((115+listHeight)*chrome+stick+13).toBeLessThan(h-b);
  }
  const {chrome,pad}=mobileDock(600,600,1.4,61);
  expect(8+319*chrome+157*pad+6).toBeLessThan(539);
});

it('keeps the thumb inside its ring and maps each direction clockwise from up',()=>{
  for(let i=0;i<8;i++){
    const a=i*Math.PI/4;
    const s=stickFrame(Math.sin(a)*200,-Math.cos(a)*200,58,21,-1);
    expect(s.index).toBe(i);
    expect(Math.hypot(s.x,s.y)).toBeCloseTo(37);
    expect(s.forward).toBeCloseTo(Math.cos(a));
    expect(s.strafe).toBeCloseTo(Math.sin(a));
  }
  expect(stickFrame(0,0,58,21,2)).toEqual({index:-1,x:0,y:0,forward:0,strafe:0});
  expect(stickFrame(6,6,58,21,2).index).toBe(-1);
  expect(stickFrame(1,2,0,21,-1).index).toBe(-1);
});
it('holds the old heading at the boundary without sticking on turns or near north',()=>{
  const head=(angle:number,last:number)=>stickFrame(50*Math.sin(angle*Math.PI/180),-50*Math.cos(angle*Math.PI/180),58,21,last).index;
  expect(head(24,-1)).toBe(1);
  expect(head(24,0)).toBe(0);
  expect(head(28,0)).toBe(1);
  expect(head(-24,0)).toBe(0);
  expect(head(-28,0)).toBe(7);
  expect(head(183,0)).toBe(4);
});

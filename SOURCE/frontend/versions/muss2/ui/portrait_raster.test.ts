import {it,expect} from 'vitest';
import { sampleCell, inkBand, glyphBox, texel, rasterSize } from './portrait_raster';

it('maps the centres of 90 portrait pixels into the V56 inset 192 pixel cell',()=>{
  for (const x of [0,192,384,576,768]) {
    expect(texel(0,90,x,192)).toBeCloseTo(x+191/180);
    expect(texel(89,90,x,192)).toBeCloseTo(x+191-191/180);
    expect(texel(0,180,x,192)).toBeCloseTo(x+191/360);
  }
  expect(texel(0,340,0,680)).toBeCloseTo(679/680);
});
it('selects the original three colour bands, including the VIP row offset',()=>{
  expect([0,21,22,31,32,55].map(y=>inkBand(56+y))).toEqual(['#ffec82','#ffec82','#d2a526','#d2a526','#f8d148','#f8d148']);
  expect([112,134,144].map(inkBand)).toEqual(['#88f680','#2a9f2e','#50d74c']);
  expect([164,168,190,200].map(inkBand)).toEqual(['#e8e8e8','#f8f8f8','#c5c5c5','#e8e8e8']);
});
it('fits long text without changing the native label or rounding onto its neighbours',()=>{
  expect(glyphBox(131,152)).toEqual({left:10,width:131});
  expect(glyphBox(430,376)).toEqual({left:0,width:376});
  expect(rasterSize(90,1.25)).toBe(113);
  expect(rasterSize(90,2)).toBe(180);
  expect(rasterSize(90,0)).toBe(1);
});
it('interpolates the four corners of a texel footprint without bleeding from the adjacent face',()=>{
  const input = {width:3,height:2,data:Uint8ClampedArray.of(
    0,0,0,0, 100,0,0,80, 255,255,255,255,
    0,100,0,160, 0,0,100,240, 255,255,255,255)} as ImageData;
  const output = {width:1,height:1,data:new Uint8ClampedArray(4)} as ImageData;
  sampleCell(input,output,0,0,2,2);
  expect([...output.data]).toEqual([25,25,25,120]);
});

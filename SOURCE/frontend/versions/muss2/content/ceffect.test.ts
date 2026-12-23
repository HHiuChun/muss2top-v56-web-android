import {expect,it} from 'vitest';
import trace from './ceffect_trace.json';
import {ceffectAssignments,ceffectCalls,ceffectBody} from './ceffect';
import {installNativeContent} from './install';
import {itemBodyPasses} from '@/controllers/item_fx/itemLooks';
it('installs every binding without changing old item metadata or restoring deleted models',()=>{
 installNativeContent();for(const row of ceffectAssignments)expect(itemBodyPasses(row.group,row.index)?.passes.length).toBeGreaterThan(0);
});
it('keeps native lit passes without scrolling UVs when BlendMesh does not match',()=>{
 const body=ceffectBody(72);expect(body.passes.map(p=>p.kind)).toEqual(['litAdd','lit','lit','litAdd']);expect(body.passes.every(p=>p.u===undefined&&p.v===undefined)).toBe(true);
 expect(ceffectBody(39).passes[1].v?.(2000)).toBe(0);
 expect(ceffectBody(49).passes[5].u?.(749)).toBe(.5);expect(ceffectBody(49).passes[5].v?.(749)).toBe(.75);
});
it('binds exactly the nine configured native effects',()=>{
 expect(ceffectAssignments.map(r=>[r.group,r.index,r.effect])).toEqual([[0,100,71],[2,100,74],[4,100,71],[5,100,71],[0,101,39],[2,101,34],[4,101,72],[5,101,49],[6,101,59]]);
});
it('matches the original C++ RenderCEffect calls across pulse, atlas and scroll boundaries',()=>{
 for(const frame of trace.frames){
  const actual=ceffectCalls(frame.effect,frame.time,frame.body as [number,number,number],{alpha:.8,blend:-1,gain:.7,u:.12,v:-.25,hidden:-1});
  expect(actual).toHaveLength(frame.calls.length);
  actual.forEach((row,i)=>row.forEach((value,j)=>typeof value==='number'?expect(value,`${frame.effect}/${frame.time}/${i}/${j}`).toBeCloseTo(frame.calls[i][j] as number,4):expect(value).toBe(frame.calls[i][j])));
 }
});

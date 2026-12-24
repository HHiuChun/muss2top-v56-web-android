import { describe, expect, it } from 'vitest';
import { readDesktop, firstCharge, inspectHero, templeEnter, templeSkill, canCollect, trainingTarget } from './desktop_frames';

const bytes = (p:DataView) => Array.from(new Uint8Array(p.buffer,p.byteOffset,p.byteLength));
function frame(head:number,sub:number,n:number,long=false) {
  const p=new DataView(new ArrayBuffer(n));
  new Uint8Array(p.buffer).set(long?[194,n>>8,n&255,head,sub]:[193,n,head,sub]);
  return p;
}

describe('PC event and service frames from the V56 headers',()=>{
  it('uses the PC slot numbering, skill byte order and one-byte direction',()=>{
    expect(bytes(templeEnter(6,12))).toEqual([193,6,191,0,6,12]);
    expect(bytes(templeSkill(211,0x1234,7))).toEqual([193,9,191,2,0,211,18,52,7]);
    expect(()=>templeEnter(0,12)).toThrow();
    expect(()=>templeSkill(214,1,3)).toThrow();
  });
  it('decodes aligned team positions, score rows and rejects untrusted lengths',()=>{
    const b=frame(191,1,20);
    b.setUint16(4,90,true);b.setUint8(13,1);b.setUint16(14,513,true);
    expect(readDesktop(b)).toMatchObject({kind:'battle',time:90,members:[{id:513}]});
    b.setUint8(13,2);
    expect(readDesktop(b)).toBeNull();
    const result=frame(191,4,27);
    result.setUint8(6,1); result.setUint8(7,65);result.setUint32(23,929292,true);
    expect(readDesktop(result)).toMatchObject({kind:'result',players:[{name:'A',experience:929292}]});
    result.setUint8(1,9);
    expect(readDesktop(result)).toBeNull();
  });
  it('reads guardian time as milliseconds and gens points as 32 bit',()=>{
    const guard=frame(247,4,16);guard.setUint8(4,1);guard.setUint32(8,87000,true);
    expect(readDesktop(guard)).toMatchObject({kind:'guardian',time:87000});
    const gens=frame(248,7,24);gens.setUint32(16,100000,true);
    expect(readDesktop(gens)).toMatchObject({kind:'gens',contribution:100000});
  });
  it('bounds the first charge stack and allows only the next confirmed tier',()=>{
    const charge=frame(255,246,80,true);
    charge.setInt32(8,1,true);charge.setUint32(12,1,true);
    charge.setInt32(20,1,true);charge.setUint32(28,9000,true);
    const r=readDesktop(charge);
    if (r?.kind!=='charge') throw Error('charge');
    expect(canCollect(r,1,5000)).toBe(true);
    expect(canCollect(r,2,5000)).toBe(false);
    expect(canCollect(r,1,9000)).toBe(false);
    expect(canCollect({...r,claimed:1},1,1000)).toBe(false);
    expect(bytes(firstCharge(1))).toEqual([193,12,251,81,1,0,0,0,1,0,0,0]);
    charge.setInt32(8,4,true);expect(readDesktop(charge)).toBeNull();
  });
  it('encodes only a character name and reads 15 equipment slots',()=>{
    const q=bytes(inspectHero('Knight'));
    expect(q.slice(0,5)).toEqual([193,24,251,52,0]);expect(q[12]).toBe(75);
    expect(()=>inspectHero('bad name')).toThrow();
    const p=frame(251,96,404,true);p.setUint8(5,1);p.setUint8(7,75);
    const r=readDesktop(p);
    expect(r?.kind==='inspect' && r.items.length).toBe(15);
  });
  it('never resumes a recorded VIP point on the wrong map, with no VIP or in storage',()=>{
    const mark={map:0,x:111,y:100};
    expect(trainingTarget(mark,0,1,false)).toEqual({x:111,y:100});
    for (const role of [null,0]) expect(trainingTarget(mark,0,role,false)).toBeNull();
    expect(trainingTarget(mark,1,1,false)).toBeNull();
    expect(trainingTarget(mark,0,1,true)).toBeNull();
    expect(trainingTarget({...mark,x:-1},0,1,false)).toBeNull();
  });
});

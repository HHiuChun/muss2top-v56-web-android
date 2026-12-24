import { describe,it,expect } from 'vitest';
import { LiveServices, rewardIcons, readMini, offerings, confirmedMossPrice } from './live_services';
import { TradeWait } from '@/modules/economy/tradeProfile';
const bytes=(...v:number[])=>new DataView(Uint8Array.from(v).buffer);
const invitation=bytes(193,5,243,50,1);
function fixture(){
  const out:DataView[]=[];
  let receipts=0,map=2;
  const store=new LiveServices({send:p=>{out.push(p);return true;},busy:()=>false,map:()=>map,commit:p=>{out.push(p);return true;},confirmed:()=>receipts++});
  return {out,store,receipts:()=>receipts,warp:(m:number)=>{map=m;store.warp();}};
}
describe('MUSS2 desktop service limits',()=>{
  it('opens the mini siege only on invitation and maps the four gates to native slots',()=>{
    for(let gate=0;gate<4;gate++){
      const {store,out,warp}=fixture();
      store.enter(gate);expect(out.length).toBe(0);
      store.receive(invitation);store.enter(4);store.enter(-1);store.enter(gate);store.enter(gate);
      expect(out.length).toBe(1);
      expect(Array.from(new Uint8Array(out[0].buffer))).toEqual([193,5,250,57,gate]);
      warp(88);expect(store.invited).toBe(false);
    }
  });
  it('rejects corrupt map updates and drops old positions on warp',()=>{
    const frame=bytes(193,20,243,51,61,0,0,0,1,0,1,0,0,1,0,255,2,0,0,0);
    expect(readMini(frame)).toMatchObject({seconds:61,gates:[1,0,1],towers:[0,0,1,0],banner:2});
    const {store,warp}=fixture();warp(88);store.receive(frame);
    expect(store.mini?.seconds).toBe(61);warp(0);expect(store.mini).toBeNull();
    frame.setUint8(8,9);expect(readMini(frame)).toBeNull();
    frame.setUint8(8,0);frame.setUint8(1,19);expect(readMini(frame)).toBeNull();
    expect(readMini(bytes(193,5,243,50,0))).toBeNull();
  });
  it('uses bit masks for cumulative rewards, never the first charge or history amount',()=>{
    const {store,out,receipts}=fixture();
    store.claim(1);store.totalSnapshot(-1,2);expect(store.total).toBeNull();
    store.totalSnapshot(1,150000);store.claim(0);store.claim(2);store.claim(1);store.claim(1);
    expect(out).toHaveLength(1);expect(out[0].getUint16(4,true)).toBe(20);expect(out[0].getInt32(8,true)).toBe(1);
    store.totalSnapshot(1,350000);expect(receipts()).toBe(0);
    store.totalSnapshot(3,350000);expect(receipts()).toBe(1);
    store.claim(1);expect(out).toHaveLength(1);store.reset();expect(store.total).toBeNull();
  });
  it('matches native class-specific reward slots and does not substitute a missing Moss price',()=>{
    expect(offerings).toEqual([50000,150000,350000,850000]);
    expect(rewardIcons(0).map(v=>v.length)).toEqual([2,3,2,6]);
    expect(rewardIcons(3)[3]).toHaveLength(5);
    expect(rewardIcons(4)[2][0]).toBe(12*512+130);
    expect(confirmedMossPrice).toBeNull();
  });
  it('enforces the GS six second interval for both parties and resets on close',()=>{
    let t=12345;
    const wait=new TradeWait(6000,()=>t);
    expect(wait.remaining()).toBe(0);wait.change();t+=5999;
    expect(wait.remaining()).toBe(1);t++;expect(wait.remaining()).toBe(0);
    wait.change();t+=1000;wait.change();expect(wait.remaining()).toBe(6000);
    wait.reset();expect(wait.remaining()).toBe(0);
  });
});

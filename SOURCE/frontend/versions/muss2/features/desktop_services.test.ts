import { describe,expect,it } from 'vitest';
import { DesktopServices } from './desktop_services';
import { validTradeFrame } from './desktop_frames';

function setup() {
  let commits=0,receipts=0;
  const sent:DataView[]=[];
  const ticket={type:6707,level:2,slot:12,fingerprint:'aa'};
  const pc=new DesktopServices({
    send:p=>{sent.push(p);return true;},commit:()=>{commits++;return true;},confirmed:()=>receipts++,
    busy:()=>false,inventory:()=>[ticket],map:()=>45,vip:()=>1,close:()=>{},
  });
  return {pc,sent,ticket,ledger:()=>[commits,receipts]};
}
function frame(...args:number[]){return new DataView(Uint8Array.from(args).buffer);}
describe('desktop-only sessions',()=>{
  it('requires the original ticket and NPC and submits at most once',()=>{
    const {pc,ticket,sent}=setup();
    pc.enter(2,ticket);
    pc.talk(20,1,4);pc.enter(3,ticket);pc.enter(2,{...ticket,fingerprint:'bb'});
    expect(sent).toHaveLength(0);
    pc.enter(2,ticket);pc.enter(2,ticket);expect(sent).toHaveLength(1);
    pc.warp();pc.enter(2,ticket);expect(sent).toHaveLength(1);
  });
  it('does not resubmit a claimed tier or trust an unchanged snapshot',()=>{
    const {pc,ledger}=setup();
    const p=new DataView(new ArrayBuffer(80));
    new Uint8Array(p.buffer).set([194,0,80,255,246,0,0,0,1,0,0,0,1,0,0,0,0,0,0,0,1]);
    p.setUint32(28,0x7fffffff,true);
    pc.receive(p);const snapshot=pc.charge;
    if(!snapshot)throw Error();
    pc.claim(1,snapshot);pc.claim(1,snapshot);pc.receive(p);
    expect(ledger()).toEqual([1,0]);
    p.setUint8(16,1);pc.receive(p);pc.claim(1,snapshot);
    expect(ledger()).toEqual([1,1]);
  });
  it('rejects view replies after closing and ignores mismatched characters',()=>{
    const {pc}=setup();
    pc.open('inspect');pc.inspect('A');
    const p=new DataView(new ArrayBuffer(404));
    new Uint8Array(p.buffer).set([194,1,148,251,96,1,0,66]);
    pc.receive(p);expect(pc.inspected).toBeNull();
    pc.open(null);p.setUint8(7,65);pc.receive(p);expect(pc.inspected).toBeNull();
    pc.open('inspect');pc.inspect('A');pc.receive(p);expect(pc.inspected?.name).toBe('A');
  });
  it('filters stale trade changes, invalid slots, amounts and negative receipts',()=>{
    const money=frame(193,8,59,0,1,0,0,0);
    expect(validTradeFrame(money,59,false)).toBe(false);
    expect(validTradeFrame(money,59,true)).toBe(true);
    money.setUint32(4,100000000,true);expect(validTradeFrame(money,59,true)).toBe(false);
    expect(validTradeFrame(frame(193,4,56,32),56,true)).toBe(false);
    expect(validTradeFrame(frame(193,4,58,0),58,true)).toBe(false);
    expect(validTradeFrame(frame(193,4,58,1),58,true)).toBe(true);
    expect(validTradeFrame(frame(193,4,60,3),60,true)).toBe(false);
  });
  it('requests a temple reward once for the winner and ignores duplicate result frames',()=>{
    const {pc,sent}=setup();
    const p=new DataView(new ArrayBuffer(27));
    new Uint8Array(p.buffer).set([193,27,191,4,4,1,1,65]);
    pc.receive(p);pc.rewardTemple('B');expect(sent).toHaveLength(0);
    pc.rewardTemple('A');pc.receive(p);pc.rewardTemple('A');
    expect(sent).toHaveLength(1);expect(sent[0].getUint8(3)).toBe(5);
  });
  it('clears map-local targets and session data',()=>{
    const {pc}=setup();
    pc.save({map:45,x:110,y:136}); pc.toggle();
    expect(pc.anchor(45)).toEqual({x:110,y:136});
    pc.aim(211);pc.warp();expect(pc.event.aim).toBe(0);
    pc.reset('');expect(pc.anchor(45)).toBeNull();
  });
});

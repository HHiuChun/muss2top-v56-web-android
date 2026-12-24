import { describe,it,expect } from 'vitest';
import { Siege, castleScope, siegeFrame, command, luckyMaterial } from './siege';

function packet(code:number,sub:number,size:number) {
  const a=new Uint8Array(size);
  a.set([193,size,code,sub]);
  return new DataView(a.buffer);
}
function session(){
  const sent:number[][]=[];
  const s=new Siege(p=>{sent.push(Array.from(new Uint8Array(p.buffer)));return true;},()=>false,()=>[]);
  return {s,sent};
}
describe('MUSS2 PC service windows',()=>{
  it('keeps native dates, names and countdown separate',()=>{
    const p=packet(178,0,46);p.setUint8(4,2);p.setUint8(5,3);
    new Uint8Array(p.buffer).set([7,234,12,25,14,30],18);
    new Uint8Array(p.buffer).set([65,66,67],24);p.setUint32(42,901);
    const {s,sent}=session();s.open(13);expect(sent[0]).toEqual([193,4,178,0]);
    s.receive(p);expect(s.status).toMatchObject({stage:3,guild:'ABC',start:'25/12/2026 14:30',left:901});
  });
  it('rejects truncated frames and wrong array strides',()=>{
    expect(siegeFrame(packet(178,0,45))).toBeNull();
    const p=new DataView(new ArrayBuffer(26));p.setUint32(0,0xc2001ab4);p.setUint8(4,1);p.setUint32(8,2,true);
    expect(siegeFrame(p)).toBeNull();p.setUint32(8,1,true);p.setUint32(20,5000);
    const {s}=session();s.open(13);s.receive(p);expect(s.guilds[0]?.marks).toBe(5000);
  });
  it('does not narrow treasury and does not send on mere confirmation preview',()=>{
    const {s,sent}=session();s.open(12);
    const p=packet(178,8,15);p.setUint8(4,1);p.setBigUint64(7,9007199254740993n);s.receive(p);
    expect(s.gold).toBe('9007199254740993');
    const n=sent.length;s.ask('Rút Zen',command(178,16,0,0,3,232));expect(sent.length).toBe(n);
    s.confirm();s.confirm();expect(sent.length).toBe(n+1);expect(s.gold).toBe('9007199254740993');
    s.reset();expect(s.gold).toBeNull();expect(s.pending).toBeNull();
  });
  it('requires the server balance and sends the exact little endian trade count once',()=>{
    const {s,sent}=session();s.open(32);s.trade(20);expect(s.prompt).toBeNull();
    const p=packet(191,11,8);p.setUint32(4,26,true);s.receive(p);s.trade(30);expect(s.prompt).toBeNull();
    s.trade(20);s.confirm();s.trade(10);s.confirm();expect(sent.at(-1)).toEqual([193,8,191,13,20,0,0,0]);
    expect(s.coins).toBe(26);s.receive(packet(191,12,12));expect(s.pending).toBeTruthy();
    const ok=packet(191,13,5);ok.setUint8(4,1);s.receive(ok);expect(s.coins).toBeNull();expect(sent.at(-1)).toEqual([193,4,191,11]);
  });
  it('rejects unconfirmed, out-of-range and stale actions',()=>{
    const {s,sent}=session();s.open(37);s.ask('Di chuyển',command(191,23));s.close();s.confirm();
    expect(sent.some(p=>p[2]===191&&p[3]===23)).toBe(false);s.open(12);s.tax(1,4);expect(s.prompt).toBeNull();
    s.tax(3,300001);expect(s.prompt).toBeNull();
  });
  it('separates ticket and equipment at David',()=>{
    expect(luckyMaterial(51,13,144)).toBe(true);expect(luckyMaterial(51,13,145)).toBe(false);
    expect(luckyMaterial(52,7,62)).toBe(true);expect(luckyMaterial(52,11,73)).toBe(false);
    expect(luckyMaterial(52,13,135)).toBe(false);
  });
});

it('maps absolute slot 75 to mark offset 63 and refuses a replaced item',()=>{
  let tag='A';
  const sent:number[][]=[];
  const s=new Siege(p=>{sent.push(Array.from(new Uint8Array(p.buffer)));return true;},()=>false,
    ()=>[{type:14*512+21,level:3,slot:75,fingerprint:tag}]);
  s.open(13);
  const status=packet(178,0,46);status.setUint8(4,1);status.setUint8(5,3);s.receive(status);
  const registration=packet(178,3,19);registration.setUint8(4,1);s.receive(registration);
  s.mark();tag='B';s.confirm();expect(sent.at(-1)?.[3]).not.toBe(4);
  s.mark();s.confirm();expect(sent.at(-1)).toEqual([193,5,178,4,63]);
});
it('uses the full 32-bit price in big endian and waits for a fresh poll',()=>{
  const {s,sent}=session();s.open(12);
  const t=packet(178,8,15);t.setUint8(4,1);s.receive(t);s.tax(3,300000);s.confirm();
  expect(sent.at(-1)).toEqual([193,9,178,9,3,0,4,147,224]);
  const result=packet(178,9,10);result.setUint8(4,1);result.setUint8(5,2);
  s.receive(result);expect(s.pending).toBeTruthy();
  result.setUint8(5,3);s.receive(result);expect(s.gold).toBeNull();expect(sent.at(-1)).toEqual([193,4,178,8]);
});

it('matches gate id and operator before closing and leaving the lever',()=>{
  const {s}=session();
  s.receive(command(178,17,1,3,45));
  s.ask('Gate',command(178,18,1,3,45));s.confirm();
  s.receive(command(178,18,1,1,3,46));
  s.receive(command(178,18,1,0,3,45));
  expect(s.pending).toBeTruthy();
  s.receive(command(178,18,1,1,3,45));
  expect(s.npc).toBe(0);
});
it('holds unconfirmed operations after a late close until a new session',()=>{
  const {s,sent}=session();s.open(32);
  s.receive(command(191,11,30,0,0,0));s.trade(20);s.confirm();s.close();
  expect(s.npc).toBe(32);s.since-=13000;s.close();
  expect(s.npc).toBe(0);s.open(32);s.receive(command(191,13,1));s.receive(command(191,11,30,0,0,0));
  s.trade(20);s.confirm();
  expect(sent.filter(p=>p[3]===13)).toHaveLength(1);
  expect(s.uncertain).toBe(true);s.reset();expect(s.uncertain).toBe(false);
});
it('continues recorded seal time without granting victory and resets on battle end',()=>{
  const {s}=session();
  s.receive(command(178,23,1));s.receive(command(178,25,2));
  const status=packet(178,21,12);status.setUint32(8,12000,true);s.receive(status);
  expect(s.claimTime(s.claimAt+1900)).toBe(13900);
  expect(s.claimTime(s.claimAt+90000)).toBe(60000);expect(s.holder).toBe('');
  status.setUint8(4,2);status.setUint32(8,14000,true);s.receive(status);
  expect(s.claimTime(Date.now()+10000)).toBe(14000);
  s.receive(command(178,24,1,65,66,67,0,0,0,0,0));
  expect(s.notice).toBe('ABC đã chiếm thành');
  s.receive(command(178,23,0));expect([s.side,s.claimAt,s.progress]).toEqual([0,0,0]);
});

it('checks the padded guard quote and never spends money or opens the zone speculatively',()=>{
  const {s,sent}=session();
  const guard=packet(185,3,20);guard.setUint8(4,1);guard.setInt32(8,50000,true);
  guard.setInt32(12,300000,true);guard.setInt32(16,10000,true);
  s.receive(guard);s.enterHunt();expect(s.prompt).toBeNull();
  guard.setUint8(5,1);s.receive(guard);s.enterHunt();s.confirm();
  expect(sent.at(-1)).toEqual([193,8,185,5,80,195,0,0]);
  s.receive(command(185,5,0));expect(s.npc).toBe(102);
  guard.setUint8(4,3);s.receive(guard);s.accessHunt();s.confirm();
  expect(sent.at(-1)).toEqual([193,5,178,31,0]);expect(s.hunt?.available).toBe(true);
  s.receive(command(178,31,1,0));expect(s.hunt?.available).toBe(false);
  s.enterHunt();s.confirm();expect(sent.at(-1)).toEqual([193,8,185,5,0,0,0,0]);
  s.receive(command(185,5,1));expect(s.npc).toBe(0);
});

it('decodes the alliance and build stage without shifting the following gate and crown buffs',()=>{
  const p=new DataView(Uint8Array.of(194,0,38,19,3,
    128,5,209,22,94,120,94,120,0,0,
    0,6,1,21,93,114,93,114,0,2,7,13,
    0,7,0,216,99,126,99,126,0,1,20).buffer);
  const view=castleScope(p);
  expect(view?.stones).toEqual([{id:5,allied:true,stage:5}]);
  expect(view?.packet.getUint16(7)).toBe(278);
  expect(p.getUint16(7)).toBe(0xd116);
  expect(view?.gates).toEqual([{id:6,open:true}]);expect(view?.crown).toBe(true);
  p.setUint8(36,3);expect(castleScope(p)).toBeNull();
});

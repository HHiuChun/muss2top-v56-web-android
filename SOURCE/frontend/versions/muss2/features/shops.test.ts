import { expect,it } from 'vitest';
import { NativeShops } from './shops';
const setup=()=>{const sent:DataView[]=[];let blocked=false;const s=new NativeShops(p=>{sent.push(p);return true;},(kind,p)=>{if(blocked)return false;sent.push(p);return true;},()=>{},()=>blocked);s.context('Test',true,{});return {s,sent,block:()=>blocked=true};};
it('requires open ACK, stock, real prices and balance before PC purchase; never debits optimistically',()=>{
 const {s,sent}=setup();expect(s.openPc()).toBe(true);expect(s.buyPc(0)).toBe(false);
 s.receive({kind:'pcOpen',result:0});s.stock([{slot:0,item:Array(12).fill(0)}]);s.prices([{index:0,level:0,excellent:0,type:5,value:100,second:5}]);s.receive({kind:'pcBalance',points:50,limit:100,bought:0,maximum:1});
 expect(s.buyPc(0)).toBe(false);s.receive({kind:'cashBalance',coins:[1000,0,0]});expect(s.buyPc(0)).toBe(true);expect(s.buyPc(0)).toBe(false);expect(s.coins?.[0]).toBe(1000);expect(s.pc?.points).toBe(50);
 expect(sent.at(-1)?.getUint8(4)).toBe(0);s.receive({kind:'pcBuy',result:0,slot:255,item:null});expect(s.pending).toBeNull();
});
it('binds catalog versions and stored item claims to the current character/sub',()=>{
 const {s,sent}=setup();s.openCash();s.receive({kind:'cashOpen',result:1});s.receive({kind:'cashVersion',version:[512,2026,2]});
 const token=s.catalogToken;s.context('Other',true,{});expect(s.setCatalog(token,{packages:[],products:[]})).toBe(false);expect(s.claim(0)).toBe(false);expect(sent).toHaveLength(2);
});
it('serializes cash pages and rejects unrequested stored items',()=>{
 const {s}=setup();s.receive({kind:'cashItem',item:{base:1,main:2,package:3,productBase:4,productMain:5,price:100,type:80}});expect(s.stored).toHaveLength(0);
 s.openCash();s.receive({kind:'cashOpen',result:1});expect(s.queryPage(83,0)).toBe(true);expect(s.queryPage(71,0)).toBe(false);
 s.receive({kind:'cashPage',total:1,count:1,page:1,maximum:1});s.receive({kind:'cashItem',item:{base:1,main:2,package:3,productBase:4,productMain:5,price:100,type:80}});expect(s.stored).toHaveLength(1);expect(s.queryPage(71,0)).toBe(true);
});

it('keeps the offline storefront read-only and never sends an open or close',()=>{
 const {s,sent}=setup();
 expect(s.preview('pc')).toBe(false);
 s.context('',false,null);
 for(const mode of ['pc','cash'] as const){
  expect(s.preview(mode)).toBe(true);
  expect(s.accepted).toBe(false);
  expect(s.buyPc(0)).toBe(false);
  expect(s.buyCash(1,0)).toBe(false);
  expect(s.claim(0)).toBe(false);
  expect(s.queryPage(83,0)).toBe(false);
  expect(s.close()).toBe(true);
 }
 expect(sent).toHaveLength(0);
});

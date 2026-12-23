import { expect, it } from 'vitest';
import { parseShopReply, parseShopPrices, cashBuyRequest, cashUseRequest, parseCashCatalog } from './shops_wire';
const frame=(size:number,head:number,sub:number)=>{const p=new DataView(new ArrayBuffer(size));new Uint8Array(p.buffer).set([0xc1,size,head,sub]);return p;};
it('reads padded native PCPoint counters and ignores garbage item bytes on refusal',()=>{
 const p=frame(24,0xd0,4);p.setUint32(4,1000000,true);p.setUint32(12,3,true);p.setUint32(16,10,true);
 expect(parseShopReply(p)).toMatchObject({kind:'pcBalance',points:1000000,bought:3,maximum:10});
 const no=frame(18,0xd0,5);new Uint8Array(no.buffer).fill(255,4);expect(parseShopReply(no)).toMatchObject({kind:'pcBuy',result:255,item:null});
});
it('reads doubles without truncation and rejects NaN, fractional or negative balances',()=>{
 const p=frame(45,0xd2,1);[5,13,21,29,37].forEach(at=>p.setFloat64(at,100000,true));expect(parseShopReply(p)).toMatchObject({kind:'cashBalance',coins:[100000,100000,100000]});
 p.setFloat64(5,NaN,true);expect(parseShopReply(p)).toBeNull();p.setFloat64(5,-1,true);expect(parseShopReply(p)).toBeNull();
});
it('keeps native fixed-width purchase/use fields and refuses invalid indices',()=>{
 const p=cashBuyRequest({main:123,category:31,product:456,item:7181,coin:508,mileage:false});expect(p.byteLength).toBe(23);expect(p.getUint32(4,true)).toBe(123);expect(p.getUint16(16,true)).toBe(7181);expect(p.getUint32(18,true)).toBe(508);
 expect(cashUseRequest({base:7,main:8,item:7181,type:80}).byteLength).toBe(15);expect(()=>cashBuyRequest({main:-1,category:31,product:0,item:7181,coin:508,mileage:false})).toThrow();
});
it('ignores uninitialized value2 for single currency prices and reads it for native WC+PC',()=>{
 const p=new DataView(new ArrayBuffer(44));new Uint8Array(p.buffer).set([0xc2,0,44,0xf3,0xe9]);p.setInt32(8,1,true);p.setInt32(12,7181,true);p.setInt32(24,4,true);p.setInt32(28,123,true);p.setInt32(32,-123456,true);
 expect(parseShopPrices(p)?.[0]).toMatchObject({type:4,value:123,second:0});p.setInt32(24,5,true);expect(parseShopPrices(p)).toBeNull();
});
it('preserves empty catalog fields, prices, coin ids and per-product options from IBS scripts',()=>{
 const row='31@1@30000@Vé Devil x1@170@5000@Mô tả@@182@185@0@0@177@1@W Coin (C)@W Coin (C)@181@200@0@30000|@6702@2@1@30000|@0@508@669';
 const data=parseCashCatalog(row,'30000@Test@Quantity@1@EA@5000@30000@142@145@1@144@673@518@6702@7@138@680');
 expect(data.packages[0]).toMatchObject({main:30000,price:5000,item:6702,coin:508,products:[30000],prices:[30000]});expect(data.products[0]).toMatchObject({base:30000,main:30000,item:6702});
});
it('rejects truncated frames without throwing or accepting partial snapshots',()=>{
 for(let n=0;n<260;n++){const p=new DataView(new ArrayBuffer(n));expect(()=>{expect(parseShopReply(p)).toBeNull();expect(parseShopPrices(p)).toBeNull();}).not.toThrow();}
});
it('does not enable a catalog package whose product definition is absent',()=>{
 const row='31@1@30000@Test@170@5000@Test@@182@185@0@0@177@1@WC@WC@181@200@0@30000|@6702@2@1@30000|@0@508@669';
 expect(parseCashCatalog(row,'').packages[0].sale).toBe(false);
});

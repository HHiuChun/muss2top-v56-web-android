import { isFrame, nativeText } from './wire';
import { shortRequest } from './extras_wire';

export type CashPurchase = { main:number; category:number; product:number; item:number; coin:number; mileage:boolean };
export type StoredCashItem = {base:number;main:number;package:number;productBase:number;productMain:number;price:number;type:number;sender?:string;text?:string};
export type ShopPrice = {index:number;level:number;excellent:number;type:number;value:number;second:number};
export type ShopReply = {kind:'pcBalance';points:number;limit:number;bought:number;maximum:number}
 | {kind:'pcOpen'|'cashOpen'|'cashBuy'|'cashGift'|'cashUse';result:number}
 | {kind:'pcBuy';result:number;slot:number;item:number[]|null}
 | {kind:'cashBalance';coins:number[]}
 | {kind:'cashVersion';version:number[]}
 | {kind:'cashPage';total:number;count:number;page:number;maximum:number}
 | {kind:'cashItem';item:StoredCashItem}
 | {kind:'cashPeriod';index:number;slot:number;seconds:number};
const uint=(n:number,max=0xffffffff)=>Number.isInteger(n)&&n>=0&&n<=max;
export function parseShopReply(p:DataView):ShopReply|null {
 if(p.byteLength<4)return null;
 const head=p.getUint8(2),sub=p.getUint8(3);
 if(!isFrame(p,p.byteLength,head,sub))return null;
 if(head===0xd0){
  if(sub===4&&p.byteLength===24)return {kind:'pcBalance',points:p.getUint32(4,true),limit:p.getUint32(8,true),bought:p.getUint32(12,true),maximum:p.getUint32(16,true)};
  if(sub===6&&p.byteLength===5)return {kind:'pcOpen',result:p.getUint8(4)};
  if(sub===5&&p.byteLength===18){const result=p.getUint8(4),slot=p.getUint8(5);return {kind:'pcBuy',result,slot,item:result===0&&slot!==255?Array.from(new Uint8Array(p.buffer,p.byteOffset+6,12)):null};}
 }
 if(head!==0xd2)return null;
 if([2,3,4,11].includes(sub)&&p.byteLength===5)return {kind:({2:'cashOpen',3:'cashBuy',4:'cashGift',11:'cashUse'} as const)[sub as 2|3|4|11],result:p.getUint8(4)};
 if(sub===1&&p.byteLength===45&&p.getUint8(4)===0){const coins=[5,21,37].map(at=>p.getFloat64(at,true));return coins.every(n=>uint(n))?{kind:'cashBalance',coins}:null;}
 if(sub===12&&p.byteLength===10)return {kind:'cashVersion',version:[4,6,8].map(at=>p.getUint16(at,true))};
 if(sub===6&&p.byteLength===12){const total=p.getUint16(4,true),count=p.getUint16(6,true),page=p.getUint16(8,true),maximum=p.getUint16(10,true);return count<=9&&page<=maximum?{kind:'cashPage',total,count,page,maximum}:null;}
 if((sub===13&&p.byteLength===33)||(sub===14&&p.byteLength===244)){
  const price=p.getFloat64(24,true);if(!uint(price))return null;
  const item:StoredCashItem={base:p.getUint32(4,true),main:p.getUint32(8,true),package:p.getUint32(12,true),productBase:p.getUint32(16,true),productMain:p.getUint32(20,true),price,type:p.getUint8(32)};
  if(sub===14){const sender=nativeText(p,33,11),text=nativeText(p,44,200);if(sender===null||text===null)return null;item.sender=sender;item.text=text;}
  return {kind:'cashItem',item};
 }
 if(sub===18&&p.byteLength===12)return {kind:'cashPeriod',index:p.getUint16(4,true),slot:p.getUint16(6,true),seconds:p.getUint32(8,true)};
 return null;
}
export function parseShopPrices(p:DataView):ShopPrice[]|null {
 if(p.byteLength<12||!isFrame(p,p.byteLength,0xf3,0xe9)||p.getUint8(0)!==0xc2)return null;
 const count=p.getInt32(8,true);if(count<0||count>120||p.byteLength!==12+32*count)return null;
 const rows:ShopPrice[]=[];
 for(let at=12;at<p.byteLength;at+=32){const index=p.getInt32(at,true),level=p.getInt32(at+4,true),excellent=p.getInt32(at+8,true),type=p.getInt32(at+12,true),value=p.getInt32(at+16,true),second=type===5?p.getInt32(at+20,true):0;
  if(!uint(index,8191)||!uint(level,15)||!uint(excellent,63)||!uint(type,5)||!uint(value,2147483647)||!uint(second,2147483647))return null;
  rows.push({index,level,excellent,type,value,second});
 }return rows;
}
export function parseShopStock(p:DataView):{slot:number;item:number[]}[]|null {
 if(p.byteLength<6||!isFrame(p,p.byteLength,0x31)||p.getUint8(0)!==0xc2||p.getUint8(4)!==0)return null;
 const count=p.getUint8(5);if(count>120||p.byteLength!==6+13*count)return null;
 const rows:{slot:number;item:number[]}[]=[];for(let at=6;at<p.byteLength;at+=13){const slot=p.getUint8(at);if(slot>=120||rows.some(r=>r.slot===slot))return null;rows.push({slot,item:Array.from(new Uint8Array(p.buffer,p.byteOffset+at+1,12))});}return rows;
}
export function cashBuyRequest(r:CashPurchase,gift?:{name:string;text:string}):DataView {
 if(![r.main,r.category,r.product].every(n=>uint(n))||!uint(r.item,8191)||![0,508,509].includes(r.coin))throw new Error('Invalid cash purchase');
 const body=new DataView(new ArrayBuffer(gift?234:19));body.setUint32(0,r.main,true);body.setUint32(4,r.category,true);body.setUint32(8,r.product,true);
 const at=gift?16:12;body.setUint16(at,r.item,true);body.setUint32(at+2,r.coin,true);body.setUint8(at+6,r.mileage?1:0);
 if(gift){if(!/^[A-Za-z0-9]{4,10}$/.test(gift.name)||new TextEncoder().encode(gift.text).length>199||[...gift.text].some(c=>c.charCodeAt(0)<32||c.charCodeAt(0)===127))throw new Error('Invalid gift recipient');new Uint8Array(body.buffer).set(new TextEncoder().encode(gift.name),23);new Uint8Array(body.buffer).set(new TextEncoder().encode(gift.text),34);}
 return shortRequest(0xd2,gift?4:3,new Uint8Array(body.buffer));
}
export function cashUseRequest(r:{base:number;main:number;item:number;type:number}):DataView {
 if(!uint(r.base)||!uint(r.main)||!uint(r.item,8191)||!uint(r.type,255))throw new Error('Invalid cash item');
 const body=new DataView(new ArrayBuffer(11));body.setUint32(0,r.base,true);body.setUint32(4,r.main,true);body.setUint16(8,r.item,true);body.setUint8(10,r.type);return shortRequest(0xd2,11,new Uint8Array(body.buffer));
}
export type CashPackage = {main:number;category:number;name:string;description:string;price:number;item:number;coin:number;mileage:boolean;sale:boolean;gift:boolean;products:number[];prices:number[];start:string;end:string};
export type CashProduct = {base:number;main:number;name:string;quantity:string;unit:string;price:number;item:number};
export type CashCatalog = {packages:CashPackage[];products:CashProduct[]};
export function parseCashCatalog(packages:string,products:string):CashCatalog {
 const rows=(text:string,columns:number)=>{if(text.length>4194304)throw new Error('Shop catalog too large');return text.split(/\r?\n/).map(s=>s.trim()).filter(s=>s&&!s.startsWith('//')).map(s=>{const r=s.split('@');if(r.length!==columns)throw new Error('Invalid shop catalog row');return r;});};
 const num=(s:string)=>{if(!/^\d+$/.test(s)||!uint(Number(s)))throw new Error('Invalid shop number');return Number(s);};
 const list=(s:string)=>s.split('|').filter(Boolean).map(num);
 const packs=rows(packages,27).map(r=>({main:num(r[2]),category:num(r[0]),name:r[3].normalize('NFC'),description:r[6].normalize('NFC'),price:num(r[5]),item:num(r[20]),coin:num(r[25]),mileage:!!num(r[24]),sale:r[8]==='182'&&r[16]==='181',gift:r[9]==='184',products:list(r[19]),prices:list(r[23]),start:r[10],end:r[11]}));
 const prods=rows(products,17).filter(r=>r[10]==='144').map(r=>({base:num(r[0]),main:num(r[6]),name:r[1].normalize('NFC'),quantity:r[3],unit:r[4],price:num(r[5]),item:num(r[13])}));
 if(packs.length>2000||prods.length>10000||new Set(packs.map(p=>p.main)).size!==packs.length)throw new Error('Invalid shop catalog count');
 for(const pack of packs)if(!pack.products.length||pack.products.some(base=>!prods.some(product=>product.base===base)))pack.sale=false;
 return {packages:packs,products:prods};
}

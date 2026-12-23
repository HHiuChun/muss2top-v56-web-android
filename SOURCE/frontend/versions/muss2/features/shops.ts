import { makeAutoObservable } from 'mobx';
import { shortRequest } from './extras_wire';
import { cashBuyRequest,cashUseRequest,type CashCatalog,type ShopReply,type ShopPrice,type StoredCashItem } from './shops_wire';
const itemKey=(raw:number[])=>({index:((raw[5]>>4)*512)+(raw[0]|((raw[3]&128)<<1)),level:(raw[1]>>3)&15,excellent:raw[3]&63});
export class NativeShops {
 private connection:unknown;private character='';private epoch=0;online=false;
 mode:'pc'|'cash'|null=null;accepted=false;message='';pending:string|null=null;
 pc:Extract<ShopReply,{kind:'pcBalance'}>|null=null;coins:number[]|null=null;pcFresh=false;coinsFresh=false;
 rows:{slot:number;item:number[]}[]=[];priceRows:ShopPrice[]=[];
 version:number[]|null=null;catalog:CashCatalog|null=null;catalogError='';
 stored:StoredCashItem[]=[];page:{total:number;count:number;page:number;maximum:number}|null=null;inventoryType=83;
 private awaitingPage=false;private expectedItems:number|null=null;
 periods=new Map<number,number>();
 constructor(private readonly send:(p:DataView)=>boolean,private readonly commit:(kind:string,p:DataView)=>boolean,private readonly confirm:(kind:string)=>void,private readonly blocked:()=>boolean){makeAutoObservable<NativeShops,'connection'>(this,{connection:false},{autoBind:true});}
 context(character:string,online:boolean,connection:unknown){
  if(this.character===character&&this.online===online&&this.connection===connection)return;
  this.character=character;this.online=online;this.connection=connection;this.epoch++;this.mode=null;this.accepted=false;this.pending=null;this.pc=null;this.coins=null;this.rows=[];this.priceRows=[];this.version=null;this.catalog=null;this.catalogError='';this.stored=[];this.page=null;this.awaitingPage=false;this.expectedItems=null;this.message='';this.pcFresh=this.coinsFresh=false;this.periods.clear();
 }
 get interfaceOpen(){return this.mode!==null;}
 get catalogToken(){return `${this.epoch}:${this.version?.join('.')??''}`;}
 setCatalog(token:string,data:CashCatalog){if(token!==this.catalogToken||!this.online||!this.version)return false;this.catalog=data;this.catalogError='';return true;}
 catalogFailed(token:string){if(token===this.catalogToken){this.catalog=null;this.catalogError='Chưa có danh mục đúng phiên bản máy chủ.';}}
 preview(mode:'pc'|'cash'){
  if(this.online||this.pending||this.mode)return false;
  this.mode=mode;this.accepted=false;
  this.message='Xem ngoại tuyến. Giao dịch chỉ mở sau khi máy chủ xác nhận.';
  return true;
 }
 openPc(){if(!this.online||this.mode||this.blocked()||!this.send(shortRequest(0xd0,6)))return false;this.mode='pc';this.accepted=false;this.rows=[];this.priceRows=[];this.message='Đang chờ máy chủ mở Shop Danh Vọng.';this.send(shortRequest(0xd2,1));return true;}
 openCash(){if(!this.online||this.mode||this.blocked()||!this.send(shortRequest(0xd2,2,new Uint8Array([0]))))return false;this.mode='cash';this.accepted=false;this.message='Đang chờ máy chủ mở CashShop.';this.send(shortRequest(0xd2,1));return true;}
 close(){if(this.pending)return false;if(this.online&&this.mode)this.send(this.mode==='pc'?new DataView(new Uint8Array([0xc1,3,0x31]).buffer):shortRequest(0xd2,2,new Uint8Array([1])));this.mode=null;this.accepted=false;this.awaitingPage=false;this.expectedItems=null;return true;}
 refreshCoins(){return this.online&&this.send(shortRequest(0xd2,1));}
 stock(rows:{slot:number;item:number[]}[]){if(this.mode==='pc'&&this.accepted){this.rows=rows;this.priceRows=[];}}
 prices(rows:ShopPrice[]){if(this.mode==='pc'&&this.accepted)this.priceRows=rows;}
 priceFor(slot:number){const row=this.rows.find(r=>r.slot===slot);if(!row)return null;const key=itemKey(row.item);return this.priceRows.find(p=>p.index===key.index&&p.level===key.level&&p.excellent===key.excellent)??null;}
 canBuyPc(slot:number){const p=this.priceFor(slot);if(!p||!this.accepted||this.mode!=='pc'||this.pending||this.blocked()||!this.pcFresh||!this.pc||this.pc.bought>=this.pc.maximum)return false;
  const pc=p.type===4?p.value:p.type===5?p.second:0,wc=p.type===5?p.value:0;return [4,5].includes(p.type)&&this.pc.points>=pc&&(!wc||(this.coinsFresh&&!!this.coins&&this.coins[0]>=wc));}
 buyPc(slot:number){if(!this.canBuyPc(slot)||!this.commit('pcBuy',shortRequest(0xd0,5,new Uint8Array([slot]))))return false;this.pending='pcBuy';this.pcFresh=this.coinsFresh=false;this.message='Đang chờ xác nhận mua.';return true;}
 buyCash(main:number,product=0,gift?:{name:string;text:string}){
  const p=this.catalog?.packages.find(p=>p.main===main);if(!p||!this.accepted||this.mode!=='cash'||this.pending||this.blocked()||!p.sale||(gift&&!p.gift)||!this.coinsFresh||!this.coins)return false;
  const option=product?this.catalog?.products.find(r=>r.main===product&&p.prices.includes(product)&&p.products.includes(r.base)):null;
  if(product&&!option)return false;const price=option?.price??p.price,coin=p.coin===508?0:p.coin===509?1:p.coin===0?2:-1;
  if(coin<0||this.coins[coin]<price)return false;
  try{if(!this.commit(gift?'cashGift':'cashBuy',cashBuyRequest({main:p.main,category:p.category,product,item:p.item,coin:p.coin,mileage:p.mileage},gift)))return false;}catch{return false;}
  this.pending=gift?'cashGift':'cashBuy';this.coinsFresh=false;this.message='Đang chờ máy chủ xác nhận giao dịch.';return true;
 }
 queryPage(type:number,page:number){if(!this.online||this.mode!=='cash'||!this.accepted||this.awaitingPage||this.pending||![71,83].includes(type)||!Number.isInteger(page)||page<0||page>65535)return false;
  const body=new DataView(new ArrayBuffer(5));body.setUint32(0,page,true);body.setUint8(4,type);if(!this.send(shortRequest(0xd2,5,new Uint8Array(body.buffer))))return false;
  this.inventoryType=type;this.awaitingPage=true;this.expectedItems=null;this.stored=[];this.page=null;return true;}
 claim(index:number){const item=this.stored[index];if(!item||this.awaitingPage||!this.page||!this.catalog||this.mode!=='cash'||!this.accepted||this.pending||this.blocked())return false;
  const definition=this.catalog.products.find(p=>p.base===item.productBase&&p.main===item.productMain);if(!definition)return false;
  if(!this.commit('cashUse',cashUseRequest({base:item.base,main:item.main,item:definition.item,type:item.type})))return false;this.pending='cashUse';this.message='Đang chờ máy chủ chuyển vật phẩm vào hành trang.';return true;}
 receive(p:ShopReply){if(!this.online)return;
  if(p.kind==='pcBalance'){this.pc=p;if(!this.pending)this.pcFresh=true;return;}
  if(p.kind==='cashBalance'){this.coins=p.coins;if(!this.pending)this.coinsFresh=true;return;}
  if(p.kind==='cashVersion'){if(this.version?.join('.')!==p.version.join('.')){this.version=p.version;this.catalog=null;this.catalogError='';}return;}
  if(p.kind==='pcOpen'&&this.mode==='pc'){this.accepted=p.result===0;this.message=this.accepted?'Shop đã mở.':`Không mở được Shop Danh Vọng (mã ${p.result}).`;return;}
  if(p.kind==='cashOpen'&&this.mode==='cash'){this.accepted=p.result===1;this.message=this.accepted?'CashShop đã mở.':`CashShop chưa mở (mã ${p.result}).`;return;}
  if(['pcBuy','cashBuy','cashGift','cashUse'].includes(p.kind)&&'result' in p){if(this.pending!==p.kind)return;this.confirm(p.kind);this.pending=null;this.message=p.result===0?'Máy chủ đã xác nhận thành công.':`Giao dịch bị từ chối (mã ${p.result}).`;
   this.refreshCoins();if(this.mode==='cash')this.queryPage(this.inventoryType,this.page?.page??0);return;}
  if(p.kind==='cashPage'&&this.awaitingPage&&this.expectedItems===null){this.page=p;this.expectedItems=p.count;if(!p.count)this.awaitingPage=false;return;}
  if(p.kind==='cashItem'&&this.awaitingPage&&this.expectedItems!==null){if(this.stored.some(r=>r.base===p.item.base&&r.main===p.item.main))return;this.stored.push(p.item);if(this.stored.length===this.expectedItems)this.awaitingPage=false;return;}
  if(p.kind==='cashPeriod')this.periods.set(p.slot,p.seconds);
 }
}

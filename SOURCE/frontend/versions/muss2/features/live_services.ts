import { makeAutoObservable } from 'mobx';
import { BaseClass } from '@/core/types';
import { shortRequest } from './extras_wire';
import { customRequest } from './wire';

// NewUINapTichLuy.cpp:246, 374-435. These are previews, never an award or a balance.
export const offerings=[50000,150000,350000,850000] as const;
export function rewardIcons(cls:BaseClass) {
  const wizard=cls===BaseClass.Wizard, elf=cls===BaseClass.Elf, lord=cls===BaseClass.DarkLord;
  const wing=wizard?133:elf?132:lord?130:134;
  const set=wizard?35:elf?36:lord?27:cls===BaseClass.Knight?16:37;
  return [[13*512+80,14*512+57],[13*512+64,14*512+171,14*512+22],[12*512+wing,14*512+52],
    [13*512+3,...(set===37?[8,9,10,11]:[7,8,9,10,11]).map(group=>group*512+set)]];
}
// ThuongNhanMoss.cpp:73 charges before the draw. The shipped GS has no price reply.
export const confirmedMossPrice:number|null=null;
export const mossCatalog=[[14,11,0],[14,11,8],[14,11,9],[14,11,10],[14,11,11],[14,11,12],[13,31,0],[14,13,0],[14,14,0],[12,15,0]] as const;

// FEventCTCMiniNew.h:9-28. Byte 15 is alignment padding. ShowAnh can be unset on first entry.
export function readMini(p:DataView){
  if(p.byteLength<5||p.getUint8(0)!==193||p.getUint8(1)!==p.byteLength||p.getUint8(2)!==243)return null;
  if(p.getUint8(3)===50&&p.byteLength===5&&p.getUint8(4)===1)return {kind:'invite'} as const;
  if(p.getUint8(3)!==51||p.byteLength!==20)return null;
  const seconds=p.getInt32(4,true), flags=Array.from({length:7},(_,i)=>p.getUint8(8+i));
  if(seconds<0||seconds>86400||flags.some(n=>n>1))return null;
  return {kind:'state',seconds,gates:flags.slice(0,3),towers:flags.slice(3),banner:p.getUint32(16,true)===2?2:0} as const;
}
type Mini=Extract<ReturnType<typeof readMini>,{kind:'state'}>;
type Context={send:(p:DataView)=>boolean;busy:()=>boolean;map:()=>number;commit:(p:DataView)=>boolean;confirmed:()=>void};
export class LiveServices {
  page:'moss'|'total'|'preview'|null=null;
  show(page:'moss'|'total'|'preview'|null){if(!this.invited)this.page=page;}
  invited=false;
  entered=false;
  mini:(Mini&{until:number;bannerAt:number})|null=null;
  total:{mask:number;amount:number}|null=null;
  pending:number|null=null;
  constructor(readonly ctx:Context){makeAutoObservable(this,{ctx:false},{autoBind:true});}
  reset(){
    this.page=null;this.invited=false;this.entered=false;this.mini=null;this.total=null;this.pending=null;
  }
  warp(){
    this.close();
    if(this.ctx.map()!==88)this.mini=null;
  }
  close(){this.page=null;this.invited=false;this.entered=false;}
  enter(slot:number){
    if(!this.invited||this.entered||this.ctx.busy()||!Number.isInteger(slot)||slot<0||slot>3)return;
    // CB_CTCMini.cpp:42-51. The fifth gate belongs to the defenders.
    if(this.ctx.send(shortRequest(250,57,Uint8Array.of(slot))))this.entered=true;
  }
  receive(p:DataView){
    const v=readMini(p);
    if(!v)return;
    if(v.kind==='invite'){
      if(this.ctx.map()!==88&&!this.invited){this.page=null;this.invited=true;this.entered=false;}
      return;
    }
    if(this.ctx.map()!==88&&!this.entered)return;
    this.close();
    const now=Date.now();
    this.mini={...v,until:now+v.seconds*1000,bannerAt:v.banner===2?(this.mini?.bannerAt||now):0};
  }
  totalSnapshot(mask:number,amount:number){
    if(!Number.isInteger(mask)||mask<0||mask>15||!Number.isSafeInteger(amount)||amount<0||amount>0x7fffffff)return;
    if(this.total&&((mask&this.total.mask)!==this.total.mask||amount<this.total.amount))return;
    this.total={mask,amount};
    if(this.pending!==null&&(mask&(1<<this.pending))!==0){
      this.pending=null;this.ctx.confirmed();
    }
  }
  ready(i:number){
    const t=this.total;
    return !!t&&Number.isInteger(i)&&i>=0&&i<4&&this.pending===null&&
      !this.ctx.busy()&&t.amount>=offerings[i]&&!(t.mask&(1<<i));
  }
  claim(i:number){
    if(this.ready(i)&&this.ctx.commit(customRequest(20,0,i)))this.pending=i;
  }
}

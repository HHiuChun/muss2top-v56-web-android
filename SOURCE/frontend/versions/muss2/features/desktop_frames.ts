import { shortRequest } from './extras_wire';

function integer(n:number,min:number,max:number) {
  if(!Number.isInteger(n)||n<min||n>max) throw RangeError('Invalid PC field');
  return n;
}
export function templeEnter(level:number,slot:number) {
  return shortRequest(191,0,Uint8Array.of(integer(level,1,6),integer(slot,12,255)));
}
export function templeSkill(id:number,target:number,dir:number) {
  integer(target,0,65535);
  return shortRequest(191,2,Uint8Array.of(0,integer(id,210,213),target>>8,target,integer(dir,0,255)));
}
export function firstCharge(id=0) {
  const p=shortRequest(251,81,new Uint8Array(8));
  p.setInt32(4,id?1:0,true);
  p.setInt32(8,integer(id,0,3),true);
  return p;
}
export function inspectHero(name:string) {
  if(!/^\w{1,10}$/.test(name)) throw RangeError('Character name');
  const p=shortRequest(251,52,new Uint8Array(20));
  for(let i=0;i<name.length;i++) p.setUint8(12+i,name.charCodeAt(i));
  return p;
}
export type Mark={map:number;x:number;y:number};
export function trainingTarget(mark:Mark|null,map:number,level:number|null,blocked:boolean) {
  if(!mark||blocked||!level||level<1||mark.map!==map||![mark.x,mark.y].every(v=>Number.isInteger(v)&&v>=0&&v<256))return null;
  return {x:mark.x,y:mark.y};
}

export function readDesktop(p:DataView) {
  const n=p.byteLength;
  if(n<5) return null;
  const marker=p.getUint8(0),wide=marker===194||marker===196;
  if((!wide&&marker!==193&&marker!==195)||(wide?p.getUint16(1):p.getUint8(1))!==n)return null;
  const b=(i:number)=>p.getUint8(i), w=(i:number)=>p.getUint16(i,true), d=(i:number)=>p.getUint32(i,true);
  const text=(start:number,count:number)=>{
    let s='';
    for(let i=start;i<start+count&&b(i);i++)if(b(i)>=32)s+=String.fromCharCode(b(i));
    return s;
  };
  const code=p.getUint16(wide?3:2);
  if(wide) {
    if(code===0xfff6&&n===80&&d(8)<=3&&d(12)<=3&&d(16)<=3) {
      const tiers=Array.from({length:d(8)},(_,i)=>{
        const k=20+i*20;
        return {id:d(k),price:d(k+4),expires:d(k+8),type:d(k+12),level:d(k+16)};
      });
      return {kind:'charge',completed:d(12),claimed:d(16),tiers} as const;
    }
    if(code===0xfb60&&n===404) {
      const items=Array.from({length:15},(_,i)=>({type:p.getInt16(40+i*2,true),durability:b(70+i),level:(b(86+i*12)>>3)&15,time:d(268+i*4)}));
      return {kind:'inspect',result:b(5),classId:b(6),name:text(7,10),guild:text(18,8),reset:d(28),points:d(32),level:d(36),items,
        stats:Array.from({length:19},(_,i)=>d(328+4*i))} as const;
    }
    return null;
  }
  switch(code) {
    case 0xbf00: if(n===5)return {kind:'templeEntry',result:b(4)} as const;break;
    case 0xbf01: if(n>=14&&b(13)<=10&&n===14+6*b(13)){
      const members=Array.from({length:b(13)},(_,i)=>{
        const k=14+6*i;
        return {id:w(k),map:b(k+2),x:b(k+3),y:b(k+4)};
      });
      return {kind:'battle',time:w(4),owner:w(6),x:b(8),y:b(9),blue:b(10),red:b(11),team:b(12),members} as const;
    }break;
    case 0xbf02: if(n===12)return {kind:'skill',result:b(4),skill:p.getUint16(5),actor:w(8),target:w(10)} as const;break;
    case 0xbf03: if(n===10)return {kind:'counts',counts:Array.from({length:6},(_,i)=>b(4+i))} as const;break;
    case 0xbf04: if(n>=7&&b(6)<=10&&n===7+20*b(6)){
      const players=Array.from({length:b(6)},(_,i)=>{
        const k=7+20*i;
        return {name:text(k,10),map:b(k+10),team:b(k+11),classId:b(k+12),experience:d(k+16)};
      });
      return {kind:'result',blue:b(4),red:b(5),players} as const;
    }break;
    case 0xbf06: if(n===5)return {kind:'points',value:b(4)} as const;break;
    case 0xbf07: if(n===8)return {kind:'end',skill:p.getUint16(4),actor:w(6)} as const;break;
    case 0xbf08: if(n===16)return {kind:'owner',id:w(4),name:text(6,10)} as const;break;
    case 0xbf09: if(n===6)return {kind:'phase',level:b(4),state:b(5)} as const;break;
    case 0xf702: if(n===12)return {kind:'empireEntry',state:b(4),level:b(5),stage:b(6),count:b(7),time:d(8)} as const;break;
    case 0xf704: if(n===16)return {kind:'guardian',state:b(4),level:b(5),stage:b(6),time:d(8),count:b(12)} as const;break;
    case 0xf706: if(n===12)return {kind:'reward',result:b(4),experience:d(8)} as const;break;
    case 0xf807: if(n===24)return {kind:'gens',family:d(4),rank:d(8),symbol:d(12),contribution:d(16),next:d(20)} as const;break;
  }
  return null;
}
export type DesktopFrame=NonNullable<ReturnType<typeof readDesktop>>;
export type Frame<K extends DesktopFrame['kind']>=Extract<DesktopFrame,{kind:K}>;
export function canCollect(r:Frame<'charge'>,id:number,now:number) {
  const tier=r.tiers.find(t=>t.id===id);
  return Boolean(tier&&id===r.claimed+1&&id<=r.completed&&id>=1&&id<=3&&tier.expires>now);
}

export function validTradeFrame(p:DataView,head:number,open:boolean) {
  const size=[13,20,4,16,4,8,4,4][head-54];
  if(!size||p.byteLength!==size||![193,195].includes(p.getUint8(0))||p.getUint8(1)!==size||p.getUint8(2)!==head)return false;
  if(head<=55)return !open&&(head===54||p.getUint8(3)<=1);
  if(!open)return false;
  if(head<=57)return p.getUint8(3)<32;
  if(head===58)return p.getUint8(3)===1;
  if(head===59)return p.getUint32(4,true)<100000000;
  if(head===60)return p.getUint8(3)<=2;
  return true;
}

import { validLuckyIngredient } from '@/modules/chaos_mix/lucky';
import { makeAutoObservable } from 'mobx';

// Native x86 layouts in Protocol.h, DSProtocol.h, CastleSiege.h and LuckyCoin.h.
const short:Record<number,Record<number,number>>={
  178:{0:46,1:13,2:14,3:19,4:17,5:16,6:24,7:24,8:15,9:10,16:13,17:7,18:8,19:7,
    20:9,21:12,22:5,23:5,24:13,25:5,27:5,29:8,30:6,31:6,32:26},
  183:{0:8,1:10,2:7},185:{3:20,5:5},191:{11:8,12:12,13:5},
};
const stride:Record<number,number>={179:28,180:14,181:16,182:2,187:3};
export function siegeFrame(p:DataView) {
  const n=p.byteLength;
  if(n<4) return null;
  const h=p.getUint8(0);
  if(h===193||h===195){
    const code=p.getUint8(2),sub=p.getUint8(3);
    if(p.getUint8(1)!==n||short[code]?.[sub]!==n) return null;
    return {code,sub,base:0,count:0,step:0};
  }
  if((h!==194&&h!==196)||p.getUint16(1)!==n) return null;
  const code=p.getUint8(3),step=stride[code],base=code>=182?8:12;
  if(!step||n<base) return null;
  const count=p.getUint32(base-4,true);
  if(count>(base===8?1024:100)||base+step*count!==n) return null;
  return {code,sub:-1,base,count,step};
}
export function command(code:number,...data:number[]){
  return new DataView(Uint8Array.of(193,3+data.length,code,...data).buffer);
}
const be=(v:number)=>[v>>>24,v>>>16&255,v>>>8&255,v&255];
const le=(v:number)=>be(v).reverse();
const num=(v:number,max:number)=>Number.isInteger(v)&&v>=0&&v<=max;
const pad=(n:number)=>String(n).padStart(2,'0');
function date(p:DataView,i:number) {
  const u=(n:number)=>p.getUint8(i+n),year=p.getUint16(i);
  if(!year||!u(2)||!u(3)||u(2)>12||u(3)>31||u(4)>23||u(5)>59) return '-';
  return pad(u(3))+'/'+pad(u(2))+'/'+year+' '+pad(u(4))+':'+pad(u(5));
}
function nameAt(p:DataView,i:number,n=8){
  return new TextDecoder().decode(new Uint8Array(p.buffer,p.byteOffset+i,n)).split('\0')[0].trim();
}
export function luckyMaterial(kind:number,group:number,id:number){
  return validLuckyIngredient(kind,group,id);
}
export const phases=['Chờ đăng ký','Đăng ký công thành','Chờ nộp dấu','Nộp Dấu hiệu Chúa tể','Xét duyệt','Công bố danh sách','Chuẩn bị','Đang giao chiến','Kết thúc','Hết chu kỳ'];
type GuildRow={name:string;side:number;marks:number;out:boolean;score:number};
type Dot={x:number;y:number;type:number};
type ItemRef={slot:number;type:number;level:number;fingerprint:string};
export type Fort={kind:number;id:number;def:number;regen:number;max:number;hp:number;x:number;y:number;live:boolean};
type Order={text:string;packet:DataView;check:()=>boolean};
type Station=0|5|12|13|32|37|38|100|101|102;
const now=()=>Date.now();
const blank=()=>({
  hunt:null as {role:number;available:boolean;price:number;max:number;unit:number}|null,
  npc:0 as Station,tab:0,note:'',prompt:null as Order|null,pending:null as Order|null,since:0,
  coins:null as number|null,gold:null as string|null,chaos:0,store:0,
  status:null as {stage:number;start:string;from:string;until:string;guild:string;master:string;left:number;at:number}|null,
  registered:null as boolean|null,marks:0,rank:0,guilds:[] as GuildRow[],allies:[] as GuildRow[],
  forts:[] as Fort[],side:0,active:false,alarm:0,notice:'',noticeAt:0,
  switches:{} as Record<number,string>,crown:'',gate:-1,weapon:-1,weaponType:0,
  map:false,units:[] as Dot[],buildings:[] as Dot[],signal:null as (Dot&{at:number})|null,
  impact:null as (Dot&{at:number})|null,progress:0,claimAt:0,holder:'',uncertain:false,
});
type Snapshot=ReturnType<typeof blank>;
export class Siege {
  declare npc:Snapshot['npc'];
  declare tab:Snapshot['tab'];
  declare note:Snapshot['note'];
  declare prompt:Snapshot['prompt'];
  declare pending:Snapshot['pending'];
  declare since:Snapshot['since'];
  declare coins:Snapshot['coins'];
  declare gold:Snapshot['gold'];
  declare chaos:Snapshot['chaos'];
  declare store:Snapshot['store'];
  declare status:Snapshot['status'];
  declare registered:Snapshot['registered'];
  declare marks:Snapshot['marks'];
  declare rank:Snapshot['rank'];
  declare guilds:Snapshot['guilds'];
  declare allies:Snapshot['allies'];
  declare forts:Snapshot['forts'];
  declare side:Snapshot['side'];
  declare active:Snapshot['active'];
  declare alarm:Snapshot['alarm'];
  declare notice:Snapshot['notice'];
  declare noticeAt:Snapshot['noticeAt'];
  declare switches:Snapshot['switches'];
  declare crown:Snapshot['crown'];
  declare gate:Snapshot['gate'];
  declare weapon:Snapshot['weapon'];
  declare weaponType:Snapshot['weaponType'];
  declare map:Snapshot['map'];
  declare units:Snapshot['units'];
  declare buildings:Snapshot['buildings'];
  declare signal:Snapshot['signal'];
  declare impact:Snapshot['impact'];
  declare progress:Snapshot['progress'];
  declare hunt:Snapshot['hunt'];
  declare claimAt:number;
  declare uncertain:boolean;
  get lockMessage(){return 'Chưa rõ kết quả. Đăng nhập lại để đồng bộ trước khi thao tác tiếp.';}
  claimTime(time:number){
    return Math.min(60000,Math.max(0,this.progress+(this.claimAt?Math.max(0,time-this.claimAt):0)));
  }
  declare holder:Snapshot['holder'];
  constructor(readonly send:(p:DataView)=>boolean,readonly blocked:()=>boolean,readonly items:()=>ItemRef[]){
    Object.assign(this,blank());
    makeAutoObservable(this,{send:false,blocked:false,items:false},{autoBind:true});
  }
  reset(){Object.assign(this,blank());}
  open(n:Station){
    if(this.pending||this.npc===n)return;
    if(this.npc)this.close();
    this.npc=n;this.prompt=null;this.note='';this.tab=0;
    if(n===13){this.status=null;this.registered=null;this.guilds=[];this.allies=[];this.send(command(178,0));}
    if(n===12){this.forts=[];this.gold=null;this.refreshForts();this.send(command(178,8));}
    if(n===32){this.coins=null;this.send(command(191,11));}
  }
  refreshForts(){if(this.npc===12){this.send(command(179,1));this.send(command(179,2));}}
  close(){
    if(this.pending){
      if(now()-this.since<12000)return;
      this.uncertain=true;
      this.pending=null;
    }
    if(this.npc===12||this.npc===38)this.send(command(135));
    else if(this.npc&&this.npc!==102)this.send(command(49));
    this.hunt=null;this.npc=0;this.prompt=null;this.gate=-1;this.weapon=-1;this.note='';
  }
  handoff(){this.npc=0;this.prompt=null;}
  switchTab(n:number){this.tab=n;this.prompt=null;this.note='';}
  cancel(){this.prompt=null;}
  ask(text:string,packet:DataView,check=()=>true){
    if(!this.npc||this.prompt||this.pending)return;
    if(this.uncertain){this.note=this.lockMessage;return;}
    if(this.blocked()||!check()){this.note='Hãy kết thúc thao tác đang chờ trước.';return;}
    this.prompt={text,packet,check};
  }
  confirm(){
    const order=this.prompt;
    if(!order||this.pending||this.uncertain||!this.npc)return;
    this.prompt=null;
    if(this.blocked()||!order.check()){this.note='Dữ liệu đã thay đổi. Vui lòng kiểm tra lại.';return;}
    this.since=now();this.pending=order;this.note='';
    if(!this.send(order.packet)){this.pending=null;this.note='Mất kết nối.';return;}
    if(order.packet.getUint8(2)===191&&order.packet.getUint8(3)===23){
      this.pending=null;this.handoff(); // Julia gets a map transition, no separate receipt.
    }
  }
  get seal(){return this.items().find(i=>i.slot>=12&&i.slot<76&&i.type===14*512+21&&i.level===3);}
  get coin(){return this.items().find(i=>i.slot>=12&&i.type===14*512+100);}
  registerCoin(){
    const item=this.coin;
    if(this.npc!==32||!item||this.coins===null)return;
    this.ask('Gửi 1 Đồng xu may mắn?',command(191,12),()=>this.coin?.fingerprint===item.fingerprint);
  }
  trade(n:number){
    const balance=this.coins;
    if(this.npc!==32||balance===null||balance<n||![10,20,30].includes(n))return;
    this.ask('Đổi '+n+' xu lấy phần thưởng?',command(191,13,...le(n)),()=>this.coins===balance);
  }
  enroll(){
    if(this.npc!==13||this.status?.stage!==1||this.registered===null)return;
    const reg=this.registered;
    this.ask(reg?'Hủy đăng ký công thành?':'Đăng ký bang hội công thành?',reg?command(178,2,1):command(178,1),
      ()=>this.registered===reg&&this.status?.stage===1);
  }
  mark(){
    const i=this.seal;
    if(!i||this.npc!==13||!this.registered||this.status?.stage!==3)return;
    this.ask('Nộp Dấu hiệu Chúa tể?',command(178,4,i.slot-12),()=>this.seal?.fingerprint===i.fingerprint&&this.seal?.slot===i.slot&&this.status?.stage===3);
  }
  enterHunt(){
    const h=this.hunt;
    if(this.npc!==102||!h||(!h.available&&h.role===1))return;
    const charge=h.role===1?h.price:0;
    this.ask('Vào Bãi Săn với phí '+charge.toLocaleString('vi-VN')+' Zen theo thông báo của lính gác?',
      command(185,5,...le(charge)),()=>this.hunt===h);
  }
  accessHunt(){
    const h=this.hunt;
    if(this.npc!==102||h?.role!==3)return;
    this.ask(h.available?'Đóng Bãi Săn với khách?':'Mở Bãi Săn cho khách?',
      command(178,31,h.available?0:1),()=>this.hunt===h);
  }
  tax(kind:number,n:number){
    if(this.npc!==12||this.gold===null||![1,2,3].includes(kind)||!num(n,kind===3?300000:3))return;
    this.ask('Đổi '+['','thuế Chaos','thuế cửa hàng','phí Bãi Săn'][kind]+' thành '+n+(kind===3?' Zen?':'%?'),command(178,9,kind,...be(n)));
  }
  withdraw(n:number){
    const balance=this.gold;
    if(this.npc!==12||balance===null||!num(n,2000000000)||!n||BigInt(n)>BigInt(balance))return;
    this.ask('Rút '+n.toLocaleString('vi-VN')+' Zen từ ngân khố?',command(178,16,...be(n)),()=>this.gold===balance);
  }
  fort(f:Fort,mode:number){
    if(this.npc!==12||!this.forts.includes(f)||![277,283].includes(f.kind))return;
    const next=(f.kind===277?[2500000,3500000,5200000]:[2200000,3400000,5000000]).find(h=>h>f.max);
    const value=mode===1?f.def+1:mode===2?f.regen+1:next;
    if(!num(mode,4)||(!f.live)!==(mode===0)||(mode===2&&f.kind!==283))return;
    if(mode>0&&mode<4&&(!value||(mode!==3&&value>3)))return;
    const code=mode===0?5:mode===4?6:7;
    this.ask(['Xây lại','Tăng phòng thủ','Tăng hồi phục','Tăng sinh lực','Sửa chữa'][mode]+(f.kind===277?' cổng ':' tượng ')+f.id+'? Tiêu hao tài nguyên theo máy chủ.',
      command(178,code,...le(f.kind),...le(f.id),...(code===7?[...le(mode),...le(value??0)]:[])),()=>this.forts.includes(f));
  }
  alert(text:string){this.notice=text;this.noticeAt=now();}
  minimap(){
    if(this.map){this.send(command(178,28));this.map=false;this.units=[];this.buildings=[];}
    else if(this.active&&this.side)this.send(command(178,27));
  }
  order(team:number,x:number,y:number,kind:number){
    if(this.map&&this.active&&this.side&&[team,x,y,kind].every(n=>num(n,255)))this.send(command(178,29,team,x,y,kind));
  }
  receive(p:DataView){
    const frame=siegeFrame(p);
    if(!frame)return;
    const {code,sub,base,step,count}=frame;
    const u=(i:number)=>p.getUint8(i),int=(i:number)=>p.getInt32(i,true),result=u(4);
    if(step){
      if(base===12&&result!==1){this.note='Máy chủ chưa có danh sách.';return;}
      const rows=Array.from({length:count},(_,i)=>base+step*i);
      if(code===179&&this.npc===12){
        const list=rows.map(i=>({kind:int(i),id:int(i+4),def:int(i+8),regen:int(i+12),max:int(i+16),hp:int(i+20),x:u(i+24),y:u(i+25),live:u(i+26)===1}));
        if(list.some(f=>![277,283].includes(f.kind)||f.id<0||f.max<0||f.hp<0))return;
        this.forts=this.forts.filter(f=>!list.some(b=>b.kind===f.kind)).concat(list);
      }else if(this.npc===13&&code===180)this.guilds=rows.map(i=>({name:nameAt(p,i),marks:p.getUint32(i+8),out:!!u(i+12),score:0,side:0}));
      else if(this.npc===13&&code===181)this.allies=rows.map(i=>({name:nameAt(p,i+2),marks:0,out:false,score:int(i+12),side:u(i)}));
      else if(this.map&&code===182)this.units=rows.map(i=>({x:u(i),y:u(i+1),type:0}));
      else if(this.map&&code===187)this.buildings=rows.map(i=>({x:u(i+1),y:u(i+2),type:u(i)}));
      return;
    }
    const pending=this.pending?.packet;
    const matched=!!pending&&pending.getUint8(2)===code&&pending.getUint8(3)===sub;
    if(matched){
      if(code===178&&sub>=5&&sub<=7&&(int(8)!==pending.getInt32(4,true)||int(12)!==pending.getInt32(8,true))&&result===1)return;
      if(code===178&&sub===9&&result===1&&u(5)!==pending.getUint8(4))return;
      if(code===178&&sub===31&&result===1&&u(5)!==pending.getUint8(4))return;
      if(code===178&&sub===18&&result===1&&(u(5)!==pending.getUint8(4)||p.getUint16(6)!==this.gate))return;
      if(code===183&&(result!==1||p.getUint16(5)!==this.weapon))return;
      this.pending=null;this.note=result===1?'Thao tác thành công.':'Máy chủ từ chối ('+result+').';
    }
    if(code===191){
      if(this.npc!==32)return;
      if(sub===11&&!this.pending)this.coins=p.getUint32(4,true);
      if(matched&&result===1&&sub===12)this.coins=p.getUint32(8,true);
      if(matched&&sub===13){this.coins=null;this.send(command(191,11));}
      return;
    }
    if(code===183){
      if(sub===0&&result===1&&!this.npc&&[1,2].includes(u(5))){this.open(101);this.weapon=p.getUint16(6);this.weaponType=u(5);}
      if(sub===1&&[1,2].includes(result))this.impact={type:u(7),x:u(8),y:u(9),at:now()};
      if(sub===2)this.impact={type:result,x:u(5),y:u(6),at:now()};
      return;
    }
    if(code===185){
      if(sub===3&&(!this.npc||this.npc===102)&&!this.pending){
        const price=int(8),max=int(12),unit=int(16);
        if(![1,2,3].includes(result)||u(5)>1||!num(price,max)||!num(max,300000)||unit<=0||unit>max)return;
        this.open(102);
        this.hunt={role:result,available:!!u(5),price,max,unit};
      }
      if(sub===5&&matched){
        this.alert(result===1?'Vào Bãi Săn.':'Không thể vào Bãi Săn.');
        if(result===1)this.close();
      }
      return;
    }
    switch(sub){
      case 0:
        if(this.npc!==13)return;
        if(result!==1&&result!==2){this.note='Không lấy được lịch công thành.';return;}
        this.status={stage:p.getInt8(5),from:date(p,6),until:date(p,12),start:date(p,18),guild:nameAt(p,24),master:nameAt(p,32,10),left:p.getInt32(42),at:now()};
        this.send(command(178,3));this.send(command(this.status.stage>=5?181:180));break;
      case 1:case 2:case 4:
        if(matched&&result===1){this.registered=null;this.send(command(178,3));this.send(command(180));}break;
      case 3:
        if(this.npc!==13)return;
        this.registered=result===1&&!u(17);this.marks=result===1?p.getUint32(13):0;this.rank=result===1?u(18):0;break;
      case 5:case 6:case 7:
        if(matched){this.forts=[];this.refreshForts();}break;
      case 8:
        if(this.npc===12&&result===1){this.chaos=u(5);this.store=u(6);this.gold=p.getBigUint64(7).toString();}
        else if(this.npc===12)this.note='Không có quyền xem ngân khố.';break;
      case 9:case 16:if(matched){this.gold=null;this.send(command(178,8));}break;
      case 17:if(result===1&&!this.npc){this.open(100);this.gate=p.getUint16(5);}break;
      case 18:if(matched&&result===1)this.close();break;
      case 19:if(this.active)this.alert('Cổng '+p.getUint16(5)+(result?' đã mở':' đã đóng'));break;
      case 20:{
        const message=['Đã nhả công tắc','Đang giữ công tắc','Công tắc đã có người giữ'][u(8)];
        if(message)this.alert(message);
        break;
      }
      case 21:{
        const message=['Đang đăng quang','Đăng quang thành công','Đăng quang bị ngắt','Đã có người đăng quang'][result];
        if(!message)return;
        this.progress=result===0||result===2?Math.min(60000,p.getUint32(8,true)):0;
        this.claimAt=result===0?now():0;
        this.alert(message);break;
      }
      case 22:{
        const text=['Đã gỡ bảo vệ','Đang được bảo vệ','Đã chiếm thành'][result];
        if(!text)return;
        this.crown=text;
        if(result!==0){this.claimAt=0;this.progress=0;}
        this.alert('Vương miện · '+text);break;
      }
      case 23:
        if(result>1)return;
        this.active=result===1;
        if(!this.active){
          this.map=false;this.switches={};this.alarm=0;this.crown='';this.holder='';this.signal=null;
          this.units=[];this.buildings=[];this.claimAt=0;this.progress=0;this.side=0;this.impact=null;
        }break;
      case 24:
        if(result>1)return;
        this.holder=nameAt(p,5);
        this.alert(this.holder+(result?' đã chiếm thành':' đang giữ thành'));break;
      case 25:
        if(result>4)return;
        this.side=result;
        if(!this.side){this.map=false;this.units=[];this.buildings=[];this.signal=null;}
        break;
      case 27:this.map=result===1&&this.active&&!!this.side;if(!this.map)this.alert('Không có quyền chỉ huy.');break;
      case 29:if(!this.active||!this.side)return;this.signal={type:u(7),x:u(5),y:u(6),at:now()};break;
      case 30:if(u(5)<60)this.alarm=now()+(result*60+u(5))*60000;break;
      case 31:
        if(matched&&this.hunt&&result===1)this.hunt={...this.hunt,available:!!u(5)};
        break;
      case 32:this.switches[p.getUint16(4)]=u(6)?nameAt(p,8)+' · '+nameAt(p,16,10):'Trống';break;
    }
  }
}

// Viewport.cpp packs the build stage and alliance into the high nibble
// of 278. Preserve every other type and the variable-length effect lists.
export function castleScope(p:DataView){
  if(p.byteLength<5||p.getUint16(1)!==p.byteLength||p.getUint8(3)!==19)return null;
  const packet=new DataView(new Uint8Array(p.buffer,p.byteOffset,p.byteLength).slice().buffer);
  const gates:{id:number;open:boolean}[]=[];
  const stones:{id:number;allied:boolean;stage:number}[]=[];
  let crown:boolean|undefined;
  let at=5;
  for(let i=0;i<p.getUint8(4);i++){
    if(at+10>p.byteLength)return null;
    const id=p.getUint16(at)&0x7fff,raw=p.getUint16(at+2);
    const end=at+10+p.getUint8(at+9);
    if(end>p.byteLength)return null;
    const buffs=new Uint8Array(p.buffer,p.byteOffset+at+10,end-at-10);
    if(raw===277)gates.push({id,open:buffs.includes(13)});
    if(raw===216)crown=buffs.includes(20);
    if((raw&0xfff)===278){
      packet.setUint16(at+2,278);
      stones.push({id,allied:!!(raw&0x8000),stage:(raw>>>12)&7});
    }
    at=end;
  }
  return at===p.byteLength?{packet,gates,stones,crown}:null;
}

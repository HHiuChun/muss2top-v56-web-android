import { makeAutoObservable } from 'mobx';
import { readDesktop, trainingTarget, canCollect, firstCharge, inspectHero, templeEnter, templeSkill, type Frame, type Mark } from './desktop_frames';
import { shortRequest } from './extras_wire';

export const activities = {
  auto:'Auto VIP', temple:'Đền Ảo Ảnh', empire:'Đế Chế', coins:'Xu may mắn', moss:'Thương nhân Moss',
  charge:'Nạp đầu', total:'Tích nạp', gens:'Gia tộc Gens', vip:'Hội viên', inspect:'Xem nhân vật', castle:'Công Thành',
};
export type Activity=keyof typeof activities;
type Ticket={slot:number;type:number;level:number;fingerprint:string};
type Context={
  send:(p:DataView)=>boolean; close:()=>void; busy:()=>boolean; inventory:()=>Ticket[];
  commit:(p:DataView)=>boolean; confirmed:()=>void; vip:()=>number|null; map:()=>number;
};
function cleanMap() {
  return {
    npc:0, aim:0, rewardSent:false, enabled:false, count:0, entered:false, note:'', points:0, owner:'', ownerId:-1, phase:-1,
    battle:null as Frame<'battle'>|null, battleEnd:0, counts:[] as number[], result:null as Frame<'result'>|null,
    guardian:null as Frame<'guardian'|'empireEntry'>|null, guardEnd:0, reward:null as Frame<'reward'>|null,
    effect:null as (Frame<'skill'>&{at:number})|null,
  };
}
export class DesktopServices {
  panel:Activity|null=null;
  event=cleanMap();
  gens:Frame<'gens'>|null=null;
  charge:Frame<'charge'>|null=null;
  inspected:Frame<'inspect'>|null=null;
  requested='';
  pending=0;
  mark:Mark|null=null;
  enabled=false;
  key='';
  constructor(readonly ctx:Context) {makeAutoObservable(this,{ctx:false},{autoBind:true});}
  reset(character:string) {
    this.panel=null;
    this.event=cleanMap();
    this.gens=null; this.charge=null; this.inspected=null; this.requested=''; this.pending=0;
    this.mark=null; this.enabled=false;
    this.key=character?'muss2:pc:training:'+character:'';
    if(this.key)try {
      const mark=JSON.parse(localStorage.getItem(this.key)??'null');
      if(mark&&Number.isInteger(mark.map)&&trainingTarget(mark,mark.map,1,false))this.mark=mark;
    }catch { /* Storage can be unavailable in private mode. */ }
  }
  warp() {
    if(this.event.npc)this.panel=null;
    this.event=cleanMap();
  }
  save(mark:Mark|null) {
    if(mark&&!trainingTarget(mark,this.ctx.map(),this.ctx.vip(),this.ctx.busy()))return;
    this.mark=mark;this.enabled=false;
    if(this.key)try {
      if(mark)localStorage.setItem(this.key,JSON.stringify(mark));
      else localStorage.removeItem(this.key);
    }catch { this.event.note='Trình duyệt chỉ lưu điểm trong phiên này.'; }
  }
  anchor(map:number) {return this.enabled?trainingTarget(this.mark,map,this.ctx.vip(),this.ctx.busy()):null;}
  toggle() {
    this.enabled=!this.enabled&&!!trainingTarget(this.mark,this.ctx.map(),this.ctx.vip(),this.ctx.busy());
  }
  open(panel:Activity|null) {
    if(this.event.npc&&panel!==this.panel){
      if(!this.event.entered)this.ctx.close();
      this.event.npc=0;
    }
    this.panel=panel; this.event.note='';this.event.aim=0;
    if(panel!=='inspect')this.requested='';
  }
  talk(id:number,enabled:number,count:number) {
    this.event.npc=id;this.event.enabled=enabled===1;this.event.entered=false;
    this.event.count=count;this.event.note='';this.panel=id===20?'temple':'empire';
  }
  enter(level:number,ref:Ticket) {
    const e=this.event;
    if(e.npc!==20||e.entered||!e.enabled||this.ctx.busy()||ref.slot<12)return;
    if(!this.ctx.inventory().some(i=>i.slot===ref.slot&&i.fingerprint===ref.fingerprint&&
      ((i.type===6707&&i.level===level)||i.type===6717)))return;
    e.entered=this.ctx.send(templeEnter(level,ref.slot));
  }
  empire() {
    const e=this.event;
    if(e.npc!==36||e.entered||this.ctx.busy()||
      !this.ctx.inventory().some(i=>i.slot>=12&&[7277,7270,6783,6782].includes(i.type)))return;
    e.entered=this.ctx.send(shortRequest(247,1,Uint8Array.of(1)));
  }
  aim(skill:number){this.event.aim=skill;}
  cast(id:number,target:number) {
    const map=this.ctx.map();
    if(!this.event.battle||map<45||map>50||this.ctx.busy())return;
    this.ctx.send(templeSkill(id,target,0));
  }
  rewardTemple(character:string) {
    const e=this.event, r=e.result, map=this.ctx.map();
    if(!r||e.rewardSent||map<45||map>50||this.ctx.busy()||r.blue===r.red)return;
    if(!r.players.some(p=>p.name===character&&p.team===(r.blue>r.red?0:1)))return;
    e.rewardSent=this.ctx.send(shortRequest(191,5));
  }
  query(kind:'gens'|'charge') {
    if(this.ctx.busy()||this.pending)return;
    if(this.ctx.send(kind==='gens'?shortRequest(248,11):firstCharge()))this.event.note='Đã yêu cầu dữ liệu từ máy chủ.';
  }
  inspect(name:string) {
    if(this.ctx.busy()||!/^\w{1,10}$/.test(name))return;
    if(this.ctx.send(inspectHero(name))){
      this.requested=name;this.inspected=null;
      this.event.note='Đang chờ máy chủ trả thông tin nhân vật.';
    }
  }
  claim(id:number,snapshot:Frame<'charge'>) {
    if(!this.charge||this.charge!==snapshot||this.pending||this.ctx.busy()||!canCollect(this.charge,id,Date.now()/1000))return;
    if(this.ctx.commit(firstCharge(id)))this.pending=id;
  }
  receive(packet:DataView) {
    const r=readDesktop(packet);
    if(!r)return;
    const e=this.event;
    switch(r.kind) {
      case 'charge':
        this.charge=r;
        if(this.pending&&r.claimed>=this.pending){this.ctx.confirmed();this.pending=0;}
        if(this.panel==='charge')e.note='';
        break;
      case 'gens':this.gens=r;if(this.panel==='gens')e.note='';break;
      case 'inspect':
        if(!this.requested||this.panel!=='inspect')return;
        if(r.result===0){this.requested='';e.note='Không xem được nhân vật này.';return;}
        if(![1,2].includes(r.result)||r.name.toLowerCase()!==this.requested.toLowerCase())return;
        this.inspected=r;this.requested='';e.note='';break;
      case 'templeEntry':
        if(!r.result){e.npc=0;this.panel=null;}
        else {e.entered=false;e.note='Không thể vào Đền Ảo Ảnh. Mã máy chủ '+r.result;}
        break;
      case 'phase':e.phase=r.state;break;
      case 'counts':e.counts=r.counts;break;
      case 'points':e.points=r.value;break;
      case 'owner':e.owner=r.name;e.ownerId=r.id;break;
      case 'battle':e.rewardSent=false;e.battle=r;e.battleEnd=Date.now()+1000*r.time;e.result=null;break;
      case 'result':e.aim=0;e.result=r;e.battle=null;this.panel='temple';break;
      case 'skill': {
        // Some GS builds call the sender with (actor,target,result,skill).
        const v=r.skill<=1&&r.target>=210&&r.target<=213?{...r,skill:r.target,result:r.skill,target:r.actor}:r;
        if(v.result===1&&v.skill>=210&&v.skill<=213)e.effect={...v,at:Date.now()};
        break;
      }
      case 'end':if(e.effect?.actor===r.actor&&e.effect.skill===r.skill)e.effect=null;break;
      case 'empireEntry':
        if(r.state!==0){e.entered=false;e.note='Không thể vào Đế Chế. Mã máy chủ '+r.state;break;}
        e.npc=0;this.panel=null;
        e.guardian=r;e.guardEnd=Date.now()+r.time;break;
      case 'guardian':e.guardian=r;e.guardEnd=Date.now()+r.time;e.reward=null;break;
      case 'reward':e.reward=r;e.guardian=null;this.panel='empire';break;
    }
  }
}

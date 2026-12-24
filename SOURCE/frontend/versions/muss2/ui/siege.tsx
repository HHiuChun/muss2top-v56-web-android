import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { Session } from '@/modules/session';
import { Ecs } from '@/ecs/current';
import { MuWindows } from '@/controllers/interface/windowManager';
import { useUiViewport } from '@/controllers/interface/components/ui_stage';
import { FittedCaption } from '@/controllers/interface/components/mu_button';
import { MuSpriteFrame } from '@/controllers/interface/components/mu_sprite';
import { Economy } from '@/modules/economy/economy';
import { InventoryFrame } from './pc_windows';
import { siege as s } from '../features/net';
import { command, phases } from '../features/siege';
import './siege.less';

const titles:Record<number,string>={5:'Chuyển máy chủ',12:'Quản thành',13:'Lính gác thành',32:'Delgado',37:'Julia',38:'David',100:'Điều khiển cổng',101:'Máy bắn đá',102:'Lính gác Bãi Săn'};
const labels=['Tấn công','Phòng thủ','Chờ lệnh'];
const zen=(value:number)=>value.toLocaleString('vi-VN');
function clock(seconds:number){
  const n=Math.max(0,Math.ceil(seconds));
  return [Math.floor(n/3600),Math.floor(n%3600/60),n%60].map(v=>String(v).padStart(2,'0')).join(':');
}
const Key=observer(({label,click,off=false,active=false}:{label:string;click:()=>void;off?:boolean;active?:boolean})=>{
  return <button type="button" aria-label={label} onClick={click} aria-pressed={active} disabled={off}>
    <FittedCaption text={label}/>
  </button>;
});
const Tabs=observer(({names}:{names:string[]})=><div className="cs-row">{names.map((label,i)=>
  <Key key={label} label={label} active={s.tab===i} click={()=>s.switchTab(i)}/>)}</div>);

const Guard=observer(({now}:{now:number})=>{
  const st=s.status;
  if(!st)return <p>Đang nhận lịch từ máy chủ…</p>;
  const rows=st.stage>=5?s.allies:s.guilds;
  return <>
    <Tabs names={['Thông tin','Bang hội','Đăng ký']}/>
    <h4>{phases[st.stage]??'Chưa có lịch'}</h4>
    {s.tab===0&&<>
      <p>Bang giữ thành</p><strong>{st.guild||'-'}</strong>
      <p>Chủ thành</p><strong>{st.master||'-'}</strong>
      <p>Giai đoạn hiện tại</p><div>{st.from}<br/>{st.until}</div>
      <p>Giờ công thành</p><strong>{st.start}</strong>
      {st.left>=0&&<p>Còn {clock(st.left-(now-st.at)/1000)}</p>}
    </>}
    {s.tab===1&&<>
      <div className="cs-scroll">{rows.length?rows.map((g,i)=>
        <div className="cs-line" key={i}><span>{g.name}</span><strong>{g.out?'Đã rút':g.side?(g.side===1?'Thủ ':'Công ')+g.score:zen(g.marks)+' dấu'}</strong></div>
      ):<p>Chưa có danh sách.</p>}</div>
      <Key label="Cập nhật" off={Session.isOffline} click={()=>s.send(command(st.stage>=5?181:180))}/>
    </>}
    {s.tab===2&&<>
      <p>{s.registered===null?'Đang nhận thông tin':s.registered?'Đã đăng ký':'Chưa đăng ký'}</p>
      <div className="cs-line">Số dấu đã nộp<strong>{zen(s.marks)}</strong></div>
      <div className="cs-line">Thứ hạng<strong>{s.rank||'-'}</strong></div>
      <p>Chủ bang đăng ký trong thời gian mở đăng ký. Khi đến kỳ nộp dấu, đặt Dấu hiệu Chúa tể trong túi chính.</p>
      <Key label={s.registered?'Hủy đăng ký':'Đăng ký công thành'} off={st.stage!==1||s.registered===null} click={s.enroll}/>
      <Key label="Nộp Dấu hiệu Chúa tể" off={st.stage!==3||!s.registered||!s.seal} click={s.mark}/>
    </>}
  </>;
});
function tray(kind:'senior'|'luckyTrade'|'luckyRefine'){
  if(!Session.isOffline&&!s.pending&&!s.uncertain&&Economy.openCastleTray(kind))s.handoff();
}
const Forts=observer(({kind}:{kind:number})=>{
  const [selected,select]=useState(0);
  const all=s.forts.filter(f=>f.kind===kind);
  const f=all[selected]??all[0];
  if(!f)return <p>Chưa có dữ liệu công trình.</p>;
  return <>
    <div className="cs-row">
      <Key label="‹" click={()=>select((selected+all.length-1)%all.length)}/>
      <strong>{kind===277?'Cổng':'Tượng'} {f.id}</strong>
      <Key label="›" click={()=>select((selected+1)%all.length)}/>
    </div>
    <div className="cs-map">
      <MuSpriteFrame file="SenatusMap.OZJ" width={128} height={128} style={{backgroundSize:'100% 100%'}}/>
      {all.map((v,i)=><i key={i} className={v.id===f.id?'chosen':''} style={{left:v.x/2,top:(255-v.y)/2}}/>)}
    </div>
    <div>{zen(f.hp)} / {zen(f.max)} HP</div>
    <div>Thủ +{f.def}{kind===283?' · Hồi phục +'+f.regen:''} · {f.x}, {f.y}</div>
    {f.live?<><div className="cs-row"><Key label="Sửa chữa" off={Session.isOffline||f.hp>=f.max} click={()=>s.fort(f,4)}/>
      <Key label="Tăng HP" off={Session.isOffline||f.max>=(kind===277?5200000:5000000)} click={()=>s.fort(f,3)}/></div>
      <div className="cs-row"><Key label="Tăng thủ" off={Session.isOffline||f.def>=3} click={()=>s.fort(f,1)}/>
        {kind===283&&<Key label="Hồi phục" off={Session.isOffline||f.regen>=3} click={()=>s.fort(f,2)}/>}</div></>:
      <Key label="Xây lại" click={()=>s.fort(f,0)}/>}
  </>;
});
const Treasury=observer(()=>{
  const [value,set]=useState('');
  const [kind,choose]=useState(1);
  const valid=/^\d{1,10}$/.test(value)&&s.gold!==null;
  return <>
    <h4>Ngân khố</h4>
    <strong>{s.gold===null?'-':BigInt(s.gold).toLocaleString('vi-VN')+' Zen'}</strong>
    <p>Thuế Chaos {s.chaos}%<br/>Thuế cửa hàng {s.store}%</p>
    <select aria-label="Khoản thu" value={kind} onChange={e=>{choose(Number(e.target.value));set('');}}>
      <option value={1}>Thuế Chaos</option><option value={2}>Thuế cửa hàng</option>
      <option value={3}>Phí Bãi Săn</option><option value={4}>Rút Zen</option>
    </select>
    <input type="text" inputMode="numeric" maxLength={10} placeholder={kind<3?'0 – 3%':kind===3?'0 – 300.000 Zen':'Số Zen muốn rút'}
      value={value} aria-label="Giá trị" onChange={e=>set(e.target.value.replace(/\D/g,''))}/>
    <Key label={kind===4?'Rút Zen':'Áp dụng'} off={!valid||(kind===4?Number(value)<=0||Number(value)>Math.min(Number(s.gold),2000000000):Number(value)>(kind===3?300000:3))}
      click={()=>kind===4?s.withdraw(Number(value)):s.tax(kind,Number(value))}/>
    <Key label="Cập nhật" off={Session.isOffline} click={()=>s.send(command(178,8))}/>
  </>;
});
const Senior=observer(()=><>
  <Tabs names={['Cổng','Tượng','Thuế','Chế tạo']}/>
  {s.tab<2?<Forts key={s.tab} kind={s.tab===0?277:283}/>:s.tab===2?<Treasury/>:<>
    <h4>Vật phẩm thành chủ</h4>
    <p>30 viên Bảo Hộ<br/>30 viên Ước Nguyện đã nén<br/>30 viên Tâm Linh đã nén</p>
    <strong>1.000.000.000 Zen</strong>
    <p>Mỗi ngày chỉ chế tạo thành công một lần.</p>
    <Key label="Mở khay chế tạo" off={Session.isOffline} click={()=>tray('senior')}/>
  </>}
</>);
const Coin=observer(()=><>
  <h4>Đồng xu may mắn</h4>
  <div>Số xu đã gửi</div><strong>{s.coins===null?'-':zen(s.coins)}</strong>
  <Tabs names={['Gửi xu','Đổi thưởng']}/>
  {s.tab===0?<><p>Đặt Đồng xu may mắn vào hành trang rồi gửi cho Delgado. Mỗi lần gửi dùng một xu.</p>
    <Key label="Gửi một xu" click={s.registerCoin} off={!s.coin||s.coins===null}/></>:<>
    <p>Chọn số xu để đổi quà. Hãy chừa chỗ trống trong hành trang.</p>
    {[10,20,30].map(n=><Key label={'Đổi '+n+' xu'} key={n} click={()=>s.trade(n)} off={s.coins===null||s.coins<n}/>)}
  </>}
</>);
const Service=observer(({now}:{now:number})=>{
  const to=Ecs.world?.mapIndex===79?'Trở về Lorencia':'Đến Chợ Loren';
  if(s.uncertain)return <p>{s.lockMessage}</p>;
  if(s.pending)return <p>{now-s.since>=12000?s.lockMessage:'Đang chờ máy chủ xác nhận…'}</p>;
  if(s.prompt)return <><h4>Xác nhận</h4><p>{s.prompt.text}</p>
    <Key label="Đồng ý" click={s.confirm}/><Key label="Hủy" click={s.cancel}/></>;
  switch(s.npc){
    case 13:return <Guard now={now}/>;
    case 12:return <Senior/>;
    case 32:return <Coin/>;
    case 37:return <><h4>Chợ Loren</h4><p>Bạn muốn di chuyển ngay bây giờ?</p><Key label={to} off={Session.isOffline} click={()=>s.ask(to+'?',command(191,23))}/></>;
    case 38:return <><h4>Vật phẩm may mắn</h4><p>Dùng vé để đổi trang bị hoặc tinh luyện trang bị may mắn thành ngọc.</p>
      <Key label="Đổi vé may mắn" off={Session.isOffline} click={()=>tray('luckyTrade')}/><Key label="Tinh luyện trang bị" off={Session.isOffline} click={()=>tray('luckyRefine')}/></>;
    case 100:return <><h4>Cổng thành</h4>{['Đóng cổng','Mở cổng'].map((v,i)=>
      <Key key={v} label={v} click={()=>s.ask(v+'?',command(178,18,i,s.gate>>>8,s.gate&255))}/>)}</>;
    case 101:return <><h4>{s.weaponType===1?'Công thành':'Thủ thành'}</h4><p>Chọn khu vực bắn</p>
      {[1,2,3,4].map(i=><Key key={i} label={'Khu vực '+i} click={()=>s.ask('Bắn vào khu vực '+i+'?',command(183,1,s.weapon>>>8,s.weapon&255,i))}/>)}</>;
    case 102:{
      const h=s.hunt;
      if(!h)return null;
      return <><h4>Bãi Săn</h4>
        <p>{h.role===2?'Thành viên phe giữ thành':h.available?'Đang mở cửa cho khách':'Đang đóng cửa với khách'}</p>
        <p>{h.role===1?'Phí vào cửa '+zen(h.price)+' Zen':'Phe giữ thành được miễn phí'}</p>
        {h.role===3&&<p>Phí khách vào cửa · {zen(h.price)} Zen</p>}
        <Key label="Vào Bãi Săn" off={Session.isOffline||(!h.available&&h.role===1)} click={s.enterHunt}/>
        {h.role===3&&<Key label={h.available?'Đóng cửa với khách':'Mở cửa cho khách'} off={Session.isOffline} click={s.accessHunt}/>}
      </>;
    }
    case 5:return <p>Hiện chỉ có Sub PK được cấu hình trên web.</p>;
    default:return null;
  }
});
const Battle=observer(({now}:{now:number})=>{
  const [group,setGroup]=useState(0);
  const [cmd,choose]=useState(-1);
  const signal=s.signal&&now-s.signal.at<5000?s.signal:null;
  return <div className="cs-battle" onPointerDown={e=>e.stopPropagation()}>
    <div className="cs-clock">
      <MuSpriteFrame file="newui_sw_time_frame.OZT" width={134} height={37} style={{position:'absolute',inset:0,zIndex:-1,backgroundSize:'100% 100%'}}/>
      {s.alarm?clock((s.alarm-now)/1000):'Công Thành'}
    </div>
    <strong>{s.side===1?'Thủ thành':s.side?'Công thành '+(s.side-1):'Quan sát'} {s.holder}</strong>
    {s.crown&&<div>Vương miện · {s.crown}</div>}
    {!!(s.claimAt||s.progress)&&<div className="cs-seal">
      <div>{s.claimAt?'Đăng quang':'Tạm dừng'} · {Math.floor(s.claimTime(now)/1000)}/60 giây</div>
      <progress aria-label="Thời gian đăng quang" value={s.claimTime(now)} max={60000}/>
    </div>}
    {Object.entries(s.switches).map(([k,v],i)=><div key={k}>Chốt {i+1} · {v}</div>)}
    {signal&&<p>{labels[signal.type]} · {signal.x}, {signal.y}</p>}
    {!!s.side&&<Key label={s.map?'Đóng bản đồ':'Bản đồ chỉ huy'} click={s.minimap}/>}
    {s.map&&<>
      <div className="cs-map">
        <MuSpriteFrame file="newui_sw_minimap_frame.OZT" width={154} height={162} style={{position:'absolute',left:-13,top:-17,backgroundSize:'100% 100%'}}/>
        <MuSpriteFrame file="SenatusMap.OZJ" width={128} height={128} style={{position:'absolute',inset:0,backgroundSize:'100% 100%'}}/>
        {[...s.units,...s.buildings,...(signal?[signal]:[])].map((d,i)=><i key={i} className={d===signal?'chosen':d.type?'fort':''} style={{left:d.x/2,top:(255-d.y)/2}}/>)}
        <button type="button" aria-label="Vị trí ra lệnh" disabled={cmd<0} onClick={e=>{
          const rect=e.currentTarget.getBoundingClientRect();
          s.order(group,Math.floor(256*(e.clientX-rect.left)/rect.width),255-Math.floor(256*(e.clientY-rect.top)/rect.height),cmd);choose(-1);
        }}/>
      </div>
      <select value={group} aria-label="Đội" onChange={e=>setGroup(Number(e.target.value))}>
        {['Tất cả','Đội 1','Đội 2','Đội 3','Đội 4'].map((v,i)=><option key={v} value={i}>{v}</option>)}
      </select>
      <div className="cs-row">{labels.map((v,i)=><Key key={v} label={v} active={cmd===i} click={()=>choose(i)}/>)}</div>
    </>}
  </div>;
});
export const SiegeHud=observer(()=>{
  const [now,tick]=useState(()=>Date.now());
  const {width,height}=useUiViewport();
  const factor=MuWindows.hudScale,scale=Math.min(factor*1.4,(height-(Session.isOffline?58:8))/(429+51/1.4),(width-8)/190);
  const show=!!(s.npc||s.active||s.notice&&Date.now()-s.noticeAt<5000);
  useEffect(()=>{
    if(!show)return;
    const id=setInterval(()=>tick(Date.now()),500);
    const escape=(e:KeyboardEvent)=>{
      if(e.key!=='Escape'||!s.npc)return;
      e.preventDefault();e.stopImmediatePropagation();if(s.prompt)s.cancel();else s.close();
    };
    window.addEventListener('keydown',escape,true);
    return ()=>{clearInterval(id);window.removeEventListener('keydown',escape,true);};
  },[show]);
  if(!show)return null;
  return <>
    {s.notice&&now-s.noticeAt<5000&&<div className="cs-note">{s.notice}</div>}
    {s.active&&<Battle now={now}/>}
    {!!s.npc&&<section className={'cs-service'+(Session.isOffline?' preview-only':'')} role="dialog" aria-label={titles[s.npc]} data-service={s.npc}
      onPointerDown={e=>e.stopPropagation()} onWheel={e=>e.stopPropagation()} style={{transform:'scale('+scale+')'}}>
      <InventoryFrame/><button type="button" className="cs-x" aria-label="Đóng cửa sổ" disabled={!!s.pending&&now-s.since<12000} onClick={s.close}/><h3>{titles[s.npc]}</h3>
      <div className="cs-body"><Service now={now}/></div>
      {Session.isOffline&&<div className="cs-feedback">Xem thử · Dữ liệu mẫu</div>}
      {!Session.isOffline&&!s.prompt&&!s.pending&&s.note&&<div className="cs-feedback">{s.note}</div>}
      <div className="cs-close"><Key label="Đóng lại" click={s.close} off={!!s.pending&&now-s.since<12000}/></div>
    </section>}
  </>;
});

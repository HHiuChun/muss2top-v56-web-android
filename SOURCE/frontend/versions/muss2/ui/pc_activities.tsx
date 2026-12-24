import './pc_activities.less';
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useWindowChrome } from '@/controllers/interface/components/mu_window';
import { useUiViewport } from '@/controllers/interface/components/ui_stage';
import { Ecs } from '@/ecs/current';
import { MuHelper } from '@/modules/mu_helper';
import { itemBaseName } from '@versions/shared/items/itemsDatabase';
import { canCollect, type Frame } from '../features/desktop_frames';
import { mossCatalog } from '../features/live_services';
import { activities, type Activity } from '../features/desktop_services';
import { liveServices as live, nativeInventory, pcServices as pc, nativeExtras as extras, nativeFeatures as features, siege } from '../features/net';
import { phases } from '../features/siege';
import { openExtra } from './extras';
import { PcTrim, centeredPane } from './pc_windows';

function service(page:'total'|'moss'|'preview'){
  pc.open(null);live.show(page);
}
const skillNames=['Bảo hộ','Trói chân','Truy đuổi','Suy yếu'];
const tabKeys=Object.keys(activities) as Activity[];
const label=(type:number,level=0)=>(itemBaseName(type>>9,type%512)||('Vật phẩm '+(type>>9)+':'+type%512))+(level?' +'+level:'');
const num=(v:number)=>v.toLocaleString('vi-VN');
const clock=(ms:number)=>{
  const s=Math.max(0,Math.ceil(ms/1000));
  return Math.floor(s/60)+':'+String(s%60).padStart(2,'0');
};
const pos=()=>{
  const w=Ecs.world, v=w?.playerEntity?.transform?.pos;
  return w&&v?{map:w.mapIndex,x:Math.floor(v.x),y:Math.floor(v.z)}:null;
};
const Training=observer(({now}:{now:number})=>{
  const at=pos(), mark=pc.mark;
  const vip=!!features.accountLevel&&features.online;
  return <>
    <h4 data-time={now}>Điểm luyện của {features.character||'nhân vật'}</h4>
    <p>{at?'Bản đồ '+at.map+' · Tọa độ '+at.x+', '+at.y:'Đang tải bản đồ'}</p>
    <p>{mark?'Đã lưu tại bản đồ '+mark.map+' · '+mark.x+', '+mark.y:'Chưa lưu điểm luyện.'}</p>
    <div className="act-row">
      <button disabled={!vip||!at||extras.busy} onClick={()=>pc.save(at)}>Ghi nhớ vị trí</button>
      <button disabled={!mark} onClick={()=>pc.save(null)}>Xóa điểm</button>
    </div>
    <button aria-pressed={pc.enabled} disabled={!pc.enabled&&(!vip||!mark||mark.map!==at?.map||extras.busy)} onClick={pc.toggle}>
      Quay về bãi đã lưu · {pc.enabled?'Bật':'Tắt'}</button>
    <button disabled={!MuHelper.active&&(!vip||extras.busy)} onClick={()=>MuHelper.toggleMuHelper()}>{MuHelper.active?'Dừng':'Bật'} MU Helper</button>
    <p>{!vip?'Cần máy chủ xác nhận VIP. ':''}Helper trở về sau thời gian rời bãi đã cài đặt, chỉ trên cùng bản đồ. Phí Helper do máy chủ quy định.</p>
  </>;
});
const Temple=observer(({now}:{now:number})=>{
  const e=pc.event, b=e.battle, result=e.result;
  const [level,setLevel]=useState(1);
  const tickets=nativeInventory().filter(i=>i.slot>=12&&(i.type===6707||i.type===6717));
  const ticket=tickets.find(i=>i.type===6707&&i.level===level)??tickets.find(i=>i.type===6717);
  const [section,setSection]=useState(b?1:result?2:0);
  useEffect(()=>{if(result)setSection(2);},[result]);
  return <>
    <div className="act-row">{['Vào đền','Chiến đấu','Kết quả'].map((name,i)=><button key={name} aria-pressed={i===section} onClick={()=>setSection(i)}>{name}</button>)}</div>
    {section===0&&<>
      <h4>Đền Ảo Ảnh · Tầng {level}</h4>
      <div className="act-row">{[1,2,3,4,5,6].map(i=><button key={i} aria-pressed={level===i} onClick={()=>setLevel(i)}>{i}</button>)}</div>
      <p>{e.npc===20?(e.enabled?'Đang nhận đăng ký':'Chưa mở')+' · '+e.count+' người':'Gặp NPC đăng ký để vào đền.'}</p>
      {e.counts.length>0&&<p>Người chơi tầng {level} · {e.counts[level-1]}</p>}
      <p>{ticket?label(ticket.type,ticket.level)+' · ô '+ticket.slot:'Chưa có vé phù hợp trong hành trang.'}</p>
      <button disabled={e.npc!==20||!e.enabled||!ticket||e.entered||extras.busy} onClick={()=>ticket&&pc.enter(level,ticket)}>Dùng vé vào tầng {level}</button>
    </>}
    {section===1&&<>
      <h4>{b?b.blue+'  –  '+b.red+' · '+clock(e.battleEnd-now):'Chưa có trận đấu'}</h4>
      <p>Điểm hạ gục · {e.points}</p>
      {b&&<>
        <p>Đội {b.team+1} · {b.owner===65535?'Chưa có người giữ thánh vật':(b.owner===e.ownerId?e.owner:'#'+b.owner)+' · '+b.x+', '+b.y}</p>
        {b.members.map(m=><p key={m.id}>#{m.id} · {m.x}, {m.y}</p>)}
      </>}
      <p>Trói chân và Suy yếu cần chọn mục tiêu trong trận.</p>
      <div className="act-grid">{skillNames.map((skill,i)=><button key={i} disabled={!b||extras.busy}
        onClick={()=>chooseSkill(i)}>{skill}</button>)}</div>
    </>}
    {section===2&&<>{result?<><h4>Tỉ số · {result.blue} – {result.red}</h4>
      {result.players.map((p,i)=><div className="act-line" key={i}><span>{p.name} · Đội {p.team+1}</span><b>{num(p.experience)} EXP</b></div>)}
      {result.blue!==result.red&&result.players.some(p=>p.name===features.character&&p.team===(result.blue>result.red?0:1))&&
        <button disabled={e.rewardSent||extras.busy} onClick={()=>pc.rewardTemple(features.character)}>
          {e.rewardSent?'Đã gửi yêu cầu thưởng':'Nhận thưởng đội thắng'}</button>}
    </>:<p>Máy chủ chưa gửi bảng kết quả.</p>}</>}
  </>;
});
function chooseSkill(i:number) {
  const actor=Ecs.world?.playerEntity;
  if(!actor||actor.netId===undefined)return;
  if(i===0||i===2)pc.cast(210+i,actor.netId);
  else {pc.open(null);pc.aim(210+i);}
}
const Empire=observer(({now}:{now:number})=>{
  const e=pc.event, g=e.guardian;
  const ticket=nativeInventory().find(i=>i.slot>=12&&[7277,7270,6783,6782].includes(i.type));
  return <>
    <h4>Pháo đài Đế Chế</h4>
    <p>{e.npc===36?'Máy chủ sẽ chọn vé phù hợp theo ngày.':'Gặp Jerint để đăng ký cùng tổ đội.'}</p>
    <button disabled={e.npc!==36||!ticket||e.entered||extras.busy} onClick={pc.empire}>{ticket?'Dùng vé vào Đế Chế':'Chưa có vé trong hành trang'}</button>
    <h4>Thời gian vượt ải</h4>
    {g?<div className="act-line"><span>Ngày {g.level} · Ải {g.stage} · Còn {g.count} quái</span><b>{clock(e.guardEnd-now)}</b></div>:<p>Chưa nhận thời gian từ máy chủ.</p>}
    {e.reward&&<p>Kết quả {e.reward.result} · {num(e.reward.experience)} EXP</p>}
  </>;
});
const Coin=observer(()=>{
  const [tab,setTab]=useState(0);
  return <>
    <div className="act-row">{['Gửi xu','Đổi thưởng'].map((t,i)=><button key={i} aria-pressed={tab===i} onClick={()=>setTab(i)}>{t}</button>)}</div>
    <h4>{tab?'Đổi xu may mắn':'Đăng ký xu may mắn'}</h4>
    <p>Đã gửi · {siege.coins??'Chưa đồng bộ'}</p>
    <p>{tab?'Chừa chỗ trống trong hành trang rồi chọn mốc tại NPC.':siege.coin?'Đã có xu trong hành trang.':'Đặt xu vào hành trang trước khi gửi.'}</p>
    {tab===1&&<div className="act-row">{[10,20,30].map(v=><button disabled key={v}>{v} xu</button>)}</div>}
    <p>Gặp Delgado để thao tác. Máy chủ xác nhận số xu sau mỗi lần gửi hoặc đổi.</p>
  </>;
});
const Charge=observer(({now}:{now:number})=>{
  const [confirm,setConfirm]=useState<{r:Frame<'charge'>;id:number}|null>(null);
  const r=pc.charge;
  return <>
    <button disabled={extras.busy||!!pc.pending} onClick={()=>pc.query('charge')}>Xem mốc nạp đầu</button>
    {r&&<><p>Đạt {r.completed} mốc · Đã nhận {r.claimed}</p>
      {r.tiers.map((t,i)=><div key={i} className="act-line">
        <span>{num(t.price)} · {label(t.type,t.level)}<br/>{new Date(t.expires*1000).toLocaleDateString('vi-VN')}</span>
        <button disabled={extras.busy||!!pc.pending||!canCollect(r,t.id,now/1000)} onClick={()=>{
          if(confirm?.r===r&&confirm.id===t.id){pc.claim(t.id,r);setConfirm(null);}else setConfirm({r,id:t.id});
        }}>{t.id<=r.claimed?'Đã nhận':now>=t.expires*1000?'Hết hạn':confirm?.r===r&&confirm.id===t.id?'Xác nhận':'Nhận quà'}</button>
      </div>)}</>}
    <p>{pc.pending?'Đang chờ xác nhận. Nếu mất kết nối, đăng nhập lại để kiểm tra.':'Cần vùng trống 2 × 4 ô trong hành trang.'}</p>
  </>;
});
const Inspect=observer(()=>{
  const r=pc.inspected,[name,setName]=useState('');
  return <>
    <form className="act-row" onSubmit={e=>{e.preventDefault();pc.inspect(name);}}>
      <input aria-label="Tên nhân vật" placeholder="Tên nhân vật" maxLength={10} value={name} onKeyDown={e=>e.stopPropagation()} onChange={e=>setName(e.target.value)}/>
      <button disabled={extras.busy||!/^\w{1,10}$/.test(name)}>Xem trang bị</button>
    </form>
    {r&&<><h4>{r.name} · Cấp {r.level} · {r.reset} Reset</h4>
      <p>Bang {r.guild||'-'} · {num(r.points)} điểm</p>
      {r.items.map((item,i)=>item.type<0?null:<div className="act-line" key={i}><span>{label(item.type,item.level)}</span><b>Độ bền {item.durability}</b></div>)}</>}
  </>;
});
const Castle=observer(({now}:{now:number})=>{
  const st=siege.status, impact=siege.impact;
  return <>
    <h4>{st?phases[st.stage]||'Công Thành Chiến':'Thung lũng Loren'}</h4>
    <p>{st?st.guild+' · '+st.master:'Gặp NPC Công Thành trên máy chủ mở sự kiện để đồng bộ.'}</p>
    {st&&st.left>=0&&<p>Còn {clock(st.left*1000+st.at-now)}</p>}
    <button data-service-open="preview" onClick={()=>service('preview')}>Công Thành Mini · Xem bốn cổng</button>
    <p>Vương miện · {siege.crown||siege.holder||'-'}</p>
    {Object.entries(siege.switches).map(([k,v],i)=><p key={k}>Chốt {i+1} · {v}</p>)}
    {siege.forts.map(f=><div className="act-line" key={f.kind+'-'+f.id}><span>{f.x}, {f.y}</span><progress max={Math.max(1,f.max)} value={f.hp}/><b>{num(f.hp)}</b></div>)}
    {impact&&now-impact.at<5000&&<p>Đạn pháo · {impact.x}, {impact.y}</p>}
    {siege.side!==0&&<button onClick={()=>{pc.open(null);siege.minimap();}}>Bản đồ chỉ huy</button>}
  </>;
});
const Body=observer(({page,now}:{page:Activity;now:number})=>{
  switch(page){
    case 'auto':return <Training now={now}/>;
    case 'temple':return <Temple now={now}/>;
    case 'empire':return <Empire now={now}/>;
    case 'coins':return <Coin/>;
    case 'charge':return <Charge now={now}/>;
    case 'inspect':return <Inspect/>;
    case 'castle':return <Castle now={now}/>;
    case 'moss':return <>
      <h4>Thương nhân Moss</h4>
      <button data-service-open="moss" onClick={()=>service('moss')}>Vòng quay may mắn</button>
      <div className="act-grid">{mossCatalog.map(([group,n,lv])=><span key={[group,n,lv].join('-')}>{label(group*512+n,lv)}</span>)}</div>
      <p>Danh sách mẫu. Chưa xác nhận giá WCoinC từ máy chủ.</p>
    </>;
    case 'gens':return <>
      <button disabled={extras.busy} onClick={()=>pc.query('gens')}>Cập nhật Gens</button>
      {pc.gens?<><h4>{['Chưa gia nhập','Duprian','Vanert'][pc.gens.family]||'Gens'}</h4>
        <p>Thứ hạng · {pc.gens.rank} · Huy hiệu {pc.gens.symbol}</p>
        <p>Đóng góp · {num(pc.gens.contribution)}</p><p>Mốc tiếp theo · {num(pc.gens.next)}</p></>:<p>Chưa có dữ liệu Gens.</p>}
    </>;
    case 'total':return <>
      <h4>Quà tích nạp</h4>
      <p>{live.total?'Đã nạp '+num(live.total.amount)+' WCoinC':'Chưa có dữ liệu tích nạp từ máy chủ.'}</p>
      <button data-service-open="total" onClick={()=>service('total')}>Xem bốn mốc tích nạp</button>
      <button onClick={()=>{pc.open(null);openExtra('donate');}}>Lịch sử nạp</button>
    </>;
    case 'vip':return <>
      <h4>{features.accountLevel===null?'Đang chờ máy chủ':features.accountLevel?'VIP cấp '+features.accountLevel:'Tài khoản thường'}</h4>
      <button onClick={()=>{pc.open(null);features.open('vip');}}>Xem gói VIP tuần và tháng</button>
    </>;
  }
});
const ActivityWindow=observer(({page,now}:{page:Activity;now:number})=>{
  const width=410,height=286,rail=114;
  const view=useUiViewport(), close=()=>pc.open(null);
  const chrome=useWindowChrome('v56-activities',{width,height,designScale:Math.max(1.6,Math.min(view.width/640,view.height/480)),onClose:close});
  return <div className="muss2-native-ui">
    <section ref={chrome.ref} role="dialog" aria-label={activities[page]} data-pc-activity={page}
      className="muss2-panel pc-pane pc-desktop pc-activities" style={{...chrome.style,width,height,...(chrome.anchored&&centeredPane(width,height))}}
      onPointerDown={e=>{e.stopPropagation();chrome.onPointerDown(e);}}>
      <PcTrim width={width} height={height} rail={rail}/>
      <header className="panel-drag" style={{gridTemplateColumns:rail+'px 1fr'}}><span>MUSS2.TOP</span><span>{activities[page]}</span></header>
      <button className="panel-close" data-no-drag="true" aria-label="Đóng" onClick={close}>×</button>
      <nav style={{width:rail}} data-no-drag="true">{tabKeys.map(k=><button key={k} data-activity={k} aria-pressed={page===k}
        disabled={pc.event.entered} onClick={()=>pc.open(k)}>{activities[k]}</button>)}</nav>
      <div key={page} className="pc-settings" data-no-drag="true" style={{left:rail+9}}>
        <Body page={page} now={now}/>
        {pc.event.note&&<p role="status">{pc.event.note}</p>}
      </div>
    </section>
  </div>;
});
export const PcActivities=observer(()=>{
  const [now,setNow]=useState(Date.now);
  const e=pc.event,b=e.battle,g=e.guardian;
  const active=!!(pc.panel||b||g||e.aim);
  useEffect(()=>{
    if(!active)return;
    setNow(Date.now());
    const ticker=window.setInterval(()=>setNow(Date.now()),500);
    return ()=>window.clearInterval(ticker);
  },[active]);
  useEffect(()=>{
    if(!e.aim)return;
    const cancel=(ev:KeyboardEvent)=>{if(ev.key==='Escape')pc.aim(0);};
    const click=(ev:PointerEvent)=>{
      if(!(ev.target instanceof HTMLCanvasElement)||ev.button!==0)return;
      ev.stopImmediatePropagation();ev.preventDefault();
      const target=Ecs.world?.currentPointerTarget;
      if(target&&target.netId!==undefined&&!target.dying&&!target.localPlayer&&target.charAppearance){
        pc.cast(e.aim,target.netId);pc.aim(0);
      }
    };
    window.addEventListener('keydown',cancel,true);window.addEventListener('pointerdown',click,true);
    return ()=>{window.removeEventListener('keydown',cancel,true);window.removeEventListener('pointerdown',click,true);};
  },[e,e.aim]);
  if(!active)return null;
  return <>
    {pc.panel&&<ActivityWindow page={pc.panel} now={now}/>}
    {(b||g)&&<div className="pc-match">
      {b&&<button onClick={()=>pc.open('temple')}>Đền Ảo Ảnh · {b.blue} – {b.red} · {clock(e.battleEnd-now)} · {e.points} điểm</button>}
      {g&&<button onClick={()=>pc.open('empire')}>Đế Chế · Ải {g.stage} · {clock(e.guardEnd-now)} · {g.count} quái</button>}
      {!!e.aim&&<span>{skillNames[e.aim-210]} · Chọn mục tiêu hoặc nhấn Esc để hủy</span>}
      {e.effect&&now-e.effect.at<2500&&<b key={e.effect.at}>{skillNames[e.effect.skill-210]}</b>}
    </div>}
  </>;
});

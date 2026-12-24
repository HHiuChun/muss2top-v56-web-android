import './live_windows.less';
import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useUiViewport } from '@/controllers/interface/components/ui_stage';
import { useWindowChrome } from '@/controllers/interface/components/mu_window';
import { MuSpriteFrame } from '@/controllers/interface/components/mu_sprite';
import { ItemIcon } from '@/controllers/interface/components/item_icon';
import { MuWindows } from '@/controllers/interface/windowManager';
import { Hero } from '@/modules/hero';
import { getBaseClass } from '@/modules/hero/characterStats';
import { itemBaseName } from '@versions/shared/items/itemsDatabase';
import { liveServices as live, nativeExtras as extras, pcServices as pc } from '../features/net';
import { confirmedMossPrice, offerings, rewardIcons } from '../features/live_services';
import { centeredPane, InventoryFrame, PcTrim } from './pc_windows';
import { openExtra } from './extras';

const num=(v:number)=>v.toLocaleString('vi-VN');
const directory='partCharge1/CTCMini/';
const Clock=observer(({remaining}:{remaining:number})=>{
  const s=Math.max(0,Math.ceil(remaining/1000));
  return <time>{Math.floor(s/60)}:{String(s%60).padStart(2,'0')}</time>;
});

const Prize=observer(({id,lvl=0}:{id:number;lvl?:number})=>{
  const group=id>>9,n=id%512;
  const name=(itemBaseName(group,n)||('Vật phẩm '+group+':'+n))+(lvl?' +'+lvl:'');
  return <span className="pc-prize" aria-label={name} title={name}>
    <small aria-hidden="true">{group}/{n}</small>
    <ItemIcon item={{group,num:n,lvl}}/>
  </span>;
});

// NewUIInventoryMoss.cpp:45-53, 148-195, 239-258. Preview only, no GS draw.
const Moss=observer(()=>{
  const [preview,setPreview]=useState(false);
  useEffect(()=>{
    if(!preview)return;
    const timer=window.setTimeout(()=>setPreview(false),2000);
    return ()=>window.clearTimeout(timer);
  },[preview]);
  return <>
    <InventoryFrame/>
    <header>Thương nhân Moss</header>
    <h3>Vòng Quay May Mắn</h3>
    <div className="moss-list">
      <span>{confirmedMossPrice===null?'Phí mỗi lượt chưa xác minh':num(confirmedMossPrice)+' WCoinC'}</span>
      <span>Dọn trống ít nhất 4 × 4 ô.</span>
      <span>Liên hệ BQT nếu có sự cố.</span>
      <b>Danh sách vật phẩm thưởng</b>
      <span>1. Hộp Kundun từ 1 đến 5</span>
      <span>2. Hộp Danh Vọng, Hoàng Kim</span>
      <span>3. Các loại ngọc</span>
    </div>
    <div className="moss-cost">Chế độ xem thử</div>
    <div className="moss-draw">
      <div className="moss-slot">{preview&&<div className="moss-light" aria-hidden="true">
        <MuSpriteFrame file="Data/Effect/shiny01.OZJ" width={46} height={46} style={{backgroundSize:'100% 100%',mixBlendMode:'screen'}}/>
        {Array.from({length:12},(_,i)=><i key={i} style={{transform:'rotate('+(i*30)+'deg) translateY(-'+(i%3*6+7)+'px)',animationDelay:(i%4)*.08+'s'}}/>)}
      </div>}</div>
      <span>Không trừ WCoinC hay phát đồ</span>
      <button type="button" data-no-drag="true" disabled={preview} aria-label="Xem thử hiệu ứng Moss" title="Xem thử hiệu ứng" onClick={()=>setPreview(true)}>
        <MuSpriteFrame file="newui_Bt_mix.OZT" width={44} height={32}/>
      </button>
    </div>
    <button type="button" data-no-drag="true" className="moss-back" onClick={()=>{live.close();pc.open('moss');}}>Quay lại</button>
  </>;
});

// NewUINapTichLuy.cpp:24, 230-312. Four confirmation bits are independent.
const Cumulative=observer(()=>{
  const [selected,setSelected]=useState<{i:number;value:typeof live.total}|null>(null);
  const tiers=rewardIcons(getBaseClass(Hero.charClass)), state=live.total;
  return <>
    <PcTrim width={350} height={250} rail={80}/>
    <aside>
      <b>Tích nạp</b>
      <button type="button" data-no-drag="true" aria-pressed="true">Quà theo mốc</button>
      <button type="button" data-no-drag="true" onClick={()=>{live.close();pc.open('charge');}}>Nạp đầu</button>
      <button type="button" data-no-drag="true" onClick={()=>{live.close();openExtra('donate');}}>Lịch sử nạp</button>
      <button type="button" data-no-drag="true" onClick={()=>{live.close();pc.open('total');}}>Quay lại</button>
    </aside>
    <div className="tier-title">
      <strong>{state?'Đã nạp '+num(state.amount)+' WCoinC':'Chưa nhận dữ liệu tích nạp'}</strong>
      <span>{live.pending!==null?(extras.unknown?'Chưa rõ kết quả. Hãy đăng nhập lại.':'Đang chờ xác nhận từ máy chủ'):'Vật phẩm tham khảo theo lớp nhân vật'}</span>
    </div>
    {offerings.map((cost,i)=>{
      const claimed=state&&!!(state.mask&(1<<i));
      const confirm=selected?.i===i&&selected.value===state;
      return <div className="tier-row" data-tier={i} key={i} style={{top:39+52*i}} data-no-drag="true">
        <b>Mốc {num(cost)} WCoinC</b>
        <div className="tier-icons">{tiers[i].map(id=><Prize key={id} id={id}/>)}</div>
        <button type="button" disabled={!live.ready(i)} onClick={()=>{
          if(!confirm)setSelected({i,value:state});
          else {live.claim(i);setSelected(null);}
        }}>{claimed?'Đã nhận':!state?'Chưa đồng bộ':state.amount<cost?'Chưa đạt':live.pending===i?'Đang chờ':confirm?'Xác nhận':'Nhận quà'}</button>
      </div>;
    })}
  </>;
});

// CB_CTCMini.cpp:105-227. Only the server's F3:32 dialog accepts gate clicks.
const Gates=observer(()=>{
  const locked=!live.invited||live.entered||extras.busy;
  return <>
    <MuSpriteFrame file={directory+'DialogCTC.OZT'} width={300} height={200} style={{position:'absolute',inset:0,backgroundSize:'100% 100%'}}/>
    {[0,1,2,3].map(i=><button type="button" data-no-drag="true" className="mini-gate" key={i}
      style={{top:65+i*22}} disabled={locked} onClick={()=>live.enter(i)}>Cổng {i+1}</button>)}
    <div className="mini-hint">{live.invited?live.entered?'Đang chờ chuyển bản đồ':'Chọn cổng vào thành':'Xem thử · Gặp NPC khi mở'}</div>
  </>;
});

type Page='total'|'moss'|'gates';
const Window=observer(({page}:{page:Page})=>{
  const view=useUiViewport();
  const bar=MuWindows.scaleOf('bottom-bar')*56;
  const [width,height,title]=page==='moss'?[190,429,'Thương nhân Moss'] as const:
    page==='total'?[350,250,'Tích nạp'] as const:[300,200,'Công Thành Mini'] as const;
  const chrome=useWindowChrome('muss2-'+page,{width,height,bottomBarUnits:56,designScale:Math.max(1.6,Math.min(view.width/640,view.height/480)),onClose:live.close});
  return <div className="muss2-native-ui">
    <section ref={chrome.ref} role="dialog" data-live={page} aria-label={title}
      className={'muss2-panel pc-pane pc-live live-'+page} style={{...chrome.style,width,height,...(chrome.anchored&&centeredPane(width,height)),...(chrome.anchored&&page==='moss'?{top:'calc(50% - '+(bar/2)+'px)'}:{})}}
      onPointerDown={ev=>{ev.stopPropagation();chrome.onPointerDown(ev);}}>
      {page==='moss'?<Moss/>:page==='total'?<Cumulative/>:<Gates/>}
      <button className="panel-close" type="button" data-no-drag="true" aria-label="Đóng" onClick={live.close}>×</button>
    </section>
  </div>;
});

const gates=[[96,130],[128,130],[161,130]];
const towers=[[96,165],[128,165],[161,165],[128,230]];
// CB_CTCMini.cpp:269-307. A zero bit means that the fortification is still up.
const MiniMap=observer(()=>{
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{
    const id=window.setInterval(()=>setNow(Date.now()),250);
    return ()=>window.clearInterval(id);
  },[]);
  const data=live.mini;
  if(!data)return null;
  return <>
    <div className="pc-mini-siege" style={{bottom:60*MuWindows.scaleOf('bottom-bar'),transform:'scale('+MuWindows.scaleOf('bottom-bar')+')'}} aria-label="Bản đồ Công Thành Mini">
      <MuSpriteFrame file={directory+'UiCtc.OZT'} width={128} height={157} style={{position:'absolute',inset:0,backgroundSize:'100% 100%'}}/>
      <MuSpriteFrame file={directory+'CTCMiniMap.OZT'} width={128} height={128} style={{position:'absolute',left:0,top:28,backgroundSize:'100% 100%'}}/>
      <Clock remaining={data.until-now}/>
      {gates.map(([x,y],i)=>data.gates[i]===0&&<i key={i} aria-label={'Cổng '+(i+1)} style={{left:x/2-3,top:25+(255-y)/2}}><MuSpriteFrame file="newui_ctminmap_TeamA_member.OZT" width={7} height={7}/></i>)}
      {towers.map(([x,y],i)=>data.towers[i]===0&&<i key={i} aria-label={'Trụ '+(i+1)} className="mini-tower" style={{left:x/2-4,top:24+(255-y)/2}}><MuSpriteFrame file="newui_ctminmap_TeamB_box.OZT" width={9} height={8}/></i>)}
    </div>
    {!!data.bannerAt&&now-data.bannerAt<3000&&<div className="pc-mini-start">
      <MuSpriteFrame file={directory+'StartCTC.OZT'} width={233} height={104} style={{backgroundSize:'100% 100%'}}/>
    </div>}
  </>;
});
export const LiveWindows=observer(()=>{
  const page=live.invited||live.page==='preview'?'gates':live.page;
  return <>
    {page&&<Window key={page} page={page}/>}
    {live.mini&&<MiniMap/>}
  </>;
});

import { Merchant } from '@/modules/npc_shop';
import { Economy } from '@/modules/economy/economy';
import { setGameViewInset } from '@/controllers/camera';
import { MuWindows } from '@/controllers/interface/windowManager';
import { useUiViewport } from '@/controllers/interface/components/ui_stage';
import { useLayoutEffect,useRef } from 'react';
import { SiegeHud } from './siege';
import { SpellPreview } from './spell_preview';
import { PortraitPaint, PortraitInk } from './portrait_paint';
import { PcTrim } from './pc_windows';
import { useEffect, useState, type CSSProperties } from 'react';
import { observer } from 'mobx-react-lite';
import { runInAction } from 'mobx';
import { framePacer } from '@/controllers/render/fpsLimit';
import { Hero } from '@/modules/hero';
import { NetStats } from '@/controllers/net';
import { useWindowChrome } from '@/controllers/interface/components/mu_window';
import { nativeBoards, nativeCharacter, nativeFeatures as f, nativeExtras } from '../features/net';
import { ExtraHud, MenuEntry, openExtra } from './extras';
import { JEWELS, VIP_PLANS } from '../features/state';
import { useIsMobile } from '@/controllers/interface/mobile';
import { mobileDock } from './touch_layout';
import { TouchMetals } from './touch_art';
import { CombatPad } from './combat_pad';
import { BossBoards, Stone } from './stone';
import { pcPane, boardScale, calendarRows, choiceTile, resetY, portraitIndex, snapCssPixel, pcRightColumns, portraitScale } from './layout';
import './style.less';
import './stone.less';
import './pc_windows.less';
import { QuickControls } from './quick_controls';
import './quick_controls.less';
import './combat_pad.less';
import './touch_windows.less';
import { attachTouchWindows } from './touch_window_host';

const format = (n: number) => n.toLocaleString('vi-VN');
const bonus = (rank: number) => rank ? rank + Math.floor((rank - 1) / 5) : 0;
const stars = (rank: number) => rank ? '★'.repeat((rank - 1) % 5 + 1) : '0 sao';
const Atlas = observer(function Atlas({ x, y, sw, sh, width, height, style }: { x: number; y: number; sw: number; sh: number; width: number; height: number; style?: CSSProperties }) {
  const touch=useIsMobile();
  return <div style={{ width, height, overflow: 'hidden', position: 'absolute', pointerEvents: 'none', ...style }}>
    <img alt="" draggable={false} src="./muss2/hud.png" style={{ position: 'absolute', maxWidth: 'none', width: 1024 * width / sw, height: 1024 * height / sh, left: -x * width / sw, top: -y * height / sh }} />
    {!touch && <PortraitPaint x={x} y={y} sw={sw} sh={sh}/>}
  </div>;
});

const Fps = observer(function Fps({desktop=false}:{desktop?:boolean}) {
  const [fps, setFps] = useState(() => Math.round(framePacer.fps));
  useEffect(() => {
    const timer = window.setInterval(() => setFps(Math.round(framePacer.fps)), desktop ? 250 : 500);
    return () => window.clearInterval(timer);
  }, [desktop]);
  return <span className="hero-fps">{desktop?<PortraitInk row={112} width={112} height={52} text={'FPS: '+fps}/>:<>FPS: {fps}</>}</span>;
});

const Portrait = observer(() => {
  const touch = useIsMobile();
  const cls = portraitIndex(Hero.charClass, touch);
  return <div className={'muss2-portrait' + (f.compact ? ' compact' : '')} onPointerDown={e => e.stopPropagation()}>
    <Atlas x={f.compact ? 688 : 0} y={0} sw={f.compact ? 272 : 680} sh={288} width={f.compact ? 136 : 340} height={144} />
    <Atlas x={192 * cls} y={368} sw={192} sh={192} width={90} height={90} style={touch ? {left:13,top:14} : {left:"var(--face-x,13px)",top:"var(--face-y,14px)"}} />
    {!f.compact && (touch ? <><span className="hero-name">{Hero.name} {f.star?.rank ? `| ${stars(f.star.rank)}` : ''}</span>
      <span className="hero-level">Level: {Hero.level}</span><span className="hero-reset">Reset: {nativeCharacter.resets}</span>
      <Fps /><span className="hero-ping">MS: {NetStats.roundTripMs === null ? '--' : Math.round(NetStats.roundTripMs)}</span></> : <>
      <span className="hero-name"><PortraitInk row={0} width={376} height={56} text={Hero.name+(f.star?.rank?' | '+stars(f.star.rank):'')}/></span>
      <span className="hero-level"><PortraitInk row={56} width={152} height={56} text={'Level: '+Hero.level}/></span>
      <span className="hero-reset"><PortraitInk row={56} width={152} height={56} text={'Reset: '+nativeCharacter.resets}/></span>
      <Fps desktop/><span className="hero-ping"><PortraitInk row={112} width={100} height={52} text={'MS: '+(NetStats.roundTripMs===null?'--':Math.round(NetStats.roundTripMs))}/></span>
    </>)}
    {touch && <button className="portrait-benefits" title="Phúc lợi" aria-label="Mở Phúc lợi từ chân dung"
      onClick={() => openExtra(nativeExtras.panel === 'benefits' ? null : 'benefits')} />}
    <button className="vip-star-entry" aria-label="VIP và Nâng Sao" onClick={() => { nativeExtras.open(null); f.open(f.panel === 'star' ? null : 'star'); }}>{touch?'VIP | ★':<PortraitInk row={164} width={192} height={48} text='VIP | ★'/>}</button>
    <button className="hud-fold" aria-label={f.compact ? 'Mở rộng HUD' : 'Thu gọn HUD'} onClick={() => runInAction(() => f.compact = !f.compact)} />
  </div>;
});

const StarPanel = observer(() => {
  const [picker, setPicker] = useState(false), [jewel, setJewel] = useState(0), [quantity, setQuantity] = useState(1);
  const s = f.star, ready = f.starReady, pending = !!f.starPending;
  const rank = s?.rank ?? 0, next = Math.min(20, rank + 1), points = s?.points ?? 0;
  const area = (x: number, y: number, w: number, h: number): CSSProperties => ({ position: 'absolute', left: x, top: y, width: w, height: h });
  return <div className="star-native" style={{ height: picker ? 384 : 474, backgroundPositionY: picker ? -512 : 0 }}>
    <button aria-label="Mở VIP" className="atlas-hit" style={area(13, 48, 78, 30)} onClick={() => f.open('vip')} />
    <button aria-label="Đóng Nâng Sao" className="atlas-hit" style={area(411, 11, 24, 24)} onClick={() => f.open(null)} />
    {!ready ? <div className="star-wait" role="status"><strong>Chưa nhận dữ liệu Nâng Sao</strong><p>Vui lòng chờ máy chủ đồng bộ.</p><p>Chưa thể nộp ngọc hoặc nâng sao.</p></div> : <>
      {picker ? <>
        <button aria-label="Quay lại Nâng Sao" className="atlas-hit" style={area(373, 116, 55, 26)} onClick={() => setPicker(false)} />
        {JEWELS.map((name, i) => <button key={name} aria-label={name} aria-pressed={jewel === i} className={'jewel-row atlas-hit' + (jewel === i ? ' selected' : '')}
          style={area(108, 187 + 37 * i, 320, 34)} onClick={() => { setJewel(i); setQuantity(1); }}><span>{s?.jewels[i] ?? 0} viên</span></button>)}
        <input aria-label="Số ngọc nộp" type="number" min={1} max={s?.jewels[jewel] ?? 1} value={quantity} style={area(152, 338, 68, 28)}
          onChange={e => setQuantity(Number(e.target.value))} />
        <button className="atlas-action" style={area(372, 338, 56, 28)} disabled={pending || !Number.isInteger(quantity) || quantity < 1 || quantity > (s?.jewels[jewel] ?? 0) || rank === 20}
          onClick={() => f.deposit(jewel, quantity)}>{pending ? 'Đợi...' : 'Bỏ vào'}</button>
      </> : <>
        <span style={area(115, 53, 306, 19)}>{['Sao trắng', 'Sao vàng', 'Sao xanh lam', 'Sao đỏ'][rank ? Math.floor((rank - 1) / 5) : 0]}</span>
        <span className="star-steps" style={area(115, 74, 306, 22)}>{[1, 2, 3, 4, 5].map(n => <span key={n} style={{ color: rank && n <= (rank - 1) % 5 + 1 ? '#f1dfa5' : '#777' }}>{'★'.repeat(n)}</span>)}</span>
        <span style={area(130, 132, 110, 22)}>{stars(rank)}</span><span style={area(297, 132, 110, 22)}>{stars(next)}</span>
        {['Máu tối đa cộng thêm', 'Giảm mọi sát thương nhận', 'Sát thương PK cộng thêm'].map((label, i) => <div className="star-stat" key={label} style={area(115, 169 + i * 33, 306, 21)}>
          <span>{label}</span><span>{format(i === 0 ? bonus(rank) * 1000 : i === 1 ? bonus(rank) : 1.5 * bonus(rank))}{i ? '%' : ''} / {format(i === 0 ? bonus(next) * 1000 : i === 1 ? bonus(next) : 1.5 * bonus(next))}{i ? '%' : ''}</span>
        </div>)}
        <button aria-label="Chọn nguyên liệu Nâng Sao" className="atlas-hit" style={area(143, 334, 133, 33)} onClick={() => setPicker(true)} />
        <button className="atlas-action" style={area(281, 334, 112, 33)} disabled={pending || rank === 20 || points < 1000} onClick={() => f.upgrade()}>
          {rank === 20 ? 'Đã tối đa' : pending ? 'Đang xử lý' : 'Nâng sao'}</button>
      </>}
      <div className="star-progress" style={area(115, picker ? 75 : 292, 306, 8)}><i style={{ width: `${Math.min(100, points / 10)}%` }} /></div>
      <span className="star-points" style={area(115, picker ? 87 : 304, 306, 20)}>{format(Math.min(points, 1000))} / 1.000 điểm {points > 1000 ? `| Dư ${format(points - 1000)} điểm` : ''}</span>
    </>}
  </div>;
});

const VipPanel = observer(() => {
  const [selected, setSelected] = useState(0), [confirm, setConfirm] = useState(false);
  const plan = VIP_PLANS[selected];
  return <>
    <div className="vip-rail">{VIP_PLANS.map((p, i) => <button key={p.id} aria-pressed={i===selected} onClick={() => { setSelected(i); setConfirm(false); }}>{p.name}</button>)}
      <button onClick={() => f.open('star')}>Nâng Sao</button></div>
    <div className="vip-info">
      <strong>{plan.name}</strong>
      <p>Thời hạn <b>{plan.days} ngày</b></p>
      <p>Giá <b>{format(plan.price)} WCoinC</b></p>
      <p>{f.accountLevel === null ? 'Đang chờ trạng thái VIP từ máy chủ.' : f.accountLevel > 0 ? 'Nhân vật đang có VIP.' : 'Chưa có VIP.'}</p>
      {f.vipUnknown ? <p role="status">Chưa rõ kết quả mua. Đăng nhập lại để đồng bộ trước khi mua tiếp.</p> : f.vipPending ? <p role="status">Đang chờ máy chủ xác nhận mua VIP...</p> : <>
        {confirm ? <p role="status">Xác nhận mua {plan.name}, {plan.days} ngày với {format(plan.price)} WCoinC?</p>
          : <p>VIP được nhặt đồ và Zen từ quái thường, boss. Buff NPC dành cho mọi tài khoản.</p>}
        <button className="vip-buy" disabled={!f.online || f.accountLevel === null} onClick={() => { if (confirm) { f.buyVip(plan.id); setConfirm(false); } else setConfirm(true); }}>{confirm ? 'Xác nhận mua VIP' : 'Mua VIP'}</button>
      </>}
    </div>
  </>;
});

const ResetPanel = observer(() => {
  const [stat, setStat] = useState(-1), q = f.resetQuote;
  const [hot,setHot] = useState(-1);
  const locked = !f.resetReady || !!f.resetPending || f.resetUnknown;
  return <div className="reset-frame">
    <div className="reset-left"><strong>Chế độ Reset</strong><strong>Cộng điểm dư</strong></div>
    {['Reset thường','Reset VIP','Sức mạnh','Nhanh nhẹn','Thể lực','Năng lượng'].map((label,i)=>{
      const active = i < 2 ? Number(f.resetVip) === i : stat === i-2;
      const tile = choiceTile(i,active,i===hot);
      return <button key={label} className="reset-choice" onPointerEnter={()=>setHot(i)} onPointerLeave={()=>setHot(-1)} aria-pressed={active} style={{top:resetY(i)}}
        onClick={() => i < 2 ? f.selectReset(i === 1) : setStat(active ? -1 : i-2)}>
        <i style={{backgroundPosition: ((224+tile*48)/976*100)+'% '+(302/976*100)+'%'}} />{label}</button>;
    })}
    <div className="reset-info">
      <div><span>Nhân vật</span><b>{Hero.name}</b></div>
      <div><span>Đã Reset</span><b>{format(nativeCharacter.resets)} lần</b></div>
      {f.resetUnknown ? <p role="status">Chưa rõ kết quả. Đăng nhập lại để kiểm tra Reset.</p> : f.resetReady && q ? <>
        <div><span>Giới hạn Reset</span><b>{format(q.cap)} lần</b></div>
        <div><span>Cấp độ</span><b>{Hero.level} / {q.level}</b></div>
        <div><span>Phí</span><b>{format(q.cost)} {q.vip ? 'WCoinC' : 'Zen'}</b></div>
        <div><span>Thời gian chờ</span><b>{format(q.delayMs / 1000)} giây</b></div>
        <div><span>Nguyên liệu</span><b>Không cần</b></div>
        <div><span>Phần thưởng</span><b>+{format(q.points)} điểm</b></div>
      </> : <p role="status">Đang lấy phí và điều kiện Reset từ máy chủ...</p>}
    </div>
    <div className="reset-actions"><button aria-pressed={f.resetActive} disabled={locked || f.resetActive} onClick={() => f.resetToggle(stat)}>{f.resetActive ? 'Đang bật' : 'Bắt đầu'}</button>
      <button disabled={locked || !f.resetActive} onClick={() => f.resetToggle(stat)}>Dừng Reset</button></div>
  </div>;
});

const CalendarPanel = observer(function CalendarPanel({rows}: {rows:ReturnType<typeof calendarRows>}) {
  return <div className="v56-calendar">
    <header><b>Sự kiện</b><b>Thời gian diễn ra</b></header>
    {rows.length ? <main>{rows.map(r=><article key={r.index}><strong title={r.name}>{r.name}</strong>
      <div>{r.lines.map((line,i)=><section key={i}>{!i && r.rule && <small title={r.rule}>{r.rule}</small>}
        {line.map((hour,j)=><time key={j}>{hour}</time>)}</section>)}</div></article>)}</main>
      : <p>Đang chờ máy chủ gửi lịch sự kiện.</p>}
  </div>;
});

const Panel = observer(() => {
  const {width:w,height:h} = useUiViewport();
  const reset = f.panel === 'reset', cal = f.panel === 'calendar', star = f.panel === 'star';
  const rows = cal ? calendarRows(nativeBoards.calendar) : [];
  const vip = f.panel === 'vip', pane = pcPane('vip',w,h);
  const width = vip ? pane.width : reset ? 312 : cal ? 800 : 446;
  const height = vip ? pane.height : reset ? 200 : cal ? Math.min(660,Math.max(150,84+rows.reduce((h,r)=>h+20*r.lines.length,0))) : 474;
  const designScale = vip ? Math.max(1.6,Math.min(w/640,h/480)) : cal ? boardScale(w,h,height) :
    reset ? Math.max(1.12,Math.min(w/640,h/480)) : 1;
  const chrome = useWindowChrome('muss2-'+f.panel, { width, height, designScale, onClose: () => f.open(null) });
  const title = star ? 'Nâng Sao' : reset ? 'Reset' : cal ? 'Lịch sự kiện' : 'VIP';
  return <section ref={chrome.ref} className={'muss2-panel '+(star ? 'star-panel' : vip ? 'pc-pane' : 'v56-frame')} data-kind={f.panel} role="dialog" aria-label={title}
    style={{ ...chrome.style, ...(chrome.anchored && {top:'50%',left:'50%',right:'auto',bottom:'auto',marginLeft:-width/2,marginTop:-height/2,transformOrigin:'center'}) }}
    onPointerDown={e => { e.stopPropagation(); chrome.onPointerDown(e); }}>
    {vip ? <PcTrim width={width} height={height}/> : !star && <Stone calendar={cal} />}
    <header className="panel-drag">{star ? '' : reset ? 'Hệ thống Reset nhân vật' : cal ? 'LỊCH SỰ KIỆN CẢ NGÀY' : 'VIP'}</header>
    <div data-no-drag="true">{!star && <button className="panel-close" aria-label="Đóng bảng" onClick={() => f.open(null)}>×</button>}
      {star ? <StarPanel /> : reset ? <ResetPanel /> : cal ? <CalendarPanel rows={rows} /> : <VipPanel />}
      {f.message && <p className="native-message" role="status">{f.message}</p>}
    </div>
  </section>;
});

export const NativeHud = observer(() => {
  const touch = useIsMobile();
  const ref=useRef<HTMLDivElement>(null);
  const factor=MuWindows.hudScale;
  const preference=MuWindows.preferenceScale;
  const {width,height}=useUiViewport();
  const portrait = touch ? 1 : portraitScale(factor, f.compact);
  const inset = touch ? 0 : pcRightColumns(MuWindows.isOpen('inventory'),MuWindows.isOpen('character_info'),
    !!Merchant.npcShop || Economy.vaultOpen || Economy.mixOpen || Economy.tradeOpen || Economy.myShopOpen);
  useLayoutEffect(()=>{
    if (touch) return;
    setGameViewInset(inset);
    return ()=>setGameViewInset(0);
  },[touch,inset]);
  const bar=MuWindows.scaleOf('bottom-bar');
  const barWidth=MuWindows.barWidthScale;
  useLayoutEffect(()=>{
    if(touch) return;
    const hud=ref.current?.closest<HTMLElement>('.hud');
    if(!hud) return;
    const align=()=>{
      const ratio=window.devicePixelRatio || 1;
      const edge=(width-640*barWidth)/2;
      hud.style.setProperty('--frame-offset',(snapCssPixel(edge,ratio)-edge)+'px');
      hud.style.setProperty('--hud-left',snapCssPixel(8,ratio)+'px');
      hud.style.setProperty('--hud-top',snapCssPixel(17,ratio)+'px');
      hud.style.setProperty('--pc-portrait-scale',String(portrait));
      hud.style.setProperty('--face-x',snapCssPixel(13*portrait,ratio)/portrait+'px');
      hud.style.setProperty('--face-y',snapCssPixel(14*portrait,ratio)/portrait+'px');
    };
    align();
    window.addEventListener('resize',align);
    return ()=>{
      window.removeEventListener('resize',align);
      for(const key of ['--frame-offset','--hud-left','--hud-top','--face-x','--face-y','--pc-portrait-scale']) hud.style.removeProperty(key);
    };
  },[touch,width,barWidth,portrait]);
  useLayoutEffect(()=>{
    const hud=ref.current?.closest<HTMLElement>('.hud');
    hud?.style.setProperty('--v56-scale',String(factor));
    const css=touch && hud ? getComputedStyle(hud) : null;
    const inset=(edge:string)=>parseFloat(css?.getPropertyValue('--safe-'+edge) ?? '') || 0;
    const dock=touch ? mobileDock(width-inset('l')-inset('r'),height,factor,10+54*bar+inset('t')+inset('b')) : null;
    hud?.style.setProperty('--v56-dock',String(dock?.chrome ?? Math.min(factor,1.25)));
    if(dock){
      hud?.style.setProperty('--list-height',dock.listHeight+'px');
      hud?.style.setProperty('--touch-bar',String(bar));
      hud?.style.setProperty('--touch-pad',String(dock.pad));
      hud?.style.setProperty('--stick-size',dock.stick+'px');
    }
    return ()=>{
      for(const key of ['--v56-scale','--v56-dock','--touch-bar','--touch-pad','--list-height','--stick-size']) hud?.style.removeProperty(key);
    };
  },[factor,touch,width,height,bar]);
  useLayoutEffect(()=>{
    const hud=ref.current?.closest<HTMLElement>('.hud');
    if(touch && hud)return attachTouchWindows(hud,preference);
  },[touch,preference]);
  return <div ref={ref} className="muss2-native-ui" data-layout={touch ? 'mobile' : 'pc'} style={{'--v56-scale':factor} as CSSProperties}>
    {touch && <><TouchMetals /><CombatPad /></>}
    <SpellPreview /><SiegeHud /><Portrait />
    {touch && <><QuickControls /><nav className="native-shortcuts" onPointerDown={e => e.stopPropagation()}><MenuEntry /><button onClick={() => { nativeExtras.open(null); f.open('calendar'); }}>Lịch sự kiện</button></nav></>}
    <ExtraHud />
  <BossBoards />{f.panel && <Panel />}
</div>;
});

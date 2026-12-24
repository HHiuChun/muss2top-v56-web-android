import './pc_dialogs.less';
import { useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useWindowChrome } from '@/controllers/interface/components/mu_window';
import { useUiViewport } from '@/controllers/interface/components/ui_stage';
import { toggleFullscreen } from '@/controllers/interface/browserHotkeys';
import { MuWindows } from '@/controllers/interface/windowManager';
import { pcServices, nativeExtras as extras, nativeFeatures as features } from '../features/net';
import { InterfaceSize, openExtra } from './extras';
import { PcTrim, centeredPane } from './pc_windows';
import { runInAction } from 'mobx';
import { guideSections, pcDisplay } from './pc_controls';

export interface PcSettings {
  camera: boolean;
  reduced: boolean;
  limit: number | null;
  shadows: boolean;
  cameraToggle: () => void;
  cameraReset: () => void;
  reduce: () => void;
  selectLimit: (fps: number | null) => void;
  toggleShadows: () => void;
}

const tabs = ['Trò Chơi', 'Nhân Vật', 'Hiển Thị', 'Mã/Khóa'];
type DialogProps = { guide: boolean; close: () => void; settings: PcSettings };

const Settings = observer(({ tab, settings: s, close }: Omit<DialogProps,'guide'> & { tab: number }) => {
  function go(action: () => void) { close(); action(); }
  function option(key: keyof typeof pcDisplay, text: string) {
    return <button data-display={key} aria-pressed={pcDisplay[key]} onClick={() =>
      runInAction(() => { pcDisplay[key] = !pcDisplay[key]; })}>{text}</button>;
  }
  if (tab === 0) return <>
    <button data-pc="camera" aria-pressed={s.camera} onClick={s.cameraToggle}>Camera 3D [F10]</button>
    <button onClick={s.cameraReset}>Đặt lại camera [F11]</button>
    <button onClick={toggleFullscreen}>Toàn màn hình</button>
    <button onClick={() => go(() => MuWindows.setOpen('options',true))}>Tùy chọn trò chơi [O]</button>
    {option('hideHints', 'Ẩn ghi chú chạy ngang')}
    {option('hideNotices', 'Ẩn thông báo hệ thống')}
    <InterfaceSize />
  </>;
  if (tab === 1) return <>
    <button disabled={!extras.online || extras.autoHP === null} aria-pressed={!!extras.autoHP}
      onClick={() => extras.toggleAutoHP()}>Tự động bơm máu</button>
    {option('pk', 'Bật chế độ PK')}
    {option('playerPriority', 'Ưu tiên chọn người chơi')}
    {option('percent', 'Hiện HP và SD theo %')}
    {option('maskStats', 'Ẩn chỉ số nhân vật')}
    {option('maskNames', 'Ẩn tên người chơi khác')}
    <button onClick={() => go(() => openExtra('advanced'))}>Chỉ số nâng cao</button>
    <button onClick={() => go(() => openExtra('expansion'))}>Mở rộng hành trang</button>
    <button onClick={() => go(() => features.open('star'))}>VIP | ★ Nâng Sao</button>
    <button onClick={() => go(() => openExtra('account'))}>Quản lý tài khoản</button>
  </>;
  if (tab === 2) return <>
    <strong>Khung hình tối đa</strong>
    <div className="pc-fps">{[25,60,120].map(n =>
      <button key={n} aria-pressed={s.limit === n} onClick={() => s.selectLimit(n)}>{n}</button>)}</div>
    <button aria-pressed={s.limit === null} onClick={() => s.selectLimit(null)}>Theo tùy chọn [O]</button>
    <button data-pc="effects" aria-pressed={s.reduced} onClick={s.reduce}>Giảm hiệu ứng [F9]</button>
    <button aria-pressed={s.shadows} onClick={s.toggleShadows}>Bóng đổ</button>
  </>;
  return <>
    <strong>Khóa vật phẩm</strong>
    <p>{extras.itemLocked === null ? 'Chưa đồng bộ với máy chủ.' : extras.itemLocked ? 'Đang khóa.' : 'Đang mở.'}</p>
    <button onClick={() => go(() => extras.openItemLock())}>Khóa hoặc mở khóa đồ</button>
    <button onClick={() => go(() => openExtra('account'))}>Quản lý tài khoản</button>
    <p>Trạng thái chỉ thay đổi sau khi máy chủ xác nhận.</p>
  </>;
});

export const PcDialog = observer(({ guide, close, settings }: DialogProps) => {
  const [tab, setTab] = useState(0);
  const view = useUiViewport();
  const width = guide ? 420 : 240, height = 240, rail = guide ? 115 : 80;
  const panel = guide ? 'guide' : 'config';
  const title = guide ? 'Hướng Dẫn' : 'Cài Đặt';
  const labels = guide ? guideSections.map(r => r.label) : tabs;
  const chrome = useWindowChrome('v56-'+panel, { width, height,
    designScale: Math.max(1.6,Math.min(view.width / 640, view.height / 480)), onClose: close });
  return <div className="muss2-native-ui">
    <section ref={chrome.ref} role="dialog" aria-label={title} data-pc-panel={panel}
      className="muss2-panel pc-pane pc-desktop" style={{ ...chrome.style, width, height,
        ...(chrome.anchored && centeredPane(width,height)) }}
      onPointerDown={e => { e.stopPropagation(); chrome.onPointerDown(e); }}>
      <PcTrim width={width} height={height} rail={rail} />
      <header className="panel-drag" style={{ gridTemplateColumns: rail+'px 1fr' }}>
        <span>{title}</span><span>{labels[tab]}</span>
      </header>
      <button className="panel-close" data-no-drag="true" aria-label="Đóng" onClick={close}>×</button>
      <nav style={{ width:rail }} data-no-drag="true">
        {labels.map((label,i) => <button type="button" key={label} aria-pressed={i===tab}
          onClick={() => setTab(i)}>{label}</button>)}
        {!guide&&<button data-activity-open="true" onClick={()=>{close();pcServices.open('auto');}}>Auto VIP và sự kiện</button>}
        <button className="pc-services" onClick={() => { close(); openExtra('menu'); }}>Chức năng</button>
      </nav>
      <div key={tab} data-no-drag="true" className={guide ? 'pc-reading' : 'pc-settings'} style={{ left: rail+9 }}>
        {guide ? <>
          <p className="pc-note">Theo client V56. Điều kiện và phần thưởng thực tế do máy chủ quyết định.</p>
          {guideSections[tab].lines.map((line,i) => <p key={i}
            className={/^(\d+\.|🔹|\[)/.test(line) ? 'pc-emphasis' : ''}>{line}</p>)}
        </> : <Settings settings={settings} tab={tab} close={close}/>}
      </div>
    </section>
  </div>;
});

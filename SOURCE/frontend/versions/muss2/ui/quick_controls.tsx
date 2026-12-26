import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { useUiViewport } from '@/controllers/interface/components/ui_stage';
import { MuWindows } from '@/controllers/interface/windowManager';
import { Minimap } from '@versions/shared/ui/hud/minimap';
import { GameOptions } from '@/controllers/settings';
import { Ecs } from '@/ecs/current';
import { approachNpc, nearbyNpcs } from '@/ecs/systems/npcTalkSystem';
import { events } from '@/modules/events';
import { eventSchedule, type EventScheduleRow } from '@/modules/events/schedule';
import { rowText } from '@/modules/events/scheduleClock';
import { Messenger } from '@/modules/friends/messenger';
import { quests } from '@/modules/quests';
import { nativeExtras as x, nativeFeatures as f } from '../features/net';
import { openExtra } from './extras';
import { openNativeShop } from './shops';
import { QuickIcon, type SymbolName } from './quick_icons';

function useFolded(key: string, compact=false) {
  const [preference, set] = useState<boolean|null>(() => {
    try {
      const saved=localStorage.getItem(key);
      return saved===null ? null : saved==='1';
    } catch { return null; }
  });
  const folded=preference ?? compact;
  return [folded, () => {
    try { localStorage.setItem(key, folded ? '0' : '1'); } catch { /* session only */ }
    set(!folded);
  }] as const;
}

function showEvents(page: number, focus: number | null = null) {
  f.open(null);
  x.openEvents(page, focus);
}

const gates = {
  bloodCastle: { id: 0, name: 'Blood Castle', open: () => events.openBloodCastle() },
  devilSquare: { id: 1, name: 'Devil Square', open: () => events.openDevilSquare() },
  chaosCastle: { id: 2, name: 'Chaos Castle', open: () => events.askChaosCastleOpening() },
};

const Gate = observer(({ row }: {row: EventScheduleRow}) => {
  const gate = gates[row.key];
  const time = x.eventRows?.find(event => event.index === gate.id)?.time;
  const known = time !== undefined && time >= 0;
  const clock = row.open ? 'Đang mở' : time === 0 ? 'Đang chạy' :
    known ? rowText({open:false, far:false, seconds:time}) :
      time === -1 ? 'Đã đóng' : row.far ? 'Còn lâu' : row.seconds !== null ? rowText(row) : 'Xem giờ';
  return <button className="quick-row" data-gate={gate.id} data-active={row.open || (known && time <= 300)}
    onClick={() => row.open && x.online ? gate.open() : showEvents(1, gate.id)}>
    <span>{gate.name}</span><small>{GameOptions.eventTimers ? clock : 'Chi tiết'}</small>
  </button>;
});

const EventButtons = observer(() => <>
  {eventSchedule().map(row => <Gate key={row.key} row={row} />)}
  <div className="quick-links">
    <button onClick={() => showEvents(0)}>Đăng ký</button>
    <button onClick={() => showEvents(1)}>Giờ boss</button>
    <button onClick={() => showEvents(2)}>Xếp hạng</button>
  </div>
</>);

const NpcButtons = observer(() => {
  const world = Ecs.world;
  const [, update] = useState(0);
  const [notice, setNotice] = useState('');
  useEffect(() => {
    const timer = window.setInterval(() => update(n => n + 1), 500);
    return () => window.clearInterval(timer);
  }, []);
  const targets = world && nearbyNpcs(world);
  if (!world || !targets?.length) return <p>Chưa có NPC ở gần. Hãy đi tới khu vực có NPC.</p>;
  return <div className="quick-nearby">
    {notice && <p role="status">{notice}</p>}
    {targets.map(target => {
      const pos = target.transform?.pos;
      if (!pos) return null;
      const name = target.objectNameInWorld || 'NPC ' + target.npcType;
      return <button className="quick-row" key={target.netId} title={'Đi tới ' + name}
        data-npc-id={target.netId} data-active={world.talkTarget === target}
        onClick={() => setNotice(Ecs.world === world && approachNpc(world, target)
          ? '' : 'Chưa thể đến gặp NPC. Hãy kiểm tra lại vị trí hoặc đóng cửa hàng.')}>
        <span>{name}</span><small>{Math.floor(pos.x)}, {Math.floor(pos.z)}</small>
      </button>;
    })}
  </div>;
});

const QuickList = observer(() => {
  const [npc, choose] = useState(false);
  const {height}=useUiViewport();
  const [folded, toggle] = useFolded('muss2.quickListFolded',height<390);
  const show = (value: boolean) => { choose(value); if (folded) toggle(); };
  return <nav className="quick-list" aria-label="Sự kiện và NPC" onPointerDown={e => e.stopPropagation()}>
    <div className="quick-tabs">
      <button aria-pressed={!npc} onClick={() => show(false)}>Sự kiện</button>
      <button aria-pressed={npc} onClick={() => show(true)}>NPC</button>
      <button aria-label={folded ? 'Mở danh sách' : 'Thu gọn danh sách'} aria-expanded={!folded} onClick={toggle}>
        <QuickIcon name={folded ? 'down' : 'up'} />
      </button>
    </div>
    {!folded && <div key={npc?1:0} className="quick-body">{npc ? <NpcButtons /> : <EventButtons />}</div>}
  </nav>;
});

function messenger(tab: 'letters' | 'friends') {
  if (Messenger.windowEnabled && Messenger.tab === tab) return Messenger.closeWindow();
  if (!Messenger.windowEnabled) Messenger.toggleWindow();
  Messenger.setTab(tab);
}

type Tool = [SymbolName, string, () => void];
function toggleTravel() {
  MuWindows.setOpen('move_command', !MuWindows.isOpen('move_command'));
}

export const TravelMinimap = observer(() => <Minimap onCornerTap={toggleTravel} />);

const tools: Tool[] = [
  ['move', 'Di chuyển', toggleTravel],
  ['gift', 'Quà trực tuyến', () => openExtra('online')],
  ['mail', 'Hộp thư', () => messenger('letters')],
  ['rank', 'Xếp hạng', () => openExtra('ranking')],
];
const features: Tool[] = [
  ['reset', 'Reset', () => { x.open(null); f.open('reset'); }],
  ['shop', 'Cash Shop', () => openNativeShop('cash')],
  ['bank', 'Ngân hàng', () => openExtra('bank')],
  ['bag', 'Hành trang', () => MuWindows.setOpen('inventory', !MuWindows.isOpen('inventory'))],
  ['hero', 'Nhân vật', () => MuWindows.setOpen('character_info', !MuWindows.isOpen('character_info'))],
  ['guild', 'Guild', () => openExtra('guild')],
  ['gift', 'Phúc lợi', () => openExtra('benefits')],
  ['calendar', 'Sự kiện', () => showEvents(0)],
  ['mail', 'Hộp thư', () => messenger('letters')],
  ['party', 'Tổ đội', () => openExtra('party')],
  ['quest', 'Nhiệm vụ', () => quests.toggleLog()],
  ['friends', 'Bạn bè', () => messenger('friends')],
];

const QuickMenu = observer(() => {
  const {width,height}=useUiViewport();
  const [folded, toggle] = useFolded('muss2.toolsFolded',height<350 || width<380);
  const [opened, set] = useState(false);
  useEffect(() => {
    if (!opened) return;
    const dismiss = (e: PointerEvent) => {
      if (!(e.target instanceof Element && e.target.closest('.quick-grid, .quick-tools'))) set(false);
    };
    const escape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { e.stopPropagation(); set(false); }
    };
    window.addEventListener('pointerdown', dismiss, true);
    window.addEventListener('keydown', escape, true);
    return () => {
      window.removeEventListener('pointerdown', dismiss, true);
      window.removeEventListener('keydown', escape, true);
    };
  }, [opened]);
  const button = ([icon, title, action]: Tool, large = false) =>
    <button key={icon} title={title} aria-label={title} data-tool={icon}
      onClick={() => { set(false); action(); }}>
      <QuickIcon name={icon} />{large && <span>{title}</span>}
      {icon === 'mail' && Messenger.unreadLetters > 0 && <i />}
    </button>;
  return <>
    <nav className="quick-tools" aria-label="Phím nhanh" data-map={GameOptions.minimapCorner} data-folded={folded} onPointerDown={e => e.stopPropagation()}>
      {!folded && button(['shop', 'Cửa hàng PC Point', () => openNativeShop('pc')])}
      {button([folded ? 'left' : 'right', folded ? 'Mở phím nhanh' : 'Thu gọn phím nhanh', toggle])}
      <button title="Menu nhanh" aria-label="Menu nhanh" data-tool="menu" aria-expanded={opened} onClick={() => set(!opened)}>
        <QuickIcon name="menu" />
      </button>
      {!folded && button(['settings', 'Cài đặt', () => MuWindows.setOpen('options', !MuWindows.isOpen('options'))])}
      {!folded && tools.map(tool => button(tool))}
    </nav>
    {opened && <nav className="quick-grid" aria-label="Menu nhanh" onPointerDown={e => e.stopPropagation()}>
      {features.map(tool => button(tool, true))}
    </nav>}
  </>;
});

export const QuickControls = observer(() => <><QuickList /><QuickMenu /></>);

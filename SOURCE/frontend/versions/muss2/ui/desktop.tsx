import { useEffect, useRef, useState } from 'react';
import { resetCamera, setDirectCamera } from '@/controllers/camera';
import { setSessionFrameLimit } from '@/controllers/render/fpsLimit';
import { setFullscreenShortcut } from '@/controllers/interface/browserHotkeys';
import { GameOptions, setSessionOptions } from '@/controllers/settings';
import { WearHud } from './wear';
import { LiveWindows } from './live_windows';
import { PcActivities } from './pc_activities';
import { pcServices } from '../features/net';
import { PcDialog } from './pc_dialogs';
import { runInAction } from 'mobx';
import { desktopAction, lowEffects, pcDisplay } from './pc_controls';
import { holdRight } from './pc_hold';
import { observer } from 'mobx-react-lite';
import { useEventBus } from '@/controllers/interface/hooks';
import { actionOfKey } from '@/controllers/interface/keyBindings';
import { MuWindows } from '@/controllers/interface/windowManager';
import { Ecs } from '@/ecs/current';
import { WindowMenu, type WindowMenuLayout } from '@versions/shared/ui/windows/window_menu';
import { nativeExtras as extras, nativeFeatures as features, nativeShops as shops } from '../features/net';
import { openExtra } from './extras';
import { openNativeShop } from './shops';

function showEvents() {
  features.open(null);
  extras.openEvents(1);
}

// CNewUIWindowMenu in the supplied client uses four entries and the same
// command sprites as the base client, anchored immediately above the bar.
const layout = (configure: () => void): WindowMenuLayout => ({
  fromBottom: 160, height: 108, bottom: 67,
  rows: [
    { label: 'Sự kiện', select: showEvents },
    { label: 'Reset', select: () => { extras.open(null); features.open('reset'); } },
    { label: 'Xếp hạng', select: () => openExtra('ranking') },
    { label: 'Cấu hình', select: configure },
  ],
});

export const DesktopMenu = observer(() => {
  const [panel, setPanel] = useState<'guide' | 'config' | null>(null);
  const [camera, setCamera] = useState(false);
  const [limit, setLimit] = useState<number | null>(null);
  const [shadows, setShadows] = useState<boolean | null>(null);
  const [reduced, setReduced] = useState(false);
  const [message, setMessage] = useState('');
  const [holding, setHolding] = useState(false);
  const release = useRef<(() => void) | null>(null);

  const currentWorld = Ecs.world;
  const { maskStats, maskNames, hideHints, hideNotices, playerPriority: priority } = pcDisplay;
  useEffect(() => {
    if (!currentWorld) return;
    currentWorld.preferPlayers = priority;
    return () => { currentWorld.preferPlayers = false; };
  }, [currentWorld, priority]);
  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('pc-mask-stats', maskStats);
    root.classList.toggle('pc-mask-names', maskNames);
    root.classList.toggle('pc-hide-notices', hideNotices);
    root.classList.toggle('pc-hide-hints', hideHints);
    return () => root.classList.remove('pc-mask-stats','pc-mask-names','pc-hide-notices','pc-hide-hints');
  }, [maskStats, maskNames, hideNotices, hideHints]);
  useEffect(() => {
    setFullscreenShortcut(false);
    return () => {
      runInAction(() => { pcDisplay.pk = false; });
      setFullscreenShortcut(true);
      release.current?.();
      setSessionFrameLimit(null);
      setDirectCamera();
      setSessionOptions({});
    };
  }, []);
  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(() => setMessage(''), 2400);
    return () => window.clearTimeout(timer);
  }, [message]);
  useEffect(() => {
    setDirectCamera(camera);
    setSessionFrameLimit(limit);
    setSessionOptions({
      ...(camera && { cameraControl: true }),
      ...(reduced && lowEffects),
      ...(shadows === null ? {} : { shadows }),
    });
  }, [camera, limit, shadows, reduced]);
  useEventBus('warpCompleted', () => {
    runInAction(() => { pcDisplay.pk = false; });
    release.current?.();
    setPanel(null);
    setMessage('');
  });

  function openDialog(which: 'guide' | 'config') {
    if (shops.mode) return;
    release.current?.();
    features.open(null);
    extras.open(null);
    MuWindows.setOpen('window_menu', false);
    setPanel(panel === which ? null : which);
  }
  function cameraToggle() {
    setCamera(!camera);
    setMessage(camera ? 'Camera 3D đã tắt' : 'Camera 3D đã bật. Cuộn để zoom, giữ nút giữa để xoay.');
  }
  function cameraReset() {
    resetCamera();
    setMessage('Đã đặt lại góc nhìn');
  }
  function reduce() {
    setReduced(!reduced);
    setMessage(reduced ? 'Đã khôi phục hiệu ứng' : 'Đã giảm hiệu ứng [F9]');
  }
  useEventBus('keyPressed', code => {
    const world = Ecs.world;
    if (!world?.playerEntity) return;
    const assigned = actionOfKey(code);
    if (assigned === 'windowMenu') {setPanel(null);pcServices.open(null);}
    const action = desktopAction(code, !!assigned, MuWindows.isOpen('inventory'));
    if (!action) return;
    if(['guide','events','rank','cash'].includes(action))pcServices.open(null);
    if (action === 'camera') return cameraToggle();
    if (action === 'restore') return cameraReset();
    if (action === 'reduce') return reduce();
    if (action === 'hold') {
      if (release.current) return release.current();
      const stop = holdRight(world, () => {
        release.current = null;
        setHolding(false);
      });
      release.current = stop;
      setHolding(!!stop);
      setMessage(stop ? '' : 'Chỉ kẹp chuột khi đang đứng ngoài vùng an toàn và đã đóng cửa sổ.');
      return;
    }
    if (shops.mode) {
      if (action === 'cash' && shops.mode === 'cash') shops.close();
      return;
    }
    if (action === 'guide') return openDialog('guide');
    setPanel(null);
    MuWindows.setOpen('window_menu', false);
    if (action === 'events') {
      if (extras.panel === 'events') extras.open(null);
      else showEvents();
    } else if (action === 'rank') {
      openExtra(extras.panel === 'ranking' ? null : 'ranking');
    } else if (action === 'cash') openNativeShop('cash');
  });
  return <>
    <PcActivities/>
    <WearHud/>
    <LiveWindows/>
    <WindowMenu layout={layout(() => openDialog('config'))} />
    {panel && <PcDialog key={panel} guide={panel === 'guide'} close={() => setPanel(null)}
      settings={{ camera, cameraToggle, cameraReset, reduced, reduce, limit, selectLimit: setLimit,
        shadows: GameOptions.shadows, toggleShadows: () => setShadows(!GameOptions.shadows) }}/>}
    {(message || holding) && <div className="pc-input-notice" role="status">
      {message || 'Đang kẹp chuột phải. Nhấn End để dừng.'}
    </div>}
  </>;
});

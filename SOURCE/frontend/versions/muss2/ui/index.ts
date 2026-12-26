import { observer } from 'mobx-react-lite';
export { watchTerrainLight } from '../content/war_light';
export * from '../../season6/ui';
// This profile has no master tree window or hot-key listener.
export const MasterSkillsWindow = observer(() => null);
import { pregame as basePregame } from '../../season6/ui';
import { ENUM_WORLD } from '@/core/types';
import { pcLoginCamera, lineupScale } from '../content/login';
import { installDesktopMinimaps } from '../content/minimaps';
import { isMobileDevice } from '@/controllers/interface/mobile';
import { NativeStart } from './start';
import { NativeLogin } from './login';
export const pregame = { ...basePregame,
  backdrop: { kind:'world',login:ENUM_WORLD.WD_55LOGINSCENE,characters:ENUM_WORLD.WD_74NEW_CHARACTER_SCENE,loginView:pcLoginCamera,
    lineupScale: isMobileDevice() ? undefined : lineupScale } as const,
  StartPage: NativeStart, LoginPage: NativeLogin };
import { installNativeFeatures,nativeFeatures } from '../features/net';
import { MuWindows } from '@/controllers/interface/windowManager';
import { configureDefaultKeys } from '@/controllers/interface/keyBindings';
import { enableEquipmentIndicators } from '@/modules/hero/stateWarnings';
import { DesktopMenu } from './desktop';
import { pcStage, screenFactor } from './layout';
export function install(){
  if (!isMobileDevice()) {
    installDesktopMinimaps();
    enableEquipmentIndicators();
    configureDefaultKeys({ hideUi:'Backslash',muHelperConfig:'KeyZ',masterSkills:'',warpList:'KeyM' },
      ['masterSkills','warpList']);
  }
  else configureDefaultKeys({masterSkills:''},['masterSkills']);
  MuWindows.configureProportionalLayout(screenFactor,()=>nativeFeatures.compact?.85:1,isMobileDevice()?undefined:pcStage);
  installNativeFeatures();
}
import { defineWindow } from '@/controllers/interface/windows';
import { PcBar, PcBuffBar } from './bar';
import { NativeHud } from './panels';
import { WebTouchMenu } from './combat_pad';
import { TravelMinimap } from './quick_controls';
import { NativePartyWindow } from './extras';
import { TouchTradeWindow } from '../../shared/ui/windows/trade';
import { TouchQuestWindows } from '../../shared/ui/windows/quests';
import { PcMoveWindow } from './pc_move';
import { TouchMoveWindow } from '../../shared/ui/windows/move_command_window';
export const windows = [
  ...(isMobileDevice() ? [
    defineWindow({ id: 'trade', module: 'trade', slot: 'hud', order: 120, component: TouchTradeWindow }),
    defineWindow({ id: 'quests', module: 'quests', slot: 'hud', order: 300, component: TouchQuestWindows }),
    defineWindow({ id: 'move_command', slot: 'hud', order: 200, component: TouchMoveWindow }),
  ] : []),
  ...(!isMobileDevice() ? [
    defineWindow({ id: 'move_command', slot: 'hud', order: 200, component: PcMoveWindow }),
    defineWindow({ id: 'buff_bar', slot: 'hud', order: 60, component: PcBuffBar }),
    defineWindow({ id: 'debug_menu', module: 'gm', slot: 'hud', order: 470, component: () => null }),
  ] : []),
  // The web proxy's GM dashboard is not part of this client's F8 ranking UI.
  defineWindow({ id: 'gm_panel', module: 'gm', slot: 'hud', order: 480, component: () => null }),
  defineWindow({ id: 'mobile_controls', slot: 'hud', order: 490, component: WebTouchMenu }),
  isMobileDevice()
    ? defineWindow({ id: 'minimap', slot: 'hud', order: 450, component: TravelMinimap })
    : defineWindow({ id: 'window_menu', slot: 'hud', order: 362, component: DesktopMenu }),
  // PC already has both Helper controls on the bar, including in offline mode.
  defineWindow({ id: 'mu_helper_buttons', module: 'mu_helper', slot: 'hud', order: 456, component: () => null }),
  defineWindow({ id: 'bottom_bar', slot: 'hud', order: 70, component: PcBar }),
  defineWindow({ id: 'muss2_native_hud', slot: 'hud', order: 75, component: NativeHud }),
  defineWindow({ id: 'party', module: 'party', slot: 'hud', order: 260, component: NativePartyWindow })];

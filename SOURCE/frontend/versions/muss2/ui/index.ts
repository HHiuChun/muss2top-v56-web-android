export { watchTerrainLight } from '../content/war_light';
export * from '../../season6/ui';
import { pregame as basePregame } from '../../season6/ui';
import { ENUM_WORLD } from '@/core/types';
import { pcLoginCamera } from '../content/login';
import { NativeStart } from './start';
import { NativeLogin } from './login';
export const pregame = { ...basePregame,
  backdrop: { kind:'world',login:ENUM_WORLD.WD_55LOGINSCENE,characters:ENUM_WORLD.WD_74NEW_CHARACTER_SCENE,loginView:pcLoginCamera } as const,
  StartPage: NativeStart, LoginPage: NativeLogin };
import { installNativeFeatures,nativeFeatures } from '../features/net';
import { MuWindows } from '@/controllers/interface/windowManager';
import { screenFactor } from './layout';
export function install(){
  MuWindows.configureProportionalLayout(screenFactor,()=>nativeFeatures.compact?.85:1);
  installNativeFeatures();
}
import { defineWindow } from '@/controllers/interface/windows';
import { NativeHud } from './panels';
import { NativePartyWindow } from './extras';
export const windows = [defineWindow({ id: 'muss2_native_hud', slot: 'hud', order: 75, component: NativeHud }),
  defineWindow({ id: 'party', module: 'party', slot: 'hud', order: 260, component: NativePartyWindow })];

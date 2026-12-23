import { asciiBytes, type GameVersion } from '@/version/contract';
import { gameVersion as season6 } from '../season6';
import { nativeLoginPacket } from './features/login';
import { nativeData } from './data';

export * as packets from './packets';

/** Supplied MainInfo.ini and GameServer/MapServerManager.cpp:73-78. */
export const gameVersion: GameVersion = {
  ...season6,
  id: 'muss2',
  label: 'MUSS2.TOP Web',
  listTag: 'MUSS2',
  clientVersionBytes: asciiBytes('40001'),
  serialBytes: asciiBytes('MuKiUCT6'.padEnd(16, '\0')),
  protocol: { ...season6.protocol, loginPacket: nativeLoginPacket, loginPasswordFieldSize: 20, serverChangeAuthenticationSize: 72 },
  features: { ...season6.features, summoner: false, rageFighter: false, partySize: 10 },
  data: nativeData,
};

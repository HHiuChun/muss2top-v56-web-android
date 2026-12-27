import { asciiBytes, type GameVersion } from '@/version/contract';
import { gameVersion as season6 } from '../season6';
import { eventEntry } from './features/adventure';
import { nativeLoginPacket, nativeLivePacket } from './features/login';
import { isMobileDevice } from '@/controllers/interface/mobile';
import { nativeData } from './data';

export * as packets from './packets';

/** Supplied MainInfo.ini and GameServer/MapServerManager.cpp:73-78. */
export const gameVersion: GameVersion = {
  ...season6,
  id: 'muss2',
  label: 'Muss2.top',
  useLabelAsPageTitle: true,
  listTag: 'MUSS2',
  clientVersionBytes: asciiBytes('40001'),
  serialBytes: asciiBytes('MuKiUCT6'.padEnd(16, '\0')),
  protocol: { ...season6.protocol, eventEntry, questDialogSelection: true, serverPushesQuestList: true, loginPacket: nativeLoginPacket, loginPasswordFieldSize: 20, serverChangeAuthenticationSize: 72,
    extraTalkTargets: [567, 580],
    integrityRequest: isMobileDevice() ? undefined : (code, size) => code === 3 && (size === 5 || size === 6),
    livePacket: nativeLivePacket, serverSelectionOnInterruption:true, nativeMoveList: true,
    // MoveReq uses gate 1 for both Aida rows. Use Data/Move/Move.xml only for preview.
    previewMoveGates: { 23: 119, 24: 140 },
    questNoReply: 'Máy chủ chưa xác nhận nhiệm vụ. Mở lại sổ nhiệm vụ để kiểm tra tiến độ.',
    mapTransfer: {
      plainCharacterName: true,
      // The relay independently enforces the same host and ports. Never dial a LAN IP from B1.
      accepts: (id, port) => (id === 20 && port === 55901) || (id === 21 && port === 55902),
      unavailable: 'Web chưa có đường chuyển đến máy chủ này. Vui lòng chọn lại Sub PK.',
      refused: 'Máy chủ từ chối chuyển bản đồ. Vui lòng chọn lại máy chủ.',
      timeout: 'Không nhận được phản hồi chuyển bản đồ. Vui lòng chọn lại máy chủ.',
    },
  },
  features: { ...season6.features, masterSkills:false, summoner: false, rageFighter: false, partySize: 10 },
  data: nativeData,
};

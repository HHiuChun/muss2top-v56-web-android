import { BaseClass } from '@/core/types';
import { isFrame } from './wire';

type Match = 'bloodCastle' | 'devilSquare';
type Ticket = { group: number; num: number; lvl?: number };
const limits = {
  bloodCastle: [
    [[15,80],[81,130],[131,180],[181,230],[231,280],[281,350],[351,400]],
    [[10,60],[61,110],[111,160],[161,210],[211,260],[261,350],[351,400]],
  ],
  devilSquare: [
    [[15,130],[131,180],[181,230],[231,280],[281,350],[351,400]],
    [[10,110],[111,160],[161,210],[211,260],[261,350],[351,400]],
  ],
} as const;

// NewUIBloodCastleEnter.cpp:24,258 and NewUIEnterDevilSquare.cpp:24,202.
export const eventEntry = {
  ranges(kind: Match, base: number) {
    const lower = base === BaseClass.MagicGladiator || base === BaseClass.DarkLord || base === BaseClass.RageFighter;
    return limits[kind][lower ? 1 : 0];
  },
  slot(kind: Match, grade: number, items: readonly (Ticket | null)[], end: number) {
    if (!Number.isInteger(grade) || grade < 0 || grade >= limits[kind][0].length) return -1;
    const devil = kind === 'devilSquare';
    let pass = -1;
    // wsclientinline.h:1395 adds 12 again only on the Devil Square wire.
    const offset = devil ? 12 : 0;
    for (let i = 12; i < Math.min(204, end, items.length); i++) {
      const item = items[i];
      if (!item) continue;
      if (item.group === (devil ? 14 : 13) && item.num === (devil ? 19 : 18) && item.lvl === grade + 1) return i + offset;
      if (pass < 0 && item.group === 13 && item.num === (devil ? 46 : 47)) pass = i + offset;
    }
    return pass;
  },
  missing: { bloodCastle: 'Cần Áo Tàng Hình đúng tầng hoặc vé Huyết Lâu.', devilSquare: 'Cần Thư Mời Quỷ đúng tầng hoặc vé Quảng Trường Quỷ.' },
  chaosScore: (monsters: number, players: number) => ['Quái đã hạ ' + monsters, 'Người chơi đã hạ ' + players],
};

type QuestEvent = 'LegacyQuestReward' | 'LegacyQuestMonsterKillInfo' | 'AvailableQuests' | 'QuestStepInfo' | 'QuestCancelled'
  | 'QuestStateList' | 'QuestProgress' | 'QuestState' | 'QuestCompletionResponse' | 'QuestEventResponse';
type QuestReply = { name: QuestEvent; packet: DataView; points?: number; hero?: number };

/** Quest.h / QuestWorld.h use x86 alignment except for explicitly packed replies. */
export function nativeQuestFrame(p: DataView): QuestReply | null {
  const size = p.byteLength;
  if (size < 4 || ![193,195].includes(p.getUint8(0)) || size !== p.getUint8(1)) return null;
  const code = p.getUint8(2), sub = p.getUint8(3);
  const resized = (n: number) => {
    const bytes = new Uint8Array(n);
    bytes.set(new Uint8Array(p.buffer, p.byteOffset, Math.min(n, size))); bytes[1] = n;
    return new DataView(bytes.buffer);
  };
  if (code === 0xa3 && size === 12) {
    return { name: 'LegacyQuestReward', packet: resized(7), points: p.getUint32(8, true), hero: p.getUint16(3) & 0x7fff };
  }
  if (code === 0xa4 && size === 48 && sub === 1 && p.getUint8(4) < 200) {
    const packet = resized(48);
    packet.setUint8(3, 0); packet.setUint8(4, sub); packet.setUint8(5, p.getUint8(4));
    return { name: 'LegacyQuestMonsterKillInfo', packet };
  }
  if (code !== 0xf6) return null;
  switch (sub) {
    case 3: return size === 12 ? { name:'QuestEventResponse', packet:p } : null;
    case 10: return size >= 8 && size === 8 + 4 * p.getUint8(6) && p.getUint8(7) === 0 ? { name:'AvailableQuests', packet:p } : null;
    case 11: return size === 9 ? { name:'QuestStepInfo', packet:resized(11) } : null;
    case 12: case 27: {
      if (size !== 251 || p.getUint8(10) !== 0) return null;
      // QuestWorld.cpp writes physical slots, including zeroes for class-specific
      // entries. The shared reader takes the first N, so pack each array independently.
      const packet = resized(251);
      const out = new Uint8Array(packet.buffer);
      for (const [base, width, expected] of [[11,26,p.getUint8(8)], [141,22,p.getUint8(9)]]) {
        let used = 0;
        for (let i = 0; i < 5; i++) {
          const pos = base + i * width;
          const kind = p.getUint32(pos, true);
          if (!kind) continue;
          if (![1,2,4,8,16].includes(kind)) return null;
          if (used !== i) out.copyWithin(base + used * width, pos, pos + width);
          used++;
        }
        if (used !== expected) return null;
        out.fill(0, base + used * width, base + 5 * width);
      }
      return { name:sub === 12 ? 'QuestProgress' : 'QuestState', packet };
    }
    case 13: return size === 9 && p.getUint8(8) <= 1 ? { name:'QuestCompletionResponse', packet:p } : null;
    case 15: return size === 9 && p.getUint8(8) === 1 ? { name:'QuestCancelled', packet:resized(8) } : null;
    case 26: return size >= 5 && p.getUint8(4) <= 20 && size === 5 + 4 * p.getUint8(4) ? { name:'QuestStateList', packet:p } : null;
    default: return null;
  }
}

// A single DS rank is also 29 bytes. The count differentiates it from both castle flags.
export function nativeScore(p: DataView) {
  if (p.byteLength < 5 || !isFrame(p, p.byteLength, 0x93) || p.getUint8(0) !== 193) return null;
  const count = p.getUint8(4);
  if (count === 0xfe || count === 0xff) return p.byteLength === 29 ? 'BloodCastleScore' : null;
  return count > 0 && count <= 10 && p.byteLength === 5 + count * 24 ? 'MiniGameScoreTable' : null;
}

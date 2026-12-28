import { isMobileDevice } from '@/controllers/interface/mobile';
import { ServerToClientPackets as base } from '../../season6/packets';
export { ClientToServerPackets, ConnectServerPackets, ChangeMapServerInfoPacket } from '../../season6/packets';

class NativePacket {
  static readonly Direction = 'ServerToClient';
  static readonly HeaderType: string = 'C2Header';
  static readonly HeaderCode: number = 0xc2;
  static readonly LengthSize: number = 2;
  static readonly DataOffset: number = 3;
  static readonly SentWhen = 'The existing MUSS2 GameServer sends a native feature update.';
  static readonly CausedReaction = 'The matching version feature validates the whole frame.';
  constructor(public buffer?: DataView) {}
}
class ShortPacket extends NativePacket {
  static readonly HeaderType = 'C1Header'; static readonly HeaderCode = 0xc1;
  static readonly LengthSize = 1; static readonly DataOffset = 2;
}
// Move.h PMSG_TELEPORT_SEND is ten bytes (MSVC x86). Byte 3 pads the
// WORD gate. The shared MapChanged handler reads flag, map, position and
// facing at the same offsets, but its 15-byte definition expects a subcode.
class Muss2TeleportPacket extends NativePacket {
  static readonly Name = 'MapChanged';
  static readonly Code = 0x1c;
  static readonly Length = 10;
  static readonly HeaderType = 'C3Header';
  static readonly HeaderCode = 0xc3;
  static readonly LengthSize = 1;
  static readonly DataOffset = 2;
}

export class Muss2BagUpdatePacket extends ShortPacket {
  static readonly Name = 'Muss2BagUpdate'; static readonly Code = 0x4e; static readonly SubCode = 0x1a; static readonly Length = 12;
}
export class Muss2AdvancedPacket extends ShortPacket {
  static readonly Name = 'Muss2Advanced'; static readonly Code = 0xf3; static readonly SubCode = 0xf3; static readonly Length = 104;
}
export class Muss2PartyMapPacket extends NativePacket {
  static readonly Name = 'Muss2PartyMap'; static readonly Code = 0xf3; static readonly SubCode = 0xf9; static readonly Length = undefined;
}
export class Muss2StarPacket extends NativePacket {
  static readonly Name = 'Muss2Star'; static readonly Code = 0xf3; static readonly SubCode = 0xe2; static readonly Length = 44;
}
export class Muss2BossPacket extends NativePacket {
  static readonly Name = 'Muss2Boss'; static readonly Code = 0xf3; static readonly SubCode = 0xe2; static readonly Length = 211;
}
export class Muss2CalendarPacket extends NativePacket {
  static readonly Name = 'Muss2Calendar'; static readonly Code = 0xf3; static readonly SubCode = 0xe2; static readonly Length = 708;
}
export class Muss2ResetPacket extends ShortPacket {
  static readonly Name = 'Muss2Reset'; static readonly Code = 0xfc; static readonly SubCode = 0x69; static readonly Length = 36;
}
export class Muss2CustomPacket extends NativePacket {
  static readonly Name = 'Muss2Custom'; static readonly Code = 0x35; static readonly Length = undefined;
}
export class Muss2CharacterPacket extends ShortPacket {
  static readonly Name = 'Muss2Character'; static readonly Code = 0xf3; static readonly SubCode = 0xe0; static readonly Length = 112;
}
export class Muss2CalculatePacket extends ShortPacket {
  static readonly Name = 'Muss2Calculate'; static readonly Code = 0xf3; static readonly SubCode = 0xe1; static readonly Length = 72;
}
export class Muss2LifePacket extends ShortPacket {
  static readonly Name = 'Muss2Life'; static readonly Code = 0x26; static readonly Length = 20;
}
export class Muss2ManaPacket extends ShortPacket {
  static readonly Name = 'Muss2Mana'; static readonly Code = 0x27; static readonly Length = 16;
}
export class Muss2DamagePacket extends ShortPacket {
  static readonly Name = 'Muss2Damage'; static readonly Code = 0x11; static readonly Length = 28;
}
export class Muss2MoveResultPacket extends ShortPacket {
  static readonly Name = 'Muss2MoveResult'; static readonly Code = 0xb1; static readonly SubCode = 1; static readonly Length = 5;
}
export class Muss2EntryPacket extends ShortPacket {
  static readonly Name = 'Muss2Entry'; static readonly Code = 0xf3; static readonly SubCode = 3; static readonly Length = 136;
}
export class Muss2EntryLegacyPacket extends ShortPacket {
  static readonly Name = 'Muss2Entry'; static readonly Code = 0xf3; static readonly SubCode = 3; static readonly Length = 132;
}
export class Muss2RespawnPacket extends ShortPacket {
  static readonly Name = 'Muss2Respawn'; static readonly Code = 0xf3; static readonly SubCode = 4; static readonly Length = 44;
}
export class Muss2BankPacket extends ShortPacket {
  static readonly Name = 'Muss2Bank'; static readonly Code = 0xf3; static readonly SubCode = 0xf5; static readonly Length = 44;
}
export class Muss2RankingPacket extends NativePacket {
  static readonly Name = 'Muss2Ranking'; static readonly Code = 0xf3; static readonly SubCode = 0xe6; static readonly Length = undefined;
}
export class Muss2RankingCountPacket extends ShortPacket {
  static readonly Name = 'Muss2RankingCount'; static readonly Code = 0xf3; static readonly SubCode = 0xe7; static readonly Length = 8;
}
export class Muss2DonateHistoryPacket extends NativePacket {
  static readonly Name = 'Muss2DonateHistory'; static readonly Code = 0xfb; static readonly SubCode = 0x21; static readonly Length = undefined;
}
export class Muss2EventTimePacket extends NativePacket {
  static readonly Name = 'Muss2EventTime'; static readonly Code = 0xf3; static readonly SubCode = 0xe8; static readonly Length = undefined;
}
export class Muss2BsvTimePacket extends ShortPacket {
  static readonly Name = 'Muss2WarTime'; static readonly Code = 0xfc; static readonly SubCode = 0x62; static readonly Length = 16;
}
export class Muss2TmTimePacket extends ShortPacket {
  static readonly Name = 'Muss2WarTime'; static readonly Code = 0xfc; static readonly SubCode = 0x65; static readonly Length = 16;
}
export class Muss2BsvRanksPacket extends NativePacket {
  static readonly Name = 'Muss2WarRanks'; static readonly Code = 0xfc; static readonly SubCode = 0x63; static readonly Length = undefined;
}
export class Muss2TmRanksPacket extends NativePacket {
  static readonly Name = 'Muss2WarRanks'; static readonly Code = 0xfc; static readonly SubCode = 0x66; static readonly Length = undefined;
}
export class Muss2TmOpenPacket extends ShortPacket {
  static readonly Name = 'Muss2TmOpen'; static readonly Code = 0xfc; static readonly SubCode = 0x64; static readonly Length = 8;
}
export class Muss2GuildMePacket extends NativePacket { static readonly Name = 'Muss2Guild'; static readonly Code = 0xfb; static readonly SubCode = 0; static readonly Length = 16; }
export class Muss2GuildRankPacket extends NativePacket { static readonly Name = 'Muss2Guild'; static readonly Code = 0xfb; static readonly SubCode = 1; static readonly Length = undefined; }
export class Muss2GuildMembersPacket extends NativePacket { static readonly Name = 'Muss2Guild'; static readonly Code = 0xfb; static readonly SubCode = 2; static readonly Length = undefined; }
export class Muss2GuildMaterialsPacket extends NativePacket { static readonly Name = 'Muss2Guild'; static readonly Code = 0xfb; static readonly SubCode = 3; static readonly Length = undefined; }
export class Muss2GuildShopPacket extends NativePacket { static readonly Name = 'Muss2Guild'; static readonly Code = 0xfb; static readonly SubCode = 4; static readonly Length = undefined; }
export class Muss2GuildResultPacket extends NativePacket { static readonly Name = 'Muss2Guild'; static readonly Code = 0xfb; static readonly SubCode = 5; static readonly Length = 12; }
export class Muss2AlchemyPacket extends ShortPacket { static readonly Name = 'Muss2Alchemy'; static readonly Code = 0xff; static readonly SubCode = 0xf5; static readonly Length = 16; }
export class Muss2LevelPacket extends ShortPacket { static readonly Name = 'Muss2Level'; static readonly Code = 0xf3; static readonly SubCode = 5; static readonly Length = 52; }
export class Muss2PointPacket extends ShortPacket { static readonly Name = 'Muss2Point'; static readonly Code = 0xf3; static readonly SubCode = 6; static readonly Length = 52; }
export class Muss2PoisonPacket extends ShortPacket { static readonly Name = 'Muss2Poison'; static readonly Code = 0xf3; static readonly SubCode = 7; static readonly Length = 24; }
export class Muss2ExperiencePacket extends ShortPacket { static readonly Name = 'Muss2Experience'; static readonly Code = 0x9c; static readonly Length = 16; }
export class Muss2PartyPacket extends NativePacket { static readonly Name = 'Muss2Party'; static readonly Code = 0x42; static readonly SubCode = 0; static readonly Length = undefined; }
export class Muss2CreatedPacket extends ShortPacket { static readonly Name = 'Muss2Created'; static readonly Code = 0xf3; static readonly SubCode = 1; static readonly Length = 44; }
export class Muss2ShopStockPacket extends NativePacket { static readonly Name='Muss2ShopStock';static readonly Code=0x31;static readonly SubCode=undefined;static readonly Length=undefined; }
export class Muss2ShopPricesPacket extends NativePacket { static readonly Name='Muss2ShopPrices';static readonly Code=0xf3;static readonly SubCode=0xe9;static readonly Length=undefined; }
export class Muss2PcPointsPacket extends ShortPacket { static readonly Name='Muss2Shop';static readonly Code=0xd0;static readonly SubCode=4;static readonly Length=24; }
export class Muss2PcBuyPacket extends ShortPacket { static readonly Name='Muss2Shop';static readonly Code=0xd0;static readonly SubCode=5;static readonly Length=18; }
export class Muss2PcOpenPacket extends ShortPacket { static readonly Name='Muss2Shop';static readonly Code=0xd0;static readonly SubCode=6;static readonly Length=5; }
export class Muss2CashInitPacket extends ShortPacket { static readonly Name='Muss2CashInit';static readonly Code=0xd2;static readonly SubCode=0;static readonly Length=4; }
export class Muss2CashPointsPacket extends ShortPacket { static readonly Name='Muss2Shop';static readonly Code=0xd2;static readonly SubCode=1;static readonly Length=45; }
export class Muss2CashOpenPacket extends ShortPacket { static readonly Name='Muss2Shop';static readonly Code=0xd2;static readonly SubCode=2;static readonly Length=5; }
export class Muss2CashBuyPacket extends ShortPacket { static readonly Name='Muss2Shop';static readonly Code=0xd2;static readonly SubCode=3;static readonly Length=5; }
export class Muss2CashGiftAckPacket extends ShortPacket { static readonly Name='Muss2Shop';static readonly Code=0xd2;static readonly SubCode=4;static readonly Length=5; }
export class Muss2CashPagePacket extends ShortPacket { static readonly Name='Muss2Shop';static readonly Code=0xd2;static readonly SubCode=6;static readonly Length=12; }
export class Muss2CashUsePacket extends ShortPacket { static readonly Name='Muss2Shop';static readonly Code=0xd2;static readonly SubCode=11;static readonly Length=5; }
export class Muss2CashVersionPacket extends ShortPacket { static readonly Name='Muss2Shop';static readonly Code=0xd2;static readonly SubCode=12;static readonly Length=10; }
export class Muss2CashItemPacket extends ShortPacket { static readonly Name='Muss2Shop';static readonly Code=0xd2;static readonly SubCode=13;static readonly Length=33; }
export class Muss2CashGiftPacket extends ShortPacket { static readonly Name='Muss2Shop';static readonly Code=0xd2;static readonly SubCode=14;static readonly Length=244; }
export class Muss2CashPeriodPacket extends ShortPacket { static readonly Name='Muss2Shop';static readonly Code=0xd2;static readonly SubCode=18;static readonly Length=12; }
export class Muss2QuestRewardPacket extends ShortPacket {
  static readonly Name = 'Muss2Quest'; static readonly Code = 0xa3; static readonly Length = 12;
}
export class Muss2QuestKillsPacket extends ShortPacket {
  static readonly Name = 'Muss2Quest'; static readonly Code = 0xa4; static readonly Length = 48;
}
export class Muss2WorldQuestPacket extends ShortPacket {
  static readonly Name = 'Muss2Quest'; static readonly Code = 0xf6; static readonly Length = undefined;
}
export class Muss2MatchScorePacket extends ShortPacket {
  static readonly Name = 'Muss2MatchScore'; static readonly Code = 0x93; static readonly Length = undefined;
}
export class Service48 extends ShortPacket {
  static readonly Name='Muss2Talk'; static readonly Code=48; static readonly Length=undefined;
}
export class Service178 extends ShortPacket {
  static readonly Name='Muss2Siege'; static readonly Code=178; static readonly Length=undefined;
}
export class Service179 extends NativePacket {
  static readonly Name='Muss2Siege'; static readonly Code=179; static readonly Length=undefined;
}
export class Service180 extends NativePacket {
  static readonly Name='Muss2Siege'; static readonly Code=180; static readonly Length=undefined;
}
export class Service181 extends NativePacket {
  static readonly Name='Muss2Siege'; static readonly Code=181; static readonly Length=undefined;
}
export class Service182 extends NativePacket {
  static readonly Name='Muss2Siege'; static readonly Code=182; static readonly Length=undefined;
}
export class Service183 extends ShortPacket {
  static readonly Name='Muss2Siege'; static readonly Code=183; static readonly Length=undefined;
}
export class Service187 extends NativePacket {
  static readonly Name='Muss2Siege'; static readonly Code=187; static readonly Length=undefined;
}
export class Service185_3 extends ShortPacket {
  static readonly Name='Muss2Siege'; static readonly Code=185; static readonly Length=20;
  static readonly SubCode=3;
}
export class Service185_5 extends ShortPacket {
  static readonly Name='Muss2Siege'; static readonly Code=185; static readonly Length=undefined;
  static readonly SubCode=5;
}
export class Service191_11 extends ShortPacket {
  static readonly Name='Muss2Siege'; static readonly Code=191; static readonly Length=undefined;
  static readonly SubCode=11;
}
export class Service191_12 extends ShortPacket {
  static readonly Name='Muss2Siege'; static readonly Code=191; static readonly Length=undefined;
  static readonly SubCode=12;
}
export class Service191_13 extends ShortPacket {
  static readonly Name='Muss2Siege'; static readonly Code=191; static readonly Length=undefined;
  static readonly SubCode=13;
}
export class Muss2Viewport extends NativePacket {
  static readonly Name='Muss2Viewport'; static readonly Code=19; static readonly Length=undefined;
}
const nativeCodes: ReadonlySet<number> = new Set([19,0xa3, 0xa4, 0xf6, 0x93, 48,178,179,180,181,182,183,187]);
class DesktopBF00 extends ShortPacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xbf; static readonly SubCode=0x0; static readonly Length=undefined;
}
class DesktopBF01 extends ShortPacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xbf; static readonly SubCode=0x1; static readonly Length=undefined;
}
class DesktopBF02 extends ShortPacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xbf; static readonly SubCode=0x2; static readonly Length=undefined;
}
class DesktopBF03 extends ShortPacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xbf; static readonly SubCode=0x3; static readonly Length=undefined;
}
class DesktopBF04 extends ShortPacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xbf; static readonly SubCode=0x4; static readonly Length=undefined;
}
class DesktopBF06 extends ShortPacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xbf; static readonly SubCode=0x6; static readonly Length=undefined;
}
class DesktopBF07 extends ShortPacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xbf; static readonly SubCode=0x7; static readonly Length=undefined;
}
class DesktopBF08 extends ShortPacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xbf; static readonly SubCode=0x8; static readonly Length=undefined;
}
class DesktopBF09 extends ShortPacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xbf; static readonly SubCode=0x9; static readonly Length=undefined;
}
class DesktopF702 extends ShortPacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xf7; static readonly SubCode=0x2; static readonly Length=undefined;
}
class DesktopF704 extends ShortPacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xf7; static readonly SubCode=0x4; static readonly Length=undefined;
}
class DesktopF706 extends ShortPacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xf7; static readonly SubCode=0x6; static readonly Length=undefined;
}
class DesktopF807 extends ShortPacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xf8; static readonly SubCode=0x7; static readonly Length=undefined;
}
class DesktopFFF6 extends NativePacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xff; static readonly SubCode=0xf6; static readonly Length=undefined;
}
class DesktopFB60 extends NativePacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xfb; static readonly SubCode=0x60; static readonly Length=undefined;
}
class DesktopF332 extends ShortPacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xf3; static readonly SubCode=0x32; static readonly Length=5;
}
class DesktopF333 extends ShortPacket {
  static readonly Name='Muss2Desktop'; static readonly Code=0xf3; static readonly SubCode=0x33; static readonly Length=20;
}
// GCRegisterAccountSend, Protocol.cpp:2907. This is distinct from the login result.
export class Muss2RegistrationPacket extends ShortPacket {
  static readonly Name = 'Muss2Registration';
  static readonly Code = 0xf1;
  static readonly SubCode = 0x12;
  static readonly Length = 5;
}
export class Muss2ClientCheckPacket extends ShortPacket {
  static readonly Name = 'Muss2ClientCheck';
  static readonly Code = 3;
  static readonly Length = 6;
}
const desktopPackets=isMobileDevice()?[]:[Muss2ClientCheckPacket,Muss2RegistrationPacket,DesktopF332,DesktopF333,DesktopBF00,DesktopBF01,DesktopBF02,DesktopBF03,DesktopBF04,DesktopBF06,DesktopBF07,DesktopBF08,DesktopBF09,DesktopF702,DesktopF704,DesktopF706,DesktopF807,DesktopFFF6,DesktopFB60];
export const ServerToClientPackets = [...desktopPackets,...base.filter(p=>
  !desktopPackets.some(d=>d.Code===Number(p.Code)&&'SubCode' in p&&'SubCode' in d&&d.SubCode===Number(p.SubCode)) && p.Name!=='StoreItemList' && !nativeCodes.has(p.Code) &&
  !(p.Code===185 && 'SubCode' in p && [3,5].includes(Number(p.SubCode))) &&
  !(p.Code===191 && 'SubCode' in p && [11,12,13].includes(Number(p.SubCode)))),
  Muss2TeleportPacket, Muss2Viewport, Service48, Service178, Service179, Service180, Service181, Service182, Service183, Service187, Service185_3, Service185_5, Service191_11, Service191_12, Service191_13,
  Muss2QuestRewardPacket, Muss2QuestKillsPacket, Muss2WorldQuestPacket, Muss2MatchScorePacket, Muss2ShopStockPacket,Muss2ShopPricesPacket,Muss2PcPointsPacket,Muss2PcBuyPacket,Muss2PcOpenPacket,
  Muss2CashInitPacket,Muss2CashPointsPacket,Muss2CashOpenPacket,Muss2CashBuyPacket,Muss2CashGiftAckPacket,Muss2CashPagePacket,Muss2CashUsePacket,Muss2CashVersionPacket,Muss2CashItemPacket,Muss2CashGiftPacket,Muss2CashPeriodPacket,
  Muss2BagUpdatePacket, Muss2AdvancedPacket, Muss2PartyMapPacket,
  Muss2StarPacket, Muss2BossPacket, Muss2CalendarPacket, Muss2ResetPacket,
  Muss2CustomPacket, Muss2CharacterPacket, Muss2CalculatePacket, Muss2LifePacket, Muss2ManaPacket, Muss2DamagePacket,
  Muss2MoveResultPacket, Muss2EntryPacket, Muss2EntryLegacyPacket, Muss2RespawnPacket, Muss2BankPacket, Muss2RankingPacket, Muss2RankingCountPacket, Muss2DonateHistoryPacket,
  Muss2EventTimePacket, Muss2BsvTimePacket, Muss2TmTimePacket, Muss2BsvRanksPacket, Muss2TmRanksPacket, Muss2TmOpenPacket,
  Muss2GuildMePacket, Muss2GuildRankPacket, Muss2GuildMembersPacket, Muss2GuildMaterialsPacket, Muss2GuildShopPacket, Muss2GuildResultPacket, Muss2AlchemyPacket,
  Muss2LevelPacket, Muss2PointPacket, Muss2PoisonPacket, Muss2ExperiencePacket, Muss2PartyPacket, Muss2CreatedPacket];

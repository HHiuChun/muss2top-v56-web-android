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
export const ServerToClientPackets = [...base.filter(p=>p.Name!=='StoreItemList'), Muss2ShopStockPacket,Muss2ShopPricesPacket,Muss2PcPointsPacket,Muss2PcBuyPacket,Muss2PcOpenPacket,
  Muss2CashInitPacket,Muss2CashPointsPacket,Muss2CashOpenPacket,Muss2CashBuyPacket,Muss2CashGiftAckPacket,Muss2CashPagePacket,Muss2CashUsePacket,Muss2CashVersionPacket,Muss2CashItemPacket,Muss2CashGiftPacket,Muss2CashPeriodPacket,
  Muss2StarPacket, Muss2BossPacket, Muss2CalendarPacket, Muss2ResetPacket,
  Muss2CustomPacket, Muss2CharacterPacket, Muss2CalculatePacket, Muss2LifePacket, Muss2ManaPacket, Muss2DamagePacket,
  Muss2EntryPacket, Muss2EntryLegacyPacket, Muss2RespawnPacket, Muss2BankPacket, Muss2RankingPacket, Muss2RankingCountPacket, Muss2DonateHistoryPacket,
  Muss2EventTimePacket, Muss2BsvTimePacket, Muss2TmTimePacket, Muss2BsvRanksPacket, Muss2TmRanksPacket, Muss2TmOpenPacket,
  Muss2GuildMePacket, Muss2GuildRankPacket, Muss2GuildMembersPacket, Muss2GuildMaterialsPacket, Muss2GuildShopPacket, Muss2GuildResultPacket, Muss2AlchemyPacket,
  Muss2LevelPacket, Muss2PointPacket, Muss2PoisonPacket, Muss2ExperiencePacket, Muss2PartyPacket, Muss2CreatedPacket];

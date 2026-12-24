import { CharacterInformationPacket } from '../../shared/packets/ServerToClientPackets';
import { isFrame } from './wire';
import type { Vitals } from './vitals';

/** Native Protocol.h PMSG_CHARACTER_INFO_SEND, x86 default alignment, optional inventory-extension price. */
export function parseEntry(p: DataView) {
  if (![132, 136].includes(p.byteLength) || !isFrame(p, p.byteLength, 0xf3, 3) || ![0xc1, 0xc3].includes(p.getUint8(0))) return null;
  const out = CharacterInformationPacket.createPacket();
  out.X = p.getUint8(4); out.Y = p.getUint8(5); out.MapId = p.getUint8(6);
  out.CurrentExperience = p.getBigUint64(8); out.ExperienceForNextLevel = p.getBigUint64(16);
  out.LevelUpPoints = p.getUint16(24, true); out.Strength = p.getUint16(26, true); out.Agility = p.getUint16(28, true);
  out.Vitality = p.getUint16(30, true); out.Energy = p.getUint16(32, true);
  out.CurrentHealth = p.getUint16(34, true); out.MaximumHealth = p.getUint16(36, true);
  out.CurrentMana = p.getUint16(38, true); out.MaximumMana = p.getUint16(40, true);
  out.CurrentShield = p.getUint16(42, true); out.MaximumShield = p.getUint16(44, true);
  out.CurrentAbility = p.getUint16(46, true); out.MaximumAbility = p.getUint16(48, true);
  out.Money = p.getUint32(52, true); out.Status = p.getUint8(57);
  out.UsedFruitPoints = p.getUint16(58, true); out.MaxFruitPoints = p.getUint16(60, true);
  out.Leadership = p.getUint16(62, true); out.UsedNegativeFruitPoints = p.getUint16(64, true); out.MaxNegativeFruitPoints = p.getUint16(66, true);
  const values = Array.from({ length: 8 }, (_, i) => p.getUint32(80 + 4 * i, true));
  const vitals: Vitals = { currentHP: values[0], maxHP: values[1], currentMP: values[2], maxMP: values[3],
    currentAG: values[4], maxAG: values[5], currentSD: values[6], maxSD: values[7] };
  const accountLevel = p.getUint8(69);
  if (accountLevel > 3 || values.some(v => v > 0x7fffffff)) return null;
  const extensions = p.getUint8(68);
  const extensionPrice = p.byteLength === 136 && extensions < 4 ? p.getUint32(132, true) : 0;
  return { extensionPrice, extensions: extensions <= 4 ? extensions : 0, base: out.buffer, vitals, accountLevel, reset: p.getUint32(72, true), points: p.getUint32(76, true),
    stats: Array.from({ length: 5 }, (_, i) => p.getUint32(112 + i * 4, true)), pk: p.getUint8(56) };
}

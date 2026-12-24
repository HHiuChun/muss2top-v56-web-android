import { tradeProfile } from '../economy/tradeProfile';
import { Economy } from '../economy/economy';
import { EventBus } from '@/core/eventBus';
import { ItemSerializer } from '@/controllers/item_rules';
import { Social } from '../social/social';
import { TradeButtonStateChangedPacket, TradeFinishedPacket, TradeItemAddedPacket, TradeItemRemovedPacket, TradeMoneyUpdatePacket, TradeRequestAnswerPacket, TradeRequestPacket as TradeRequestS2CPacket } from '@versions/shared/packets/ServerToClientPackets';
import { cleanName } from '../chat/chat';
import { t } from '@/i18n';
import { expireRequest } from '../social/requestTimeout';

/** Registers this module's packet listeners (see ../module.ts). */
export function installNet(): void {
  expireRequest(() => Economy.tradeRequest, () => Economy.answerTradeRequest(false));

  // --- Trade (CNewUITrade) -----------------------------------------------------

  EventBus.on('TradeRequest', packet => {
    if (tradeProfile && !tradeProfile.accept(packet, 0x36, Economy.tradeOpen)) return;
    const p = new TradeRequestS2CPacket(packet);
    Economy.incomingTradeRequest(cleanName(p.Name));
  });

  EventBus.on('TradeRequestAnswer', packet => {
    if (tradeProfile && !tradeProfile.accept(packet, 0x37, Economy.tradeOpen)) return;
    const p = new TradeRequestAnswerPacket(packet);

    if (!p.Accepted) {
      Social.errorMessage(t('trade.refused'));
      return;
    }

    Economy.openTrade({
      name: cleanName(p.Name),
      level: tradeProfile?.partnerLevel(packet) ?? p.TradePartnerLevel,
      guildId: p.GuildId,
    });
  });

  EventBus.on('TradeItemAdded', packet => {
    if (tradeProfile && !tradeProfile.accept(packet, 0x39, Economy.tradeOpen)) return;
    const p = new TradeItemAddedPacket(packet);
    const raw = tradeProfile ? new Uint8Array(packet.buffer, packet.byteOffset + 4, 12) : new Uint8Array(p.ItemData.buffer);
    const item = ItemSerializer.DeserializeItem(raw);
    Economy.setYourTradeItem(p.ToSlot, item);
  });

  EventBus.on('TradeItemRemoved', packet => {
    if (tradeProfile && !tradeProfile.accept(packet, 0x38, Economy.tradeOpen)) return;
    const p = new TradeItemRemovedPacket(packet);
    tradeProfile?.wait.change();
    Economy.setYourTradeItem(p.Slot, null);
  });

  EventBus.on('TradeMoneySetResponse', packet => {
    if (!tradeProfile || tradeProfile.accept(packet, 0x3a, Economy.tradeOpen)) Economy.tradeMoneyAccepted();
  });

  EventBus.on('TradeMoneyUpdate', packet => {
    if (tradeProfile && !tradeProfile.accept(packet, 0x3b, Economy.tradeOpen)) return;
    const p = new TradeMoneyUpdatePacket(packet);
    Economy.partnerTradeMoney(p.MoneyAmount);
  });

  EventBus.on('TradeButtonStateChanged', packet => {
    if (tradeProfile && !tradeProfile.accept(packet, 0x3c, Economy.tradeOpen)) return;
    const p = new TradeButtonStateChangedPacket(packet);
    Economy.partnerConfirm(p.State);
  });

  EventBus.on('TradeFinished', packet => {
    if (tradeProfile && !tradeProfile.accept(packet, 0x3d, Economy.tradeOpen)) return;
    const p = new TradeFinishedPacket(packet);
    Economy.tradeFinished(p.Result);
  });
}

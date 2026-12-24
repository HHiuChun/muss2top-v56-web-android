import { beforeEach, describe, expect, it, vi } from 'vitest';
import { runInAction } from 'mobx';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});

// Skills first: they keep the app import cycle in order (versions/shared/skills/readme.md).
await import('@versions/shared/skills/skillVisuals');
const { installNet } = await import('./net');
const { Merchant } = await import('./state');
const { setNpcTalkOverride } = await import('./state');
const { Economy } = await import('../economy/economy');
const { events } = await import('../events');
const { bloodCastleWindow } = await import('../events/bloodCastle');
const { Session } = await import('@/modules/session');
const { MuWindows } = await import('@/controllers/interface');
const { EventBus } = await import('@/core/eventBus');
const { CloseNpcRequestPacket, TradeCancelPacket } = await import('@versions/shared/packets/ClientToServerPackets');
const { CastleSiegeTaxRateNotificationPacket, CastleSiegeTaxTypeEnum, NpcWindowResponsePacket, NpcWindowResponseNpcWindowEnum } = await import('@versions/shared/packets/ServerToClientPackets');
const { JewelMix } = await import('../chaos_mix/jewelMix');

installNet();

it('lets version content take a custom NPC menu while keeping ordinary and direct shop talks', () => {
  try {
    Merchant.closeNpcShop(); Merchant.dropNpcTalk(); sent.length = 0;
    runInAction(() => Session.isOffline = false);
    setNpcTalkOverride(npc => npc.npcType === 251);
    const hanzo = { npcType: 251, netId: 123, name: 'Hanzo' };
    Merchant.talkToNpc(hanzo); expect(sent).toHaveLength(0); expect(Merchant.pendingNpcType).toBe(0);
    Merchant.talkToNpc(hanzo, true); expect(sent.at(-1)).toBe(0x30);
    sent.length = 0; Merchant.talkToNpc({ npcType: 244, netId: 124, name: 'Merchant' }); expect(sent.at(-1)).toBe(0x30);
  } finally { setNpcTalkOverride(null); Merchant.dropNpcTalk(); }
});

const sent: number[] = [];
vi.spyOn(Session, 'sendToGS').mockImplementation(b => void sent.push(b.getUint8(2)));
const walk = () => EventBus.emit('heroWalked', {});

beforeEach(() => {
  runInAction(() => {
    Session.isOffline = false;
  });
  sent.length = 0;
});

// ReceiveTaxInfo (WSclient.cpp:11299-11316): OpenMU sends it on entering the world and on a change.
describe('the castle tax notification', () => {
  const notify = (type: number, rate: number) => {
    const p = CastleSiegeTaxRateNotificationPacket.createPacket();
    p.TaxType = type;
    p.TaxRate = rate;
    EventBus.emit('CastleSiegeTaxRateNotification', p.buffer);
  };

  it('sets the chaos machine tax and the store tax', () => {
    notify(CastleSiegeTaxTypeEnum.ChaosMachine, 3);
    expect(Economy.chaosTaxRate).toBe(3);
    notify(CastleSiegeTaxTypeEnum.Store, 5);
    Merchant.openNpcShop();
    expect(Merchant.npcShop?.taxRate).toBe(5);
    notify(CastleSiegeTaxTypeEnum.Store, 2);
    expect(Merchant.npcShop?.taxRate).toBe(2);
    Merchant.closeNpcShop();
  });
});

// UpdateSendMoveInterface (NewUISystem.cpp:2025), called from SendMove (ZzzInterface.cpp:1876).
describe('a walk', () => {
  it('closes the merchant and the inventory with it', () => {
    Merchant.openNpcShop();
    walk();
    expect(Merchant.npcShop).toBeNull();
    expect(MuWindows.isOpen('inventory')).toBe(false);
    expect(sent).toContain(CloseNpcRequestPacket.Code);
  });

  it('closes the vault and the inventory with it', () => {
    Economy.openVault();
    walk();
    expect(Economy.vaultOpen).toBe(false);
    expect(MuWindows.isOpen('inventory')).toBe(false);
  });

  it('cancels a trade', () => {
    Economy.openTrade({ name: 'Partner', level: 10, guildId: 0 });
    walk();
    expect(sent).toContain(TradeCancelPacket.Code);
  });

  it('closes both personal shop windows', () => {
    runInAction(() => {
      Economy.myShopOpen = true;
      Economy.browsing = { playerId: 1, playerName: 'Seller', shopName: 'Shop', items: [] };
    });
    walk();
    expect(Economy.myShopOpen).toBe(false);
    expect(Economy.browsing).toBeNull();
  });

  it('closes an NPC entry window and tells the server', () => {
    events.openBloodCastle();
    walk();
    expect(bloodCastleWindow().open).toBe(false);
    expect(sent).toContain(CloseNpcRequestPacket.Code);
  });

  it('leaves the chaos machine open', () => {
    Economy.openMix();
    walk();
    expect(Economy.mixOpen).toBe(true);
    Economy.closeMix(false);
  });
});

const npcWindow = (window: number) => {
  const p = NpcWindowResponsePacket.createPacket();
  p.Window = window;
  EventBus.emit('NpcWindowResponse', p.buffer);
};

// ReceiveTalk (WSclient.cpp:6446-6454): Lahap opens CGemIntegrationMsgBox and keeps the dialog open.
describe('Lahap', () => {
  it('opens the jewel combination menu', () => {
    npcWindow(NpcWindowResponseNpcWindowEnum.Lahap);
    expect(JewelMix.box).toBe('menu');
    expect(sent).not.toContain(CloseNpcRequestPacket.Code);
    JewelMix.exit();
  });
});

// ReceiveTalk 0x17 / 0x18 (WSclient.cpp:6503-6511): the Seed Master's and the Seed Researcher's menus.
describe('the seed NPCs', () => {
  it('open their menus and keep the dialog open', () => {
    npcWindow(NpcWindowResponseNpcWindowEnum.SeedMaster);
    expect(Economy.seedMenu).toBe('master');
    npcWindow(NpcWindowResponseNpcWindowEnum.SeedResearcher);
    expect(Economy.seedMenu).toBe('researcher');
    expect(sent).not.toContain(CloseNpcRequestPacket.Code);
  });
});

describe('the four item service responses', () => {
  it.each([[17, 'elpis', 7, 6], [18, 'osbourne', 5, 7]] as const)('asks before opening %i', (id, menu, mix, wire) => {
    npcWindow(id);
    expect(Economy.seedMenu).toBe(menu);
    Economy.chooseSeedMix(mix);
    expect(Economy.mixWireStorage).toBe(wire);
    expect(Economy.mixMenuOpen).toBe(false);
    expect(sent).toHaveLength(0);
    Economy.closeMix();
  });
  it.each([[19,6,8],[22,9,10]])('opens the matching recipe list for %i', (id, mix, wire) => {
    npcWindow(id);
    expect(Economy.mixInventoryType).toBe(mix);
    expect(Economy.mixWireStorage).toBe(wire);
    expect(Economy.mixOpen).toBe(true);
    expect(sent).toHaveLength(0);
    Economy.closeMix();
  });
});

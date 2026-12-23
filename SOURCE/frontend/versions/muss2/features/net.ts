import { observable, reaction, runInAction } from 'mobx';
import { EventBus } from '@/core/eventBus';
import { Session } from '@/modules/session';
import { Hero, applyAuthoritativeVitals } from '@/modules/hero';
import { Social } from '@/modules/social/social';
import { CharSelect } from '@/modules/character_select';
import { Bag } from '@/modules/inventory';
import { Merchant, setNpcTalkOverride } from '@/modules/npc_shop';
import { CloseNpcRequestPacket } from '../../shared/packets/ClientToServerPackets';
import { ItemSerializer } from '@/controllers/item_rules';
import { packetSocket } from '@/controllers/net';
import { AppState, UIState } from '@/controllers/interface/uiState';
import { Ecs } from '@/ecs/current';
import { ObjectHitPacket, ObjectHitExtendedPacket, ExperienceGainedExtendedPacket, CharacterStatIncreaseResponsePacket, CharacterCreationSuccessfulPacket } from '../../shared/packets/ServerToClientPackets';
import { NativeFeatures } from './state';
import { NativeBoards, parseBoss, parseCalendar } from './boards';
import { isFrame, parseCustom, parseResetQuote, parseStar } from './wire';
import { parseVitals } from './vitals';
import { parseEntry } from './entry';
import { NativeExtras, type InventoryChoice } from './extras';
import { customEnvelope, parseBank, parseRanking, parseRecall, parseSwap, parseGacha, parseDonateHistory } from './extras_wire';
import { parseRewards } from './rewards_wire';
import { loadNativeCatalog, webCatalog } from './catalog';
import { MixFeatures, parseMix } from './mix';
import { parseEventTimes, parseWarTime, parseWarRanks } from './events_wire';
import { parseGuild } from './guild_wire';
import { parseAlchemy } from './alchemy';
import { parseLevel, parsePoint, parseExperience, parseParty } from './gameplay';
import { registerMaps } from '@/controllers/maps';
import { applyInitialVisuals } from '@/controllers/settings';
import { pcLoginMap } from '../content/login';
import { nativeMaps } from '../content/maps';
import { NativeShops } from './shops';
import { installNativeContent } from '../content/install';
import { parseShopReply,parseShopPrices,parseShopStock,parseCashCatalog } from './shops_wire';

function send(packet: DataView) {
  if (Session.isOffline || Session.gsSocket?.readyState !== WebSocket.OPEN) return false;
  Session.sendToGS(packet); return true;
}
const itemIds = new WeakMap<object, number>(); let nextItemId = 0;
export function nativeInventory(): InventoryChoice[] {
  const rows: InventoryChoice[] = [];
  Hero.items.forEach((item, slot) => {
    if (!item) return;
    let id = itemIds.get(item); if (!id) { id = ++nextItemId; itemIds.set(item, id); }
    const raw = new Uint8Array(12); ItemSerializer.SerializeItem(raw, item);
    rows.push({ slot, type: item.group * 512 + item.num, level: item.lvl ?? 0, fingerprint: `${id}:${Array.from(raw).join(',')}`,
      excellent: ((item.excellentFlags ?? 0) & 63).toString(2).replace(/0/g, '').length, ancient: !!item.isAncient, luck: !!item.luck });
  });
  return rows;
}
function inventoryBlocked() { return !!(Bag.pickedItem || Bag.pendingItemMove || Bag.grids?.storageOpen()); }
export const nativeFeatures: NativeFeatures = new NativeFeatures(send, undefined, () => inventoryBlocked() || !!nativeExtras.pending || nativeExtras.unknown || nativeShops.interfaceOpen);
export const nativeExtras: NativeExtras = new NativeExtras(send, nativeInventory, () => inventoryBlocked() || !!nativeFeatures.starPending || !!nativeFeatures.vipPending || !!nativeFeatures.resetPending || nativeFeatures.vipUnknown || nativeFeatures.resetUnknown);
export const nativeMix = new MixFeatures(send, nativeExtras.mixCommit, nativeInventory, () => nativeExtras.busy);
export const nativeBoards = new NativeBoards();
export const nativeCharacter = observable({ resets: 0 });
export const nativeShops = new NativeShops(send,nativeExtras.shopCommit,nativeExtras.shopConfirmed,()=>inventoryBlocked()||!!nativeExtras.pending||nativeExtras.unknown||!!nativeFeatures.starPending||!!nativeFeatures.vipPending||!!nativeFeatures.resetPending||nativeFeatures.vipUnknown||nativeFeatures.resetUnknown);
let installed = false;
let activeSocket: WebSocket | undefined;

function synchronize() {
  const playing = AppState.uiState === UIState.World || AppState.uiState === UIState.LoadingWorld;
  const online = !Session.isOffline && playing && Session.gsSocket?.readyState === WebSocket.OPEN;
  if (nativeFeatures.character !== Hero.name || nativeFeatures.online !== online || activeSocket !== Session.gsSocket) {
    nativeBoards.clear(); runInAction(() => nativeCharacter.resets = 0);
  }
  activeSocket = Session.gsSocket;
  nativeFeatures.context(Hero.name, online, Session.gsSocket);
  nativeExtras.context(Hero.name, online, Session.gsSocket);
  nativeMix.context(Hero.name, online, Session.gsSocket);
  nativeShops.context(Hero.name,online,Session.gsSocket);
}
function source(packet: DataView) { return !Session.isOffline && Session.gsSocket?.readyState === WebSocket.OPEN && packetSocket(packet) === Session.gsSocket; }
function current(packet: DataView) { synchronize(); return nativeFeatures.online && source(packet); }

/** Installs once through the version lifecycle, never from a module import. */
export function installNativeFeatures() {
  if (installed) return;
  installed = true;
  applyInitialVisuals();
  registerMaps([...nativeMaps,pcLoginMap]);
  installNativeContent();
  reaction(()=>nativeShops.interfaceOpen,open=>runInAction(()=>nativeExtras.nativeShopOpen=open),{fireImmediately:true});
  void loadNativeCatalog().then(() => runInAction(() => nativeExtras.gachaIds = webCatalog.gacha.map(row => row.id)));
  setNpcTalkOverride(npc => {
    synchronize();
    if (!nativeExtras.online || ![251, 244, 580].includes(npc.npcType)) return false;
    EventBus.emit('npcTalkStarted', { npcType: npc.npcType });
    Merchant.dropNpcTalk(); send(CloseNpcRequestPacket.createPacket().buffer);
    runInAction(() => { nativeFeatures.open(null); nativeExtras.npc = { ...npc }; nativeExtras.open('npc'); }); return true;
  });
  reaction(() => [Hero.name, Session.gsSocket, Session.isOffline, AppState.uiState], synchronize, { fireImmediately: true });
  reaction(() => Social.partyWindowEnabled, enabled => {
    if (enabled) { nativeFeatures.open(null); nativeExtras.open('party'); }
    else if (nativeExtras.panel === 'party') nativeExtras.open(null);
  });
  reaction(() => nativeExtras.panel, panel => {
    runInAction(() => Social.partyWindowEnabled = panel === 'party');
    if (panel === 'party' && nativeExtras.online) Social.requestPartyList();
  });
  EventBus.on('wsOpened', ({ socket }) => { if (socket === Session.gsSocket) synchronize(); });
  EventBus.on('wsClosed', ({ socket }) => {
    if (socket !== Session.gsSocket) return;
    nativeFeatures.context('', false, null); nativeExtras.context('', false, null); nativeMix.context('', false, null);nativeShops.context('',false,null); nativeBoards.clear();
  });
  EventBus.on('Muss2Star', p => { if (!current(p)) return; const value = parseStar(p); if (value) nativeFeatures.receiveStar(value); });
  EventBus.on('Muss2Entry', p => {
    if (!source(p) || !Hero.name) return;
    const value = parseEntry(p); if (!value) return;
    EventBus.emit('CharacterInformation', value.base); synchronize();
    applyAuthoritativeVitals(value.vitals);
    runInAction(() => {
      nativeCharacter.resets = value.reset; Hero.points = value.points; Hero.heroState = value.pk;
      Hero.str = value.stats[0]; Hero.agi = value.stats[1]; Hero.sta = value.stats[2]; Hero.eng = value.stats[3]; Hero.leadership = value.stats[4];
      nativeFeatures.accountLevel = value.accountLevel;
    });
  });
  EventBus.on('Muss2Respawn', p => {
    if (!current(p) || !isFrame(p, 44, 0xf3, 4)) return;
    const prefix = new Uint8Array(28); prefix.set(new Uint8Array(p.buffer, p.byteOffset, 28)); prefix[1] = 28;
    EventBus.emit('RespawnAfterDeath', new DataView(prefix.buffer));
    applyAuthoritativeVitals({ currentHP: p.getUint32(28, true), currentMP: p.getUint32(32, true), currentAG: p.getUint32(36, true), currentSD: p.getUint32(40, true) });
  });
  EventBus.on('Muss2Reset', p => { if (!current(p)) return; const value = parseResetQuote(p); if (value) nativeFeatures.receiveReset(value); });
  EventBus.on('Muss2Custom', p => {
    if (!current(p) || !customEnvelope(p)) return;
    const fixed = parseCustom(p); if (fixed) { nativeFeatures.receiveCustom(fixed); nativeExtras.receiveFixed(fixed); }
    if(fixed?.code===5&&fixed.sub===1){nativeFeatures.open(null);nativeExtras.open(null);nativeShops.openPc();}
    const recall = parseRecall(p); if (recall) nativeExtras.receiveRecall(recall);
    const swap = parseSwap(p); if (swap) nativeExtras.receiveSwap(swap);
    const gacha = parseGacha(p); if (gacha) nativeExtras.receiveGacha(gacha);
    const rewards = parseRewards(p); if (rewards) nativeExtras.receiveRewards(rewards);
    const mix = parseMix(p); if (mix) nativeMix.receive(mix);
  });
  EventBus.on('Muss2Bank', p => { if (!current(p)) return; const value = parseBank(p); if (value) nativeExtras.receiveBank(value); });
  EventBus.on('Muss2CashInit',p=>{if(current(p)&&isFrame(p,4,0xd2,0))nativeShops.refreshCoins();});
  EventBus.on('Muss2Shop',p=>{
    if(!current(p))return;const reply=parseShopReply(p);if(!reply)return;
    const wasPending=nativeShops.pending;
    nativeShops.receive(reply);
    if(reply.kind==='pcBuy'&&wasPending==='pcBuy'&&reply.result===0&&reply.item&&reply.slot>=12&&reply.slot<Hero.items.length){runInAction(()=>Hero.items[reply.slot]=ItemSerializer.DeserializeItem(new Uint8Array(reply.item??[])));}
    if(reply.kind==='cashVersion'){
      const token=nativeShops.catalogToken,version=`${reply.version[0]}.${String(reply.version[1]).padStart(4,'0')}.${String(reply.version[2]).padStart(3,'0')}`;
      void Promise.all([fetch(`./muss2/shops/${version}/IBSPackage.txt`),fetch(`./muss2/shops/${version}/IBSProduct.txt`)]).then(async responses=>{
        if(responses.some(r=>!r.ok))throw new Error('Missing native shop version');const texts=await Promise.all(responses.map(r=>r.text()));nativeShops.setCatalog(token,parseCashCatalog(texts[0],texts[1]));
      }).catch(()=>nativeShops.catalogFailed(token));
    }
  });
  EventBus.on('Muss2ShopStock',p=>{if(!current(p))return;if(nativeShops.mode==='pc'&&nativeShops.accepted){const rows=parseShopStock(p);if(rows)nativeShops.stock(rows);}else EventBus.emit('StoreItemList',p);});
  EventBus.on('Muss2ShopPrices',p=>{if(!current(p))return;const rows=parseShopPrices(p);if(rows)nativeShops.prices(rows);});
  EventBus.on('Muss2Ranking', p => { if (!current(p)) return; const value = parseRanking(p); if (value) nativeExtras.receiveRanking(value); });
  EventBus.on('Muss2RankingCount', p => { if (!current(p) || !isFrame(p, 8, 0xf3, 0xe7)) return; const count = p.getInt32(4, true); if (count >= 0 && count <= 256) runInAction(() => nativeExtras.rankingCount = count); });
  EventBus.on('Muss2DonateHistory', p => { if (!current(p)) return; const rows = parseDonateHistory(p); if (rows) runInAction(() => nativeExtras.history = rows); });
  EventBus.on('Muss2EventTime', p => { if (!current(p)) return; const rows = parseEventTimes(p); if (rows) nativeExtras.receiveEvents(rows); });
  EventBus.on('Muss2WarTime', p => { if (!current(p)) return; const value = parseWarTime(p); if (value && value.map === Ecs.world?.mapIndex) nativeExtras.receiveWar(value); });
  EventBus.on('Muss2WarRanks', p => { if (!current(p)) return; const value = parseWarRanks(p); if (value) nativeExtras.receiveWarRanks(value, Ecs.world?.mapIndex ?? -1); });
  EventBus.on('Muss2TmOpen', p => { if (current(p) && isFrame(p, 8, 0xfc, 0x64) && p.getInt32(4, true) === 1) nativeExtras.open('events'); });
  EventBus.on('Muss2Guild', p => { if (!current(p)) return; const value = parseGuild(p); if (value) nativeExtras.receiveGuild(value); });
  EventBus.on('Muss2Alchemy', p => { if (!current(p)) return; const value = parseAlchemy(p); if (value) nativeExtras.receiveAlchemy(value); });
  EventBus.on('Muss2Party', p => { if (!current(p)) return; const rows = parseParty(p); if (rows) Social.setPartyMembers(rows); });
  EventBus.on('Muss2Created', p => {
    if (!source(p) || !isFrame(p, 44, 0xf3, 1) || (AppState.uiState !== UIState.Characters && AppState.uiState !== UIState.LoadingWorld)) return;
    if (!p.getUint8(4)) { EventBus.emit('CharacterCreationFailed', p); return; }
    if (p.getUint8(4) !== 1) return;
    const created = CharacterCreationSuccessfulPacket.createPacket();
    new Uint8Array(created.buffer.buffer).set(new Uint8Array(p.buffer, p.byteOffset, 19)); created.buffer.setUint8(1, 42);
    EventBus.emit('CharacterCreationSuccessful', created.buffer); CharSelect.refreshCharactersListRequest();
  });
  EventBus.on('Muss2Level', p => {
    if (!current(p)) return; const value = parseLevel(p); if (!value) return;
    runInAction(() => { EventBus.emit('CharacterLevelUpdate', value.base); applyAuthoritativeVitals(value.vitals); Hero.points = value.points; Hero.exp = value.exp; Hero.expToNextLvl = value.next; });
  });
  EventBus.on('Muss2Point', p => {
    if (!current(p)) return; const value = parsePoint(p); if (!value) return;
    if (!value.success) { EventBus.emit('CharacterStatIncreaseResponse', CharacterStatIncreaseResponsePacket.createPacket().buffer); return; }
    runInAction(() => {
      EventBus.emit('CharacterStatIncreaseResponse', value.base); applyAuthoritativeVitals(value.vitals); Hero.points = value.points;
      Hero.str = value.stats[0]; Hero.agi = value.stats[1]; Hero.sta = value.stats[2]; Hero.eng = value.stats[3]; Hero.leadership = value.stats[4];
    });
  });
  EventBus.on('Muss2Poison', p => { if (current(p) && isFrame(p, 24, 0xf3, 7)) applyAuthoritativeVitals({ currentHP: p.getUint32(8, true), currentSD: p.getUint32(12, true) }); });
  EventBus.on('Muss2Experience', p => {
    if (!current(p)) return; const value = parseExperience(p); if (!value) return;
    const translated = ExperienceGainedExtendedPacket.createPacket(); translated.Type = 1; translated.AddedExperience = value.experience;
    translated.DamageOfLastHit = value.damage; translated.KilledObjectId = value.object; translated.KillerObjectId = Hero.playerId ?? 0xffff;
    EventBus.emit('ExperienceGainedExtended', translated.buffer);
  });
  EventBus.on('InventoryItemUpgraded', p => { if (current(p) && isFrame(p, 17, 0xf3, 0x14)) nativeExtras.inventoryConfirmed(p.getUint8(4)); });
  EventBus.on('Muss2Boss', p => { if (!current(p)) return; const value = parseBoss(p); if (value) nativeBoards.acceptBoss(value, Ecs.world?.mapIndex ?? -1); });
  EventBus.on('Muss2Calendar', p => { if (!current(p)) return; const value = parseCalendar(p); if (value) nativeBoards.acceptCalendar(value); });
  EventBus.on('Muss2Character', p => {
    if (!current(p)) return;
    const vitals = parseVitals(p, true); if (!vitals) return;
    applyAuthoritativeVitals(vitals);
    runInAction(() => {
      Hero.level = p.getUint16(4, true); Hero.exp = p.getUint32(8, true); Hero.expToNextLvl = p.getUint32(12, true);
      nativeCharacter.resets = p.getUint32(52, true); Hero.points = p.getUint32(56, true);
      Hero.str = p.getUint32(92, true); Hero.agi = p.getUint32(96, true); Hero.sta = p.getUint32(100, true);
      Hero.eng = p.getUint32(104, true); Hero.leadership = p.getUint32(108, true);
    });
  });
  EventBus.on('Muss2Calculate', p => { if (!current(p)) return; const vitals = parseVitals(p, false); if (vitals) applyAuthoritativeVitals(vitals); });
  EventBus.on('Muss2Life', p => {
    if (!current(p) || !isFrame(p, 20, 0x26)) return;
    if (p.getUint8(3) === 0xfe) applyAuthoritativeVitals({ maxHP: p.getUint32(12, true), maxSD: p.getUint32(16, true) });
    else if (p.getUint8(3) === 0xff) applyAuthoritativeVitals({ currentHP: p.getUint32(12, true), currentSD: p.getUint32(16, true) });
  });
  EventBus.on('Muss2Mana', p => {
    if (!current(p) || !isFrame(p, 16, 0x27)) return;
    if (p.getUint8(3) === 0xfe) applyAuthoritativeVitals({ maxMP: p.getUint32(8, true), maxAG: p.getUint32(12, true) });
    else if (p.getUint8(3) === 0xff) applyAuthoritativeVitals({ currentMP: p.getUint32(8, true), currentAG: p.getUint32(12, true) });
  });
  EventBus.on('Muss2Damage', p => {
    if (!current(p) || !isFrame(p, 28, 0x11)) return;
    const legacy = new ObjectHitPacket(p), translated = ObjectHitExtendedPacket.createPacket();
    translated.ObjectId = legacy.ObjectId; translated.Kind = legacy.Kind;
    translated.IsDoubleDamage = legacy.IsDoubleDamage; translated.IsTripleDamage = legacy.IsTripleDamage;
    translated.HealthStatus = translated.ShieldStatus = 255;
    translated.HealthDamage = p.getUint32(20, true); translated.ShieldDamage = p.getUint32(24, true);
    EventBus.emit('ObjectHitExtended', translated.buffer);
    if ((legacy.ObjectId & 0x7fff) === Hero.playerId) applyAuthoritativeVitals({ currentHP: p.getUint32(12, true), currentSD: p.getUint32(16, true) });
  });
  EventBus.on('warpCompleted', () => { nativeBoards.clearBosses(); nativeExtras.clearWars(); });
  EventBus.on('heroWalked', () => { if (['npc', 'mix', 'grade', 'swap', 'refine'].includes(nativeExtras.panel ?? '')) nativeExtras.open(null); });
  setInterval(() => { nativeFeatures.tick(); nativeExtras.tick(); nativeBoards.tick(Ecs.world?.mapIndex ?? -1, Hero.currentHP > 0); }, 250);
}

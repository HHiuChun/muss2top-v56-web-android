import { setupPractice } from './practice';
import { registerRewardLook } from '@/modules/quests/legacyQuests';
import { Siege, command, siegeFrame, castleScope } from './siege';
import { eventLight, artillery, updateLorenGate, updateStatues } from '../content/siege_fx';
import { delay,TICK } from '@/controllers/fx/core';
import { refreshObjectives } from '@/modules/quests/questLog';
import { showQuestReward } from '../content/quest_fx';
import { observable, reaction, runInAction } from 'mobx';
import { EventBus } from '@/core/eventBus';
import { Session } from '@/modules/session';
import { Hero, applyAuthoritativeVitals } from '@/modules/hero';
import { Social } from '@/modules/social/social';
import { CharSelect } from '@/modules/character_select';
import { Bag } from '@/modules/inventory';
import { Merchant, setNpcTalkOverride } from '@/modules/npc_shop';
import { isMobileDevice } from '@/controllers/interface/mobile';
import { LiveServices } from './live_services';
import { TradeWait, installTradeProfile } from '@/modules/economy/tradeProfile';
import { installHelperAnchor } from '@/modules/mu_helper';
import { DesktopServices } from './desktop_services';
import { validTradeFrame } from './desktop_frames';
import { CloseNpcRequestPacket } from '../../shared/packets/ClientToServerPackets';
import { ItemSerializer } from '@/controllers/item_rules';
import { packetSocket, sessionClock } from '@/controllers/net';
import { WebCheck, isCheck } from './web_check';
import { AppState, UIState } from '@/controllers/interface/uiState';
import { Ecs } from '@/ecs/current';
import { ObjectHitPacket, ObjectHitExtendedPacket, ExperienceGainedExtendedPacket, CharacterStatIncreaseResponsePacket, CharacterCreationSuccessfulPacket } from '../../shared/packets/ServerToClientPackets';
import { NativeFeatures } from './state';
import { NativeBoards, parseBoss, parseCalendar } from './boards';
import { isFrame, parseCustom, parseResetQuote, parseStar } from './wire';
import { parseVitals } from './vitals';
import { storagePages } from '@/modules/inventory/storagePages';
import { advancedStats, bagUpdate, partyLocations, rosterVault } from './character_updates';
import { nativeQuestFrame, nativeScore } from './adventure';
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
    if (!item || slot >= storagePages.bagEnd) return;
    let id = itemIds.get(item); if (!id) { id = ++nextItemId; itemIds.set(item, id); }
    const raw = new Uint8Array(12); ItemSerializer.SerializeItem(raw, item);
    rows.push({ slot, type: item.group * 512 + item.num, level: item.lvl ?? 0, fingerprint: `${id}:${Array.from(raw).join(',')}`,
      excellent: ((item.excellentFlags ?? 0) & 63).toString(2).replace(/0/g, '').length, ancient: !!item.isAncient, luck: !!item.luck });
  });
  return rows;
}
function inventoryBlocked() { return !!(Bag.pickedItem || Bag.pendingItemMove || Bag.grids?.storageOpen()); }
export const siege: Siege = new Siege(send,()=>inventoryBlocked()||nativeExtras.busy||nativeShops.interfaceOpen,nativeInventory);
export const nativeFeatures: NativeFeatures = new NativeFeatures(send, undefined, () => inventoryBlocked() || !!siege.pending || !!nativeExtras.pending || nativeExtras.unknown || nativeShops.interfaceOpen);
export const nativeExtras: NativeExtras = new NativeExtras(send, nativeInventory, () => inventoryBlocked() || !!siege.pending || !!nativeFeatures.starPending || !!nativeFeatures.vipPending || !!nativeFeatures.resetPending || nativeFeatures.vipUnknown || nativeFeatures.resetUnknown);
export const nativeMix = new MixFeatures(send, nativeExtras.mixCommit, nativeInventory, () => nativeExtras.busy);
export const nativeBoards = new NativeBoards();
type Advanced = ReturnType<typeof advancedStats>;
export const nativeCharacter = observable({ resets: 0, advanced: null as Advanced });
// Calculations may precede the entry reply for the selected character.
let earlyStats: { name: string; value: Advanced } | null = null;
export const nativeShops = new NativeShops(send,nativeExtras.shopCommit,nativeExtras.shopConfirmed,()=>inventoryBlocked()||!!siege.pending||!!nativeExtras.pending||nativeExtras.unknown||!!nativeFeatures.starPending||!!nativeFeatures.vipPending||!!nativeFeatures.resetPending||nativeFeatures.vipUnknown||nativeFeatures.resetUnknown);
export const liveServices = new LiveServices({
  send,map:()=>Ecs.world?.mapIndex??-1,busy:()=>nativeExtras.busy,
  commit:p=>nativeExtras.shopCommit('total',p),confirmed:()=>nativeExtras.shopConfirmed('total'),
});
export const pcServices = new DesktopServices({
  send,close:()=>{send(CloseNpcRequestPacket.createPacket().buffer);},inventory:nativeInventory,
  busy:()=>nativeExtras.busy,commit:p=>nativeExtras.shopCommit('charge',p),confirmed:()=>nativeExtras.shopConfirmed('charge'),
  vip:()=>nativeFeatures.accountLevel,map:()=>Ecs.world?.mapIndex??-1,
});
let installed = false;
let activeSocket: WebSocket | undefined;

function synchronize() {
  const playing = AppState.uiState === UIState.World || AppState.uiState === UIState.LoadingWorld;
  const online = !Session.isOffline && !Session.transferringMap && playing && Session.gsSocket?.readyState === WebSocket.OPEN;
  if (nativeFeatures.character !== Hero.name || nativeFeatures.online !== online || activeSocket !== Session.gsSocket) {
    siege.reset();
    if(!isMobileDevice()){liveServices.reset();pcServices.reset(online?Hero.name:'');}
    nativeBoards.clear();
    storagePages.setBag(0);
    if (activeSocket !== Session.gsSocket || Session.isOffline) storagePages.reset();
    if (!online || activeSocket !== Session.gsSocket || earlyStats?.name !== Hero.name) earlyStats = null;
    runInAction(() => { nativeCharacter.resets = 0; nativeCharacter.advanced = null; });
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
  if(!isMobileDevice()){
    const check = new WebCheck();
    EventBus.on('Muss2ClientCheck', p => {
      const socket = packetSocket(p);
      if (!socket || !isCheck(p)) return;
      const valid = () => source(p) && !Session.transferringMap && sessionClock.accepted(socket)
        && Session.lastGameServer?.host === '160.30.161.189' && Session.lastGameServer.port === 55901;
      if (!valid()) return;
      sessionClock.checkResult(socket,'pending');
      void check.receive(socket,p,valid,reply => Session.sendToGS(reply)).then(result => {
        if (result !== 'stale' && valid()) sessionClock.checkResult(socket,result);
      });
    });
    installTradeProfile({
      accept:(p,head,open)=>current(p)&&validTradeFrame(p,head,open),
      // Trade.cpp:478 and ItemManager.cpp:2449 reject early confirms.
      wait:new TradeWait(6000), moneyLimit:100000000, partnerLevel:p=>p.getUint16(14,true),
      prepareButton:p=>p.setUint8(0,0xc3),
    });
    installHelperAnchor(pcServices.anchor);
    EventBus.on('Muss2Desktop',p=>{
      if(!current(p))return;
      if(p.byteLength>=4&&p.getUint8(2)===243){
        liveServices.receive(p);
        if(liveServices.invited){Merchant.dropNpcTalk();pcServices.open(null);nativeExtras.open(null);nativeFeatures.open(null);}
        return;
      }
      const prev=pcServices.event.effect;
      pcServices.receive(p);
      const v=pcServices.event.effect,w=Ecs.world;
      if(w&&w.mapIndex>=45&&w.mapIndex<=50&&v&&v!==prev){
        eventLight(w,v.skill===211||v.skill===213?v.target:v.actor,v.skill);
      }
    });
  }
  storagePages.offer = () => {
    if (!nativeExtras.online || !nativeExtras.bagOffer?.price) return;
    nativeFeatures.open(null);
    nativeExtras.open('expansion');
  };
  reaction(() => !!nativeExtras.bagOffer?.price, available => runInAction(() => storagePages.canExpand = available));
  applyInitialVisuals();
  registerMaps([...nativeMaps,pcLoginMap]);
  installNativeContent();
  registerRewardLook(showQuestReward);
  reaction(()=>nativeShops.interfaceOpen,open=>runInAction(()=>nativeExtras.nativeShopOpen=open),{fireImmediately:true});
  void loadNativeCatalog().then(() => runInAction(() => nativeExtras.gachaIds = webCatalog.gacha.map(row => row.id)));
  setNpcTalkOverride(npc => {
    synchronize();
    if (!nativeExtras.online || ![251, 244, 580].includes(npc.npcType)) return false;
    EventBus.emit('npcTalkStarted', { npcType: npc.npcType });
    Merchant.dropNpcTalk(); send(CloseNpcRequestPacket.createPacket().buffer);
    runInAction(() => { nativeFeatures.open(null); nativeExtras.npc = { ...npc }; nativeExtras.open('npc'); }); return true;
  });
  reaction(() => [Hero.name, Session.gsSocket, Session.transferringMap, Session.isOffline, AppState.uiState], synchronize, { fireImmediately: true });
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
    earlyStats = null;
    storagePages.reset();
    runInAction(() => { nativeCharacter.advanced = null; nativeCharacter.resets = 0; });
    nativeFeatures.context('', false, null); nativeExtras.context('', false, null); nativeMix.context('', false, null);nativeShops.context('',false,null); siege.reset(); pcServices.reset(''); liveServices.reset(); nativeBoards.clear();
  });
  EventBus.on('Muss2Star', p => { if (!current(p)) return; const value = parseStar(p); if (value) nativeFeatures.receiveStar(value); });
  EventBus.on('CharacterList', p => {
    if (!source(p)) return;
    earlyStats = null;
    storagePages.reset();
    storagePages.setVault(rosterVault(p));
  });
  EventBus.on('Muss2BagUpdate', p => {
    if (!current(p)) return;
    const value = bagUpdate(p);
    if (!value || value.count < storagePages.extensions || !nativeExtras.bagOffer) return;
    if (value.count > storagePages.extensions) storagePages.setBag(value.count);
    nativeExtras.receiveBag(value.count, value.price);
  });
  EventBus.on('Muss2Talk', p=>{
    if(!current(p)||p.byteLength!==11||p.getUint8(1)!==11)return;
    const id=p.getUint8(3);
    if(!isMobileDevice()&&(id===20||id===36)){
      Merchant.dropNpcTalk(); nativeExtras.open(null); nativeFeatures.open(null);
      pcServices.talk(id,p.getUint8(4),p.getUint8(5));return;
    }
    if(id===5||id===12||id===13||id===32||id===37||id===38){
      Merchant.dropNpcTalk(); nativeExtras.open(null); nativeFeatures.open(null); siege.open(id);
    } else EventBus.emit('NpcWindowResponse',p);
  });
  EventBus.on('Muss2Viewport',p=>{
    if(!source(p))return;
    const world=Ecs.world;
    if(!world||world.mapIndex!==30){EventBus.emit('AddNpcsToScope',p);return;}
    const view=castleScope(p);
    if(!view)return;
    EventBus.emit('AddNpcsToScope',view.packet);
    for(const row of view.gates)updateLorenGate(world,row.id,row.open);
    for(const stone of view.stones){
      const e=world.getByNetId(stone.id);
      if(e?.npcType===278)e.siegeStone={stage:stone.stage,allied:stone.allied};
    }
    if(view.crown!==undefined)runInAction(()=>{siege.crown=view.crown?'Đã gỡ bảo vệ':'Đang được bảo vệ';});
  });
  EventBus.on('CastleSiegeLifeStoneBuildTime',p=>{
    if(!current(p)||p.byteLength!==7||Ecs.world?.mapIndex!==30)return;
    const e=Ecs.world.getByNetId(p.getUint16(4)&0x7fff);
    if(e?.siegeStone)e.siegeStone.stage=p.getUint8(6);
  });
  EventBus.on('Muss2Siege',p=>{
    if(!current(p))return;
    if(p.byteLength===6&&p.getUint8(2)===178&&p.getUint8(3)===26){
      EventBus.emit('CastleSiegeTaxRateNotification',p);return;
    }
    const world=Ecs.world;
    const previous=siege.impact;
    const own=!!siege.pending&&siege.pending.packet.getUint8(2)===183&&p.byteLength===10&&p.getUint8(4)===1&&p.getUint16(5)===siege.weapon;
    const frame=siegeFrame(p);
    if(!frame)return;
    siege.receive(p);
    if(world?.mapIndex===30&&frame.code===178){
      if(!isMobileDevice()){
        if(frame.sub===32&&p.byteLength>=26)eventLight(world,p.getUint16(4),p.getUint8(6));
        if(frame.sub===19&&p.byteLength>=7&&p.getUint8(4)<=1)eventLight(world,p.getUint16(5),p.getUint8(4));
      }
      if(frame.sub===19&&p.getUint8(4)<=1)updateLorenGate(world,p.getUint16(5),!!p.getUint8(4));
      if(frame.sub===18&&p.getUint8(4)===1&&p.getUint8(5)<=1)updateLorenGate(world,p.getUint16(6),!!p.getUint8(5));
    }
    if((frame.code===185&&frame.sub===3)||(frame.code===178&&[17,20,21].includes(frame.sub))||(frame.code===183&&frame.sub===0)){
      Merchant.dropNpcTalk();
    }
    const impact=siege.impact;
    if(world&&world.mapIndex===30&&impact&&previous!==impact){
      const sourceId=p.byteLength===10?p.getUint16(5):-1;
      const tick=artillery(world,impact.type,impact.x,impact.y,sourceId,own);
      if(own&&tick!==undefined&&tick>0){
        const socket=Session.gsSocket, name=Hero.name;
        delay(tick*TICK,()=>{
          if(Ecs.world===world&&!world.scene.isDisposed&&socket===Session.gsSocket&&Hero.name===name&&
            siege.npc===101&&siege.weapon===sourceId&&nativeFeatures.online)send(command(183,4,sourceId>>>8,sourceId&255));
        });
      }
    }
  });
  for(const key of ['ItemAddedToInventory','ItemRemoved','ItemMoved','ItemDurabilityChanged','InventoryItemUpgraded'] as const){
    EventBus.on(key,p=>{if(current(p))refreshObjectives(4);});
  }
  for(const key of ['SkillAdded','SkillListUpdate','SkillRemoved'] as const){
    EventBus.on(key,p=>{if(current(p))refreshObjectives(2);});
  }
  EventBus.on('heroWalked',()=>{if(siege.npc&&!siege.pending)siege.close();});
  EventBus.on('Muss2Quest', p => {
    if (!current(p)) return;
    const reply = nativeQuestFrame(p);
    if (!reply) return;
    runInAction(() => {
      EventBus.emit(reply.name, reply.packet);
      if (reply.points !== undefined && reply.hero === Hero.playerId) Hero.points = reply.points;
    });
  });
  EventBus.on('Muss2MatchScore', p => {
    if (!current(p)) return;
    const name = nativeScore(p);
    if (name) EventBus.emit(name, p);
  });
  EventBus.on('Muss2PartyMap', p => {
    if (!current(p)) return;
    const rows = partyLocations(p);
    if (!rows) return;
    runInAction(() => {
      for (const member of Social.partyMembers) {
        const position = rows.get(member.name);
        if (position) Object.assign(member, position);
      }
    });
  });
  EventBus.on('Muss2Advanced', p => {
    if (!source(p) || !Hero.name) return;
    const value = advancedStats(p);
    if (!value) return;
    if (!current(p)) { earlyStats = { name: Hero.name, value }; return; }
    runInAction(() => { nativeCharacter.advanced = value; nativeFeatures.accountLevel = value.level; });
  });
  EventBus.on('Muss2MoveResult', p => {
    if (source(p) && p.byteLength === 5) Session.mapTransferResult(p.getUint8(4));
  });
  EventBus.on('Muss2Entry', p => {
    if (!source(p) || !Hero.name) return;
    const value = parseEntry(p);
    const moving = Session.transferringMap;
    if (!value || !Session.acceptMapEntry()) return;
    const world = Ecs.world;
    const hero = world?.playerEntity;
    if (moving && world && hero && Hero.playerId !== undefined && hero.netId !== Hero.playerId) {
      // Keep the live character and its gear but reindex the new GameServer id.
      if (hero.netId !== undefined) world.removeComponent(hero, 'netId');
      world.addComponent(hero, 'netId', Hero.playerId);
    }
    EventBus.emit('CharacterInformation', value.base); synchronize();
    storagePages.setBag(value.extensions);
    nativeExtras.receiveBag(value.extensions, value.extensionPrice);
    applyAuthoritativeVitals(value.vitals);
    runInAction(() => {
      if (earlyStats?.name === Hero.name) nativeCharacter.advanced = earlyStats.value;
      earlyStats = null;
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
    if(!isMobileDevice()&&fixed?.code===20&&fixed.sub===0)liveServices.totalSnapshot(fixed.value,fixed.extra);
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
    runInAction(() => { EventBus.emit('CharacterLevelUpdate', value.base); refreshObjectives(8); applyAuthoritativeVitals(value.vitals); Hero.points = value.points; Hero.exp = value.exp; Hero.expToNextLvl = value.next; });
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
  EventBus.on('warpCompleted', () => { if(!isMobileDevice()){pcServices.warp();liveServices.warp();} nativeBoards.clearBosses(); nativeExtras.clearWars(); setupPractice(); });
  EventBus.on('heroWalked', () => { if(!isMobileDevice()&&liveServices.invited)liveServices.close(); if (['npc', 'mix', 'grade', 'swap', 'refine'].includes(nativeExtras.panel ?? '')) nativeExtras.open(null); });
  setInterval(() => { updateStatues(Ecs.world??undefined,siege.active); nativeFeatures.tick(); nativeExtras.tick(); nativeBoards.tick(Ecs.world?.mapIndex ?? -1, Hero.currentHP > 0); }, 250);
}

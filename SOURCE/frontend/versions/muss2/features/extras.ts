import { makeAutoObservable } from 'mobx';
import { customRequest, type CustomReply } from './wire';
import { bankRequest, customPayloadRequest, intBody, passwordRequest, shortRequest, type Donation, type GachaReply, type Ranking, type Recall, type Swap } from './extras_wire';
import type { GiftTier, RewardReply } from './rewards_wire';
import { gradeRequest, type GradeCatalog } from './grade';
import type { EventTime, WarTime, WarRanks } from './events_wire';
import { guildRequest, type GuildReply } from './guild_wire';
import { alchemyRequest, type AlchemyReply } from './alchemy';

export type ExtraPanel = 'expansion' | 'advanced' | 'menu' | 'bank' | 'ranking' | 'party' | 'benefits' | 'weekly' | 'online' | 'gacha' | 'refine' | 'swap' | 'account' | 'donate' | 'loa' | 'mix' | 'events' | 'npc' | 'grade' | 'guild' | 'alchemy' | 'buff' | null;
export type InventoryChoice = { slot: number; type: number; level: number; fingerprint: string; excellent?: number; ancient?: boolean; luck?: boolean };
type Selected = { kind: 'swap' | 'refine'; slot: number; fingerprint: string };
const bankItems = new Set([7181, 7182, 7184, 7190, 7199, 7209, 7210, 6159, 7211, 7212, 6174, 6175, 6280, 6281, 6282, 6283, 6284, 6285, 6286, 6287]);
const validText = (s: string, max: number) => !!s && [...s].every(c => c.charCodeAt(0) >= 32 && c.charCodeAt(0) !== 127) && new TextEncoder().encode(s).length <= max;

/** Legacy custom actions have no request id. Never replay an uncertain mutation. */
export class NativeExtras {
  character = '';
  online = false;
  private connection: unknown;
  panel: ExtraPanel = null;
  eventPage = 0;
  eventFocus: number | null = null;
  bagOffer: { count: number; price: number } | null = null;
  message = '';
  bank: number[] | null = null;
  pending: { kind: string; at: number; slot?: number; fingerprint?: string } | null = null;
  unknown = false;
  nativeShopOpen = false;
  rankingCount = 0;
  ranking: Ranking | null = null;
  rankingAsked = -1;
  recall: (Recall & { until: number; accepted: boolean }) | null = null;
  share: boolean | null = null;
  selected: Selected | null = null;
  private slotQuery: Selected | null = null;
  swap: Swap | null = null;
  refineType: number | null = null;
  gacha: Extract<GachaReply, { kind: 'store' }>['rows'] | null = null;
  gifts: Extract<GachaReply, { kind: 'gifts' }>['rows'] = [];
  gachaIds: number[] = [];
  history: Donation[] | null = null;
  rewards = new Map<string, RewardReply>();
  counters = new Map<string, { value: number; extra: number }>();
  referralApplied = '';
  itemLocked: boolean | null = null;
  openLockTab = false;
  npc: { netId: number; name: string; npcType: number } | null = null;
  autoHP: boolean | null = null;
  eventTimes: EventTime[] | null = null;
  private eventAt = 0;
  wars = new Map<string, WarTime & { at: number }>();
  warRanks = new Map<string, WarRanks & { map: number }>();
  guild = new Map<GuildReply['kind'], GuildReply>();
  alchemy: Extract<AlchemyReply, { type: 0 }> | null = null;
  private alchemyAsked = false;
  private alchemyAt = 0;
  private alchemyItems: InventoryChoice[] = [];
  private asked = new Map<string, number>();
  private clock = 0;

  constructor(private readonly send: (p: DataView) => boolean, private readonly inventory: () => InventoryChoice[],
    private readonly blocked: () => boolean = () => false, private readonly now: () => number = () => performance.now()) {
    makeAutoObservable<NativeExtras, 'connection'>(this, { connection: false }, { autoBind: true });
  }
  context(character: string, online: boolean, connection: unknown) {
    if (this.character === character && this.online === online && this.connection === connection) return;
    this.character = character; this.online = online; this.connection = connection;
    this.bagOffer = null;
    this.bank = null; this.pending = null; this.unknown = false; this.ranking = null; this.rankingCount = 0; this.rankingAsked = -1;
    this.recall = null; this.share = null; this.selected = this.slotQuery = null; this.swap = null; this.refineType = null;
    this.gacha = null; this.gifts = []; this.history = null; this.rewards.clear(); this.counters.clear();
    this.referralApplied = ''; this.itemLocked = null; this.npc = null; this.autoHP = null; this.asked.clear(); this.message = ''; this.panel = null;
    this.eventPage = 0; this.eventFocus = null;
    this.eventTimes = null; this.wars.clear(); this.warRanks.clear(); this.guild.clear(); this.clock = this.now();
    this.alchemy = null; this.alchemyAsked = false; this.alchemyItems = [];
  }
  get busy() { return !this.online || !!this.pending || this.unknown || this.blocked() || this.nativeShopOpen; }
  receiveBag(count: number, price: number) {
    if (!this.online || !Number.isInteger(count) || count < 0 || count > 4) return;
    const old = this.bagOffer;
    if (old && count < old.count) return;
    if (old && old.count === count && old.price === price) return;
    this.bagOffer = { count, price: count < 4 && Number.isInteger(price) && price > 0 && price <= 0x7fffffff ? price : 0 };
    if (old && count === old.count + 1 && this.pending?.kind === 'bag') {
      this.confirmed('bag');
      this.message = 'Máy chủ đã mở ngăn ' + count + '.';
    }
  }
  buyBag(offer: { count: number; price: number }) {
    if (offer !== this.bagOffer || !offer.price || offer.count >= 4) return false;
    return this.mutate('bag', shortRequest(0x35, offer.count));
  }
  shopCommit(kind:string,p:DataView) {
    if(!this.online||this.pending||this.unknown||this.blocked()||!this.send(p))return false;
    this.pending={kind:`shop:${kind}`,at:this.now()};return true;
  }
  shopConfirmed(kind:string){this.confirmed(`shop:${kind}`);}
  get selectionValid() { return !!this.selected && this.inventory().some(i => i.slot === this.selected?.slot && i.fingerprint === this.selected.fingerprint); }
  openEvents(page: number, focus: number | null = null) {
    this.open('events');
    this.eventPage = page;
    this.eventFocus = focus;
  }
  openItemLock() {
    this.open('account');
    this.openLockTab = true;
  }
  open(panel: ExtraPanel) {
    this.openLockTab = false;
    this.eventPage = 0;
    this.eventFocus = null;
    this.panel = panel;
    if (panel === 'ranking') { this.query('rank-count', shortRequest(0xf3, 0xe7)); this.queryRank(0, 0); }
    if (panel === 'donate') this.query('donate', shortRequest(0xfb, 0x50, intBody(9999)));
    if (panel === 'gacha') this.query('gacha', customRequest(13));
    if (panel === 'weekly') this.query('weekly', customRequest(10));
    if (panel === 'benefits') this.query('referral', customRequest(24, 4));
    if (panel === 'events') this.queryEvents();
    if (panel === 'guild') { this.queryGuild(0); this.queryGuild(2); }
  }
  private query(key: string, packet: DataView, delay = 1500) {
    if (!this.online || this.now() - (this.asked.get(key) ?? -Infinity) < delay || !this.send(packet)) return false;
    this.asked.set(key, this.now()); return true;
  }
  private mutate(kind: string, packet: DataView, slot?: InventoryChoice) {
    if (this.busy || !this.send(packet)) return false;
    this.pending = { kind, at: this.now(), ...(slot && { slot: slot.slot, fingerprint: slot.fingerprint }) }; this.message = 'Đang chờ máy chủ xác nhận.'; return true;
  }
  mixCommit(packet: DataView, item: InventoryChoice) { return this.mutate('mix', packet, item); }
  gradeMix(catalog: GradeCatalog, choices: InventoryChoice[], guard: boolean) {
    const current = this.inventory();
    if (choices.some(i => !current.some(c => c.slot === i.slot && c.fingerprint === i.fingerprint))) return false;
    const p = gradeRequest(catalog, choices, guard); return !!p && this.mutate('grade', p, choices[0]);
  }
  private confirmed(kind: string) { if (this.pending?.kind === kind) { this.pending = null; this.unknown = false; this.message = 'Đã nhận dữ liệu từ máy chủ.'; } }
  receiveBank(balances: number[]) {
    if (!this.online || balances.length !== 10 || balances.some(n => !Number.isInteger(n) || n < 0)) return;
    const changed = !!this.bank && balances.some((n, i) => n !== this.bank?.[i]);
    this.bank = [...balances]; if (changed) this.confirmed('bank');
  }
  deposit(slot: number, fingerprint: string) {
    const item = this.inventory().find(i => i.slot === slot && i.fingerprint === fingerprint && i.slot >= 12 && i.slot < 236);
    return !!this.bank && !!item && bankItems.has(item.type) && this.mutate('bank', bankRequest('deposit', slot), item);
  }
  withdraw(type: number, count: number) {
    if (!this.bank || !Number.isInteger(type) || type < 0 || type > 9 || ![1, 10, 20, 30, 99].includes(count) || this.bank[type] < (count === 99 ? 10 : count)) return false;
    return this.mutate('bank', bankRequest('withdraw', type, count));
  }
  queryRank(index: number, cls: number) {
    if (!Number.isInteger(index) || index < 0 || index > 255 || !Number.isInteger(cls) || cls < 0 || cls > 7 || (this.rankingCount && index >= this.rankingCount)) return false;
    if (!this.query('rank', shortRequest(0xf3, 0xe6, new Uint8Array([index, cls])))) return false;
    this.rankingAsked = index; return true;
  }
  receiveRanking(rank: Ranking) { if (this.online && rank.index === this.rankingAsked) this.ranking = rank; }
  receiveRecall(recall: Recall) { if (this.online) this.recall = { ...recall, until: this.now() + recall.timeout, accepted: false }; }
  acceptRecall() {
    if (!this.online || !this.recall || this.recall.accepted || this.recall.until <= this.now() || !this.send(customRequest(8, 3))) return false;
    this.recall.accepted = true; return true;
  }
  get recallActive() { return !!this.recall && !this.recall.accepted && this.recall.until > this.clock; }
  partyCreate(password: string) { return validText(password, 10) && this.query('party-pass', customRequest(8, 0, 0, 0, password), 5000); }
  partyPassword(password: string) { return validText(password, 10) && this.query('party-pass', customRequest(8, 1, 0, 0, password), 5000); }
  partyRecall() { return this.query('party-recall', customRequest(8, 2), 30000); }
  partyShare(enabled: boolean) { return this.query('party-share', customRequest(8, 4, enabled ? 0 : 1), 1000); }
  selectItem(kind: Selected['kind'], slot: number, fingerprint: string) {
    if (this.busy || this.slotQuery) return false;
    const item = this.inventory().find(i => i.slot === slot && i.fingerprint === fingerprint && i.slot >= 12 && i.slot < 236);
    if (!item || !this.send(customRequest(kind === 'swap' ? 26 : 12, kind === 'swap' ? 0 : 4, slot))) return false;
    this.selected = this.slotQuery = { kind, slot, fingerprint }; this.swap = null; this.refineType = null; return true;
  }
  receiveSwap(value: Swap) {
    if (!this.online || this.slotQuery?.kind !== 'swap') return;
    this.slotQuery = null; if (this.selectionValid) this.swap = value;
  }
  swapItem(index: number, choice?: InventoryChoice) {
    if (!choice || choice.slot !== this.selected?.slot || choice.fingerprint !== this.selected.fingerprint || !this.swap || this.selected?.kind !== 'swap' || !this.selectionValid || !this.swap.rows.some(i => i.index === index)) return false;
    const item = this.inventory().find(i => i.slot === this.selected?.slot);
    return this.mutate('swap', customPayloadRequest(26, 1, intBody(this.swap.id, index, this.selected.slot)), item);
  }
  refine(action: number, choice?: InventoryChoice) {
    if (!choice || choice.slot !== this.selected?.slot || choice.fingerprint !== this.selected.fingerprint || this.selected?.kind !== 'refine' || !this.selectionValid || this.refineType === null || !Number.isInteger(action) || action < 0 || action > 3) return false;
    return this.mutate('refine', customRequest(12, action, this.selected.slot), this.inventory().find(i => i.slot === this.selected?.slot));
  }
  rollGacha(id: number, count: number) {
    const index = this.gachaIds.indexOf(id);
    if (!this.gacha || index < 0 || ![1, 5, 10].includes(count) || this.gacha[index].turns < count) return false;
    return this.mutate('gacha', customRequest(13, 1, id, count));
  }
  buyGacha(id: number, count: number, allowed: boolean) {
    if (!this.gacha || !this.gachaIds.includes(id) || !allowed || ![1, 5, 10].includes(count)) return false;
    return this.mutate('gacha-buy', customRequest(13, 2, id, count));
  }
  receiveGacha(value: GachaReply) {
    if (!this.online) return;
    if (value.kind === 'store') { this.gacha = value.rows; this.confirmed('gacha-buy'); }
    else { this.gifts = value.rows; this.confirmed('gacha'); }
  }
  receiveRewards(value: RewardReply) {
    if (!this.online) return;
    this.rewards.set(value.kind === 'resetGift' ? `${value.kind}:${value.amount}` : value.kind, value);
    if (value.kind === 'referral') this.confirmed('referral');
  }
  claimOnline(index: number) {
    const rules = this.rewards.get('online'), status = this.counters.get('9:0');
    return rules?.kind === 'online' && !!status && Number.isInteger(index) && index >= 0 && index < 6 && !(status.value & (1 << index)) && status.extra >= rules.times[index] * 60
      && this.mutate('online', customRequest(9, 0, index));
  }
  claimTier(kind: 'purchase' | 'daily' | 'weekly', amount: number) {
    const data = this.rewards.get(kind), status = this.counters.get(kind === 'purchase' ? '24:16' : kind === 'daily' ? '24:97' : '10:1');
    if (!data || !('rows' in data) || !status) return false;
    const rows = data.rows as GiftTier[], index = rows.findIndex(row => row.amount === amount);
    const bit = kind === 'weekly' && data.kind === 'weekly' && index >= 0 ? data.rows[index].id : index;
    if (index < 0 || amount > status.extra || (kind === 'daily' ? amount <= status.value : !!(status.value & (1 << bit)))) return false;
    const value = kind === 'weekly' && data.kind === 'weekly' ? data.rows[index].id : amount;
    return this.mutate(kind, customRequest(kind === 'weekly' ? 10 : 24, kind === 'weekly' ? 1 : kind === 'purchase' ? 0x10 : 0x60, value));
  }
  giftCode(code: string) { return validText(code, 20) && this.query('giftcode', customRequest(24, 0, 0, 0, code), 5000); }
  claimReferral() { return this.rewards.has('referral') && this.mutate('referral', customRequest(24, 0x20)); }
  claimEventReward(id: number) {
    const sub = id === 1 ? 0x30 : id === 3 ? 0x31 : -1, status = this.counters.get(`24:${sub}`);
    return !!status && status.extra > 0 && this.mutate(`event-reward:${sub}`, customRequest(24, 0x30, id));
  }
  rename(name: string) { return /^[A-Za-z0-9]{4,10}$/.test(name) && this.mutate('account', customRequest(18, 1, 0, 0, name)); }
  changeClass(cls: number) { return Number.isInteger(cls) && cls >= 0 && cls <= 4 && !this.inventory().some(i => i.slot < 12) && this.mutate('account', customRequest(18, 2, cls)); }
  lockItems(code: string) { return /^\d{4,10}$/.test(code) && Number(code) > 0 && this.query('item-lock', customRequest(25, 0x40, 0, 0, code), 3000); }
  joinEvent(id: number) { return (id === 1 || id === 2) && this.query('join-event', customRequest(27, id), 3000); }
  queryEvents() { return this.query('event-times', shortRequest(0xf3, 0xe8), 3000); }
  receiveEvents(rows: EventTime[]) { if (this.online) { this.eventTimes = rows; this.eventAt = this.now(); } }
  get eventRows() { const elapsed = Math.max(0, Math.floor((this.clock - this.eventAt) / 1000)); return this.eventTimes?.map(r => ({ ...r, time: r.time <= 0 ? r.time : Math.max(0, r.time - elapsed) })) ?? null; }
  warpEvent(index: number) { return !!this.eventRows?.some(r => r.index === index && r.time >= 0 && r.time <= 300) && this.query('event-move', shortRequest(0xf3, 0xe9, intBody(index)), 3000); }
  receiveWar(p: WarTime) { if (this.online) this.wars.set(p.kind, { ...p, at: this.now() }); }
  receiveWarRanks(p: WarRanks, map: number) { if (this.online) { this.warRanks.set(p.kind, { ...p, map }); if (p.open) this.openEvents(2); } }
  get warBoards() { return [...this.wars.values()].map(r => ({ ...r, time: Math.max(0, r.time - Math.max(0, Math.floor((this.clock - r.at) / 1000))) })); }
  clearWars() { this.wars.clear(); this.warRanks.clear(); }
  queryGuild(type: number) { return Number.isInteger(type) && type >= 0 && type <= 4 && this.query(`guild:${type}`, guildRequest(type, type === 0 ? 1 : 0), 2000); }
  receiveGuild(p: GuildReply) {
    if (!this.online) return;
    this.guild.set(p.kind, p);
    if (p.kind === 'result') { if (p.result === 1) this.confirmed('guild-donate'); if (p.result === 2) this.confirmed('guild-buy'); }
  }
  guildDonate(slot: number, fingerprint: string) {
    const item = this.inventory().find(i => i.slot === slot && i.fingerprint === fingerprint && i.slot >= 12 && i.slot < 236), catalog = this.guild.get('materials');
    return !!item && catalog?.kind === 'materials' && catalog.rows.some(r => r.item === item.type && r.level === item.level) && this.mutate('guild-donate', guildRequest(5, slot), item);
  }
  guildBuy(index: number) {
    const catalog = this.guild.get('shop'), me = this.guild.get('me');
    if (catalog?.kind !== 'shop' || me?.kind !== 'me' || !Number.isInteger(index) || index < 0 || index >= catalog.rows.length) return false;
    const item = catalog.rows[index]; return me.level >= item.requiredLevel && me.devote >= item.devote && this.mutate('guild-buy', guildRequest(6, index));
  }
  checkAlchemy(choices: InventoryChoice[]) {
    if (this.busy || this.alchemyAsked || choices.length !== 2 || choices[0].slot === choices[1].slot
        || choices.some(i => i.slot < 12 || i.slot >= 236 || !this.inventory().some(c => c.slot === i.slot && c.fingerprint === i.fingerprint))) return false;
    if (!this.send(alchemyRequest(0, choices[0].slot, choices[1].slot))) return false;
    this.alchemyAsked = true; this.alchemy = null; this.alchemyItems = choices.map(i => ({ ...i })); return true;
  }
  receiveAlchemy(p: AlchemyReply) {
    if (!this.online) return;
    if (p.type === 0 && this.alchemyAsked) {
      this.alchemyAsked = false;
      if (this.alchemyItems.every(i => this.inventory().some(c => c.slot === i.slot && c.fingerprint === i.fingerprint))) { this.alchemy = p; this.alchemyAt = this.now(); }
    }
    if (p.type === 1) { this.confirmed('alchemy'); this.alchemy = null; this.alchemyItems = []; this.message = p.result ? 'Chuyển thuộc tính thành công.' : 'Chuyển thuộc tính thất bại theo tỷ lệ máy chủ.'; }
  }
  get alchemyReady() { return !this.busy && this.alchemy?.result === 2 && this.alchemyItems.length === 2 && this.clock - this.alchemyAt < 30000 && this.alchemyItems.every(i => this.inventory().some(c => c.slot === i.slot && c.fingerprint === i.fingerprint)); }
  alchemyMatches(choices: InventoryChoice[]) { return choices.length === 2 && this.alchemyItems.length === 2 && choices.every((i, n) => i.slot === this.alchemyItems[n].slot && i.fingerprint === this.alchemyItems[n].fingerprint); }
  combineAlchemy(choices: InventoryChoice[]) { return this.alchemyMatches(choices) && this.alchemyReady && this.mutate('alchemy', alchemyRequest(1, this.alchemyItems[0].slot, this.alchemyItems[1].slot), this.alchemyItems[0]); }
  tradeBot() { return this.query('trade-bot', customRequest(25, 0, 0, 0, '<DOI EX>'), 3000); }
  buffNpc() { return this.query('buff-npc', customRequest(2, 1, 0), 3000); }
  buyBuff() { return this.mutate('buff', customRequest(2, 1, 1)); }
  toggleAutoHP() { return this.autoHP !== null && this.query('auto-hp', customRequest(0), 1000); }
  changePassword(current: string, next: string, code: string) {
    try { return this.query('account', passwordRequest(current, next, code), 5000); } catch { return false; }
  }
  applyReferral(code: string) { return !this.referralApplied && validText(code, 20) && this.query('account', customRequest(18, 3, 0, 0, code), 5000); }
  announce(text: string, color: number) { return validText(text, 99) && Number.isInteger(color) && color >= 0 && color <= 0xffffffff && this.query('loa', customRequest(17, 0, 0, color, text), 3000); }
  receiveFixed(p: CustomReply) {
    if (!this.online) return;
    if (p.code === 4) this.message = p.text;
    if (p.code === 0 && (p.value === 0 || p.value === 1)) this.autoHP = !!p.value;
    if (p.code === 2 && p.sub === 1) { this.confirmed('buff'); this.message = 'Máy chủ đã trả kết quả yêu cầu buff. Kiểm tra hiệu ứng và thông báo trong game.'; }
    if ((p.code === 2 && p.sub === 0) || (p.code === 5 && p.sub === 4)) this.open('buff');
    if (p.code === 5 && p.sub === 2) this.open(this.panel === 'refine' ? null : 'refine');
    if (p.code === 5 && p.sub === 3) this.open('loa');
    if (p.code === 8 && p.sub === 1 && (p.value === 0 || p.value === 1)) this.share = !p.value;
    if (p.code === 12 && p.value >= 0 && p.value <= 3 && this.slotQuery?.kind === 'refine') { this.slotQuery = null; if (this.selectionValid) this.refineType = p.value; }
    if (p.code === 18 && p.sub === 3) this.referralApplied = p.text;
    if (p.code === 25 && p.sub === 0x40 && (p.value === 0 || p.value === 1)) this.itemLocked = !!p.value;
    if ([9, 10, 24].includes(p.code) && (p.value >= 0 || (p.code === 10 && p.sub === 1))) {
      const before = this.counters.get(`${p.code}:${p.sub}`);
      this.counters.set(`${p.code}:${p.sub}`, { value: p.value, extra: p.extra });
      if (before && before.value !== p.value) {
        if (p.code === 9 && p.sub === 0) this.confirmed('online');
        if (p.code === 10 && p.sub === 1) this.confirmed('weekly');
        if (p.code === 24 && p.sub === 0x10) this.confirmed('purchase');
        if (p.code === 24 && p.sub === 0x61) this.confirmed('daily');
      }
      if (before && p.extra < before.extra && p.code === 24 && [0x30, 0x31].includes(p.sub)) this.confirmed(`event-reward:${p.sub}`);
    }
    if (p.code === 26 && p.sub === 2) { this.confirmed('swap'); this.swap = null; this.selected = null; }
    if (p.code === 11 && p.sub === 1 && (p.value === 0 || p.value === 1)) { this.confirmed('grade'); this.message = p.value ? 'Chế tác trang bị thành công.' : 'Chế tác trang bị thất bại theo tỷ lệ máy chủ.'; }
  }
  tick() {
    this.clock = this.now();
    if (this.pending && this.now() - this.pending.at > 10000) { this.unknown = true; this.message = 'Chưa xác định kết quả. Không gửi lại thao tác; hãy kiểm tra dữ liệu sau khi đăng nhập lại.'; }
  }
  inventoryConfirmed(slot: number) {
    if (this.online && this.pending?.slot === slot && ['swap', 'refine', 'mix'].includes(this.pending.kind)) this.confirmed(this.pending.kind);
  }
}

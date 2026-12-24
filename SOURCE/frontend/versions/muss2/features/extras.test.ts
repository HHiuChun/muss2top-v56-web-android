import { describe, expect, it } from 'vitest';
import { NativeExtras, type InventoryChoice } from './extras';
import { customRequest } from './wire';

function setup() {
  let time = 100000, blocked = false;
  const sent: DataView[] = [], items: InventoryChoice[] = [{ slot: 12, type: 14 * 512 + 13, level: 0, fingerprint: 'first' }];
  const f = new NativeExtras(p => { sent.push(p); return true; }, () => items, () => blocked, () => time);
  const socket = {}; f.context('TestDK', true, socket);
  return { f, sent, items, socket, advance: (ms: number) => { time += ms; f.tick(); }, block: () => { blocked = true; } };
}
describe('V56 custom action isolation', () => {
  it('waits for real bank data and never edits balances optimistically', () => {
    const { f, sent } = setup(); expect(f.withdraw(0, 1)).toBe(false); expect(f.deposit(12, 'first')).toBe(false);
    f.receiveBank(Array(10).fill(100)); expect(f.deposit(12, 'first')).toBe(true); expect(f.bank?.[0]).toBe(100);
    expect(f.withdraw(0, 1)).toBe(false); expect(sent).toHaveLength(1);
    f.receiveBank(Array(10).fill(100)); expect(f.pending?.kind).toBe('bank');
    f.receiveBank(Array(10).fill(101)); expect(f.withdraw(0, 99)).toBe(true); expect(f.bank?.[0]).toBe(101);
  });
  it('does not replay financial mutations on timeout or on a general message', () => {
    const { f, sent, advance } = setup(); f.receiveBank(Array(10).fill(100)); f.withdraw(0, 10); advance(30000);
    f.receiveFixed({ code: 4, sub: 0, value: 0, extra: 0, text: 'Máy chủ đã nhận' });
    expect(f.unknown).toBe(true); expect(f.withdraw(0, 10)).toBe(false); expect(sent).toHaveLength(1);
  });
  it('rejects stale inventory slots, worn items and overlapping inventory actions', () => {
    const { f, items, block } = setup(); f.receiveBank(Array(10).fill(100));
    expect(f.deposit(12, 'old')).toBe(false); items[0].type = 0; expect(f.deposit(12, 'first')).toBe(false);
    items[0].type = 7181; block(); expect(f.deposit(12, 'first')).toBe(false);
  });
  it('clears every snapshot and pending operation on sub or character change but preserves an identical opaque context', () => {
    const { f, socket } = setup(); f.receiveBank(Array(10).fill(100)); f.withdraw(0, 1);
    f.context('TestDK', true, socket); expect(f.pending).not.toBeNull();
    f.context('TestDK', true, {}); expect(f.pending).toBeNull(); expect(f.bank).toBeNull(); expect(f.withdraw(0, 1)).toBe(false);
    f.context('Other', false, null); expect(f.online).toBe(false); expect(f.rename('NewName')).toBe(false);
  });
  it('enforces bank quantities and available balances, including 99 meaning ten loose jewels', () => {
    const { f, sent } = setup(); f.receiveBank(Array(10).fill(9));
    expect(f.withdraw(0, 99)).toBe(false); expect(f.withdraw(0, 10)).toBe(false); expect(f.withdraw(0, 0)).toBe(false);
    expect(f.withdraw(0, 1)).toBe(true); expect(sent[0].getInt32(8, true)).toBe(1);
  });
  it('requires an unexpired recall invitation and sends exactly one acceptance', () => {
    const { f, sent, advance } = setup(); expect(f.acceptRecall()).toBe(false);
    f.receiveRecall({ inviter: 'Lead', map: 0, x: 134, y: 131, timeout: 30000 });
    expect(f.acceptRecall()).toBe(true); expect(f.acceptRecall()).toBe(false);
    expect([...new Uint8Array(sent[0].buffer)]).toEqual([...new Uint8Array(customRequest(8, 3).buffer)]);
    f.receiveRecall({ inviter: 'Lead', map: 0, x: 134, y: 131, timeout: 30000 }); advance(30001); expect(f.acceptRecall()).toBe(false);
  });
  it('does not let an old item recipe authorize a replacement in the same slot', () => {
    const { f, items, sent } = setup(); expect(f.selectItem('swap', 12, 'first')).toBe(true);
    expect(f.selectItem('swap', 12, 'first')).toBe(false);
    items[0].fingerprint = 'replacement';
    f.receiveSwap({ id: 1, vip: 0, wc: 100, wp: 0, zen: 0, rows: [{ index: 0, type: 0, durability: 1, item: Array(12).fill(0), duration: 0 }] });
    expect(f.swapItem(0)).toBe(false); expect(sent).toHaveLength(1);
  });
  it('rejects unsupported account strings before constructing any packet', () => {
    const { f, sent } = setup();
    expect(f.rename('a')).toBe(false); expect(f.rename('Test;DROP')).toBe(false); expect(f.applyReferral('a\0b')).toBe(false);
    expect(sent).toHaveLength(0); expect(f.rename('TestNew')).toBe(true);
  });
  it('uses the server weekly milestone id as the claimed bit, including sparse ids', () => {
    const { f, sent } = setup();
    f.receiveRewards({ kind: 'weekly', rows: [{ id: 7, amount: 5000, items: [] }, { id: 2, amount: 1000, items: [] }] });
    f.receiveFixed({ code: 10, sub: 1, value: 1 << 7, extra: 10000, text: '' });
    expect(f.claimTier('weekly', 5000)).toBe(false); expect(f.claimTier('weekly', 1000)).toBe(true); expect(sent[0].getInt32(8, true)).toBe(2);
  });
  it('keeps buying turns and spending turns as separate server transactions', () => {
    const { f, sent } = setup(); f.gachaIds = [3];
    f.receiveGacha({ kind: 'store', rows: Array.from({ length: 8 }, () => ({ turns: 5, benefit: 0, bonus: 0, rolled: 0 })) });
    expect(f.rollGacha(3, 10)).toBe(false); expect(f.rollGacha(3, 5)).toBe(true);
    expect(sent[0].getUint16(6, true)).toBe(1); expect(f.buyGacha(3, 1, true)).toBe(false);
    f.receiveGacha({ kind: 'gifts', rows: [] }); expect(f.buyGacha(3, 1, false)).toBe(false); expect(f.buyGacha(3, 1, true)).toBe(true);
    expect(sent[1].getUint16(6, true)).toBe(2); expect(f.gacha?.[0].turns).toBe(5);
  });
  it('keeps the weekly high-bit claim mask and waits for a matching event reward snapshot', () => {
    const { f, sent } = setup();
    f.receiveFixed({ code: 10, sub: 1, value: -2147483648, extra: 5000, text: '' });
    expect(f.counters.get('10:1')?.value).toBe(-2147483648);
    f.receiveFixed({ code: 24, sub: 0x30, value: 5000, extra: 2, text: '' });
    expect(f.claimEventReward(1)).toBe(true); expect(f.claimEventReward(3)).toBe(false);
    expect(sent[0].getUint16(6, true)).toBe(0x30); expect(sent[0].getInt32(8, true)).toBe(1);
    f.receiveFixed({ code: 24, sub: 0x30, value: 5000, extra: 2, text: '' }); expect(f.pending).not.toBeNull();
    f.receiveFixed({ code: 24, sub: 0x31, value: 0, extra: 0, text: '' }); expect(f.pending).not.toBeNull();
    f.receiveFixed({ code: 24, sub: 0x30, value: 5000, extra: 1, text: '' }); expect(f.pending).toBeNull();
  });
  it('binds alchemy commits to both original items and the current UI pair', () => {
    const { f, items, sent } = setup(); items.push({ slot: 13, type: 7181, level: 0, fingerprint: 'second' });
    const pair = items.map(i => ({ ...i })); expect(f.checkAlchemy(pair)).toBe(true);
    f.receiveAlchemy({ type: 0, result: 2, maxExcellent: 6, luck: true, skill: true, option: true, rate: 80, money: 10000 });
    expect(f.combineAlchemy([...pair].reverse())).toBe(false);
    items[1].fingerprint = 'replacement'; expect(f.combineAlchemy(pair)).toBe(false); expect(sent).toHaveLength(1);
  });
  it('requires actual guild catalogs and keeps contribution separate from purchases', () => {
    const { f, sent } = setup(); expect(f.guildDonate(12, 'first')).toBe(false); expect(f.guildBuy(0)).toBe(false);
    f.receiveGuild({ kind: 'materials', rows: [{ item: 7181, level: 0, devote: 100 }] });
    expect(f.guildDonate(12, 'old')).toBe(false); expect(f.guildDonate(12, 'first')).toBe(true);
    f.receiveGuild({ kind: 'result', result: 2 }); expect(f.pending?.kind).toBe('guild-donate');
    f.receiveGuild({ kind: 'result', result: 1 }); expect(f.pending).toBeNull();
    f.receiveGuild({ kind: 'me', level: 2, devote: 500 });
    f.receiveGuild({ kind: 'shop', rows: [{ item: 6159, level: 0, requiredLevel: 3, devote: 1000, wc: 0, zen: 0 }] });
    expect(f.guildBuy(0)).toBe(false); f.receiveGuild({ kind: 'me', level: 3, devote: 1000 }); expect(f.guildBuy(0)).toBe(true);
    expect(sent).toHaveLength(2); expect(sent[1].getUint8(4)).toBe(6); expect(f.guild.get('me')).toMatchObject({ devote: 1000 });
  });
});

describe('native bag purchases', () => {
  it('requires a current positive quote and exactly one explicit request until an upgrade arrives', () => {
    const { f, sent, advance } = setup();
    f.receiveBag(2, 200000); const stale = f.bagOffer;
    if (!stale) throw Error('Expected a quote');
    f.receiveBag(2, 201000); expect(f.buyBag(stale)).toBe(false);
    const offer = f.bagOffer;
    if (!offer) throw Error('Expected new quote');
    expect(f.buyBag(offer)).toBe(true);
    expect(Array.from(new Uint8Array(sent[0].buffer))).toEqual([193,4,53,2]);
    expect(f.bagOffer?.count).toBe(2); expect(f.buyBag(offer)).toBe(false);
    f.receiveBag(2, 201000); f.receiveBag(1, 5);
    expect(f.pending?.kind).toBe('bag');
    advance(10100); expect(f.unknown).toBe(true); expect(f.buyBag(offer)).toBe(false);
    f.receiveBag(3, 500000);
    expect(f.pending).toBeNull(); expect(f.unknown).toBe(false); expect(f.buyBag(offer)).toBe(false);
    expect(f.bagOffer?.count).toBe(3); expect(sent).toHaveLength(1);
  });

  it('rejects free, full, interrupted and previous-session offers', () => {
    const { f, sent, block } = setup();
    f.receiveBag(0,0); expect(f.bagOffer?.price).toBe(0);
    f.receiveBag(0,50000); const old = f.bagOffer;
    if (!old) throw Error('Expected a quote');
    f.context('Next', true, {}); expect(f.buyBag(old)).toBe(false);
    f.receiveBag(0,50000); expect(f.buyBag(old)).toBe(false);
    block(); if (f.bagOffer) expect(f.buyBag(f.bagOffer)).toBe(false);
    f.receiveBag(4,50000); expect(f.bagOffer?.price).toBe(0);
    expect(sent).toHaveLength(0);
  });
});

describe('in-game event buttons', () => {
  it('focuses a server ID without joining or moving and resets on normal menu or logout', () => {
    const { f, sent } = setup();
    f.openEvents(1, 7);
    expect([f.panel, f.eventPage, f.eventFocus]).toEqual(['events', 1, 7]);
    f.openEvents(0);
    expect(f.eventFocus).toBeNull();
    f.openEvents(1, 4);
    expect(sent.map(p => [p.getUint8(2), p.getUint8(3)])).toEqual([[0xf3, 0xe8]]);
    f.open('events');
    expect([f.eventPage, f.eventFocus]).toEqual([0, null]);
    f.openEvents(1, 1);
    f.context('', false, null);
    expect([f.panel, f.eventPage, f.eventFocus]).toEqual([null, 0, null]);
  });
  it('shows the requested war rankings instead of the sign-up page', () => {
    const { f } = setup();
    f.receiveWarRanks({ kind:'tm', open:true, blue:0, red:0, rows:[] }, 89);
    expect([f.panel, f.eventPage]).toEqual(['events', 2]);
  });
});

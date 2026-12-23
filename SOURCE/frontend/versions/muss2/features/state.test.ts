import { beforeEach, describe, expect, it } from 'vitest';
import { NativeFeatures } from './state';
import type { StarSnapshot, ResetQuote } from './wire';

let now = 100, sent: DataView[], state: NativeFeatures;
const snapshot = (overrides: Partial<StarSnapshot> = {}): StarSnapshot => ({ rank: 0, result: 0, jewels: [4, 5, 6, 7], points: 1000, session: 99, serial: 0, character: 'TestDK', ...overrides });
const quote = (overrides: Partial<ResetQuote> = {}): ResetQuote => ({ vip: false, level: 400, cost: 1000000, delayMs: 3000, points: 500, cap: 100, normalAuto: false, vipAuto: false, ...overrides });
beforeEach(() => { now = 100; sent = []; state = new NativeFeatures(p => { sent.push(p); return true; }, () => now); state.context('TestDK', true, {}); });

describe('V56 star transaction fence', () => {
  it('keeps the same opaque connection reference without clearing a confirmed snapshot', () => {
    const connection = { readyState: 1 };
    state.context('TestDK', true, connection); state.receiveStar(snapshot());
    state.context('TestDK', true, connection); expect(state.star?.session).toBe(99);
  });
  it('opens before sync but forbids mutation', () => { state.open('star'); expect(state.panel).toBe('star'); expect(state.deposit(0, 1)).toBe(false); expect(sent).toHaveLength(0); });
  it('accepts only initial serial zero and the matching character', () => {
    expect(state.receiveStar(snapshot({ character: 'Other' }))).toBe(false);
    expect(state.receiveStar(snapshot({ serial: 1 }))).toBe(false);
    expect(state.receiveStar(snapshot())).toBe(true);
  });
  it('sends one deposit and waits for matching server acknowledgment without local debit', () => {
    state.receiveStar(snapshot()); expect(state.deposit(1, 2)).toBe(true); expect(state.deposit(1, 2)).toBe(false);
    expect(state.star?.jewels[1]).toBe(5); expect(sent).toHaveLength(1);
    expect(state.receiveStar(snapshot({ serial: 99 }))).toBe(false);
    expect(state.receiveStar(snapshot({ serial: 1, jewels: [4, 3, 6, 7], points: 1100 }))).toBe(true);
    expect(state.receiveStar(snapshot({ serial: 1 }))).toBe(false);
    expect(state.star?.points).toBe(1100);
  });
  it('never replays a timed-out upgrade and needs a successful query before another mutation', () => {
    state.receiveStar(snapshot()); state.open('star'); expect(state.upgrade()).toBe(true);
    now += 10001; state.tick(); expect(sent).toHaveLength(2);
    expect(sent[1].getUint8(9)).toBe(0); expect(state.upgrade()).toBe(false);
    state.receiveStar(snapshot({ serial: 2 })); expect(state.upgrade()).toBe(true);
  });
  it('clears all state when disconnecting, changing character or changing sub', () => {
    state.receiveStar(snapshot()); state.upgrade(); state.context('TestDK', true, {});
    expect(state.star).toBeNull(); expect(state.upgrade()).toBe(false);
    state.receiveStar(snapshot()); state.context('Other', true, {}); expect(state.star).toBeNull();
    state.context('TestDK', false, {}); expect(state.receiveStar(snapshot())).toBe(false);
  });
  it('rejects stale balances, overdraw, zero/fractional quantities and max rank', () => {
    state.receiveStar(snapshot()); expect(state.deposit(0, 5)).toBe(false); expect(state.deposit(0, 0)).toBe(false);
    expect(state.deposit(0, 1.5)).toBe(false); now += 30000; expect(state.deposit(0, 1)).toBe(false);
    state.receiveStar(snapshot({ rank: 20 })); expect(state.upgrade()).toBe(false); expect(state.deposit(0, 1)).toBe(false);
  });
});

describe('native Reset and VIP confirmation', () => {
  it('does not guess Reset fees or toggle without a current server quote', () => {
    expect(state.resetToggle(-1)).toBe(false); state.open('reset'); expect(sent[0].getUint8(5)).toBe(0xa7);
    state.receiveReset(quote()); expect(state.resetToggle(2)).toBe(true); expect(state.resetActive).toBe(false);
    expect(state.resetToggle(2)).toBe(false); expect(sent[1].getUint16(4, true)).toBe(3);
    expect(sent[1].getUint32(12, true)).toBe(2);
    state.receiveReset(quote({ normalAuto: true })); expect(state.resetActive).toBe(true); expect(state.resetPending).toBeNull();
  });
  it('does not treat the pre-toggle quote as a successful toggle', () => {
    state.receiveReset(quote()); state.resetToggle(-1); state.receiveReset(quote()); expect(state.resetPending).not.toBeNull();
    now += 10001; state.tick(); expect(sent.filter(p => p.byteLength === 116)).toHaveLength(1);
    expect(state.resetUnknown).toBe(true);
  });
  it('requires confirmation and server session for VIP, prevents duplicate purchases', () => {
    expect(state.buyVip(0)).toBe(false); state.receiveCustom({ code: 16, sub: 0, value: 0, extra: 0, text: '' }); expect(state.buyVip(0)).toBe(true);
    expect(state.buyVip(0)).toBe(false); expect(state.accountLevel).toBe(0);
    state.receiveCustom({ code: 16, sub: 0, value: 1, extra: 0, text: '' });
    expect(state.accountLevel).toBe(1); expect(state.vipPending).toBeNull();
    expect(state.buyVip(2)).toBe(false);
  });
  it('leaves an uncertain VIP purchase locked after timeout rather than charging twice', () => {
    state.receiveCustom({ code: 16, sub: 0, value: 0, extra: 0, text: '' }); state.buyVip(1); now += 10001; state.tick();
    expect(state.vipUnknown).toBe(true); expect(state.buyVip(1)).toBe(false); expect(sent).toHaveLength(1);
  });
});

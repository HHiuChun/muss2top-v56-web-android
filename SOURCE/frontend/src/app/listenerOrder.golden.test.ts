import { describe, expect, it, vi } from 'vitest';

vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});
import { createHash } from 'node:crypto';
import { EventBus } from '@/core/eventBus';
import '@/app/logic';

// Pins every packet's listeners and their order once the app has loaded (the order modules
// install in is the order listeners run for a packet several modules handle). Whitespace and
// vitest's numbered import aliases are ignored, so moving an import does not change the hash.
const LOGIN_FENCE_HASH = 'a387fa35421a89ea7ae9d6ce10cc216a426bde8d';

const source = (handler: unknown) =>
  String(handler)
    .replace(/\(0,\s*__vite_ssr_import_\d+__\.(\w+)\)/g, '$1')
    .replace(/__vite_ssr_import_\d+__\./g, '')
    .replace(/__vite_ssr_dynamic_import__/g, 'import')
    // The same fence moved into shared version state; keep the pre-move golden hash.
    .replace(/\bwideVitals\.on\b/g, 'wideStats')
    .replace(/\s+/g, '');

// V56 changed handler bodies for session, quests, shops, events and trade.
// At each original slot, verify the replacement before reconstructing the 0.7 snapshot.
const updates = [
  ['BloodCastleScore', 0, 'dafe3420ad', '7597edfc03'],
  ['ChangeMapServerInfo', 0, 'e90f6d8938', '1eded93838'],
  ['CharacterInformation', 3, '067270885d', '1271f22517'],
  ['ConnectionInfo', 0, '725224896d', '8b51749575'],
  ['GameServerEntered', 0, '63ada4420e', '9fde5a8cf1'],
  ['Hello', 0, 'ea54f4953d', 'ae6344ab0b'],
  ['ItemMoved', 0, 'c5cb602dd1', '13aee6c293'],
  ['LegacyQuestReward', 0, 'a4f05ab091', '60b338d1a2'],
  ['LoginTokenAnswer', 0, 'b5ffb5af64', '0b1daf52e3'],
  ['LogoutResponse', 0, 'c06428fa98', '9d65e8c20b'],
  ['NpcWindowResponse', 0, 'bf944dbdc8', 'eb5dd3a8d6'],
  ['ObjectGotKilled', 1, 'd388748de2', '4f2c8e9974'],
  ['QuestCancelled', 0, '5ec1f8b569', 'b8856b43d2'],
  ['QuestEventResponse', 0, '6c0dae577d', '79bbf7e36c'],
  ['QuestProgress', 1, 'cfca372252', '98efb24c45'],
  ['QuestState', 0, 'e905bd2309', 'a75fca8d63'],
  ['QuestStateList', 0, '35203c0b84', 'c19d281f37'],
  ['QuestStepInfo', 1, '8550506e5a', '5572b56825'],
  ['ServerListResponse', 0, '7c10437f40', '1d7d06eab8'],
  ['TradeButtonStateChanged', 0, 'b319d0af7d', 'f56226efa7'],
  ['TradeFinished', 0, '7d04f85c78', '334369c2d9'],
  ['TradeItemAdded', 0, '57f7f8c605', 'ed2cde3302'],
  ['TradeItemRemoved', 0, 'b46ad715fd', '61f1c2628c'],
  ['TradeMoneySetResponse', 0, 'da21b7339f', '4399377912'],
  ['TradeMoneyUpdate', 0, 'f77c4977c7', '09d2fdf936'],
  ['TradeRequest', 0, '1b412da74b', '38496f6c37'],
  ['TradeRequestAnswer', 0, '5ce8a32c9f', '6f67c531d4'],
  ['wsClosed', 2, '0a73a206b3', '90b557f5a9'],
] as const;

const fingerprint = (code: string) => createHash('sha1').update(code).digest('hex').slice(0, 10);
const digest = (rows: unknown) => createHash('sha1').update(JSON.stringify(rows)).digest('hex');

describe('packet listeners', () => {
  it('preserves every listener slot and verifies the V56 changes against both earlier snapshots', () => {
    const rows = [...EventBus.all.entries()]
      .map(([event, handlers]) => [String(event), (handlers as unknown[]).map(h => fingerprint(source(h)))] as const)
      .sort(([a], [b]) => a.localeCompare(b));
    const byEvent = new Map(rows);
    for (const [event, index, current, previous] of updates) {
      const slots = byEvent.get(event);
      if (!slots) throw new Error('Missing listener for ' + event);
      expect(slots[index], event + '[' + index + ']').toBe(current);
      slots[index] = previous;
    }
    expect(digest(rows)).toBe(LOGIN_FENCE_HASH);

    // Only the LoginResponse source check separates 0.7 from the original snapshot.
    const fence = 'constsource=packetSocket(bytes);if(source&&source!==Session.gsSocket)return;';
    const login = EventBus.all.get('LoginResponse');
    const original = byEvent.get('LoginResponse');
    if (!login || !original) throw new Error('Missing LoginResponse');
    let removed = 0;
    [...login].forEach((handler, index) => {
      const code = source(handler);
      if (code.includes(fence)) {
        original[index] = fingerprint(code.replace(fence, ''));
        removed++;
      }
    });
    expect(removed).toBe(1);
    expect(digest(rows)).toBe('6fe5ae99f8e0839b595cc9b38e2be114f497fd8d');
  });
});

import { expect, it } from 'vitest';
import { NativeBoards, parseBoss, parseCalendar, type Boss } from './boards';

const boss = (overrides: Partial<Boss> = {}): Boss => ({ index: 1, monster: 275, map: 0, life: 900, maxLife: 1000, percent: 90,
  live: true, generation: 1, rank: 7, damage: 50, remainingMs: 5000, name: 'Kundun', rows: [{ name: 'Other', damage: 100 }], ...overrides });
it('expires the board on inactivity, map changes and death, including rank outside Top 5', () => {
  let now = 0; const boards = new NativeBoards(() => now);
  expect(boards.acceptBoss(boss(), 1)).toBe(false); boards.acceptBoss(boss(), 0);
  expect(boards.bosses.get(1)?.rank).toBe(7);
  now = 4000; boards.tick(0, true); expect(boards.bosses.size).toBe(0);
  boards.acceptBoss(boss(), 0); boards.tick(1, true); expect(boards.bosses.size).toBe(0);
  boards.acceptBoss(boss(), 0); boards.tick(0, false); expect(boards.bosses.size).toBe(0);
});
it('does not replace a newer spawn with a delayed old generation', () => {
  const boards = new NativeBoards(); boards.acceptBoss(boss({ generation: 2 }), 0);
  expect(boards.acceptBoss(boss(), 0)).toBe(false);
  boards.acceptBoss(boss({ live: false }), 0); expect(boards.bosses.size).toBe(1);
});
it('publishes only complete calendar revisions and rejects stale revisions', () => {
  const boards = new NativeBoards(); const chunk = { revision: 2, total: 2, name: 'Blood Castle', rule: 'Theo cấp độ', hours: '10:00', index: 0 };
  boards.acceptCalendar(chunk); expect(boards.calendar).toHaveLength(0);
  boards.acceptCalendar({ ...chunk, index: 1 }); expect(boards.calendar).toHaveLength(2);
  boards.acceptCalendar({ ...chunk, revision: 3 }); expect(boards.calendar).toHaveLength(2);
  expect(boards.acceptCalendar({ ...chunk, revision: 1 })).toBe(false);
  boards.acceptCalendar({ ...chunk, revision: 3, index: 1 }); expect(boards.calendar[0].revision).toBe(3);
});
it('rejects truncated native board and calendar frames', () => {
  for (const size of [0, 5, 44, 210, 212, 707, 709]) {
    expect(parseBoss(new DataView(new ArrayBuffer(size)))).toBeNull();
    expect(parseCalendar(new DataView(new ArrayBuffer(size)))).toBeNull();
  }
});

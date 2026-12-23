import { expect, it } from 'vitest';
import { parseEventTimes, parseWarTime, parseWarRanks } from './events_wire';

function frame(size: number, head: number, sub: number, wide = false) {
  const p = new DataView(new ArrayBuffer(size));
  if (wide) { p.setUint8(0, 0xc2); p.setUint16(1, size); p.setUint8(3, head); p.setUint8(4, sub); }
  else { p.setUint8(0, 0xc1); p.setUint8(1, size); p.setUint8(2, head); p.setUint8(3, sub); }
  return p;
}
it('reads event indices and signed closed times from the padded native E8 list', () => {
  const p = frame(28, 0xf3, 0xe8, true); p.setInt32(8, 2, true); p.setInt32(12, 3, true); p.setInt32(16, -1, true); p.setInt32(20, 6, true); p.setInt32(24, 299, true);
  expect(parseEventTimes(p)).toEqual([{ index: 3, time: -1 }, { index: 6, time: 299 }]);
  p.setInt32(20, 3, true); expect(parseEventTimes(p)).toBeNull(); p.setInt32(8, 3, true); expect(parseEventTimes(p)).toBeNull();
});
it('reads each event timer without confusing FC:65 with reset FC:69', () => {
  const p = frame(16, 0xfc, 0x65); p.setInt32(4, 300, true); p.setInt32(8, 6, true); p.setInt32(12, 3, true);
  expect(parseWarTime(p)).toEqual({ kind: 'tm', time: 300, map: 6, state: 3 });
  p.setUint8(3, 0x69); expect(parseWarTime(p)).toBeNull();
});
it('uses the correct native score fields and padded twenty-byte team rows', () => {
  const p = frame(44, 0xfc, 0x66, true); p.setInt32(8, 1, true); p.setInt32(12, 25, true); p.setInt32(16, 11, true); p.setUint8(20, 1);
  new Uint8Array(p.buffer).set(new TextEncoder().encode('TestDK'), 24); p.setInt32(36, 7, true); p.setInt32(40, 1, true);
  expect(parseWarRanks(p)).toEqual({ kind: 'tm', open: true, blue: 25, red: 11, rows: [{ name: 'TestDK', kills: 7, team: 1 }] });
  p.setInt32(8, 11, true); expect(parseWarRanks(p)).toBeNull();
});
it('reads the separate sixteen-byte BsV ranking layout', () => {
  const p = frame(32, 0xfc, 0x63, true); p.setInt32(8, 1, true); p.setUint8(12, 0); new Uint8Array(p.buffer).set(new TextEncoder().encode('TestDK'), 16); p.setInt32(28, 9, true);
  expect(parseWarRanks(p)).toEqual({ kind: 'bsv', open: false, blue: 0, red: 0, rows: [{ name: 'TestDK', kills: 9, team: 0 }] });
});
it('rejects malformed and truncated frames without partially replacing a board', () => {
  for (let i = 0; i < 300; i++) { const p = new DataView(new ArrayBuffer(i)); expect(() => { expect(parseEventTimes(p)).toBeNull(); expect(parseWarTime(p)).toBeNull(); expect(parseWarRanks(p)).toBeNull(); }).not.toThrow(); }
});

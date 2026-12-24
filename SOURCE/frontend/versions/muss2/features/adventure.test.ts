import { expect, it } from 'vitest';
import { BaseClass } from '@/core/types';
import { eventEntry, nativeQuestFrame, nativeScore } from './adventure';

function frame(...bytes: number[]) {
  const padded = new Uint8Array(bytes.length + 5);
  padded.set(bytes, 2);
  return new DataView(padded.buffer, 2, bytes.length);
}

it('reads 32-bit rewards and the native five-kill snapshot with its unpadded result byte', () => {
  const reward = nativeQuestFrame(frame(193,12,163,0x80,5,201,16,99,1,2,3,0));
  expect(reward?.points).toBe(197121); expect(reward?.hero).toBe(5);
  expect(reward?.packet.byteLength).toBe(7);
  const kill = nativeQuestFrame(frame(193,48,164,1,5,88,77,66, ...Array(40).fill(0)));
  expect(kill?.packet.getUint8(3)).toBe(0);
  expect(kill?.packet.getUint8(4)).toBe(1);
  expect(kill?.packet.getUint8(5)).toBe(5);
});

it('bridges nine-byte quest steps and removes only a successfully cancelled quest', () => {
  const step = nativeQuestFrame(frame(193,9,246,11,90,1,7,0,2));
  expect(step?.packet.byteLength).toBe(11);
  expect(step?.packet.getUint16(4, true)).toBe(346);
  expect(nativeQuestFrame(frame(193,9,246,15,1,0,2,0,1))?.packet.byteLength).toBe(8);
  expect(nativeQuestFrame(frame(193,9,246,15,1,0,2,0,0))).toBeNull();
  expect(nativeQuestFrame(frame(193,8,246,10,66,1,2,0))).toBeNull();
  expect(nativeQuestFrame(frame(193,251,246,12,0,0,0,0,6,...Array(242).fill(0)))).toBeNull();
  expect(nativeQuestFrame(frame(193,12,163,0,5,200,1))).toBeNull();
});

it('keeps exact native class rows through level 400, including third class heroes', () => {
  for (const kind of ['bloodCastle','devilSquare'] as const) {
    for (let base = 0; base <= 6; base++) {
      const ranges = eventEntry.ranges(kind, base);
      expect(ranges[0]?.[0]).toBe([3,4,6].includes(base) ? 10 : 15);
      expect(ranges.at(-1)).toEqual([351,400]);
      for (let level = 15; level <= 400; level++) {
        if (ranges.filter(([a,b]) => a <= level && level <= b).length !== 1) throw Error('Incorrect entry table');
      }
    }
  }
  expect(eventEntry.ranges('bloodCastle',BaseClass.Knight)[0]).toEqual([15,80]);
  expect(eventEntry.ranges('bloodCastle',BaseClass.MagicGladiator)[0]).toEqual([10,60]);
});

it('selects a regular ticket before a universal pass, never uses equipment or store slots', () => {
  const items = Array(236).fill(null);
  for (const index of [4, 12, 204]) items[index] = {group:13,num:47,lvl:0};
  items[203] = {group:13,num:18,lvl:7};
  expect(eventEntry.slot('bloodCastle',6,items,204)).toBe(203);
  expect(eventEntry.slot('bloodCastle',6,items,76)).toBe(12);
  items[12] = null;
  expect(eventEntry.slot('bloodCastle',5,items,204)).toBe(-1);
  items[76] = {group:14,num:19,lvl:6};
  expect(eventEntry.slot('devilSquare',5,items,204)).toBe(88);
  items[76] = {group:13,num:46,lvl:0};
  expect(eventEntry.slot('devilSquare',5,items,204)).toBe(88);
});

it('disambiguates one Devil Square row from Blood or Chaos Castle results at the same size', () => {
  const p = frame(193,29,147,1,1,...Array(24).fill(0));
  expect(nativeScore(p)).toBe('MiniGameScoreTable');
  p.setUint8(4,254); expect(nativeScore(p)).toBe('BloodCastleScore');
  p.setUint8(4,255); expect(nativeScore(p)).toBe('BloodCastleScore');
  p.setUint8(4,2); expect(nativeScore(p)).toBeNull();
});

it('collects non-contiguous objectives and rewards without mutating native F6 packets',()=>{
  for (const sub of [12,27]) {
    const p=frame(193,251,246,sub,3,0,1,0,2,1,0,...Array(240).fill(0));
    p.setUint32(37,1,true);p.setUint16(41,221,true);p.setUint32(43,90000,true);
    p.setUint32(115,4,true);p.setUint8(140,128);
    p.setUint32(229,16,true);p.setUint32(235,200000,true);
    const answer=nativeQuestFrame(p)!.packet;
    expect(answer.getUint16(15,true)).toBe(221);
    expect(answer.getUint32(17,true)).toBe(90000);
    expect(answer.getUint32(37,true)).toBe(4);
    expect(answer.getUint8(62)).toBe(128);
    expect(answer.getUint32(147,true)).toBe(200000);
    expect(answer.getUint8(229)).toBe(0);
    expect(p.getUint8(229)).toBe(16);
    p.setUint8(9,2);
    expect(nativeQuestFrame(p)).toBeNull();
  }
});

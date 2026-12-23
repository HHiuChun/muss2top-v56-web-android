import { makeAutoObservable } from 'mobx';
import { isFrame, nativeText } from './wire';

export type Boss = { index: number; monster: number; map: number; life: number; maxLife: number; percent: number; live: boolean;
  generation: number; rank: number; damage: number; remainingMs: number; name: string; rows: { name: string; damage: number }[] };
export type CalendarChunk = { revision: number; index: number; total: number; name: string; rule: string; hours: string };
const finite = (n: number) => Number.isFinite(n) && n >= 0 && n < 1e18;

/** V56 boss_wire.h: packed 211-byte own-positive-damage board. */
export function parseBoss(p: DataView): Boss | null {
  if (!isFrame(p, 211, 0xf3, 0xe2) || p.getUint8(0) !== 0xc2 || p.getUint8(5)
      || p.getUint32(24, true) !== 0x314d5342 || p.getUint8(28) !== 1 || p.getUint16(38, true)) return null;
  const index = p.getUint16(6, true), monster = p.getUint16(8, true), life = p.getFloat32(12, true);
  const maxLife = p.getFloat32(16, true), percent = p.getFloat32(20, true), live = p.getUint8(30), count = p.getUint8(31);
  const generation = p.getUint32(32, true), rank = p.getUint16(36, true), damage = p.getFloat64(40, true);
  const remainingMs = p.getUint32(48, true), name = nativeText(p, 52, 64);
  if (index >= 9000 || monster >= 2048 || live > 1 || count > 5 || !generation || rank < 1 || rank > 1000
      || !finite(damage) || !damage || !finite(maxLife) || !maxLife || !Number.isFinite(life) || life > maxLife * 1.01
      || !Number.isFinite(percent) || percent > 101 || remainingMs > 10000 || !name
      || (live && (life <= 0 || percent < 0 || !count || !remainingMs))) return null;
  const rows: Boss['rows'] = [];
  for (let i = 0; i < count; i++) {
    const at = 116 + i * 19, rowName = nativeText(p, at, 11), rowDamage = p.getFloat64(at + 11, true);
    if (!rowName || !finite(rowDamage) || !rowDamage || (i && rowDamage > rows[i - 1].damage)) return null;
    rows.push({ name: rowName, damage: rowDamage });
  }
  return { index, monster, life, maxLife, percent, live: !!live, generation, rank, damage, remainingMs, name, rows, map: p.getUint8(29) };
}

/** V56 calendar_wire.h: legacy prefix remains inert, commit only a complete revision. */
export function parseCalendar(p: DataView): CalendarChunk | null {
  if (!isFrame(p, 708, 0xf3, 0xe2) || p.getUint8(0) !== 0xc2 || p.getUint8(5)
      || p.getUint32(24, true) !== 0x31545645 || p.getUint8(28) !== 1 || p.getUint8(31)) return null;
  const index = p.getUint8(29), total = p.getUint8(30), revision = p.getUint32(32, true);
  const name = nativeText(p, 36, 64), rule = nativeText(p, 100, 96), hours = nativeText(p, 196, 512);
  if (!revision || total < 1 || total > 64 || index >= total || !name || rule === null || hours === null) return null;
  return { revision, index, total, name, rule, hours };
}

export class NativeBoards {
  bosses = new Map<number, Boss & { at: number }>();
  calendar: CalendarChunk[] = [];
  private chunks = new Map<number, CalendarChunk>();
  private revision = 0;
  private total = 0;
  constructor(private readonly now: () => number = () => performance.now()) { makeAutoObservable(this, {}, { autoBind: true }); }
  clear() { this.bosses.clear(); this.calendar = []; this.chunks.clear(); this.revision = this.total = 0; }
  clearBosses() { this.bosses.clear(); }
  acceptBoss(p: Boss, map: number) {
    if (p.map !== map) return false;
    const old = this.bosses.get(p.index);
    if (old && (p.generation - old.generation | 0) < 0) return false;
    if (!p.live) { if (old?.generation === p.generation) this.bosses.delete(p.index); return true; }
    if (!old && this.bosses.size >= 128) {
      const oldest = [...this.bosses].sort((a, b) => a[1].at - b[1].at)[0];
      if (oldest) this.bosses.delete(oldest[0]);
    }
    this.bosses.set(p.index, { ...p, at: this.now() }); return true;
  }
  acceptCalendar(p: CalendarChunk) {
    if (this.revision && (p.revision - this.revision | 0) < 0) return false;
    if (p.revision !== this.revision || p.total !== this.total) {
      this.revision = p.revision; this.total = p.total; this.chunks.clear();
    }
    this.chunks.set(p.index, p);
    if (this.chunks.size === this.total) this.calendar = [...this.chunks.values()].sort((a, b) => a.index - b.index);
    return true;
  }
  tick(map: number, alive: boolean) {
    for (const [id, boss] of this.bosses) if (!alive || boss.map !== map || this.now() - boss.at >= Math.min(4000, boss.remainingMs)) this.bosses.delete(id);
  }
}

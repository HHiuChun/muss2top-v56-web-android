import { observable } from 'mobx';
import type { GameOptions } from '@/controllers/settings';
import topics from './pc_guide.json';

export const guideSections: ReadonlyArray<{ label: string; lines: string[] }> = topics;

// NewUIHotKey.cpp, the inventory blocks the four shortcuts after K.
const keys = {
  F1: 'guide', F8: 'rank', F9: 'reduce', F10: 'camera', F11: 'restore',
  End: 'hold', KeyH: 'events', KeyX: 'cash',
} as const;

export function desktopAction(code: string, assigned: boolean, inventory: boolean) {
  if (assigned || !Object.hasOwn(keys, code)) return null;
  if (inventory && ['KeyH','F8','F9','End'].includes(code)) return null;
  return keys[code as keyof typeof keys];
}

// ZzzInterface.cpp, AutoMouseAttack. Manual input and gameplay locks take priority.
export function heldCast(active: boolean, blocked: boolean, hasTarget: boolean, attackable: boolean) {
  if (!active || blocked) return 'stop';
  if (!hasTarget) return 'ground';
  return attackable ? 'monster' : 'idle';
}

export const lowEffects = {
  glow: 0, bloom: 0, itemEffects: 0, ambientParticles: false, advancedEffects: false,
  monsterEffects: false, otherSkillEffects: false, otherGearEffects: false, weatherEffects: false,
  skillVisualBudget: true, effectShedding: true,
} satisfies Partial<GameOptions>;

export function poolDisplay(ratio: number): number {
  return Number.isFinite(ratio) ? Math.max(0, Math.min(100, Math.floor(ratio * 100))) : 0;
}

export const pcDisplay = observable({
  percent: false, maskStats: false, maskNames: false, hideNotices: false, hideHints: false,
  playerPriority: false, pk: false,
});

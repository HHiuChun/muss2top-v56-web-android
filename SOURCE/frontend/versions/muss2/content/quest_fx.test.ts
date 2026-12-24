import { DEAD_HANDLE } from '@/controllers/fx/layer';
import { expect, it, vi } from 'vitest';
import { Vector3, type Scene } from '@/controllers/render/babylon/exports';
import type { Entity } from '@/ecs/world';
import { effects } from '@/controllers/fx';
import { MODEL, TEX } from '@/controllers/fx/recipes';
import { showQuestReward, spiralPoint, evolution } from './quest_fx';

it('uses paired flares on the same radius above and below the hero', () => {
  const p = new Vector3(1,2,3);
  const up = spiralPoint(new Vector3(), p, 50, -2, 4, false);
  const down = spiralPoint(new Vector3(), p, 50, -2, 4, true);
  expect(up.y).toBeCloseTo(4); expect(down.y).toBeCloseTo(2);
  expect(Math.hypot(up.x-1,up.z-3)).toBeCloseTo(.45);
  expect([up.x,up.z]).toEqual([down.x,down.z]);
});

it('renders 15 flares for points, 30 for combo, with a single ground circle and no stat mutation', () => {
  const hero = { transform: {pos:new Vector3(1,0,2),rot:{y:0}}, playerAnimation:{action:0} } as unknown as Entity;
  const spawn = vi.spyOn(effects,'spawn').mockReturnValue(DEAD_HANDLE);
  try {
    showQuestReward({} as Scene,hero,200);
    expect(spawn).toHaveBeenCalledTimes(16);
    expect(spawn.mock.calls.at(-1)?.[3]).toMatchObject({texture:TEX.magicGround2,seconds:.8});
    expect(hero.playerAnimation?.action).toBe(0);
    spawn.mockClear();
    showQuestReward({} as Scene,hero,203);
    expect(spawn).toHaveBeenCalledTimes(31);
    expect(hero.playerAnimation?.action).toBe(218);
  } finally { spawn.mockRestore(); }
});

it('schedules the three nested NASA and two arrow echoes on the original ticks', () => {
  expect(evolution.length).toBe(9);
  expect(evolution.filter(r=>r.model===MODEL.infinityArrow[3]).map(r=>r.start)).toEqual([0,20,40]);
  const rings=evolution.filter(r=>r.model==='Effect/changup_nasa.glb');
  expect(rings.map(r=>[r.start,r.duration])).toEqual([[0,100],[0,80],[30,80],[60,80]]);
  expect(rings[2].scaleAt?.(1)).toBeCloseTo(1.4);
  expect(rings[0].life?.(.5)).toBeCloseTo(.5);
  expect(rings[1].life?.(.5)).toBeCloseTo(.2);
});

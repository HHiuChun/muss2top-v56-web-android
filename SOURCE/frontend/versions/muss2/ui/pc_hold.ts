import { Ecs } from '@/ecs/current';
import type { World } from '@/ecs/world';
import { isAttackableEntity } from '@/ecs/systems/attackSystem';
import { isSliding } from '@/ecs/systems/positionSlideSystem';
import { AppState, UIState } from '@/controllers/interface/uiState';
import { MuWindows } from '@/controllers/interface/windowManager';
import { pickGround } from '@/controllers/terrain/terrainPick';
import { Commands } from '@/modules/chat/commands';
import { Bag } from '@/modules/inventory';
import { Social } from '@/modules/social/social';
import { MuHelper } from '@/modules/mu_helper';
import { heldCast } from './pc_controls';

function blocked(world: World) {
  const hero = world.playerEntity;
  return !hero || !!hero.dying || hero.attributeSystem.isAboveZero('inSafeZone') ||
    AppState.uiState !== UIState.World || Ecs.world !== world || document.hidden ||
    (!!MuWindows.topId && MuWindows.topId !== 'chat-window') || Social.chatInputOpen || world.pointerPressed || MuHelper.active ||
    !!Bag.pickedItem || !!Bag.pendingItemMove || isSliding(hero) ||
    !!document.activeElement?.matches('input,textarea,[contenteditable=true]');
}

// Use the regular skill system for input, targeting, cooldowns and server validation.
export function holdRight(world: World, stopped: () => void) {
  if (blocked(world) || world.rightPointerPressed || world.heldPointerUpdate) return null;
  const actor = world.playerEntity;
  const map = world.mapIndex;
  const canvas = world.scene.getEngine().getRenderingCanvas();
  if (!canvas) return null;
  const abort = new AbortController();
  const opts = { signal: abort.signal, capture: true };
  let request: World['castRequest'] = null;
  function release() {
    if (world.castRequest === request) world.castRequest = null;
    request = null;
    world.rightPointerPressed = false;
  }
  function stop() {
    if (abort.signal.aborted) return;
    abort.abort();
    if (world.heldPointerUpdate === update) {
      world.heldPointerUpdate = undefined;
      release();
    }
    stopped();
  }
  function update(x: number, y: number) {
    const target = world.currentPointerTarget;
    const aim = heldCast(actor === world.playerEntity && map === world.mapIndex, blocked(world),
      !!target, !!target && !target.summonedBy && !target.droppedItem && isAttackableEntity(world,target));
    if (aim === 'stop') return stop();
    if (aim === 'idle' || document.elementFromPoint(x,y) !== canvas) return release();
    const point = pickGround(world,x,y);
    if (!target && !point) return release();
    world.rightPointerPressed = true;
    if (request && request === world.castRequest && request.target === target &&
        request.point?.x === point?.x && request.point?.y === point?.z) return;
    request = { target, point: point ? { x: point.x, y: point.z } : null, pvp: false, forced: false };
    world.castRequest = request;
  }
  Commands.stopFollowing();
  window.addEventListener('blur', stop, opts);
  window.addEventListener('pointerdown', stop, opts);
  window.addEventListener('pointercancel', stop, opts);
  window.addEventListener('pagehide', stop, opts);
  document.addEventListener('visibilitychange', stop, opts);
  window.addEventListener('keydown', e => {
    if (e.code === 'Escape' || e.code === 'Enter' || e.code === 'Home') stop();
  }, opts);
  world.heldPointerUpdate = update;
  return stop;
}

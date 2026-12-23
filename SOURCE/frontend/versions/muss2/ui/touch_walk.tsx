import { useEffect, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { Ecs } from '@/ecs/current';
import { AppState, UIState } from '@/controllers/interface/uiState';
import { useIsMobile } from '@/controllers/interface/mobile';
import { nativeFeatures, nativeExtras, nativeShops } from '../features/net';
import { steering } from './steering';

const Stick = observer(function Stick() {
  const outer = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = outer.current, thumb = knob.current;
    if (!el || !thumb) return;
    let finger: number | null = null;
    let owner: typeof Ecs.world = null;
    const reset = () => {
      if (owner) owner.touchWalk = null;
      owner = null;
      const id = finger;
      finger = null;
      if (id !== null && el.hasPointerCapture(id)) el.releasePointerCapture(id);
      thumb.style.transform = '';
      el.classList.remove('held');
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== finger || !owner) return;
      if (owner !== Ecs.world || document.hidden || AppState.uiState !== UIState.World) { reset(); return; }
      const box = el.getBoundingClientRect();
      const v = steering(e.clientX - box.left - box.width / 2, e.clientY - box.top - box.height / 2, box.width / 2);
      thumb.style.transform = 'translate(' + v.x + 'px,' + v.y + 'px)';
      owner.touchWalk = v.forward || v.strafe ? v : null;
      e.preventDefault();
      e.stopPropagation();
    };
    const down = (e: PointerEvent) => {
      if (finger !== null || e.button !== 0 || !Ecs.world?.playerEntity) return;
      if (document.activeElement?.matches('input,textarea,[contenteditable=true]')) return;
      finger = e.pointerId;
      owner = Ecs.world;
      el.setPointerCapture(finger);
      el.classList.add('held');
      move(e);
    };
    const up = (e: PointerEvent) => { if (e.pointerId === finger) reset(); };
    el.addEventListener('pointerdown', down);
    el.addEventListener('pointermove', move);
    el.addEventListener('pointerup', up);
    el.addEventListener('pointercancel', up);
    el.addEventListener('lostpointercapture', up);
    window.addEventListener('blur', reset);
    window.addEventListener('resize', reset);
    document.addEventListener('visibilitychange', reset);
    return () => {
      reset();
      el.removeEventListener('pointerdown', down);
      el.removeEventListener('pointermove', move);
      el.removeEventListener('pointerup', up);
      el.removeEventListener('pointercancel', up);
      el.removeEventListener('lostpointercapture', up);
      window.removeEventListener('blur', reset);
      window.removeEventListener('resize', reset);
      document.removeEventListener('visibilitychange', reset);
    };
  }, []);
  return <div className="muss2-stick" role="group" aria-label="Cần di chuyển">
    <i /><i /><i /><i /><span ref={knob} />
    <div ref={outer} className="muss2-drag" />
  </div>;
});

export const TouchWalk = observer(() => {
  const touch = useIsMobile();
  if (!touch || AppState.uiState !== UIState.World || nativeFeatures.panel || nativeExtras.panel || nativeShops.interfaceOpen) return null;
  return <Stick />;
});


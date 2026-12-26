import { useEffect, useRef } from 'react';
import { observer } from 'mobx-react-lite';
import { Ecs } from '@/ecs/current';
import { AppState, UIState } from '@/controllers/interface/uiState';
import { nativeFeatures, nativeExtras, nativeShops } from '../features/net';
import { TouchFrame } from './touch_art';
import { QuickIcon } from './quick_icons';
import { stickFrame } from './touch_layout';

const directions=['lên','lên phải','phải','xuống phải','xuống','xuống trái','trái','lên trái'];

const Stick = observer(function Stick() {
  const outer = useRef<HTMLDivElement>(null);
  const knob = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const el = outer.current, thumb = knob.current;
    if (!el || !thumb) return;
    let finger: number | null = null;
    let owner: typeof Ecs.world = null;
    let heading=-1, pending=0, startFrame=-1;
    const active=()=>owner && owner===Ecs.world && !document.hidden && AppState.uiState===UIState.World;
    const reset = () => {
      cancelAnimationFrame(pending);
      pending=0;
      heading=-1;
      if (owner) owner.touchWalk = null;
      owner = null;
      const id = finger;
      finger = null;
      if (id !== null && el.hasPointerCapture(id)) el.releasePointerCapture(id);
      thumb.style.transform = '';
      el.classList.remove('held');
      delete el.dataset.heading;
    };
    const move = (e: PointerEvent) => {
      if (e.pointerId !== finger || !owner) return;
      if (!active() || !owner.playerEntity || owner.playerEntity.dying) { reset(); return; }
      const box=el.getBoundingClientRect();
      if(!box.width || !box.height){reset();return;}
      const v=stickFrame(e.clientX-box.left-box.width/2,e.clientY-box.top-box.height/2,
        box.width/2,thumb.offsetWidth/2+2,heading);
      thumb.style.transform='translate('+v.x+'px,'+v.y+'px)';
      if(heading!==v.index) {
        heading=v.index;
        el.dataset.heading=String(heading);
        owner.touchWalk=heading<0 ? null : {forward:v.forward,strafe:v.strafe};
      }
      e.preventDefault();
      e.stopPropagation();
    };
    const down = (e: PointerEvent) => {
      e.stopPropagation();
      if (finger !== null || e.button !== 0 || !Ecs.world?.playerEntity) return;
      if(pending) reset();
      if (document.activeElement?.matches('input,textarea,[contenteditable=true]')) return;
      finger = e.pointerId;
      owner = Ecs.world;
      startFrame=owner.scene.getFrameId();
      el.setPointerCapture(finger);
      el.classList.add('held');
      move(e);
    };
    const up = (e: PointerEvent) => {
      if(e.pointerId!==finger)return;
      // A quick tap can start and finish between two game frames. Allow just
      // that first frame to consume the direction. Never defer cancellation.
      if(e.type==='pointerup' && owner?.touchWalk && active() && owner.scene.getFrameId()===startFrame) {
        finger=null;
        pending=requestAnimationFrame(()=>{
          if(!active() || owner?.scene.getFrameId()!==startFrame) reset();
          else pending=requestAnimationFrame(reset);
        });
      } else reset();
    };
    const keyStep=(e:MouseEvent)=>{
      if(e.detail!==0 || finger!==null || !(e.target instanceof Element) || !Ecs.world?.playerEntity)return;
      const button=e.target.closest<HTMLButtonElement>('[data-way]');
      if(!button || Ecs.world.playerEntity.dying || document.hidden || AppState.uiState!==UIState.World)return;
      reset();
      const angle=Number(button.dataset.way)*Math.PI/4;
      owner=Ecs.world;
      owner.touchWalk={forward:Math.cos(angle),strafe:Math.sin(angle)};
      pending=requestAnimationFrame(()=>{pending=requestAnimationFrame(reset);});
    };
    el.addEventListener('click',keyStep);
    window.addEventListener('pagehide',reset);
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
      el.removeEventListener('click',keyStep);
      window.removeEventListener('pagehide',reset);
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
    <TouchFrame name="dial"/>
    <div ref={outer} className="muss2-drag">
      {directions.map((name,i)=><button key={name} type="button" data-way={i}
        aria-label={'Đi '+name} style={{transform:'rotate('+(45*i)+'deg) translateY(-151%)'}}>
        <QuickIcon name="heading"/>
      </button>)}
    </div>
    <span ref={knob}><TouchFrame name="boss"/></span>
  </div>;
});

export const TouchWalk = observer(() => {
  if (AppState.uiState !== UIState.World || nativeFeatures.panel || nativeExtras.panel || nativeShops.interfaceOpen) return null;
  return <Stick />;
});


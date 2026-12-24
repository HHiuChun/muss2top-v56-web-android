import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { observer } from 'mobx-react-lite';
import { Ecs } from '@/ecs/current';
import type { Entity, World } from '@/ecs/world';
import { isSliding } from '@/ecs/systems/positionSlideSystem';
import { autoGetItem, nearbyDrop } from '@/ecs/systems/itemPickupSystem';
import { AppState, UIState } from '@/controllers/interface/uiState';
import { MuWindows } from '@/controllers/interface/windowManager';
import { Hero } from '@/modules/hero';
import { Social } from '@/modules/social/social';
import { Bag } from '@/modules/inventory';
import { HeroSkills, skills } from '@/modules/skills';
import { isAreaSkill, isHotbarSkill, isSelfCastable, isTeleportSkill } from '@/modules/skills/skillCasting';
import { onCooldownTick } from '@/modules/skills/cooldowns';
import { MobileSkillSlots, MOBILE_SKILL_SLOTS } from '@/modules/options/mobileSkillSlots';
import { MuHelper } from '@/modules/mu_helper';
import { MuHelperState, toggleMuHelperWindow } from '@/modules/mu_helper/state';
import { skillDefinition } from '@versions/shared/skills/skillsDatabase';
import { SkillIcon } from '@versions/shared/ui/components/skill_icon';
import { MobileControls } from '@versions/shared/ui/hud/mobile_controls';
import { castSkill } from '@versions/shared/ui/hud/mobile_controls/skillPad';
import { nativeExtras, nativeFeatures, nativeShops } from '../features/net';
import { clearPracticeDrop, isPractice } from '../features/practice';
import { QuickIcon } from './quick_icons';
import { TouchWalk } from './touch_walk';
import { padTargets, padAttack, endPadAttack } from './combat_actions';

export const WebTouchMenu = observer(() => <MobileControls customSkills />);

const keys = {
  sword:'M4 21l6-6m-5-4 8 8m-5-6L17 3l5-1-1 5-10 9m-8 2 3 3',
  target:'M3 12a9 9 0 1 0 18 0 9 9 0 1 0-18 0M12 1v6m0 10v6M1 12h6m10 0h6m-12 0h2',
  hand:'M6 13V6a1.7 1.7 0 0 1 3.4 0v5-7.5a1.7 1.7 0 0 1 3.4 0V11 5a1.7 1.7 0 0 1 3.4 0v7-4a1.7 1.7 0 0 1 3.4 0v7q0 7-7 7c-4 0-5-1-7-4l-3-5q-1-3 2-2l3 3',
  stop:'M5 5h14v14H5z', play:'M6 3l14 9-14 9Z',
  plus:'M12 5v14M5 12h14',
  pad:'M5 6h14c3 0 5 14 2 14l-5-4H8l-5 4C0 20 2 6 5 6zM5 11h5m-2.5-2.5v5m7-1.5h1m2-2h1',
};
const Glyph = observer(({name}:{name:keyof typeof keys}) => <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" fill={name==='stop'||name==='play'?'currentColor':'none'}><path d={keys[name]}/></svg>);

/** A held pointer produces exactly one action. Neither cancellation nor a synthetic click can fire a second one. */
const Press = observer(({name,css,active,tap,hold,delay=550,children}:{
  name:string;css:string;active?:boolean;tap:()=>void;hold:()=>void;delay?:number;children:ReactNode;
}) => {
  const press=useRef<{id:number;x:number;y:number;timer:number;held:boolean}|null>(null);
  const action=useRef(hold);
  useEffect(()=>{action.current=hold;},[hold]);
  const cancel=()=>{
    if(press.current) window.clearTimeout(press.current.timer);
    press.current=null;
  };
  useEffect(()=>{
    window.addEventListener('blur',cancel);
    document.addEventListener('visibilitychange',cancel);
    return ()=>{cancel();window.removeEventListener('blur',cancel);document.removeEventListener('visibilitychange',cancel);};
  },[]);
  return <button type="button" className={css} title={name} aria-label={name} aria-pressed={active}
    onContextMenu={e=>e.preventDefault()} onClick={e=>{if(e.detail===0)tap();}}
    onPointerDown={e=>{
      if(e.button!==0 || press.current)return;
      e.stopPropagation();
      e.currentTarget.setPointerCapture(e.pointerId);
      const timer=window.setTimeout(()=>{
        const p=press.current;
        if(!p || document.hidden)return;
        p.held=true;
        action.current();
      },delay);
      press.current={id:e.pointerId,x:e.clientX,y:e.clientY,timer,held:false};
    }}
    onPointerMove={e=>{
      const p=press.current;
      if(p && p.id===e.pointerId && Math.hypot(e.clientX-p.x,e.clientY-p.y)>20)cancel();
    }}
    onLostPointerCapture={e=>{if(press.current?.id===e.pointerId)cancel();}}
    onPointerCancel={e=>{if(press.current?.id===e.pointerId)cancel();}}
    onPointerUp={e=>{
      const p=press.current;
      if(p?.id!==e.pointerId)return;
      cancel();
      if(!p.held)tap();
    }}>{children}</button>;
});

const skillName=(n:number)=>skillDefinition(n)?.name || 'Kỹ năng '+n;
const Slot = observer(({index,pick,fire}:{index:number;pick:()=>void;fire:(n:number)=>void})=>{
  const n=MobileSkillSlots.slots[index] ?? -1;
  const sweep=useRef<HTMLSpanElement>(null);
  useEffect(()=>{
    const tick=()=>{
      const el=sweep.current;
      if(el)el.style.height=(n<0 ? 0 : (skills.cooldown(n)?.fraction ?? 0)*100)+'%';
    };
    tick();
    return onCooldownTick(tick);
  },[n]);
  return <Press css={'pad-slot slot-'+index} active={n>=0 && n===HeroSkills.currentSkill}
    name={n<0?'Gán kỹ năng ô '+(index+1):skillName(n)+' · Giữ để đổi'} tap={()=>n<0?pick():fire(n)} hold={pick}>
    {n<0?<Glyph name="plus"/>:<SkillIcon number={n} disabled={!skills.requirementsMet(n)}/>}
    <span className="pad-delay" ref={sweep}/><b>{index+1}</b>
  </Press>;
});

const Assignment = observer(({slot,choose,close}:{slot:number;choose:(n:number)=>void;close:()=>void})=>{
  const learned=HeroSkills.skills.map(s=>s.number).filter(isHotbarSkill);
  const assigned=MobileSkillSlots.slots[slot];
  useEffect(()=>{
    const escape=(e:KeyboardEvent)=>{if(e.key==='Escape'){e.stopPropagation();close();}};
    window.addEventListener('keydown',escape,true);
    return ()=>window.removeEventListener('keydown',escape,true);
  },[close]);
  return <div className="pad-shade" onPointerDown={e=>{e.stopPropagation();if(e.target===e.currentTarget)close();}}>
    <section className="pad-assign" role="dialog" aria-label="Gán kỹ năng">
      <h3>Gán kỹ năng</h3>
      <div className="assign-tabs">{MobileSkillSlots.slots.map((id,i)=>
        <button key={i} onClick={()=>choose(i)} aria-pressed={i===slot}>Ô {i+1}{id>=0?' · '+skillName(id):''}</button>)}</div>
      {!learned.length && <p>Nhân vật chưa có kỹ năng để gán.</p>}
      <div className="assign-options">{learned.map(n=>
        <button key={n} data-learned={n} aria-pressed={assigned===n} onClick={()=>MobileSkillSlots.assign(slot,n)}>
          <SkillIcon number={n}/><span>{skillName(n)}</span></button>)}</div>
      <footer><button onClick={()=>MobileSkillSlots.assign(slot,-1)}>Bỏ gán</button><button onClick={close}>Xong</button></footer>
    </section>
  </div>;
});

function canAct(world:World) {
  const hero=world.playerEntity;
  return Ecs.world===world && AppState.uiState===UIState.World && !document.hidden && !!hero && !hero.dying &&
    !isSliding(hero) && !Bag.pickedItem && !Bag.pendingItemMove &&
    !document.activeElement?.matches('input,textarea,[contenteditable=true]');
}

const ActionPad = observer(({world}:{world:World})=>{
  const [slot,choose]=useState(-1);
  const [repeating,showRepeat]=useState(false);
  const owned=useRef<Entity|null>(null);
  const locked=useRef<Entity|null>(null);
  const [targetName,showTarget]=useState('');
  const [loot,setLoot]=useState('');
  const lastPickup=useRef<{item:Entity;at:number}|null>(null);
  const [notice,setNotice]=useState('');
  const expires=useRef(0);
  const learned=HeroSkills.skills;
  const name=Hero.name;
  const practice=isPractice();
  const active=MuHelper.active;
  useEffect(()=>{
    if(!name)return;
    MobileSkillSlots.use(practice?'muss2.practice':name);
    if(!learned.length)return;
    MobileSkillSlots.prune(learned.map(s=>s.number));
    if(practice && MobileSkillSlots.slots.every(n=>n<0)) {
      [4,9,10].forEach((n,i)=>{if(learned.some(s=>s.number===n))MobileSkillSlots.assign(i,n);});
    }
  },[name,learned,practice]);

  const notify=(text:string)=>{setNotice(text);expires.current=performance.now()+1900;};
  const stop=useCallback(()=>{
    if(owned.current) endPadAttack(world,owned.current);
    owned.current=null;
    showRepeat(false);
  },[world]);
  const lock=(target:Entity|null)=>{
    locked.current=target;
    showTarget(target?.objectNameInWorld || (target?'Quái vật':''));
  };
  useEffect(()=>{
    const reset=()=>{stop();lock(null);};
    const outside=(ev:PointerEvent)=>{
      if(!(ev.target instanceof Element && ev.target.closest('.battle-wheel')))reset();
    };
    const timer=window.setInterval(()=>{
      clearPracticeDrop();
      const hero=world.playerEntity;
      if(!hero || hero.dying || hero.attributeSystem.isAboveZero('inSafeZone') || world.touchWalk || active)reset();
      if(locked.current && !padTargets(world).includes(locked.current))reset();
      if(owned.current && world.attackTarget!==owned.current)stop();
      const item=hero && !hero.dying && nearbyDrop(world);
      setLoot(item && item!==world.pickupTarget && (item!==lastPickup.current?.item || performance.now()-lastPickup.current.at>900)
        ? item.objectNameInWorld || 'Vật phẩm' : '');
      if(performance.now()>expires.current)setNotice('');
    },140);
    window.addEventListener('blur',reset);
    window.addEventListener('pointerdown',outside,true);
    document.addEventListener('visibilitychange',reset);
    return ()=>{
      window.clearInterval(timer);
      window.removeEventListener('blur',reset);
      window.removeEventListener('pointerdown',outside,true);
      document.removeEventListener('visibilitychange',reset);
      reset();
    };
  },[world,active,stop]);

  const peaceful=()=>world.playerEntity?.attributeSystem.isAboveZero('inSafeZone');
  const nextTarget=()=>{
    if(!canAct(world))return;
    if(active)return notify('Tắt Auto trước khi chọn quái.');
    stop();
    const list=padTargets(world);
    const next=list[locked.current ? (list.indexOf(locked.current)+1)%list.length : 0];
    lock(next ?? null);
    if(!next)notify(peaceful()?'Đang ở vùng an toàn.':'Không có quái ở gần.');
  };
  const target=()=>{
    const list=padTargets(world);
    const preferred=locked.current ?? world.attackTarget;
    return (preferred && list.includes(preferred) ? preferred : list[0]) ?? null;
  };
  const attack=(repeat:boolean)=>{
    if(repeating){stop();notify('Đã dừng đánh liên tục.');return;}
    if(!canAct(world))return;
    if(active)return notify('Tắt Auto trước khi đánh tay.');
    const e=target();
    if(!e || !padAttack(world,e,repeat))return notify(peaceful()?'Đang ở vùng an toàn.':'Không có quái ở gần.');
    owned.current=e;
    lock(e);
    showRepeat(repeat);
    if(repeat)notify('Đánh liên tục · Bấm lại để dừng');
  };
  const cast=(n:number)=>{
    if(!canAct(world))return;
    if(active)return notify('Tắt Auto trước khi dùng kỹ năng.');
    if(!learned.some(s=>s.number===n))return notify('Chọn lại kỹ năng đã học.');
    const def=skillDefinition(n);
    if(!def)return;
    if(peaceful())return notify('Đang ở vùng an toàn.');
    if(!skills.canUse(n))return notify(skills.cooldown(n)?'Kỹ năng đang hồi.':'Chưa đủ điều kiện dùng kỹ năng.');
    const e=target();
    if(!e && !isSelfCastable(def) && !isAreaSkill(def) && !isTeleportSkill(n))return notify('Không có quái ở gần.');
    if(e)lock(e);
    if(!repeating)stop();
    world.talkTarget=world.pickupTarget=null;
    castSkill(n,e);
  };
  const pickup=()=>{
    if(!canAct(world))return;
    const item=nearbyDrop(world);
    if(!item || item===world.pickupTarget || (item===lastPickup.current?.item && performance.now()-lastPickup.current.at<900))return;
    if(!autoGetItem(world))return;
    world.talkTarget=null;
    lastPickup.current={item,at:performance.now()};
    setLoot('');
    if(practice)notify('Nhặt thử · Không cộng vào tài khoản');
  };
  return <>
    {slot<0 && <TouchWalk />}
    <nav className="battle-wheel" aria-label="Chiến đấu" onPointerDown={e=>e.stopPropagation()}>
      {targetName && <div className="pad-lock" title={targetName}>{targetName}</div>}
      <button className="pad-target" aria-label="Chọn quái gần nhất" title="Chọn quái · Bấm tiếp để đổi mục tiêu" onClick={nextTarget}><Glyph name="target"/></button>
      <Press name={repeating?'Dừng đánh liên tục':'Đánh quái · Giữ 1 giây để đánh liên tục'} css="pad-attack" active={repeating}
        tap={()=>attack(false)} hold={()=>attack(true)} delay={1000}>
        <Glyph name={repeating?'stop':'sword'}/><span>{repeating?'Dừng':'Đánh'}</span>
      </Press>
      {Array.from({length:MOBILE_SKILL_SLOTS},(_,i)=>
        <Slot key={i} index={i} pick={()=>{stop();choose(i);}} fire={cast}/>)}
    </nav>
    <div className="battle-auto" onPointerDown={e=>e.stopPropagation()}>
      <button title="Cài đặt Auto" aria-label="Cài đặt Auto" onClick={()=>toggleMuHelperWindow()}><QuickIcon name="settings"/></button>
      <button className="pad-auto" aria-label={active?'Dừng Auto':'Bật Auto'} aria-pressed={active}
        onClick={()=>{if(!active && peaceful())notify('Ra khỏi vùng an toàn để bật Auto.'); MuHelper.toggleMuHelper();}}>
        <Glyph name={active?'stop':'play'}/>{active?'Dừng':'Auto'}</button>
    </div>
    {loot && <button className="pad-loot" aria-label="Nhặt đồ" title={'Nhặt '+loot}
      onPointerDown={e=>e.stopPropagation()} onClick={pickup}><Glyph name="hand"/>Nhặt</button>}
    {notice && <div className="pad-notice" role="status">{notice}</div>}
    {slot>=0 && <Assignment slot={slot} choose={choose} close={()=>choose(-1)}/>}
  </>;
});

export const CombatPad = observer(()=>{
  const world=Ecs.world;
  const [visible,setVisible]=useState(()=>{
    try {return localStorage.getItem('muss2.controls')!=='0';} catch {return true;}
  });
  if(!world || AppState.uiState!==UIState.World || Social.chatInputOpen || nativeFeatures.panel || nativeExtras.panel ||
    nativeShops.interfaceOpen || MuHelperState.windowOpen || MuWindows.isOpen('move_command') ||
    MuWindows.isOpen('inventory') || MuWindows.isOpen('options') || MuWindows.isOpen('minimap'))return null;
  return <>
    <button className="pad-toggle" title={visible?'Ẩn điều khiển':'Hiện điều khiển'} aria-label={visible?'Ẩn điều khiển':'Hiện điều khiển'}
      aria-pressed={visible} onPointerDown={e=>e.stopPropagation()} onClick={()=>{
        try { localStorage.setItem('muss2.controls',visible?'0':'1'); } catch { /* session only */ }
        setVisible(!visible);
      }}><Glyph name="pad"/></button>
    {visible && <ActionPad world={world} key={Hero.name}/>}
  </>;
});

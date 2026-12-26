import { fitFrame, tileItems, windowSpace } from './touch_windows';

import { measureWindows, windowReview } from './touch_review';

const fixed = [
  '.cs-service','.lahap-box','.balgass-entry','.kanturu-window','.event-result','.kanturu-result',
  '.chat-room-window','.session-window','.mp-window',
  '.system-menu','.window-menu','.emote-menu','.chaos-menu','.economy-prompt',
  '.duel-prompt','.guild-dialog','.social-prompt','.master-dialog','.master-skills-stage',
  '.msg-window','.quest-prompt','.muss2-panel[data-kind=star]','.muss2-panel[data-kind=reset]',
].join(',');
const fluid = '.move-window,.options-window,.muss2-panel:not([data-kind=star],[data-kind=reset])';
const roots = [fixed,fluid,'.mu-item-window'].join(',');
const varPx=(node:HTMLElement,key:string,n:number)=>node.style.setProperty(key,n+'px');

/** Mobile presentation only. No changes to the saved desktop placement or gameplay scale. */
export function attachTouchWindows(hud:HTMLElement, preference:number) {
  const scope=hud.closest<HTMLElement>('.app') ?? hud;
  let tick=0;
  const vp=window.visualViewport;
  const frame=(node:HTMLElement,box:{x:number;y:number;scale:number})=>{
    delete node.dataset.phoneFlow;
    node.dataset.phoneFrame='true';
    varPx(node,'--wx',box.x);
    varPx(node,'--wy',box.y);
    node.style.setProperty('--ws',String(box.scale));
  };
  const labels=[
    '.mu-item-window .stat-detail','.mu-item-window .table-text',
    '.mu-item-window .window-title','.quest-window > .quest-line:not(.left)',
    '.trade-money','.trade-partner-name','.trade-partner-level','.trade-my-name',
    '.shop-browse-title','.shop-tax','.vault-money','.shop-repair-money',
    '.event-window .event-intro:not(:has(*))','.event-window .event-title:not(:has(*))',
    '.event-result-cell','.lahap-text','.lahap-list-line','.chaos-menu-line:not([style*="max-height"])',
    '.event-prompt-line','.economy-prompt-line','.kanturu-line','.kanturu-subject',
  ].join(',');
  const fitLabels=()=>{
    const texts=Array.from(scope.querySelectorAll<HTMLElement>(labels));
    texts.forEach(el=>el.style.removeProperty('--phone-fit'));
    const scales=texts.map(el=>el.clientWidth/Math.max(el.scrollWidth,1));
    texts.forEach((el,i)=>{
      if(scales[i]>0 && scales[i]<1)el.style.setProperty('--phone-fit',String(scales[i]));
    });
  };
  const refresh=()=>{
    tick=0;
    const style=getComputedStyle(hud);
    const edge=(side:string)=>parseFloat(style.getPropertyValue('--safe-'+side))||0;
    const room=windowSpace(hud.clientWidth,hud.clientHeight,
      {left:edge('l'),right:edge('r'),top:edge('t'),bottom:edge('b')},
      vp ? {x:vp.offsetLeft,y:vp.offsetTop,w:vp.width,h:vp.height}:undefined);
    const windows=Array.from(scope.querySelectorAll<HTMLElement>(roots)).filter(el=>el.offsetWidth>0);
    hud.toggleAttribute('data-phone-open',windows.length>0);
    if(!windows.length)return;
    for(const el of windows) {
      if(!el.hasAttribute('data-no-drag')) {
        el.dataset.noDrag='true';
        el.dataset.phoneNoDrag='true';
      }
      if(!el.matches(fluid))delete el.dataset.phoneFlow;
    }
    const items=windows.filter(e=>e.matches('.mu-item-window'));
    const slots=tileItems(room,items.length,preference);
    items.sort((a,b)=>(parseFloat(b.style.right)||0)-(parseFloat(a.style.right)||0));
    items.forEach((item,i)=>frame(item,slots[i]));
    for(const el of windows) {
      if(el.matches('.mu-item-window'))continue;
      if(el.matches('.event-result')) {
        // Measure after switching away from the stage width. Result tables can change
        // height when names, rewards or the phone orientation change.
        varPx(el,'--ww',Math.min(room.w,540));
        varPx(el,'--wh',room.h);
        el.dataset.phoneFrame='true';
        frame(el,fitFrame(room,el.offsetWidth,el.offsetHeight,1));
      } else if(el.matches(fluid)) {
        const large=el.matches('.options-window,[data-store=cash],[data-kind=calendar],[data-panel=menu]');
        const w=Math.min(room.w,large?700:510),h=Math.min(room.h,large?640:570);
        delete el.dataset.phoneFrame;
        el.style.removeProperty('--ws');
        el.dataset.phoneFlow='true';
        varPx(el,'--wx',room.x+(room.w-w)/2);
        varPx(el,'--wy',room.y+(room.h-h)/2);
        varPx(el,'--ww',w);
        varPx(el,'--wh',h);
        varPx(el,'--wf',Math.min(17,Math.max(13,14*preference)));
      } else {
        const desired=el.classList.contains('star-panel')?1.25:1.6;
        frame(el,fitFrame(room,el.offsetWidth,el.offsetHeight,Math.max(1,desired*preference)));
      }
    }
    fitLabels();
    measureWindows(windows,room);
    const field=document.activeElement;
    if(field instanceof HTMLElement&&field.matches('textarea,input,select')&&field.closest(roots)) {
      const r=field.getBoundingClientRect();
      if(r.bottom>room.y+room.h||r.top<room.y)field.scrollIntoView({block:'nearest',inline:'nearest'});
    }
  };
  const schedule=()=>{if(!tick)tick=requestAnimationFrame(refresh);};
  const changed=(n:Node)=>n instanceof HTMLElement && (n.matches(roots)||!!n.querySelector(roots));
  const observer=new MutationObserver(records=>{
    if(records.some(r=>(r.target instanceof Element &&
        r.target.closest('.event-result,.chaos-menu,.kanturu-window,.lahap-box,.balgass-entry,.event-window,.quest-window,.cs-service,.economy-prompt'))||
        (windowReview.enabled && r.target instanceof Element && r.target.closest(roots))||
        r.type==='attributes'||(r.target instanceof Element && r.target.matches(labels))||
        (r.type==='characterData' && r.target.parentElement?.matches(labels))||Array.from(r.addedNodes).some(changed)||Array.from(r.removedNodes).some(changed)))schedule();
  });
  observer.observe(scope,{childList:true,characterData:true,subtree:true,attributes:true,attributeFilter:['data-kind','data-panel','data-store','data-service']});
  window.addEventListener('resize',schedule);
  vp?.addEventListener('resize',schedule);
  vp?.addEventListener('scroll',schedule);
  refresh();
  return ()=>{
    observer.disconnect();
    window.removeEventListener('resize',schedule);
    vp?.removeEventListener('resize',schedule);
    vp?.removeEventListener('scroll',schedule);
    cancelAnimationFrame(tick);
    hud.removeAttribute('data-phone-open');
    scope.querySelectorAll<HTMLElement>(labels).forEach(el=>el.style.removeProperty('--phone-fit'));
    for(const node of Array.from(scope.querySelectorAll<HTMLElement>('[data-phone-frame],[data-phone-flow]'))) {
      if(node.dataset.phoneNoDrag) {
        delete node.dataset.noDrag;
        delete node.dataset.phoneNoDrag;
      }
      delete node.dataset.phoneFrame;
      delete node.dataset.phoneFlow;
      for(const k of ['--wx','--wy','--ws','--ww','--wh','--wf'])node.style.removeProperty(k);
    }
  };
}

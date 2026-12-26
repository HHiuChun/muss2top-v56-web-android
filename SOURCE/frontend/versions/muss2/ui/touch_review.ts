type Box = {x:number;y:number;w:number;h:number};

// NewUIInventoryCtrl.h (20px), NewUITrade.cpp:36,45, NewUINPCShop.cpp:51,
// NewUIStorageInventory.cpp. All dimensions are local to the 190 x 429 frame.
export const stock = {
  partner: {x:16,y:68,w:160,h:80},
  player: {x:16,y:274,w:160,h:80},
  stall: {x:16,y:90,w:160,h:80},
  mix: {x:15,y:110,w:160,h:80},
  npc: {x:15,y:50,w:160,h:300},
  vault: {x:15,y:36,w:160,h:300},
};
export function gridMatches(panel:Box, grid:Box, reference:Box) {
  const scale=panel.w/190;
  return Math.abs(panel.h-429*scale)<1 &&
    Math.abs(grid.x-panel.x-reference.x*scale)<1 && Math.abs(grid.y-panel.y-reference.y*scale)<1 &&
    Math.abs(grid.w-reference.w*scale)<1 && Math.abs(grid.h-reference.h*scale)<1;
}
export function outside(a:Box, room:Box) {
  return a.x<room.x-1 || a.y<room.y-1 || a.x+a.w>room.x+room.w+1 || a.y+a.h>room.y+room.h+1;
}
export function overlaps(a:Box,b:Box) {
  return Math.min(a.x+a.w,b.x+b.w)-Math.max(a.x,b.x)>1 &&
    Math.min(a.y+a.h,b.y+b.h)-Math.max(a.y,b.y)>1;
}

const whenOpen = new Map<string,string>();
export const windowReview = {
  enabled:false,
  toggle() {
    this.enabled=!this.enabled;
    if(this.enabled)whenOpen.clear();
  },
  summary(){return Array.from(whenOpen,([name,status])=>name+' · '+status);},
};
const kinds = [
  ['.quest-window','Nhiệm vụ'], ['.npc-shop','Cửa hàng NPC'], ['.vault','Kho đồ'],
  ['.trade','Giao dịch'], ['.personal-shop','Cửa hàng cá nhân'], ['.economy-prompt','Xác nhận'],
  ['.event-window','Sự kiện'], ['.event-prompt','Vào sự kiện'], ['.event-result','Kết quả'],
  ['.lahap-box','Lahap'], ['.balgass-entry','Balgass'], ['.kanturu-window','Kanturu'], ['.chaos-menu','Hội thoại'], ['.chaos-machine','Kết hợp'],
  ['.cs-service','Công Thành'], ['[data-panel=events]','Sự kiện tùy chỉnh'],
  ['[data-kind=calendar]','Lịch sự kiện'], ['[data-panel=npc]','NPC'],
];
function bounds(node:Element):Box {
  const {x,y,width:w,height:h}=node.getBoundingClientRect();
  return {x,y,w,h};
}

// Opt-in. Only fixed labels and measurements live in memory, never game text or input values.
export function measureWindows(windows:HTMLElement[],room:Box) {
  if(!windowReview.enabled)return;
  for(const el of windows){
    const kind=kinds.find(([selector])=>el.matches(selector));
    if(!kind)continue;
    const box=bounds(el);
    const issues:string[]=[];
    if(outside(box,room))issues.push('mép');
    const grids=el.querySelectorAll('.mu-item-grid,.shop-items');
    const refs=el.matches('.trade')?[stock.partner,stock.player]:
      el.matches('.personal-shop')?[stock.stall]:el.matches('.chaos-machine')?[stock.mix]:
      el.matches('.npc-shop')?[stock.npc]:el.matches('.vault')?[stock.vault]:[];
    if(refs.some((ref,i)=>!grids[i] || !gridMatches(box,bounds(grids[i]),ref)))issues.push('lưới');
    const buttons=Array.from(el.querySelectorAll<HTMLElement>(
      '.quest-answer,.event-button,.window-button,.head-close,.cs-close,.cs-x,button'
    )).filter(b=>b.offsetWidth && getComputedStyle(b).visibility!=='hidden');
    const controls=buttons.map(bounds);
    if(controls.some((a,i)=>controls.some((b,j)=>i<j && !buttons[i].contains(buttons[j]) &&
      !buttons[j].contains(buttons[i]) && overlaps(a,b))))issues.push('nút');
    const labels=Array.from(el.querySelectorAll<HTMLElement>(
      '.quest-copy,.quest-answer,.cs-body,.event-title,.trade-money,.native-content,.shop-info,.event-prompt-line'
    ));
    if(labels.some(n=>n.scrollWidth>n.clientWidth+1))issues.push('chữ');
    const key=kind[1]+' '+Math.round(box.w)+'×'+Math.round(box.h);
    if(whenOpen.size>=32&&!whenOpen.has(key))whenOpen.delete(Array.from(whenOpen.keys())[0]);
    whenOpen.set(key,issues.length?'Kiểm tra '+issues.join(', '):'Đã đo');
  }
}

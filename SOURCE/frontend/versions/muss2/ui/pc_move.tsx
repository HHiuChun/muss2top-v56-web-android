import { useRef, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { MoveCommandWindow, type MovePanelProps } from '@versions/shared/ui/windows/move_command_window';
import { useUiViewport } from '@/controllers/interface/components/ui_stage';
import { MuSpriteFrame } from '@/controllers/interface/components/mu_sprite';
import { MuWindows } from '@/controllers/interface/windowManager';
import { uiClick } from '@/controllers/sound/sfx';
import { t } from '@/i18n';
import { pcMoveLayout } from './layout';
import './pc_move.less';

// NewUIMoveCommandWindow.cpp:109-151, 474-543. Keep text at device pixels.
const PcMovePanel = observer(({rows,choose,close,retry,failed,rootRef,zIndex,raise}:MovePanelProps) => {
  const viewport = useUiViewport();
  const {sx,sy,width,height,cols,lines,row,text} = pcMoveLayout(
    viewport.width,viewport.height,MuWindows.preferenceScale);
  const [offset,setOffset] = useState(0);
  const last = Math.max(0,rows.length-lines);
  const first = Math.min(offset,last);
  const clamp = (n:number) => Math.max(0,Math.min(last,n));
  const drag = useRef<{id:number; y:number; start:number} | null>(null);
  const travel = (row*lines-30)*sy;
  const scrollX = (width-14)*sx;
  const column = (i:number) => ({left:(cols[i]-2)*sx});
  const bar = (file:string, y:number, h:number, thumb=false) => (
    <MuSpriteFrame file={file} className="move-scrollbar" width={(thumb?15:7)*sx} height={h*sy}
      style={{left:thumb?0:scrollX,top:thumb?0:y*sy,backgroundSize:'100% 100%'}}/>
  );
  return <div ref={rootRef} onPointerDown={raise} className="move-window v56-move" role="dialog" aria-label={t('moveList.title')} tabIndex={-1}
    style={{zIndex,left:sx,top:sy,width:width*sx,height:height*sy,fontSize:text}}
    onWheel={event=>{
      if (event.deltaY) setOffset(n=>clamp(n+Math.sign(event.deltaY)));
      event.stopPropagation();
    }}>
    <strong style={{top:4*sy,fontSize:Math.min(text+1,17*sy)}}>{t('warp.title')}</strong>
    <div className="v56-heading" style={{left:2*sx,top:24*sy,height:13*sy,fontSize:Math.min(text,8.6*sx,12*sy)}}>
      <span style={column(0)}>{t('warp.map')}</span>
      <span style={column(1)}>{t('warp.minLevel')}</span>
      <span style={column(2)}>{t('warp.cost')}</span>
    </div>
    {!rows.length && <div role="status" className="v56-load" style={{top:40*sy}}>
      {failed ? <button type="button" onClick={retry}>Không tải được danh sách. Thử lại</button> : 'Đang tải bản đồ…'}
    </div>}
    {rows.slice(first,first+lines).map(({entry,canMove,zenOk,levelOk,reqLevel},i) =>
      <button key={entry.index} type="button" className={'move-row'+(canMove?' can-move':'')}
        data-index={entry.index} disabled={!canMove}
        style={{top:(38+i*row)*sy,left:2*sx,width:(width-22)*sx,height:row*sy}}
        onClick={uiClick(()=>choose(entry))}>
        <span style={column(0)}>{entry.name}</span>
        <span style={column(1)} className={levelOk?'':'short'}>{reqLevel}</span>
        <span style={column(2)} className={zenOk?'':'short'}>{entry.zen}</span>
      </button>
    )}
    {bar('newui_scrollbar_up.OZT',35,3)}
    {bar('newui_scrollbar_m.OZT',38,lines*row-6)}
    {bar('newui_scrollbar_down.OZT',35+lines*row-3,3)}
    <div className="move-scroll-thumb"
      style={{left:scrollX-4*sx,top:35*sy+(last?first*travel/last:0),width:15*sx,height:30*sy}}
      onPointerDown={event=>{
        if(!last || event.button!==0) return;
        drag.current={id:event.pointerId,y:event.clientY,start:first};
        event.currentTarget.setPointerCapture(event.pointerId);
      }}
      onPointerMove={event=>{
        const d=drag.current;
        if(d && d.id===event.pointerId) setOffset(clamp(d.start+Math.round((event.clientY-d.y)*last/travel)));
      }}
      onLostPointerCapture={()=>{drag.current=null;}}>
      {bar(last?'newui_scroll_on.OZT':'newui_scroll_off.OZT',0,30,true)}
    </div>
    <button type="button" className="move-close"
      style={{left:2*sx,top:(height-row-6)*sy,width:(width-5)*sx,height:(row+3)*sy}}
      onClick={uiClick(close)}>{t('common.close')}</button>
  </div>;
});

export const PcMoveWindow = observer(() => <MoveCommandWindow panel={PcMovePanel}/>);

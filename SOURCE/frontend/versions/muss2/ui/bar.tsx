import { useEffect, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { MuSpriteFrame } from '@/controllers/interface/components/mu_sprite';
import { MuNumber } from '@/controllers/interface/components/mu_number';
import { MuWindows } from '@/controllers/interface/windowManager';
import { uiClick } from '@/controllers/sound/sfx';
import { setPlayerTargeting } from '@/ecs/systems/attackSystem';
import { Ecs } from '@/ecs/current';
import { Hero } from '@/modules/hero';
import { MuHelper } from '@/modules/mu_helper';
import { MuHelperState, toggleMuHelperWindow } from '@/modules/mu_helper/state';
import { BuffBar } from '@versions/shared/ui/hud/buff_bar';
import { useUiViewport } from '@/controllers/interface/components/ui_stage';
import { pcStage } from './layout';
import { BottomBar } from '@versions/shared/ui/hud/bottom_bar';
import { nativeFeatures as f, nativeExtras as x } from '../features/net';
import { openExtra } from './extras';
import './bar.less';

import { runInAction } from 'mobx';
import { pcDisplay, poolDisplay } from './pc_controls';
import { useIsMobile } from '@/controllers/interface/mobile';
const root = 'partCharge1/Look-';
const image = (file: string) => root + file + '.OZJ';

// Season 2, NewUIMainFrameWindow.cpp:486-497,624-694,711-818.
// The supplied JPEGs have different pixel densities. Each strip maps to its logical width.
const Pool = observer(({ file,left,top,width,height,ratio,value,name }: {
  file:string; left:number; top:number; width:number; height:number; ratio:number; value:number; name:string;
}) => {
  const percent = !useIsMobile() && pcDisplay.percent && (name === 'HP' || name === 'SD');
  if (percent) value = poolDisplay(ratio);
  const digitScale = Math.min(.9,.3+(width+8)/(9.6*Math.max(1,String(Math.trunc(value)).length)));
  return <div className="pc-pool" title={name+' '+value+(percent?'%':'')} style={{left,top,width,height}}>
    <MuSpriteFrame file={image(file)} width={width} height={height}
      style={{backgroundSize:'100% 100%',clipPath:'inset('+((1-Math.min(1,Math.max(0,ratio)))*100)+'% 0 0)'}} />
    <MuNumber value={value} x={width===53?25:10} y={height===48?30:28} scale={digitScale}/>
  </div>;
});

const Frame = observer(() => {
  const exp = Math.max(0,Math.min(1,Hero.expPercent));
  const tenths = exp*10;
  return <>
    {(['2/newui_menu01','1/newui_menu02','1/newui_menu03']).map((s,i)=>
      <MuSpriteFrame key={s} file={image(s)} className="frame-piece" width={i===1?128:256} height={48}
        style={{left:[0,256,384][i],top:0,backgroundSize:'100% 100%',imageRendering:'auto'}}/>)}
    <Pool name="HP" file="1/newui_menu_red" left={97} top={0} width={53} height={48} ratio={Hero.hpPercent} value={Hero.currentHP}/>
    <Pool name="MP" file="1/newui_menu_blue" left={489} top={0} width={53} height={48} ratio={Hero.mpPercent} value={Hero.currentMP}/>
    <Pool name="SD" file="2/newui_menu_SD" left={73} top={8} width={15} height={36} ratio={Hero.sdPercent} value={Hero.currentSD}/>
    <Pool name="AG" file="1/newui_menu_AG" left={551} top={8} width={15} height={36} ratio={Hero.agPercent} value={Hero.currentAG}/>
    <div title={'EXP '+(exp*100).toFixed(2)+'%'} style={{position:'absolute',left:221,top:8,width:198,height:6}}>
      <MuSpriteFrame file={image('2/newui_exbar')}
        width={Math.round(198*(tenths-Math.floor(tenths)))} height={4} style={{backgroundSize:'100% 100%'}}/>
      <MuNumber value={Math.floor(tenths)} x={204} y={-3} scale={.9}/>
    </div>
  </>;
});

const Stone = observer(({ name, left, top, kind, active, disabled, action }: {
  name:string; left:number; top:number; kind:'pk'|'hp'|'setup'|'run'|'reset'; active:boolean; disabled?:boolean; action:()=>void;
}) => {
  const [down,press]=useState(false);
  const wide=kind==='reset';
  const width=wide?56:28;
  // noria_hud_hd.c:224-237,260-265. Both states use the actual 1024px V56 sheet.
  const sx = kind==='pk' ? active?272:0 : kind==='hp' ? active?408:136 : wide ? down||active?672:408
    : (down?544:0)+(kind==='setup'?0:active?272:136);
  const sy = kind==='pk'||kind==='hp' ? down?712:576 : down&&!wide?712:848;
  const scaleX=width/(wide?256:128),scaleY=24/124;
  return <button type="button" className={'pc-tool pc-'+kind} aria-label={name} title={name} aria-pressed={active}
    disabled={disabled} onPointerDown={()=>press(true)} onPointerUp={()=>press(false)}
    onPointerLeave={()=>press(false)} onPointerCancel={()=>press(false)} onClick={uiClick(action)}
    style={{left,top,width,height:24,backgroundImage:'url(/muss2/hud.png)',backgroundSize:1024*scaleX+'px '+1024*scaleY+'px',
      backgroundPosition:-sx*scaleX+'px '+(-sy*scaleY)+'px'}}/>;
});

const Tools = observer(() => {
  const world=Ecs.world;
  const [armed,setArmed]=useState<typeof world>(null);
  const mobile = useIsMobile();
  const pk=!!world && (mobile ? armed===world : pcDisplay.pk);
  useEffect(()=>{
    if (!world) return;
    setPlayerTargeting(world,pk);
    return ()=>setPlayerTargeting(world,false);
  },[world,pk]);
  const shortcuts = [
    {label:'Tổ đội',file:'menu_party',x:348,active:x.panel==='party',click:()=>openExtra(x.panel==='party'?null:'party')},
    {label:'Nhân vật',file:'menu_character',x:379,active:MuWindows.isOpen('character_info'),click:()=>MuWindows.setOpen('character_info',!MuWindows.isOpen('character_info'))},
    {label:'Hành trang',file:'menu_inventory',x:410,active:MuWindows.isOpen('inventory'),click:()=>MuWindows.setOpen('inventory',!MuWindows.isOpen('inventory'))},
  ];
  return <>
    <Stone kind="pk" name="PK" left={5} top={3} active={pk} action={()=>{ if(mobile) setArmed(pk?null:world); else runInAction(()=>{pcDisplay.pk=!pk;}); }}/>
    <Stone kind="hp" name="Tự dùng HP" left={33} top={3} active={!!x.autoHP} disabled={!x.online||x.autoHP===null} action={()=>x.toggleAutoHP()}/>
    <button type="button" className="pc-tool pc-benefits" title="Phúc lợi" aria-label="Phúc lợi" aria-pressed={x.panel==='benefits'}
      onClick={uiClick(()=>openExtra(x.panel==='benefits'?null:'benefits'))}>
      <MuSpriteFrame file={image('2/newui_menu_phucloi')} width={56} height={24}
        style={{backgroundSize:'56px 96px',backgroundPosition:x.panel==='benefits'?'0 -24px':'0 0'}}/>
    </button>
    {shortcuts.map(r=><button key={r.file} type="button" className="pc-tool pc-center" style={{left:r.x}}
      title={r.label} aria-label={r.label} aria-pressed={r.active} onClick={uiClick(r.click)}>
      {r.active && <MuSpriteFrame file={image('2/'+r.file)} width={24} height={24} style={{backgroundSize:'100% 100%'}}/>}
    </button>)}
    <Stone kind="setup" name="Cài đặt MU Helper" left={579} top={3} active={MuHelperState.windowOpen} action={()=>toggleMuHelperWindow()}/>
    <Stone kind="run" name={MuHelper.active?'Dừng MU Helper':'Bật MU Helper'} left={607} top={3}
      active={MuHelper.active} action={()=>MuHelper.toggleMuHelper()}/>
    <Stone kind="reset" name="Reset" left={579} top={27} active={!!f.resetActive}
      action={()=>{x.open(null);f.open(f.panel==='reset'?null:'reset');}}/>
  </>;
});

export const PcBuffBar = observer(() => {
  const {width,height}=useUiViewport();
  return <BuffBar frame={pcStage(width,height,MuWindows.preferenceScale)} />;
});

export const PcBar = observer(() => <BottomBar frame={<><Frame/><Tools/></>}/>);

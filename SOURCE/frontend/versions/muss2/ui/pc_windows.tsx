import { observer } from 'mobx-react-lite';
import { useUiViewport } from '@/controllers/interface/components/ui_stage';
import { Frame } from '../../shared/ui/hud/minimap/shared';
import { MuTableFrame } from '@/controllers/interface/components/mu_window';
import { MuSpriteFrame, useMuSprite } from '@/controllers/interface/components/mu_sprite';
import { pcPane,pcWindows } from './layout';

export function usePcPane(kind:keyof typeof pcWindows) {
  const {width,height}=useUiViewport();
  // The manager applies the final fit once, after the common viewport factor.
  return {...pcPane(kind,width,height),designScale:Math.max(1.6,Math.min(width/640,height/480))};
}
export const centeredPane = (width:number,height:number)=>({
  top:'50%',left:'50%',right:'auto',bottom:'auto',marginLeft:-width/2,marginTop:-height/2,transformOrigin:'center'
});

// BimNewUIVIP and BimNewUIRanking use the two minimap sprites and an 80 unit rail.
export const PcTrim = observer(({width,height,rail=80}:{width:number;height:number;rail?:number})=>
  <div aria-hidden="true" className="pc-trim">
    <Frame width={width} height={height}/>
    {!!rail && <div style={{position:'absolute',inset:'0 auto 0 0',width:rail}}><Frame width={rail} height={height}/></div>}
  </div>);

export const ServiceFrame = observer(()=>{
  const back = useMuSprite('newui_msgbox_back.OZJ');
  return <div aria-hidden="true" className="service-frame" style={{backgroundImage:back?'url('+back.url+')':undefined}}>
    <MuTableFrame left={0} top={0} width={560} height={474}/>
    <MuTableFrame left={9} top={38} width={542} height={427}/>
  </div>;
});

export const InventoryFrame=observer(()=>{
  const back=useMuSprite('newui_msgbox_back.OZJ');
  return <div aria-hidden="true" className="service-frame" style={{backgroundImage:back?'url('+back.url+')':undefined}}>
    <MuSpriteFrame file="newui_item_back04.OZT" width={190} height={64} style={{position:'absolute',left:0,top:0}}/>
    <MuSpriteFrame file="newui_item_back02-L.OZT" width={21} height={320} style={{position:'absolute',left:0,top:64}}/>
    <MuSpriteFrame file="newui_item_back02-R.OZT" width={21} height={320} style={{position:'absolute',right:0,top:64}}/>
    <MuSpriteFrame file="newui_item_back03.OZT" width={190} height={45} style={{position:'absolute',left:0,bottom:0}}/>
  </div>;
});

export const PcServiceFrame=observer(({kind}:{kind:keyof typeof pcWindows})=>{
  const [width,height,rail]=pcWindows[kind];
  const art=useMuSprite(kind==='bank'||kind==='guild'?'partCharge1/TableBack.OZT':
    kind==='benefits'||kind==='weekly'?'partCharge1/Look-2/bg-420.OZT':undefined);
  if (height===429) return <InventoryFrame/>;
  return <>
    {art && <div className="service-frame" aria-hidden="true" style={{backgroundImage:'url('+art.url+')'}}/>}
    {kind!=='bank' && kind!=='guild' && <PcTrim width={width} height={height} rail={rail}/>}
  </>;
});

export const PcTabList=observer(({names,value,onSelect}:{names:readonly string[];value:number;onSelect:(n:number)=>void})=>
  <div className="pc-tab-list">
    {names.map((n,i)=><button key={i} aria-pressed={value===i} onClick={()=>onSelect(i)}>{n}</button>)}
  </div>);

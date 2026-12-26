import { useLayoutEffect, useRef, type CSSProperties } from 'react';
import { observer } from 'mobx-react-lite';
import { MuWindows } from '@/controllers/interface/windowManager';
import { glyphBox, inkBand, rasterSize, sampleCell } from './portrait_raster';

type Cell = { x:number; y:number; sw:number; sh:number };
type Label = { text:string; row:number; width:number; height:number };
const canvasStyle:CSSProperties = {position:'absolute',inset:0,width:'100%',height:'100%',pointerEvents:'none'};
let atlas:ImageData | undefined;
function readAtlas(image:HTMLImageElement) {
  if (atlas) return atlas;
  if (image.naturalWidth!==1024 || image.naturalHeight!==1024) return;
  const buffer=document.createElement('canvas');
  buffer.width=buffer.height=1024;
  const ctx=buffer.getContext('2d');
  if (!ctx) return;
  ctx.drawImage(image,0,0);
  atlas=ctx.getImageData(0,0,1024,1024);
  return atlas;
}

function paint(canvas:HTMLCanvasElement, pixels:ImageData, {x,y,sw,sh}:Cell, shadow=false) {
  const rect=canvas.getBoundingClientRect(), ratio=window.devicePixelRatio || 1;
  const ctx=canvas.getContext('2d');
  if(!ctx || !rect.width || !rect.height) return false;
  canvas.width=rasterSize(rect.width,ratio);
  canvas.height=rasterSize(rect.height,ratio);
  const image=ctx.createImageData(canvas.width,canvas.height);
  sampleCell(pixels,image,x,y,sw,sh);
  if (!shadow) ctx.putImageData(image,0,0);
  else {
    const mask=document.createElement('canvas');
    mask.width=canvas.width;
    mask.height=canvas.height;
    const ink=mask.getContext('2d');
    if(!ink) return false;
    ink.putImageData(image,0,0);
    ctx.globalAlpha=.9;
    ctx.drawImage(mask,canvas.width/sw,1.5*canvas.height/sh);
    ctx.globalCompositeOperation='source-in';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.globalAlpha=1;
    ctx.globalCompositeOperation='source-over';
    ctx.drawImage(mask,0,0);
  }
  return true;
}

// The parent updates the transform in a layout effect. Read the final size on
// the next frame, including zoom/DPR changes which don't resize the CSS box.
function watchSize(draw:()=>void) {
  let frame=requestAnimationFrame(draw);
  const resize=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(draw);};
  window.addEventListener('resize',resize);
  return ()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize);};
}

export const PortraitPaint=observer(function PortraitPaint({x,y,sw,sh}:Cell) {
  const ref=useRef<HTMLCanvasElement>(null);
  const scale=MuWindows.hudScale;
  useLayoutEffect(()=>{
    const canvas=ref.current, image=canvas?.previousElementSibling;
    if(!canvas || !(image instanceof HTMLImageElement)) return;
    const draw=()=>{
      const source=readAtlas(image);
      if(source && paint(canvas,source,{x,y,sw,sh})) image.style.opacity='0';
    };
    image.addEventListener('load',draw);
    const stop=watchSize(draw);
    return ()=>{stop();image.removeEventListener('load',draw);image.style.opacity='';};
  },[scale,x,y,sw,sh]);
  return <canvas aria-hidden="true" ref={ref} style={canvasStyle}/>;
});

// Build a two-times mask. Round each advance on that grid, then fit only
// overlong labels. All six native fields keep their original hit rectangles.
function labelMask({text,row,width,height}:Label) {
  const buffer=document.createElement('canvas');
  buffer.width=width;
  buffer.height=height;
  const ctx=buffer.getContext('2d');
  if(!ctx) return;
  // The shared face named Segoe UI maps regular weight to its bold file.
  // V56 UI resolves the installed regular font just like the native HUD.
  ctx.font='400 '+(row===0?34:28)+'px "V56 UI",system-ui,sans-serif';
  ctx.fontKerning='none';
  const metrics=ctx.measureText(text);
  const ascent=metrics.fontBoundingBoxAscent, descent=metrics.fontBoundingBoxDescent;
  const baseline=Number.isFinite(ascent) ? Math.floor((height-ascent-descent)/2)+ascent : Math.round(height*.7);
  const glyphs=Array.from(text);
  const advances=glyphs.map(char=>Math.round(ctx.measureText(char).width));
  const measured=Math.max(1,advances.reduce((sum,a)=>sum+a,0));
  const box=glyphBox(measured,width);
  ctx.translate(box.left,0);
  ctx.scale(box.width/measured,1);
  let cursor=0;
  for(const [i,char] of glyphs.entries()){
    ctx.fillText(char,cursor,baseline);
    cursor+=advances[i];
  }
  const mask=ctx.getImageData(0,0,width,height);
  const pixels=mask.data;
  for(let y=0;y<height;y++){
    const rgb=parseInt(inkBand(row+y).slice(1),16);
    for(let i=y*width*4;i<(y+1)*width*4;i+=4){
      pixels[i]=rgb>>>16;
      pixels[i+1]=(rgb>>>8)&255;
      pixels[i+2]=rgb&255;
      pixels[i+3]=Math.round(pixels[i+3]*64/255)*255/64;
    }
  }
  return mask;
}

export const PortraitInk=observer(function PortraitInk({text,row,width,height}:Label) {
  const ref=useRef<HTMLCanvasElement>(null);
  const scale=MuWindows.hudScale;
  useLayoutEffect(()=>{
    const canvas=ref.current;
    const fallback=canvas?.previousElementSibling;
    if(!canvas || !(fallback instanceof HTMLElement)) return;
    const pixels=labelMask({text,row,width,height});
    if(!pixels) return;
    const stop=watchSize(()=>{
      if(paint(canvas,pixels,{x:0,y:0,sw:width,sh:height},true)) fallback.style.opacity='0';
    });
    return ()=>{stop();fallback.style.opacity='';};
  },[scale,text,row,width,height]);
  return <><b style={{font:'inherit'}}>{text}</b>
    <canvas aria-hidden="true" ref={ref} style={canvasStyle}/></>;
});

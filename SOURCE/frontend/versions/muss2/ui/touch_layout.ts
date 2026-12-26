import { steering } from './steering';

export function mobileDock(width:number,height:number,scale:number,belt=48) {
  // Reserve space for the actual belt and insets before fitting either thumb.
  const free=height-belt;
  const portrait=height>=width;
  const room=portrait ? Math.min(width/480,(free-198)/319) : (width-16)/600;
  const chrome=Math.max(.64,Math.min(scale,1.25,room,height/470,(free-170)/157));
  const belowTools=(free-24-157*chrome)/157;
  const belowList=(free-21-183*chrome)/134;
  const pad=Math.max(.8,Math.min(.54+.52*scale,1.14,(width-32)/356,(height-48)/322,belowTools,belowList));
  const stick=Math.round(134*pad);
  // 34px tabs, 8px frame and whole 26px event rows. The rest scrolls.
  const rows=Math.max(1,Math.floor(((free-stick-20)/chrome-115-42)/26));
  return {chrome,pad,stick,listHeight:42+26*rows};
}

const headings=Array.from({length:8},(_,i)=>({
  forward: Math.round(Math.cos(i*Math.PI/4)*1e6)/1e6,
  strafe: Math.round(Math.sin(i*Math.PI/4)*1e6)/1e6,
}));

// android_main.cpp SnapVirtualJoystickOctant: keep the previous heading up to
// 27 degrees from its centre. The player controller handles the camera yaw.
export function stickFrame(dx:number,dy:number,radius:number,knob:number,previous:number) {
  const v=steering(dx,dy,radius);
  if(!v.forward && !v.strafe) return {index:-1,x:0,y:0,forward:0,strafe:0};
  const angle=Math.atan2(v.strafe,v.forward)*180/Math.PI;
  const offset=Math.abs((angle-previous*45+540)%360-180);
  const index=previous>=0 && previous<8 && offset<=27 ? previous : (Math.round(angle/45)+8)%8;
  const travel=Math.max(0,Math.min(Math.hypot(v.x,v.y),radius-knob));
  return {index,x:travel*v.strafe,y:-travel*v.forward,...headings[index]};
}

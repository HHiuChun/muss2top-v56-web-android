type Rect = { x:number; y:number; w:number; h:number };
type Insets = { left:number; right:number; top:number; bottom:number };
type Slot = Rect & {scale:number};

export function windowSpace(width:number,height:number,insets:Insets,visible?:Rect):Rect {
  const view=visible ?? {x:0,y:0,w:width,h:height};
  const x=Math.max(insets.left,view.x)+7;
  const y=Math.max(insets.top,view.y)+7;
  return {x,y,w:Math.max(1,Math.min(width-insets.right,view.x+view.w)-x-7),
    h:Math.max(1,Math.min(height-insets.bottom,view.y+view.h)-y-7)};
}

export function fitFrame(room:Rect,width:number,height:number,desired:number):Slot {
  const scale=Math.min(room.w/width,room.h/height,desired);
  const w=width*scale, h=height*scale;
  return {x:room.x+(room.w-w)/2,y:room.y+(room.h-h)/2,w,h,scale};
}

// Only mounted item windows occupy columns. A lone quest log can request column 2.
export function tileItems(room:Rect,count:number,preference:number):Slot[] {
  let best=0, columns=1;
  const gap=4;
  for(let n=1;n<=count;n++) {
    const rows=Math.ceil(count/n);
    const scale=Math.min((room.w-(n-1)*gap)/(190*n),(room.h-(rows-1)*gap)/(429*rows));
    if(scale>best){best=scale;columns=n;}
  }
  const scale=Math.min(best,Math.max(1,1.5*preference));
  const w=190*scale,h=429*scale,rows=Math.ceil(count/columns);
  return Array.from({length:count},(_,i)=>{
    const row=Math.floor(i/columns);
    const length=Math.min(count-row*columns,columns);
    return {x:room.x+(room.w-length*w-(length-1)*gap)/2+(i%columns)*(w+gap),
      y:room.y+(room.h-rows*h-(rows-1)*gap)/2+row*(h+gap),w,h,scale};
  });
}

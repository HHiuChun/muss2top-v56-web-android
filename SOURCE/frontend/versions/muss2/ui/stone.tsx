import { useEffect, useRef, useState } from 'react';
import { observer } from 'mobx-react-lite';
import { nativeBoards } from '../features/net';
import { bossNumber } from './layout';

// calendar_approved.h. Split the frame at its four corners so the caps keep their size.
export const Stone = observer(function Stone({ calendar = false }: { calendar?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current, ctx = c?.getContext('2d');
    if (!c || !ctx) return;
    const img = new Image();
    const draw = () => {
      if (!img.naturalWidth) return;
      const w = c.width = c.clientWidth, h = c.height = c.clientHeight;
      const tw = calendar ? 450 : 225, th = calendar ? 768 : 512;
      for (let y = 0; y < h; y += th) for (let x = 0; x < w; x += tw)
        ctx.drawImage(img, 0, 0, 225, 512, x, y, tw, th);
      for (const [x, sx, dw, sw] of [[0,256,7,7],[7,263,w-14,216],[w-7,479,7,7]]) {
        ctx.drawImage(img,sx,0,sw,7,x,0,dw,7);
        ctx.drawImage(img,sx,187,sw,7,x,h-7,dw,7);
        if (dw === 7) ctx.drawImage(img,sx,128,sw,15,x,7,7,h-14);
      }
    };
    img.onload = draw;
    img.src = '/muss2/calendar.png';
    const size = new ResizeObserver(draw);
    size.observe(c);
    return () => { size.disconnect(); img.onload = null; };
  }, [calendar]);
  return <canvas ref={ref} className="v56-stone" aria-hidden="true" />;
});

let pixels: Promise<ImageData> | undefined;
async function bossArt() {
  const res = await fetch('/muss2/boss_board.rgba');
  const buf = new Uint8Array(await res.arrayBuffer());
  if (!res.ok || buf.length !== 176 * 129 * 4) throw new Error('V56 boss texture');
  const img = new ImageData(132,117);
  for (let y = 0; y < 117; y++) for (let x = 0; x < 132; x++) {
    const src = ((13 + y % 19) * 176 + 14 + x) * 4;
    const g = x === 0 || x === 131 || y === 0 || y === 116 ? 94 :
      Math.floor((buf[src] * 54 + buf[src+1] * 183 + buf[src+2] * 19) / 384);
    img.data.set([g,g,g,255],(y * 132 + x) * 4);
  }
  return img;
}

const BossStone = observer(function BossStone() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    pixels ??= bossArt();
    void pixels.then(img => ref.current?.getContext('2d')?.putImageData(img,0,0)).catch(() => { pixels = undefined; });
  }, []);
  return <canvas className="v56-stone" ref={ref} width={132} height={117} aria-hidden="true" />;
});

export const BossBoards = observer(() => {
  const [collapsed, collapse] = useState(false);
  const [index, select] = useState(-1);
  const list = [...nativeBoards.bosses.values()];
  const cur = Math.max(0,list.findIndex(b => b.index === index));
  const b = list[cur];
  if (!b) return null;
  const page = cur - cur % 5;
  const move = (d:number) => select(list[(cur + d + list.length) % list.length].index);
  return <aside className="v56-boss" data-mini={collapsed} onPointerDown={e=>e.stopPropagation()}>
    <button aria-label={collapsed ? 'Hiện sát thương' : 'Thu gọn sát thương'} onClick={()=>collapse(!collapsed)}>{collapsed ? '+' : '−'}</button>
    {!collapsed && <>
      <BossStone />
      <strong>BẢNG SÁT THƯƠNG</strong>
      {list.length > 1 && <nav>
        <button aria-label="Boss trước" onClick={()=>move(-1)}>‹</button>
        {list.slice(page,page+5).map((v,i)=><button key={v.index} title={v.name} aria-pressed={v.index===b.index} onClick={()=>select(v.index)}>{page+i+1}</button>)}
        <button aria-label="Boss sau" onClick={()=>move(1)}>›</button>
      </nav>}
      <div title={b.name}>{b.name}</div>
      <div className="boss-hp" title={Math.round(b.life).toLocaleString('vi-VN')+' / '+Math.round(b.maxLife).toLocaleString('vi-VN')}>
        <i style={{width:Math.min(100,Math.max(0,b.percent))+'%'}} />
        {bossNumber(b.life)}/{bossNumber(b.maxLife)} ({Math.round(b.percent)}%)
      </div>
      {b.rows.map((row,i)=><div className="boss-score" key={i} title={row.name+' '+Math.round(row.damage).toLocaleString('vi-VN')}>
        <span>{i+1}. {row.name}</span><b>{bossNumber(row.damage)}</b>
      </div>)}
      <footer title={Math.round(b.damage).toLocaleString('vi-VN')}>Bạn: Hạng {b.rank} · {bossNumber(b.damage)}</footer>
    </>}
  </aside>;
});

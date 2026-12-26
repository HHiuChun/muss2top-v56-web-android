// noria_hud_hd.c sprite(): half-texel inset on both sides of each atlas cell.
export const texel = (pixel:number, size:number, start:number, span:number) =>
  start + (pixel + .5) * (span - 1) / size;
export const rasterSize = (size:number, ratio:number) => Math.max(1, Math.round(size * ratio));
export const glyphBox = (measured:number, width:number) =>
  ({ left: Math.max(0, Math.floor((width - measured) / 2)), width: Math.min(width, measured) });

const white = ['#f8f8f8','#c5c5c5','#e8e8e8'];
const gold = ['#ffec82','#d2a526','#f8d148'];
const green = ['#88f680','#2a9f2e','#50d74c'];
export function inkBand(row:number) {
  const palette = row >= 56 && row < 112 ? gold : row >= 112 && row < 164 ? green : white;
  const y = row % 56;
  return palette[y < 22 ? 0 : y < 32 ? 1 : 2];
}

// Match the single GL_LINEAR lookup instead of letting CSS select a mip level.
// Only sampled again when a label, portrait or its physical size changes.
export function sampleCell(source:ImageData, dest:ImageData, x:number,y:number,w:number,h:number) {
  const stride = source.width * 4;
  const a = source.data;
  let dst = 0;
  for (let j=0;j<dest.height;j++) {
    const v = texel(j,dest.height,y,h), iy = Math.floor(v), fy = v-iy;
    for (let i=0;i<dest.width;i++) {
      const u = texel(i,dest.width,x,w), ix = Math.floor(u), fx = u-ix;
      const index = iy * stride + ix*4;
      for (let c=index;c<index+4;c++) {
        const top = a[c] + fx*(a[c+4]-a[c]);
        const bottom = a[c+stride] + fx*(a[c+stride+4]-a[c+stride]);
        dest.data[dst++] = top + fy*(bottom-top);
      }
    }
  }
}

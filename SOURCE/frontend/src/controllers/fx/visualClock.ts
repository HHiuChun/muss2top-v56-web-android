import { gameVersion } from '../../version';
import { tierIndex } from '../lighting/lightingQuality';

// Sample life-driven animation only. Camera-facing orientation, bone anchors
// and the WorldTime scrolling channels must remain live between effect ticks.
export function visualRate(seconds:number) {
  const hz=gameVersion?.data?.classicArt?.spriteHz;
  return hz && seconds>1/hz && tierIndex()===0 ? hz : 0;
}

export function visualAge(elapsed:number, hz:number) {
  return hz ? Math.floor(elapsed*hz+1e-7)/hz : elapsed;
}

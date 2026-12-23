import { reaction } from 'mobx';
import { crywolfHud, CrywolfOccupation } from '@/modules/events/crywolf';

// MapManager.cpp:1435-1455 uses the occupation, independent of the countdown.
export const crywolfLight=(occupation:number)=>
  occupation===CrywolfOccupation.War?2:occupation===CrywolfOccupation.Occupied?1:0;

export function watchTerrainLight(world:number,apply:(variant:number)=>void) {
  if (world!==35) return;
  return reaction(()=>crywolfLight(crywolfHud().occupation),apply,{fireImmediately:true});
}

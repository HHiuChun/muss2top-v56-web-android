import { expect, it } from 'vitest';
import { visualAge } from './visualClock';

it('samples the same 25 effect states on 30, 60 and 144 Hz displays',()=>{
  for(const fps of [30,60,144]) {
    const times=Array.from({length:fps},(_,i)=>visualAge(i/fps,25));
    expect([...new Set(times)]).toEqual(Array.from({length:25},(_,i)=>i/25));
    expect(visualAge(1/fps,0)).toBe(1/fps);
  }
  expect(visualAge(.12-1e-15,25)).toBe(.12);
});

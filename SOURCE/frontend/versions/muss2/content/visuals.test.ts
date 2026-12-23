import { expect,it,vi } from 'vitest';
import { observable,runInAction } from 'mobx';
vi.mock('@/modules/events/crywolf',async()=>{
 const {CrywolfStateInfoOccupationStateEnum}=await import('@versions/shared/packets/ServerToClientPackets');
 return {CrywolfOccupation:CrywolfStateInfoOccupationStateEnum,crywolfHud:()=>hud};
});
const hud=observable({occupation:0});
import { nativeData } from '../data';
import { pcWindows } from '../ui/layout';
import { flameStats, stormPhase, infernoGain, frostChoice } from './pc_fx';
import { crywolfLight, watchTerrainLight } from './war_light';

it('uses the supplied sampler rules and leaves terrain point sampled',()=>{
 const art=nativeData.classicArt;
 expect(art?.maxSamples).toBe(16);
 expect(art?.maxAnisotropy).toBe(32);
 expect(art?.linearModel('sword02',false)).toBe(true);
 expect(art?.linearModel('bow05',true)).toBe(false);
 expect(art?.linearModel('Tuls_Bug',false)).toBe(false);
 expect(art?.effectSampler('Effect/JointThunder01.OZJ')).toBe('LR');
 expect(art?.effectSampler('Effect/Fire01.OZJ')).toBe('LC');
 expect(art?.effectSampler('Effect/NotFound.OZT')).toBeUndefined();
});
it('matches the occupation state and ignores unknown future values',()=>{
 expect([0,1,2,255].map(crywolfLight)).toEqual([0,1,2,0]);
});
it('updates only Crywolf, restores peace and releases the listener on warp',()=>{
 const values:number[]=[];
 const apply=(v:number)=>values.push(v);
 expect(watchTerrainLight(1,apply)).toBeUndefined();
 const dispose=watchTerrainLight(35,apply);
 for(const state of [1,2,2,0]) runInAction(()=>{hud.occupation=state;});
 dispose?.();
 runInAction(()=>{hud.occupation=2;});
 expect(values).toEqual([0,1,2,0]);
});
it('advances the storm sheet from its own remaining lifetime',()=>{
 expect(stormPhase(0)).toBeCloseTo(-5.9);
 expect(stormPhase(30)).toBeCloseTo(-2.9);
 expect(stormPhase(59)).toBe(0);
 expect(flameStats(0,0)).toEqual({size:.64,rise:4.8});
 expect(flameStats(63,127).rise).toBeCloseTo(9.5625);
});
it('uses one flight particle per roll and the fifteen native inferno steps',()=>{
 expect([0,.499,.5,.999].map(frostChoice)).toEqual(['chip','chip','fire','fire']);
 expect([0,.03,1/15,.5,1].map(infernoGain)).toEqual([.75,.75,.7,.4,0]);
});
it('uses native panel sizes and rail widths',()=>{
 expect(pcWindows.benefits).toEqual([420,325,115]);
 expect(pcWindows.account).toEqual([240,270,80]);
 expect(pcWindows.online).toEqual([190,240,0]);
 expect(pcWindows.loa).toEqual([240,190,0]);
 expect(pcWindows.swap).toEqual([190,429,0]);
});

it('selects the original projection and opacity on the active world',()=>{
 const shadow=nativeData.classicArt?.shadow;
 expect(nativeData.classicArt?.chromeGains).toEqual([.2,.6,2]);
 expect(shadow?.lift).toBe(.05);
 expect(shadow?.opacity(7)).toBeCloseTo(.2);
 expect(shadow?.opacity(0)).toBe(1);
 expect(shadow?.opacity(30)).toBe(1);
});

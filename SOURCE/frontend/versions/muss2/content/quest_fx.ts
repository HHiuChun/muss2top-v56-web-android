import { Vector3, type Scene } from '@/controllers/render/babylon/exports';
import type { Entity } from '@/ecs/world';
import { PlayerAction } from '@versions/shared/objects/enum';
import { effects } from '@/controllers/fx';
import { MODEL, TEX } from '@/controllers/fx/recipes';
import { TICK, delay, entityGone, entityYaw, fxNow, followEntity, type RGB } from '@/controllers/fx/core';

// WSclient.cpp:9907-10047, ZzzEffectJoint.cpp:1623,5369. Scale 40, PKKey 2.
export function spiralPoint(out: Vector3, p: Vector3, t: number, phase: number, speed: number, down: boolean) {
  const age = Math.min(50,Math.max(0,t));
  const angle = (phase + 50 - age) / 2;
  const radius = .4 + .001 * age;
  return out.set(p.x+Math.cos(angle)*radius,p.y+(down ? 2 : 0)+(down ? -1 : 1)*speed*age/100,p.z-Math.sin(angle)*radius);
}

type Layer = {
  model: string; start: number; duration: number; height: number; scale: number; colour: RGB;
  life?: (fraction:number)=>number; scaleAt?: (seconds:number)=>number; track?: boolean;
};
const nasa = 'Effect/changup_nasa.glb';
const sample = (seconds:number)=>Math.floor(seconds/TICK+1e-6);
// ZzzEffect.cpp:569,2125,7022,10442. ZzzObject.cpp:518-541 defines the three model tints.
export const evolution: Layer[] = [
  {model:MODEL.changeUp,start:0,duration:100,height:.22,scale:.7,colour:[.1,.4,.6]},
  {model:MODEL.clinderLight,start:0,duration:100,height:0,scale:.9,colour:[.4,.5,1]},
  {model:nasa,start:0,duration:100,height:.12,scale:.9,colour:[.5,.5,.9],life:p=>1-p},
  ...[0,30,60].map((start): Layer=>({model:nasa,start,duration:80,height:.12,scale:.9,colour:[.5,.5,.9],
    scaleAt:s=>.9+sample(s)*.02,life:p=>.4*(1-p)})),
  ...[0,20,40].map((start): Layer=>({model:MODEL.infinityArrow[3],start,duration:60,height:0,scale:1,colour:[1,1,1],
    life:p=>Math.pow(.98,sample(60*p*TICK)),track:true})),
];

export function showQuestReward(scene: Scene, target: Entity, reward: number) {
  if (!target.transform || reward < 200 || reward > 204) return;
  const { x,y,z } = target.transform.pos;
  const p = new Vector3(x,y,z);
  const yaw = entityYaw(target);
  if (reward !== 200 && target.playerAnimation && !target.dying) {
    target.playerAnimation.action = reward === 204 ? PlayerAction.PLAYER_CHANGE_UP : PlayerAction.PLAYER_SALUTE1;
  }
  if (reward === 204) {
    const follow = followEntity(target,0);
    for (const row of evolution) {
      const start = () => {
        if (scene.isDisposed || entityGone(target)) return;
        const point = row.track ? follow(new Vector3()) : new Vector3(x,y+row.height,z);
        effects.spawn('model',scene,point,{
          model:row.model,scale:row.scale,colour:row.colour,seconds:row.duration*TICK,yaw:-yaw,
          // The browser draws the back faces of the transparent shells as well.
          // Compensate additive overlap before the post-process bloom.
          alpha:row.track ? .15 : row.model===MODEL.changeUp ? .27 : .42,
          follow:row.track?follow:undefined,scaleAt:row.scaleAt,life:row.life,fadeTail:0,
        });
      };
      if (row.start) delay(row.start*TICK,start);
      else start();
    }
    return;
  }
  const born = fxNow();
  for (let i=0;i<(reward===200?15:30);i++) {
    const down = i%2===1 && reward!==200;
    const phase = Math.floor(Math.random()*500)-250;
    const speed = (Math.floor(Math.random()*250)+200)/100;
    const head = (out:Vector3)=>spiralPoint(out,p,sample(fxNow()-born),phase,speed,down);
    effects.spawn('joint',scene,new Vector3(x,y+(down?2:0),z),{
      head,texture:TEX.flareBig,maxTails:20,width:.4,seconds:50*TICK,colour:[1,1,1],
    });
  }
  effects.spawn('ring',scene,p,{texture:TEX.magicGround2,colour:[.4,.6,1],seconds:20*TICK,scale:2.85,
    growFrom:0,grow:1,spinFrom:yaw*180/Math.PI,fadeTail:.25});
}

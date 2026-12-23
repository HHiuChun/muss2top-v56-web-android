import type {MeshPass,MeshPassSet} from '@/controllers/render/meshPasses';
import {registerItemLooks,type ItemLook} from '@/controllers/item_fx/itemLooks';
import {HeldSprites,type HeldTexture} from '@/controllers/fx/effectParticles';
import {TransformNode,Vector3} from '@/controllers/render/babylon/exports';

/** CustomCloak.cpp:2443,2686,3194,4106,4127,4163 and native default at4199. */
export const ceffectAssignments=[
 {group:0,index:100,effect:71},{group:2,index:100,effect:74},{group:4,index:100,effect:71},{group:5,index:100,effect:71},
 {group:0,index:101,effect:39},{group:2,index:101,effect:34},{group:4,index:101,effect:72},{group:5,index:101,effect:49},{group:6,index:101,effect:59},
] as const;
type Curve=number|((ms:number)=>number);
type Colour=readonly[number,number,number]|'body'|((ms:number,body:Vector3,out:Vector3)=>void);
type Op={mesh:number;flag:number;blend?:number;gain?:Curve;u?:Curve;v?:Curve;texture?:number|'hidden';colour?:Colour;alpha?:number};
export type CEffectObject={alpha:number;blend:number;gain:number;u:number;v:number;hidden:number};
type SpriteOp={bitmap:number;bone:number;scale:Curve;colour:Colour};
const F=Math.fround;
const at=(value:Curve,ms:number)=>typeof value==='number'?value:value(ms);
/** The supplied Render(a1,a2): float intermediates, signed C remainder, millisecond clock. */
export function nativeRenderPulse(rate:number,ms:number):number{
 const phase=F(F((Math.trunc(ms)>>>0)%Math.trunc(F(6283.185546875/rate)))*F(.001));
 const angle=F(phase*rate),c=F(Math.cos(angle));return F(F((angle>=F(3.14)?c:-c)+1)*.5);
}
const pulse4=(ms:number)=>nativeRenderPulse(-4,ms),pulse8=(ms:number)=>nativeRenderPulse(-8,ms);
const slowPulse=(ms:number)=>Math.min(1,F(pulse4(ms)*.7+.300000011920929));
const redPulse=(ms:number)=>F(pulse4(ms)*.4000000059604645+.6000000238418579);
const reverse=(ms:number)=>Math.trunc(F(1000-F(ms)))%1001/1000;
const positiveReverse=(ms:number)=>(1000-Math.trunc(F(ms))%1001)/1000;
const scroll=(ms:number)=>F((Math.trunc(F(ms))%2000)*.0005000000237487257);
const atlasU=(ms:number)=>(Math.trunc((Math.trunc(F(ms))%750)/50)%4)*.25;
const atlasV=(ms:number)=>Math.trunc(Math.trunc((Math.trunc(F(ms))%750)/50)/4)*.25;
const blue:readonly[number,number,number]=[.69999999,.89999998,1];
const pass=(mesh:number,flag:number,extra:Omit<Op,'mesh'|'flag'>={}):Op=>({mesh,flag,...extra});
const p71=[pass(0,2),pass(0,66,{blend:0,gain:redPulse,texture:532768}),pass(1,2),pass(3,70),pass(3,2,{blend:3,colour:[.4,.4,1]}),pass(2,66,{blend:2,u:reverse,colour:blue})];
const p34=[pass(0,2),pass(0,2,{blend:0,gain:pulse8,texture:532567}),pass(1,2,{blend:1,gain:pulse8,texture:532567}),pass(2,66,{blend:2,gain:slowPulse,u:atlasU,v:atlasV,texture:532566,colour:[.15000001,.30000001,1]})];
const p39=[pass(1,2,{texture:'hidden'}),pass(0,66,{blend:0,v:scroll,texture:532771,colour:[.5,.5,.5]}),pass(2,66,{blend:2,u:positiveReverse,colour:[1,.69999999,1]}),pass(2,66,{blend:2,u:positiveReverse,colour:[1,.69999999,1]})];
const p49=[pass(0,2),pass(1,2),pass(1,2),pass(1,2,{blend:1,gain:slowPulse,texture:532568}),pass(1,2,{blend:1,gain:slowPulse,u:scroll,texture:532568}),pass(2,66,{blend:2,gain:slowPulse,u:atlasU,v:atlasV,colour:[.15000001,.40000001,1]}),pass(3,66,{blend:3,gain:pulse4,colour:[.15000001,.40000001,1]})];
const p72=[pass(0,66,{blend:4,u:reverse}),pass(1,2,{blend:-1,u:reverse}),pass(2,2,{blend:-1,u:reverse}),pass(3,66,{blend:4,u:reverse})];
const p74=[pass(0,2,{blend:0,gain:pulse8,texture:532567}),pass(1,2,{blend:1,gain:pulse8,texture:532567}),pass(2,66,{blend:2,u:reverse,colour:blue}),pass(0,2,{colour:blue}),pass(0,66,{colour:blue})];
/** Effect59 has no dedicated native case: preserve the supplied default branch. */
const p59=[pass(0,2,{texture:'hidden'}),pass(1,2,{texture:'hidden'}),pass(2,2,{texture:'hidden'}),pass(3,2,{texture:'hidden'}),pass(3,576,{blend:3,texture:532771}),pass(4,66,{blend:4,u:reverse,colour:[1,.89999998,.69999999]}),pass(5,66,{alpha:1,blend:5,gain:1,colour:[0,.1,1]})];
export const ceffectPrograms:Readonly<Record<number,readonly Op[]>>={34:p34,39:p39,49:p49,59:p59,71:p71,72:p72,74:p74};
const sprites59:SpriteOp[]=[];
const colour=(rgb:readonly[number,number,number],curve:(ms:number)=>number)=>(ms:number,_body:Vector3,out:Vector3)=>{const gain=curve(ms);out.set(rgb[0]*gain,rgb[1]*gain,rgb[2]*gain);};
const gold=colour([1,.8999999761581421,.3499999940395355],ms=>F(pulse4(ms)+.5));
const purple=colour([.949999988079071,.1000000014901161,1],ms=>F(pulse4(ms)+.5));
const cobalt=colour([.2000000029802322,.2000000029802322,1],ms=>F(pulse4(ms)+.5));
const white=colour([1,1,1],ms=>F(pulse4(ms)+.5));
const teal=colour([.2000000029802322,.699999988079071,1],ms=>F(pulse4(ms)+.5));
const add=(bones:readonly number[],scale:Curve,c:Colour,bitmap=32002)=>bones.forEach(bone=>sprites59.push({bitmap,bone,scale,colour:c}));
add([75,79,80,82,87,88,89],.60000002,gold);add(Array.from({length:15},(_,i)=>i+3),.44999999,gold);add(Array.from({length:28},(_,i)=>i+18).filter(i=>![23,24,37,38].includes(i)),.44999999,gold);
add([77,78,90,91],.40000001,purple);add([73,74,81,84],.40000001,purple);add([1],1.2,purple);add([2,48,49,50],.40000001,purple);
for(const bone of [76,83,85,86]){add([bone],.2,cobalt);add([bone],.2,white,32229);}
add([90,78],.80000001,cobalt);add(Array.from({length:16},(_,i)=>i+54),.40000001,teal);
const smallPulse=(ms:number)=>F((Math.trunc(F(ms))%15)/37.5+.5);
add([51],4,colour([0,.1000000014901161,1],smallPulse));add([51],3.5999999,colour([0,.1000000014901161,1],smallPulse));
const angle=(ms:number,offset=0)=>F((Math.trunc(F(ms)*.09000000357627869+offset)%90)*.01745329238474369);
const inner=(ms:number)=>F(Math.abs(F(Math.sin(F(angle(ms)+1.570796370506287)))));
const spark=(ms:number,offset=0)=>F(Math.abs(F(Math.sin(angle(ms,offset))))*.800000011920929);
for(const offset of [0,30])add([51],ms=>Math.max(0,F(spark(ms,offset)-.2000000029802322)),(ms,_body,out)=>{const s=spark(ms,offset),i=inner(ms);out.set((1.399999976158142-s)*F(i*.75),(1.399999976158142-s)*F(i*.4000000059604645),(1.399999976158142-s)*F(i));},32614);
const rgbAt=(c:Colour|undefined,ms:number,body:readonly[number,number,number])=>{if(!c||c==='body')return body;if(typeof c!=='function')return c;const value=new Vector3();c(ms,new Vector3(body[0],body[1],body[2]),value);return [value.x,value.y,value.z];};
/** Trace adapter for source-fixture comparison; runtime callbacks below allocate no call stream. */
export function ceffectCalls(effect:number,ms:number,body:readonly[number,number,number],o:CEffectObject={alpha:1,blend:-1,gain:1,u:0,v:0,hidden:-1}):(string|number)[][]{
 const rows:(string|number)[][]=effect===59?sprites59.map(s=>['sprite',s.bitmap,s.bone,at(s.scale,ms),...rgbAt(s.colour,ms,body)]):[];
 for(const p of ceffectPrograms[effect]??[])rows.push(['mesh',p.mesh,p.flag,p.alpha??o.alpha,p.blend??o.blend,p.gain===undefined?o.gain:at(p.gain,ms),p.u===undefined?o.u:at(p.u,ms),p.v===undefined?o.v:at(p.v,ms),p.texture==='hidden'?o.hidden:p.texture??-1,...rgbAt(p.colour,ms,body)]);
 return rows;
}
export const ceffectTextures:Readonly<Record<number,string>>={532567:'Item/NewMesh/blueeyeclaw_render.ozj',532566:'Item/NewMesh/fire_15frame_mono.ozj',532568:'Item/NewMesh/hs_blueeyelancea02r.ozj',532771:'Item/NewMesh/black_gold_crom05.ozj',532768:'Item/NewMesh/absolute02_swordrender.ozj'};
const curve=(v:Curve|undefined,fallback=1)=>(ms:number)=>v===undefined?fallback:at(v,ms);
const light=(c:Colour|undefined)=>(ms:number,body:Vector3,out:Vector3)=>{if(!c||c==='body'){out.copyFrom(body);return;}if(typeof c==='function'){c(ms,body,out);return;}out.set(c[0],c[1],c[2]);};
function meshPass(p:Op):MeshPass{
 const chrome=!!(p.flag&(4|512)),blend=p.blend===p.mesh;
 const additive=!!(p.flag&64)||blend;
 const texture=typeof p.texture==='number'?ceffectTextures[p.texture]:chrome?'Effect/Chrome01.OZJ':undefined;
 return {mesh:p.mesh,kind:additive?chrome||blend?'add':'litAdd':'lit',optional:true,texture,map:p.flag&512?'chrome2':chrome?'chrome':'mesh',light:light(p.colour),gain:curve(blend?p.gain:undefined),u:chrome||!blend?undefined:p.u===undefined?undefined:curve(p.u,0),v:chrome||!blend?undefined:p.v===undefined?undefined:curve(p.v,0)};
}
const spriteTextures:Readonly<Record<number,HeldTexture>>={32002:'flare01',32229:'flareBlue'};
/** Missing native bone/bitmap links are skipped, never stacked at the model origin. */
const attachSprites:NonNullable<MeshPassSet['effects']>=({root,meshes,light:body})=>{
 const bones=new Map<number,TransformNode>();
 for(const node of root.getDescendants(false)){const m=/^bone_(\d+)_/.exec(node.name);if(m&&node instanceof TransformNode)bones.set(+m[1],node);}
 const selected=sprites59.filter(s=>bones.has(s.bone)&&spriteTextures[s.bitmap]);
 const nodes=selected.map(s=>{const node=new TransformNode('nativeCEffect',root.getScene());node.parent=bones.get(s.bone)??root;return node;});
 const held=new HeldSprites(root.getScene(),nodes.map((node,i)=>({node,texture:spriteTextures[selected[i].bitmap],blend:'add' as const})));
 const lights=selected.map(s=>light(s.colour)),scratch=body.clone();
 let time=0;
 const worldMesh=(mesh:typeof meshes[number])=>(mesh.layerMask&0x0fffffff)!==0;
 const inWorld=()=>root.isEnabled()&&meshes.some(worldMesh);
 const look=(i:number,out:{scale:number;r:number;g:number;b:number;rotation:number})=>{const s=selected[i];lights[i](time,body,scratch);out.scale=at(s.scale,time);out.r=scratch.x;out.g=scratch.y;out.b=scratch.z;out.rotation=0;};
 const observer=root.getScene().onBeforeRenderObservable.add(()=>{if(!inWorld())held.update(false,look);});
 return {update(ms,shown){time=ms;held.update(shown&&inWorld(),look);},dispose(){root.getScene().onBeforeRenderObservable.remove(observer);held.dispose();for(const node of nodes)node.dispose();}};
};
export function ceffectBody(effect:number):MeshPassSet{return {drawn:[],passes:(ceffectPrograms[effect]??[]).map(meshPass),...(effect===59?{effects:attachSprites}:{})};}
export function installCEffects():void{
 const looks:ItemLook[]=ceffectAssignments.map(r=>({items:[[r.group,r.index]],body:ceffectBody(r.effect)}));
 registerItemLooks(looks);
}

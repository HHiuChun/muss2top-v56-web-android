import { pcLoginRider } from './login';
import { effects } from '@/controllers/fx';
import { TEX } from '@/controllers/fx/recipes';
import { LightSource } from '@/controllers/lighting/lightSource';
import type { World, Entity } from '@/ecs/world';
import { spawnPlayer } from '@/modules/scope/net';
import { CharacterClassNumber } from '@/core/types';
import { Layer, Texture, Vector3, DynamicTexture } from '@/controllers/render/babylon/exports';
import { MapTileObject } from '@/controllers/terrain/mapTileObject';

// ZzzObject.cpp:4310-4328,4886-4900, native angles per 25 Hz tick.
class CastleRing extends MapTileObject {
  static Batchable = false;
  private angle = 0;
  async init(world: World, entity: Entity) {
    const t = entity.transform;
    if (t) {
      Object.assign(t.pos,{x:86,y:50,z:250});
      t.scale = entity.modelId === 90 ? 110 : 60;
    }
    await super.init(world,entity);
    // ZzzObject.cpp:1126-1137 sets the stream but skips the dark draw.
    if (this.Type === 90) this.Visible = false;
    this.FixedLight = true;
    if (this.Type === 86) {
      this.Light.set(1,0,0);
      this.setAlpha(.2);
    }
  }
  Update(time: World['gameTime']) {
    super.Update(time);
    const speed = this.Type === 90 ? .23 : .6;
    this.angle = speed * 25 * Math.PI / 180 * time.TotalGameTime.TotalSeconds;
    this.node.rotation.y = this.angle;
  }
}

// Object66 has two animated, skinned shafts of light. Batching flattens the
// planes to their bind pose and leaves two bright horizontal lines in the sky.
class SunShaft extends MapTileObject {
  static Batchable = false;

  async init(world: World, entity: Entity) {
    await super.init(world, entity);
    // sunlights_R fades to black at one end. Repeating the opposite edge
    // during linear filtering would project bright seams across the sky.
    for (const mesh of this.getMeshes(true)) {
      const texture: Texture | undefined = mesh.metadata?.diffuseTexture;
      if (texture) texture.wrapU = texture.wrapV = Texture.CLAMP_ADDRESSMODE;
    }
  }
}

// ZzzObject.cpp:3276, ZzzEffect.cpp:2748,12555, ZzzEffectParticle.cpp:1168,5304.
// Coordinates use tiles and y-up. Only the visual smoke cards use a linear drift.
const roll = (n:number)=>Math.floor(Math.random()*n);
class CastleMeteor extends MapTileObject {
  static Batchable = false;
  private lastTick = -1;
  private sparks:{position:Vector3;dy:number;dz:number;scale:number;left:number;light:LightSource}[]=[];
  private owner?:World;

  async init(world:World,entity:Entity) {
    this.owner=world;
    await super.init(world,entity);
  }
  Update(time:World['gameTime']) {
    super.Update(time);
    const w=this.owner;
    if (!w || !this.Ready || !w.terrain) return;
    const now=Math.floor(time.TotalGameTime.TotalSeconds*25);
    if (this.lastTick<0) this.lastTick=now-1;
    if (now===this.lastTick) return;
    if (Math.floor((now+1)/200)>Math.floor((this.lastTick+1)/200)) {
      const position=this.node.position.add(new Vector3(
        (roll(2048)-1024+130+roll(32))/100,(3400+roll(600)+roll(32))/100,(roll(2048)-1024)/100
      ));
      this.sparks.push({position,dy:-(10+roll(10))/100,dz:-(8+roll(5))/100,scale:(20+roll(10))*.13,left:600,
        light:LightSource.attach(w.scene,{color:[1,.2,.2],range:4},{position})});
    }
    const elapsed=now-this.lastTick;
    this.lastTick=now;
    for(let i=this.sparks.length-1;i>=0;i--) {
      const fire=this.sparks[i], {position:p,dy,dz,scale}=fire;
      fire.left-=elapsed;
      p.y+=dy*elapsed;
      p.z+=dz*elapsed;
      if (fire.left<=0 || p.y<w.getTerrainHeight(p.x,p.z)) {
        fire.light.dispose();
        this.sparks.splice(i,1);
        continue;
      }
      const trail=new Vector3(p.x,p.y-15*dy,p.z-15*dz);
      effects.spawn('sprite',w.scene,trail,{texture:TEX.smoke,colour:[1,1,1],seconds:1,size:.64*(scale+2),
        move:[0,-20*dy,-20*dz],scaleRate:1.28,spin:.00436,decay:1/1.03});
      effects.spawn('sprite',w.scene,p.clone(),{texture:TEX.smoke,colour:[1,.3,0],seconds:1,size:.64*(scale+1),
        spread:.24,move:[0,.5,.5],scaleRate:-1.28,spin:.00436});
      effects.spawn('sprite',w.scene,p.clone(),{texture:TEX.fire,colour:[1,.38,.08],seconds:.28,size:1.4,cells:{w:64,h:64,count:4}});
    }
  }
  dispose() {
    for (const fire of this.sparks) fire.light.dispose();
    this.sparks=[];
    this.owner=undefined;
    super.dispose();
  }
}

export function createCastle(world:World) {
  if (!world.terrain) return;
  const tiles = world.terrain.MapTileObjects;
  tiles[65] = SunShaft;
  tiles[89] = CastleMeteor;
  tiles[86] = tiles[90] = CastleRing;
  // ZzzScene.cpp:1118-1130. Scenery only. The world owns its lifetime.
  const lord=spawnPlayer(world,{cls:CharacterClassNumber.DarkLord});
  world.addComponent(lord,'worldIndex',world.mapIndex);
  const rider = pcLoginRider();
  lord.transform.pos.set(...rider.position);
  lord.transform.posOffset=Vector3.ZeroReadOnly;
  lord.transform.scale = rider.scale;
  lord.transform.mountScale = rider.mountScale;
  lord.transform.rot.y=188*Math.PI/180;
  Object.assign(lord.charAppearance, rider.appearance, { changed: true });
  lord.objectNameInWorld='';

  // ZzzScene.cpp:1242-1249, two contiguous sky halves over the top 325/480.
  for (let side=0;side<2;side++) {
    const sky = new Layer('castle-sky-'+side,null,world.scene,true);
    const image = new Texture('/muss2/login'+(side+1)+'.jpg',world.scene,false,true);
    image.wrapU = Texture.CLAMP_ADDRESSMODE;
    image.wrapV = Texture.MIRROR_ADDRESSMODE;
    sky.texture = image;
    const height = 325/480;
    sky.scale.set(.5,1);
    sky.offset.set(side-.5,0);
    image.uScale=2; image.uOffset=-side;
    image.vScale=1/height; image.vOffset=1-1/height;
    world.terrain.mesh.onDisposeObservable.addOnce(()=>sky.dispose());
  }
  // Fade the uncovered area below the original 325 line sky into the water.
  const horizon = new Layer('castle-horizon',null,world.scene,true);
  const mist = new DynamicTexture('castle-mist',{width:2,height:256},world.scene,false);
  const ctx=mist.getContext();
  const shade=ctx.createLinearGradient(0,155,0,178);
  shade.addColorStop(0,'rgba(36,40,46,0)');
  shade.addColorStop(1,'rgb(36,40,46)');
  ctx.fillStyle=shade;
  ctx.fillRect(0,0,2,256);
  mist.hasAlpha=true;
  mist.update();
  horizon.texture=mist;
  world.scene.getMeshByName('_worldEdge_56')?.setEnabled(false);
  world.terrain.mesh.onDisposeObservable.addOnce(()=>horizon.dispose());
}

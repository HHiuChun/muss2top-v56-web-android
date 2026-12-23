import {expect,it,vi} from 'vitest';
vi.hoisted(()=>{(globalThis as Record<string,unknown>).location??={href:'http://localhost/',search:'',hostname:'localhost',protocol:'http:'};});
import {NullEngine} from '@babylonjs/core/Engines/nullEngine';
import {Scene,Mesh,TransformNode,Vector3} from '@/controllers/render/babylon/exports';
import {ceffectBody} from './ceffect';
it('only binds source sprites with actual bones and loaded native bitmaps, then releases them',()=>{
 const engine=new NullEngine(),scene=new Scene(engine),root=new Mesh('fixture',scene),mesh=new Mesh('mesh',scene);mesh.parent=root;
 for(const bone of [1,2,51]){const node=new TransformNode(`bone_${bone}_fixture`,scene);node.parent=root;}
 const factory=ceffectBody(59).effects;if(!factory)throw Error('Missing native fallback effect');
 const fx=factory({root,meshes:[mesh],light:Vector3.One()});
 const nodes=scene.transformNodes.filter(n=>n.name==='nativeCEffect');expect(nodes).toHaveLength(4);expect(nodes.every(n=>n.parent?.name.startsWith('bone_'))).toBe(true);
 fx.update(1000,false);fx.dispose();expect(nodes.every(n=>n.isDisposed())).toBe(true);engine.dispose();
});

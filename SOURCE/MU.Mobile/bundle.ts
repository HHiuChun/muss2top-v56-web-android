import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
const dir=import.meta.dir;
const qa=process.env.MU_QA!;
const engine=process.env.MU_ENGINE!;
const cfg=JSON.parse(readFileSync(resolve(process.env.MU_KIT!,'muss2.web.config.json'),'utf8'));
const {connectServerHost,connectServerPort,gameServers,legacyTransport}=cfg;
if(connectServerHost!=='160.30.161.189'||connectServerPort!==44405||gameServers.length!==2||!gameServers.every((s,i)=>s.host===connectServerHost&&s.port===55901+i)||!legacyTransport) throw Error('Unexpected endpoints');
const result=await Bun.build({entrypoints:[resolve(dir,'bridge.js')],plugins:[{
  name:'local-engine',
  setup(build) {
    build.onResolve({filter:/^\.\.\/MU\.Web\/tools\/muss2\/(legacy_transport|gateway_policy)$/},args=>({
      path:resolve(engine,args.path.slice('../MU.Web/'.length)+'.ts'),
    }));
  }
}],format:'iife',target:'browser',minify:true,define:{__ENDPOINTS__:JSON.stringify({connectServerHost,connectServerPort,gameServers,legacyTransport})}});
if(!result.success)throw Error(result.logs.join('\n'));
writeFileSync(resolve(qa,'android-bridge.js'),await result.outputs[0].text());

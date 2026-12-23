// Bundle on a modern build machine, then run with the official portable Node18 runtime.
import { readFileSync } from 'node:fs';
import { createNodeGateway, type NodeConfig } from './server';

const config:NodeConfig=JSON.parse(readFileSync('muss2.web.config.json','utf8'));
const server=createNodeGateway(config);
const port=Number(process.env.MUSS2_WEB_PORT||57080);
server.on('error',error=>{console.error(`Web startup failed: ${error.message}`);process.exitCode=1;});
server.listen(port,'127.0.0.1',()=>console.info(`MUSS2.TOP Web / Node ${process.version}: http://127.0.0.1:${port}/`));
const stop=()=>{server.close();setTimeout(()=>process.exit(0),1000).unref();};
process.once('SIGINT',stop);process.once('SIGTERM',stop);

// Node HTTP/WebSocket adapter. Existing resource, endpoint and transport policies are reused.
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { createConnection } from 'node:net';
import { extname, join, resolve, sep } from 'node:path';
import { WebSocket, WebSocketServer } from 'ws';
import { AssetStore } from '../asset_store';
import { acceptsTarget, type Endpoint } from '../gateway_policy';
import { legacyTransport } from '../legacy_transport';

export type NodeConfig = { clientRoot: string; connectServerHost: string; connectServerPort: number; gameServers: Endpoint[]; allowedOrigins: string[]; publicOrigin?: string; legacyTransport?: { customerName: string; serial: string } };
type Options = { dist?: string; maxSessions?: number };
const QUEUE = 1024 * 1024;
const MIME: Record<string,string> = {'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.mjs':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.json':'application/json','.txt':'text/plain; charset=utf-8','.png':'image/png','.jpg':'image/jpeg','.jpeg':'image/jpeg','.svg':'image/svg+xml','.webp':'image/webp','.ico':'image/x-icon','.woff':'font/woff','.woff2':'font/woff2','.ttf':'font/ttf','.wav':'audio/wav','.mp3':'audio/mpeg','.ogg':'audio/ogg','.wasm':'application/wasm','.webmanifest':'application/manifest+json','.glb':'model/gltf-binary','.gz':'application/gzip'};

export function createNodeGateway(config: NodeConfig, options: Options = {}) {
  const allowed = [...config.gameServers];
  if (config.connectServerHost) allowed.push({host:config.connectServerHost,port:config.connectServerPort});
  const assets = new AssetStore(join(config.clientRoot,'Data'));
  const fallback = existsSync('Data') ? new AssetStore(resolve('Data')) : null;
  const dist = resolve(options.dist ?? 'dist');
  const origins = new Set(config.allowedOrigins);
  if(config.publicOrigin) origins.add(new URL(config.publicOrigin).origin);
  const transport = config.legacyTransport ? legacyTransport(config.legacyTransport.customerName,config.legacyTransport.serial) : null;
  const sockets = new WebSocketServer({noServer:true,maxPayload:64*1024,perMessageDeflate:false});
  const publicURL = (url:URL) => new URL(config.publicOrigin || url.origin);
  const proxyURL = (url:URL) => {const origin=publicURL(url);return `${origin.protocol==='https:'?'wss:':'ws:'}//${origin.host}`;};
  const send = (res:ServerResponse,status:number,body:string|Buffer,headers:Record<string,string>={},head=false) => {
    res.writeHead(status,{'Content-Type':'text/plain; charset=utf-8','X-Content-Type-Options':'nosniff',...headers});res.end(head?undefined:body);
  };
  const requestURL = (req:IncomingMessage) => new URL(req.url || '/',`http://${req.headers.host || '127.0.0.1'}`);
  const server = createServer({maxHeaderSize:16384},(req,res)=>{
    try {
      const url=requestURL(req),head=req.method==='HEAD';
      if(req.method!=='GET'&&!head)return send(res,405,'Method not allowed');
      if(url.pathname==='/health')return send(res,200,JSON.stringify({service:'MUSS2.TOP Web',runtime:'Node18 compatibility',configuredEndpoints:allowed.length,browserSessions:sockets.clients.size,assets:assets.count}),{'Content-Type':'application/json'},head);
      if(url.pathname==='/'&&config.connectServerHost){
        const query=new URLSearchParams({version:'MUSS2',cs:`${config.connectServerHost}:${config.connectServerPort}`,ws:proxyURL(url),server:'MUSS2.TOP',list:'/muss2-serverlist.txt'});
        return send(res,302,'',{Location:'/online?'+query},head);
      }
      if(url.pathname==='/muss2-serverlist.txt')return send(res,200,config.connectServerHost?`[1:MUSS2:MUSS2.TOP:Web thử nghiệm:vi](${config.connectServerHost}:${config.connectServerPort}@${proxyURL(url)})\n- 0: MUSS2.TOP\n  - 20: Sub PK\n`:'# No game endpoint configured',{},head);
      if(url.pathname.toLowerCase().startsWith('/data/')){
        const file=assets.read(url.pathname)??fallback?.read(url.pathname);
        if(!file)return send(res,404,'Resource not found',{},head);
        const headers={'Content-Type':file.type,'ETag':file.etag,'Cache-Control':'no-cache'};
        return send(res,req.headers['if-none-match']===file.etag?304:200,req.headers['if-none-match']===file.etag?'':file.bytes,headers,head);
      }
      let path:string;
      try{path=decodeURIComponent(url.pathname);}catch{return send(res,400,'Invalid path');}
      if(['/', '/offline', '/online'].includes(path))path='/index.html';
      const file=resolve(dist,'.'+path);
      if(!file.startsWith(dist+sep)||/[\\\0]/.test(path)||path.split('/').some(p=>p.startsWith('.')))return send(res,403,'Invalid path');
      if(!existsSync(file)||!statSync(file).isFile())return send(res,404,'Not found',{},head);
      res.writeHead(200,{'Content-Type':MIME[extname(file).toLowerCase()]||'application/octet-stream','Content-Length':statSync(file).size,'X-Content-Type-Options':'nosniff'});
      if(head){res.end();return;}
      const stream=createReadStream(file);stream.on('error',()=>res.destroy());res.on('close',()=>stream.destroy());stream.pipe(res);
    }catch{if(!res.headersSent)send(res,500,'Resource unavailable');else res.destroy();}
  });
  server.headersTimeout=15000;
  server.requestTimeout=30000;
  server.on('upgrade',(req,socket,head)=>{
    const deny=(status:number,text:string)=>socket.end(`HTTP/1.1 ${status} ${text}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`);
    try{
      const url=requestURL(req),origin=req.headers.origin;
      if(!origin||(!origins.has(origin)&&origin!==url.origin)){deny(403,'Origin denied');return;}
      const host=url.searchParams.get('host'),port=url.searchParams.get('port');
      if(!host||!port||!acceptsTarget(allowed,host,port)){deny(403,'Game endpoint not configured');return;}
      if(sockets.clients.size>=(options.maxSessions??256)){deny(503,'Session limit reached');return;}
      sockets.handleUpgrade(req,socket,head,ws=>{
        const targetHost=host,targetPort=Number(port);
        const game=config.gameServers.some(p=>p.host.toLowerCase()===targetHost.toLowerCase()&&p.port===targetPort);
        const tcp=createConnection({host:targetHost,port:targetPort});tcp.setNoDelay(true);tcp.setTimeout(300000,()=>tcp.destroy());
        const timer=setTimeout(()=>{if(tcp.connecting)tcp.destroy();},5000);
        tcp.on('connect',()=>clearTimeout(timer));
        tcp.on('data',data=>{
          if(ws.readyState!==WebSocket.OPEN){tcp.destroy();return;}
          const bytes=new Uint8Array(data);
          ws.send(game&&transport?transport.decode(bytes):bytes,{binary:true},error=>{if(error)tcp.destroy();else if(tcp.isPaused()&&ws.bufferedAmount<QUEUE/2)tcp.resume();});
          if(ws.bufferedAmount>QUEUE)tcp.pause();
        });
        tcp.on('error',()=>ws.close(1011,'Game connection failed'));
        tcp.on('close',()=>{clearTimeout(timer);if(ws.readyState===WebSocket.OPEN)ws.close();});
        ws.on('message',(data,binary)=>{
          if(!binary){ws.close(1003,'Binary game packets required');return;}
          if(tcp.destroyed){ws.close(1011,'Game connection unavailable');return;}
          if(tcp.writableLength>QUEUE){ws.close(1013,'Game connection busy');return;}
          const bytes=new Uint8Array(Array.isArray(data)?Buffer.concat(data.map(part=>new Uint8Array(part))):data instanceof ArrayBuffer?new Uint8Array(data):data);
          tcp.write(game&&transport?transport.encode(bytes):bytes);
        });
        ws.on('error',()=>tcp.destroy());ws.on('close',()=>{clearTimeout(timer);tcp.destroy();});
      });
    }catch{deny(400,'Invalid upgrade');}
  });
  server.on('close',()=>{for(const ws of sockets.clients)ws.terminate();sockets.close();});
  return server;
}

// Run with bun: tools/muss2/serve.ts. Serves the web build and a pinned binary game relay.
import { existsSync, readFileSync, statSync } from 'node:fs';
import { createConnection, type Socket } from 'node:net';
import { join, resolve, sep } from 'node:path';
import { AssetStore } from './asset_store';
import { acceptsTarget, type Endpoint } from './gateway_policy';
import { legacyTransport } from './legacy_transport';

type Config = { clientRoot: string; connectServerHost: string; connectServerPort: number; gameServers: Endpoint[]; allowedOrigins: string[]; publicOrigin?: string; legacyTransport?: { customerName: string; serial: string } };
type Connection = { host: string; port: number; socket?: Socket };
type Options = { port?: number; testMode?: boolean };

export function startGateway(config: Config, options: Options = {}) {
  const allowed: Endpoint[] = [...config.gameServers];
  if (config.connectServerHost) allowed.push({ host: config.connectServerHost, port: config.connectServerPort });
  const assets = options.testMode ? null : new AssetStore(join(config.clientRoot, 'Data'));
  const fallback = !options.testMode && existsSync('Data') ? new AssetStore(resolve('Data')) : null;
  const dist = resolve('dist');
  const allowedOrigins = new Set(config.allowedOrigins);
  if (config.publicOrigin) allowedOrigins.add(new URL(config.publicOrigin).origin);
  const transport = config.legacyTransport ? legacyTransport(config.legacyTransport.customerName, config.legacyTransport.serial) : null;
  let sessions = 0;
  const server = Bun.serve<Connection>({
    hostname: process.env.MUSS2_WEB_BIND || '127.0.0.1',
    port: options.port ?? Number(process.env.MUSS2_WEB_PORT || 57080),
    fetch(request, current) {
      const url = new URL(request.url);
      if (request.headers.get('upgrade')?.toLowerCase() === 'websocket') {
        const origin = request.headers.get('origin');
        if (!origin || (!allowedOrigins.has(origin) && origin !== url.origin)) return new Response('Origin denied', { status: 403 });
        const host = url.searchParams.get('host'), port = url.searchParams.get('port');
        if (!host || !port || !acceptsTarget(allowed, host, port)) return new Response('Game endpoint not configured', { status: 403 });
        if (sessions >= 256) return new Response('Session limit reached', { status: 503 });
        if (current.upgrade(request, { data: { host, port: Number(port) } })) return;
        return new Response('Upgrade failed', { status: 400 });
      }
      if (url.pathname === '/health') return Response.json({ service: 'MUSS2.TOP Web', configuredEndpoints: allowed.length, browserSessions: sessions, assets: assets?.count ?? 0 });
      if (url.pathname === '/' && config.connectServerHost) {
        const origin = new URL(config.publicOrigin || url.origin);
        const proxy = `${origin.protocol === 'https:' ? 'wss:' : 'ws:'}//${origin.host}`;
        const query = new URLSearchParams({ version: 'MUSS2', cs: `${config.connectServerHost}:${config.connectServerPort}`, ws: proxy, server: 'MUSS2.TOP', list: '/muss2-serverlist.txt' });
        return new Response(null, { status: 302, headers: { Location: '/online?' + query } });
      }
      if (url.pathname === '/muss2-serverlist.txt') {
        if (!config.connectServerHost) return new Response('# No game endpoint configured');
        const origin = new URL(config.publicOrigin || url.origin);
        const proxy = `${origin.protocol === 'https:' ? 'wss:' : 'ws:'}//${origin.host}`;
        return new Response(`[1:MUSS2:MUSS2.TOP:Web thử nghiệm:vi](${config.connectServerHost}:${config.connectServerPort}@${proxy})\n- 0: MUSS2.TOP\n  - 20: Sub PK\n`, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
      }
      if (request.method !== 'GET' && request.method !== 'HEAD') return new Response('Method not allowed', { status: 405 });
      if (url.pathname.toLowerCase().startsWith('/data/')) {
        try {
          const file = assets?.read(url.pathname) ?? fallback?.read(url.pathname);
          if (!file) return new Response('Resource not found', { status: 404 });
          const headers = { 'Content-Type': file.type, 'ETag': file.etag, 'Cache-Control': 'no-cache', 'X-Content-Type-Options': 'nosniff' };
          if (request.headers.get('if-none-match') === file.etag) return new Response(null, { status: 304, headers });
          return new Response(request.method === 'HEAD' ? null : new Uint8Array(file.bytes), { headers });
        } catch { return new Response('Resource unavailable', { status: 500 }); }
      }
      let path: string;
      try { path = decodeURIComponent(url.pathname); } catch { return new Response('Invalid path', { status: 400 }); }
      if (['/', '/offline', '/online'].includes(path)) path = '/index.html';
      const file = resolve(dist, '.' + path);
      if (!file.startsWith(dist + sep) || path.split('/').some(p => p.startsWith('.'))) return new Response('Invalid path', { status: 403 });
      if (!existsSync(file) || !statSync(file).isFile()) return new Response('Not found', { status: 404 });
      return new Response(request.method === 'HEAD' ? null : Bun.file(file), { headers: { 'X-Content-Type-Options': 'nosniff' } });
    },
    websocket: {
      maxPayloadLength: 64 * 1024,
      backpressureLimit: 1024 * 1024,
      closeOnBackpressureLimit: true,
      open(ws) {
        sessions++;
        const tcp = createConnection({ host: ws.data.host, port: ws.data.port });
        ws.data.socket = tcp;
        tcp.setNoDelay(true);
        tcp.setTimeout(300000, () => tcp.destroy());
        const timer = setTimeout(() => { if (tcp.connecting) tcp.destroy(); }, 5000);
        tcp.on('connect', () => clearTimeout(timer));
        tcp.on('data', data => {
          if (ws.readyState !== 1) return tcp.destroy();
          const bytes = new Uint8Array(data);
          const gameSocket = config.gameServers.some(p => p.host.toLowerCase() === ws.data.host.toLowerCase() && p.port === ws.data.port);
          if (ws.send(gameSocket && transport ? transport.decode(bytes) : bytes, true) === -1) tcp.pause();
        });
        tcp.on('error', () => ws.close(1011, 'Game connection failed'));
        tcp.on('close', () => { clearTimeout(timer); ws.close(); });
      },
      message(ws, data) {
        if (typeof data === 'string') return ws.close(1003, 'Binary game packets required');
        const tcp = ws.data.socket;
        if (!tcp || tcp.destroyed) return ws.close(1011, 'Game connection unavailable');
        if (tcp.writableLength > 1024 * 1024) return ws.close(1013, 'Game connection busy');
        const bytes = new Uint8Array(data);
        const gameSocket = config.gameServers.some(p => p.host.toLowerCase() === ws.data.host.toLowerCase() && p.port === ws.data.port);
        tcp.write(gameSocket && transport ? transport.encode(bytes) : bytes);
      },
      drain(ws) { ws.data.socket?.resume(); },
      close(ws) { sessions--; ws.data.socket?.destroy(); },
    },
  });
  return server;
}

if (import.meta.main) {
  const config: Config = JSON.parse(readFileSync('muss2.web.config.json', 'utf8'));
  const server = startGateway(config);
  console.info(`MUSS2.TOP Web: http://${server.hostname}:${server.port}/`);
  if (!config.connectServerHost) console.info('Game endpoints are empty. The renderer is available offline; online integration is pending.');
}

// Run with bun: tools/muss2/verify_gateway.ts. Uses only an isolated local echo socket.
import { strict as assert } from 'node:assert';
import { createServer } from 'node:net';
import { startGateway } from './serve';

const echo = createServer(socket => socket.pipe(socket));
await new Promise<void>(resolve => echo.listen(0, '127.0.0.1', resolve));
const address = echo.address();
assert(address && typeof address !== 'string');
const targetPort = address.port;
const gateway = startGateway({ clientRoot: '', connectServerHost: '127.0.0.1', connectServerPort: targetPort, gameServers: [], allowedOrigins: ['http://test.local'] }, { port: 0, testMode: true });
try {
  const url = `http://127.0.0.1:${gateway.port}`;
  assert.equal((await fetch(url + '/health')).status, 200);
  assert.equal((await fetch(url, { headers: { Upgrade: 'websocket', Origin: 'http://test.local' } })).status, 403);
  const Socket = WebSocket as unknown as new(url: string, options: { headers: Record<string, string> }) => WebSocket;
  await new Promise<void>((resolve, reject) => {
    const ws = new Socket(url.replace('http:', 'ws:') + `/?host=127.0.0.1&port=${targetPort}`, { headers: { Origin: 'http://test.local' } });
    const timer = setTimeout(() => { ws.close(); reject(new Error('Echo timed out')); }, 3000);
    ws.binaryType = 'arraybuffer';
    ws.onopen = () => ws.send(new Uint8Array([0xc1, 4, 0xf4, 3]));
    ws.onmessage = event => { try { assert.deepEqual([...new Uint8Array(event.data)], [0xc1, 4, 0xf4, 3]); clearTimeout(timer); ws.close(); resolve(); } catch(e) { reject(e); } };
    ws.onerror = () => { clearTimeout(timer); reject(new Error('WebSocket echo failed')); };
  });
  console.log('PASS configured WebSocket -> TCP -> WebSocket binary echo; unconfigured targets denied; no game server contacted.');
} finally { gateway.stop(true); echo.close(); }

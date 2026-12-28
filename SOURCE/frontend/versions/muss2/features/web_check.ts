import { ChecksumResponsePacket } from '../../shared/packets/ClientToServerPackets';

// Protocol.h PMSG_MAIN_CHECK_SEND. Aligned V56 frame, never a connect-server packet.
export function isCheck(p: DataView) {
  return p.byteLength === 6 && p.getUint8(0) === 0xc1 && p.getUint8(1) === 6 && p.getUint8(2) === 3;
}

type Read = (path: string) => Promise<Response>;
type Result = 'sent' | 'blocked' | 'stale';
const hex = (data: ArrayBuffer) =>
  Array.from(new Uint8Array(data), n => n.toString(16).padStart(2,'0')).join('');

// Web-only content checksum. Never substitute for a required native integrity check.
// The full hash is checked locally before encoding the web protocol's 32-bit field.
export async function webChecksum(request: number, entry: string, get: Read) {
  if (!/^\/assets\/index-[A-Za-z0-9_-]+\.js$/.test(entry)) throw Error('Unknown entry');
  const policy = await get('/assets/pc-check/server.json');
  if (!policy.ok) throw Error('No web profile');
  const site = await policy.json();
  if (site?.version !== 1 || site?.settings?.webPcCheck !== 'web-module-v1' ||
      site.channel !== 20 || site.entry !== entry || typeof site.sha256 !== 'string' ||
      !/^[0-9a-f]{64}$/.test(site.sha256)) throw Error('Unsupported web profile');
  const file = await get(entry);
  if (!file.ok) throw Error('Missing web module');
  const digest = await crypto.subtle.digest('SHA-256',await file.arrayBuffer());
  if (hex(digest) !== site.sha256) throw Error('Module does not match the deployment');
  const domain = new TextEncoder().encode('MUSS2/WebPC/v1');
  const body = new Uint8Array(domain.byteLength + 2 + digest.byteLength);
  body.set(domain);
  new DataView(body.buffer).setUint16(domain.byteLength,request,true);
  body.set(new Uint8Array(digest),domain.byteLength + 2);
  return new DataView(await crypto.subtle.digest('SHA-256',body)).getUint32(0,true);
}

async function installedChecksum(request: number) {
  const script = document.querySelector<HTMLScriptElement>('script[type="module"][src]');
  if (!script || !isSecureContext) throw Error('Missing secure deployment');
  const entry = new URL(script.src);
  if (entry.origin !== location.origin || entry.search || entry.hash) throw Error('Unknown web module');
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(),15000);
  try {
    return await webChecksum(request,entry.pathname,path => fetch(path, {
      mode: 'same-origin', credentials: 'omit', redirect: 'error', signal: ctl.signal,
      cache: path === entry.pathname ? 'force-cache' : 'no-store',
    }));
  } finally {
    clearTimeout(timer);
  }
}

export class WebCheck {
  private pending = new WeakMap<WebSocket, symbol>();
  constructor(private readonly checksum = installedChecksum) {}

  async receive(socket: WebSocket, p: DataView, current: () => boolean,
    send: (packet: DataView) => void): Promise<Result> {
    if (!current() || !isCheck(p)) return 'stale';
    const ticket = Symbol();
    this.pending.set(socket,ticket);
    try {
      const value = await this.checksum(p.getUint16(4,true));
      if (this.pending.get(socket) !== ticket || !current()) return 'stale';
      const response = ChecksumResponsePacket.createPacket();
      response.Checksum = value;
      send(response.buffer);
      return 'sent';
    } catch {
      return this.pending.get(socket) === ticket && current() ? 'blocked' : 'stale';
    } finally {
      if (this.pending.get(socket) === ticket) this.pending.delete(socket);
    }
  }
}

// One record per opted-in game socket. No payload, account, address or reason text.
class Clock {
  constructor(readonly start: number) {}
  accepted = false;
  rx?: number;
  heartbeat?: number;
  gap?: number;
  check?: number;
  code?: number;
  result?: 'pending' | 'blocked' | 'sent';
}
const clocks = new WeakMap<WebSocket, Clock>();

export const sessionClock = {
  open(socket: WebSocket, now = performance.now()) {
    clocks.set(socket, new Clock(now));
  },
  accept(socket: WebSocket | undefined) {
    const c = socket && clocks.get(socket);
    if (c) c.accepted = true;
  },
  accepted(socket: WebSocket) {
    return !!clocks.get(socket)?.accepted;
  },
  received(socket: WebSocket, check: boolean, now = performance.now()) {
    const c = clocks.get(socket);
    if (!c) return;
    c.rx = now;
    if (check) c.check = now;
  },
  sent(socket: WebSocket, now = performance.now()) {
    const c = clocks.get(socket);
    if (!c) return;
    if (c.heartbeat !== undefined) c.gap = Math.max(c.gap ?? 0, now - c.heartbeat);
    c.heartbeat = now;
  },
  checkResult(socket: WebSocket, result: 'pending' | 'blocked' | 'sent') {
    const c = clocks.get(socket);
    if (c) c.result = result;
  },
  closed(socket: WebSocket, code: number) {
    const c = clocks.get(socket);
    if (c) c.code = code;
  },
  summary(socket: WebSocket | undefined, serverExit: boolean, now = performance.now()) {
    const c = socket && clocks.get(socket);
    if (!c) return '';
    const seconds = (n?: number) => n === undefined ? '-' : Math.round(n / 1000);
    const age = (at?: number) => seconds(at === undefined ? undefined : now - at);
    return [serverExit ? 'GS' : 'WS' + (c.code ?? '-'), 'T' + age(c.start), 'H' + age(c.heartbeat),
      'R' + age(c.rx), 'G' + seconds(c.gap), 'C' + age(c.check)].join(' ') +
      (c.result ? ' K' + ({ pending: '?', blocked: '!', sent: '+' }[c.result]) : '');
  },
};

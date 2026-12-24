import { afterEach, expect, it, vi } from 'vitest';
vi.hoisted(() => { const g = globalThis as Record<string, unknown>; g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' }; });
const { loadGameVersion } = await import('@/version');
const { stringToBytes, Xor3Byte } = await import('@/controllers/net');
const { Session } = await import('@/modules/session');
afterEach(() => vi.restoreAllMocks());
it('uses native login and map-change sizes through Session while preserving standard Season 6', async () => {
  const sent: DataView[] = [];
  vi.spyOn(Session, 'sendToGS').mockImplementation(p => { sent.push(p); });
  vi.spyOn(Session, 'connectToGameServer').mockImplementation(() => {});
  vi.spyOn(Session, 'disconnectFromGameServer').mockImplementation(() => {});
  await loadGameVersion('muss2');
  Session.username = 'testuser'; Session.password = 'testpass'; Session.submitLogin();
  expect(sent.at(-1)?.byteLength).toBe(69); expect(sent.at(-1)?.getUint8(1)).toBe(69);
  const frame = new Uint8Array(sent[0].buffer);
  expect([...frame.slice(0, 4)]).toEqual([0xc3, 69, 0xf1, 0x21]);
  const id = stringToBytes('testuser', 10);
  const field = stringToBytes('testpass', 20);
  Xor3Byte(id); Xor3Byte(field);
  expect(frame.slice(4, 24)).toEqual(new Uint8Array([...id, ...id]));
  expect(frame.slice(24, 44)).toEqual(field);
  Session.switchToMapServer('127.0.0.1', 55901, { authCode1: 1, authCode2: 2, authCode3: 3, authCode4: 4 });
  expect(Session.sendServerChangeAuthentication('TestDK')).toBe(true);
  expect(sent.at(-1)?.byteLength).toBe(72); expect(sent.at(-1)?.getUint8(1)).toBe(72); expect(Session.sendServerChangeAuthentication('TestDK')).toBe(false);
  const move=sent.at(-1)!;
  expect(new Uint8Array(move.buffer,16,12)).toEqual(stringToBytes('TestDK',12));
  expect([28,32,36,40].map(i=>move.getUint32(i,true))).toEqual([1,2,3,4]);
  expect(Array.from(new Uint8Array(move.buffer,48,5))).toEqual([52,48,48,48,49]);
  expect(Session.acceptMapEntry()).toBe(false);
  Session.mapTransferResult(1);
  expect(Session.acceptMapEntry()).toBe(true);
  await loadGameVersion('season6'); Session.submitLogin(); expect(sent.at(-1)?.byteLength).toBe(50);
  expect(sent.at(-1)?.getUint8(3)).toBe(1);
  Session.switchToMapServer('127.0.0.1', 55901, { authCode1: 1, authCode2: 2, authCode3: 3, authCode4: 4 });
  expect(Session.sendServerChangeAuthentication('TestDK')).toBe(true); expect(sent.at(-1)?.byteLength).toBe(69);
  const expected=stringToBytes('TestDK',12);Xor3Byte(expected);
  expect(new Uint8Array(sent.at(-1)!.buffer,16,12)).toEqual(expected);
});

it('pins id and port together and never infers an unconfigured siege route', async () => {
  await loadGameVersion('muss2');
  const { gameVersion } = await import('@/version');
  const accepts = gameVersion.protocol.mapTransfer!.accepts;
  expect([[20,55901],[21,55902],[20,55902],[39,55919],[39,55901]].map(([id,port])=>accepts(id,port)))
    .toEqual([true,true,false,false,false]);
});

it('ties a single transfer to its socket, ignores old closes and drops unanswered codes', async () => {
  await loadGameVersion('muss2');
  vi.useFakeTimers();
  const wire=vi.spyOn(Session,'sendToGS').mockImplementation(()=>{});
  const dial=vi.spyOn(Session,'connectToGameServer').mockImplementation(()=>{
    Session.gsSocket={close:vi.fn()} as unknown as WebSocket;
  });
  const lobby=vi.spyOn(Session,'playOnline').mockImplementation(()=>{});
  const move=()=>Session.switchToMapServer('localhost',55901,{authCode1:1,authCode2:2,authCode3:3,authCode4:4});
  try {
    move();
    const old=Session.gsSocket!;
    Session.disconnectFromGameServer();
    move();
    Session.onSocketLost(old);
    Session.mapTransferResult(1);
    expect(Session.acceptMapEntry()).toBe(false);
    expect(Session.sendServerChangeAuthentication('TestDK')).toBe(true);
    expect(Session.sendServerChangeAuthentication('TestDK')).toBe(false);
    Session.mapTransferResult(6);
    expect(Session.transferringMap).toBe(false);
    expect(lobby).toHaveBeenCalledTimes(1);
    move();
    vi.advanceTimersByTime(20001);
    expect(Session.sendServerChangeAuthentication('TestDK')).toBe(false);
    expect(lobby).toHaveBeenCalledTimes(2);
    move();
    Session.onSocketLost(Session.gsSocket!);
    expect(lobby).toHaveBeenCalledTimes(3);
    expect(dial).toHaveBeenCalledTimes(4);
    expect(wire).toHaveBeenCalledTimes(1);
  } finally {
    Session.disconnectFromGameServer();
    vi.useRealTimers();
  }
});

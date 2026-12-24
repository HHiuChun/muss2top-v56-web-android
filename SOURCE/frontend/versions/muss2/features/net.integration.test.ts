import { afterAll, expect, it, vi } from 'vitest';
vi.hoisted(() => {
  const g = globalThis as Record<string, unknown>;
  g.location ??= { href: 'http://localhost/', search: '', hostname: 'localhost', protocol: 'http:' };
});
vi.resetModules();
const { loadGameVersion } = await import('@/version');
await loadGameVersion('muss2');
const { createSocket } = await import('@/controllers/net');
const { installNativeFeatures, nativeFeatures, nativeExtras } = await import('./net');
const {nativeShops}=await import('./net');
const { Session } = await import('@/modules/session');
const { Hero } = await import('@/modules/hero');
const { AppState, UIState } = await import('@/controllers/interface/uiState');
const { runInAction } = await import('mobx');
const { Social } = await import('@/modules/social/social');
const heroNet = await import('@/modules/hero/net');

class Socket extends EventTarget {
  static OPEN = 1;
  readyState = 1;
  binaryType = 'arraybuffer';
  send() {}
  close() { this.readyState = 3; }
  receive(data: Uint8Array) { this.dispatchEvent(new MessageEvent('message', { data: data.slice().buffer })); }
}
vi.stubGlobal('WebSocket', Socket);
vi.useFakeTimers();
installNativeFeatures();
heroNet.installNet();
afterAll(() => { vi.clearAllTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); });
function snapshot(session: number) {
  const bytes = new Uint8Array(44), p = new DataView(bytes.buffer);
  bytes.set([0xc2, 0, 44, 0xf3, 0xe2, 0]); p.setUint32(6, 0x31525453, true); p.setUint8(10, 1);
  p.setUint32(25, session, true); bytes.set(new TextEncoder().encode('TestDK'), 33); return bytes;
}
function socket() { return createSocket({ wsAddress: 'ws://test.local', tcpIP: '127.0.0.1', tcpPort: 55901 }).socket as unknown as Socket; }
it('dispatches fragmented native frames and rejects replies from the old sub socket', () => {
  const old = socket();
  runInAction(() => { Hero.name = 'TestDK'; Session.isOffline = false; AppState.uiState = UIState.World; Session.gsSocket = old as unknown as WebSocket; });
  const bytes = snapshot(99); old.receive(bytes.slice(0, 13)); expect(nativeFeatures.star).toBeNull();
  old.receive(bytes.slice(13)); expect(nativeFeatures.star?.session).toBe(99);
  const next = socket(); runInAction(() => Session.gsSocket = next as unknown as WebSocket);
  expect(nativeFeatures.star).toBeNull(); old.receive(snapshot(99)); expect(nativeFeatures.star).toBeNull();
  next.receive(snapshot(100)); expect(nativeFeatures.star?.session).toBe(100);
});

it('isolates bank balances from Star and from a disconnected sub', () => {
  const old = socket();
  runInAction(() => { Hero.name = 'TestDK'; Session.isOffline = false; AppState.uiState = UIState.World; Session.gsSocket = old as unknown as WebSocket; });
  const bank = new Uint8Array(44), p = new DataView(bank.buffer); bank.set([0xc1, 44, 0xf3, 0xf5]); p.setInt32(4, 123456, true);
  old.receive(bank.slice(0, 5)); expect(nativeExtras.bank).toBeNull(); old.receive(bank.slice(5)); expect(nativeExtras.bank?.[0]).toBe(123456);
  expect(nativeFeatures.star).toBeNull();
  const next = socket(); runInAction(() => Session.gsSocket = next as unknown as WebSocket);
  old.receive(bank); expect(nativeExtras.bank).toBeNull(); p.setInt32(4, 654321, true); next.receive(bank); expect(nativeExtras.bank?.[0]).toBe(654321);
  runInAction(() => Session.disconnectFromGameServer()); expect(nativeExtras.bank).toBeNull();
});

it('routes actual framed native level, point, XP and ten-member party data through installed handlers', () => {
  const current = socket();
  runInAction(() => { Hero.name = 'TestDK'; Hero.charClass = 4; Hero.level = 20; Hero.exp = 100; Session.isOffline = false; AppState.uiState = UIState.World; Session.gsSocket = current as unknown as WebSocket; });
  const p = new DataView(new ArrayBuffer(52)); new Uint8Array(p.buffer).set([0xc1, 52, 0xf3, 5]);
  p.setUint16(4, 21, true); p.setUint32(24, 123456, true); p.setUint32(28, 98765432, true); p.setUint32(44, 76543210, true); p.setUint32(48, 123456789, true);
  current.receive(new Uint8Array(p.buffer)); expect(Hero.level).toBe(21); expect(Hero.points).toBe(123456); expect(Hero.maxHP).toBe(98765432); expect(Hero.exp).toBe(76543210);
  p.setUint8(3, 6); p.setUint8(4, 0x10); p.setUint32(12, 123455, true); p.setUint32(16, 87654321, true); p.setUint32(32, 100000, true);
  current.receive(new Uint8Array(p.buffer)); expect(Hero.str).toBe(100000); expect(Hero.points).toBe(123455); expect(Hero.maxHP).toBe(87654321);
  p.setUint8(4, 0); new Uint8Array(p.buffer).fill(0xee, 5); current.receive(new Uint8Array(p.buffer)); expect(Hero.str).toBe(100000); expect(Hero.points).toBe(123455);
  const xp = new DataView(new ArrayBuffer(16)); new Uint8Array(xp.buffer).set([0xc1, 16, 0x9c]); xp.setUint16(6, 1, true); xp.setUint16(8, 7, true);
  current.receive(new Uint8Array(xp.buffer)); expect(Hero.exp).toBe(76543210 + 65543);
  const party = new DataView(new ArrayBuffer(326)); new Uint8Array(party.buffer).set([0xc2, 1, 70, 0x42, 0, 10]);
  for (let i = 0; i < 10; i++) { const at = 6 + i * 32; new Uint8Array(party.buffer).set(new TextEncoder().encode(`Player${i}`), at); party.setUint8(at + 10, i); party.setInt32(at + 16, 400, true); party.setFloat32(at + 24, 1000000, true); party.setFloat32(at + 28, 2000000, true); }
  current.receive(new Uint8Array(party.buffer)); expect(Social.partyMembers).toHaveLength(10); expect(Social.partyMembers[9].currentHealth).toBe(1000000);
  const positions = new Uint8Array(34); positions.set([194,0,34,243,249,2]);
  positions.set(new TextEncoder().encode('Player9'), 6); positions.set([88,131,135], 17);
  positions.set(new TextEncoder().encode('NotMember'), 20); positions.set([2,10,12], 31);
  current.receive(positions);
  expect(Social.partyMembers).toHaveLength(10);
  expect(Social.partyMembers[9]).toMatchObject({ mapId: 88, x: 131, y: 135, currentHealth: 1000000, index: 9 });
  const next = socket(); runInAction(() => Session.gsSocket = next as unknown as WebSocket); xp.setUint16(8, 999, true); current.receive(new Uint8Array(xp.buffer)); expect(Hero.exp).toBe(76543210 + 65543);
});

it('dispatches native PCPoint stock/prices and does not consume ordinary NPC stock',async()=>{
 const {EventBus}=await import('@/core/eventBus');const normal=vi.fn();EventBus.on('StoreItemList',normal);
 const active=socket();runInAction(()=>{Hero.name='ShopTest';Session.isOffline=false;AppState.uiState=UIState.World;Session.gsSocket=active as unknown as WebSocket;});
 const send=vi.spyOn(Session,'sendToGS').mockImplementation(()=>{});expect(nativeShops.openPc()).toBe(true);
 active.receive(new Uint8Array([0xc1,5,0xd0,6,0]));expect(nativeShops.accepted).toBe(true);
 const stock=new Uint8Array(19);stock.set([0xc2,0,19,0x31,0,1,0,13,0,0,0,0,224]);active.receive(stock);expect(nativeShops.rows).toHaveLength(1);expect(normal).not.toHaveBeenCalled();
 const price=new DataView(new ArrayBuffer(44));new Uint8Array(price.buffer).set([0xc2,0,44,0xf3,0xe9]);price.setInt32(8,1,true);price.setInt32(12,7181,true);price.setInt32(24,4,true);price.setInt32(28,5,true);active.receive(new Uint8Array(price.buffer));expect(nativeShops.priceFor(0)?.value).toBe(5);
 expect(nativeShops.close()).toBe(true);active.receive(stock);expect(normal).toHaveBeenCalledTimes(1);send.mockRestore();EventBus.off('StoreItemList',normal);
});

it('isolates expanded storage and stats by character and active game socket', async () => {
  const { storagePages } = await import('@/modules/inventory/storagePages');
  const { nativeCharacter } = await import('./net');
  const { Economy } = await import('@/modules/economy/economy');
  const active = socket();
  runInAction(() => { Hero.name = 'BagTest'; Session.isOffline = false; AppState.uiState = UIState.World; Session.gsSocket = active as unknown as WebSocket; });
  const list = new Uint8Array(42); list.set([193,42,243,0,0,0,1,1]);
  active.receive(list); expect(storagePages.vaultEnd).toBe(240);
  const enter = new Uint8Array(136); enter.set([193,136,243,3,135,131]); enter[68] = 3;
  active.receive(enter); expect(storagePages.bagEnd).toBe(172);
  const expanded = new Uint8Array([193,12,78,26,4,0,0,0,0,0,0,0]);
  active.receive(expanded); expect(storagePages.bagEnd).toBe(204);
  const stats = new Uint8Array(104); stats.set([193,104,243,243,1]); stats[56] = 38;
  active.receive(stats); expect(nativeCharacter.advanced?.values[0]).toBe(38);
  Economy.setVaultItems([{slot:239, item:{group:14,num:3} as import('@/ecs/world').Item}]);
  expect(Economy.vaultItems[239]?.num).toBe(3);
  runInAction(() => { Hero.name = 'Another'; });
  expect(storagePages.bagEnd).toBe(76); expect(storagePages.vaultEnd).toBe(240);
  expect(nativeCharacter.advanced).toBeNull();
  const next = socket(); runInAction(() => Session.gsSocket = next as unknown as WebSocket);
  active.receive(list); active.receive(expanded); active.receive(stats);
  expect(storagePages.bagEnd).toBe(76); expect(storagePages.vaultEnd).toBe(120);
  expect(nativeCharacter.advanced).toBeNull();
});

it('only applies the local 32-bit quest reward on the active connection', () => {
  const old=socket(), active=socket();
  runInAction(()=>{
    Session.isOffline=false; Hero.name='NativeQuest'; Hero.playerId=5; Hero.points=202;
    AppState.uiState=UIState.World; Session.gsSocket=active as unknown as WebSocket;
  });
  const reward=Uint8Array.of(193,12,163,0x80,5,200,10,0,1,2,3,0);
  old.receive(reward);
  expect(Hero.points).toBe(202);
  reward[4]=6; active.receive(reward);
  expect(Hero.points).toBe(202);
  reward[4]=5; active.receive(reward.slice(0,6));
  expect(Hero.points).toBe(202);
  active.receive(reward.slice(6));
  expect(Hero.points).toBe(197121);
});

it('sends each event ticket at the PC wire offset just once per opening', async()=>{
  const bc=await import('@/modules/events/bloodCastle');
  const ds=await import('@/modules/events/devilSquare');
  const calls:number[][]=[];
  const send=vi.spyOn(Session,'sendToGS').mockImplementation(packet=>{
    calls.push(Array.from(new Uint8Array(packet.buffer,packet.byteOffset,packet.byteLength)));
  });
  try {
    runInAction(()=>{
      Hero.level=33; Hero.charClass=4;
      Hero.items[19]={group:13,num:18,lvl:1,durability:1};
      Hero.items[32]={group:14,num:19,lvl:1,durability:1};
    });
    bc.openBloodCastle();bc.enterBloodCastle(0);bc.enterBloodCastle(0);
    ds.openDevilSquare();ds.enterDevilSquare(0);ds.enterDevilSquare(0);
    expect(calls).toEqual([[193,5,154,1,19],[193,5,144,0,44]]);
  }finally{
    send.mockRestore();
    runInAction(()=>{Hero.items[19]=null;Hero.items[32]=null;});
  }
});

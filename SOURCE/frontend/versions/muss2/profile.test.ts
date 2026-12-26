import { describe, expect, it } from 'vitest';
import { ServerToClientPackets } from './packets';
import { MapChangedPacket } from '../shared/packets/ServerToClientPackets';
import { gameVersion } from './index';

describe('MUSS2 supplied client profile', () => {
  it('uses the configured Windows client version and padded serial', () => {
    expect(gameVersion.id).toBe('muss2');
    expect(gameVersion.label).toBe('Muss2.top');
    expect(gameVersion.useLabelAsPageTitle).toBe(true);
    expect(gameVersion.listTag).toBe('MUSS2');
    expect([...gameVersion.clientVersionBytes]).toEqual([...new TextEncoder().encode('40001')]);
    expect(gameVersion.serialBytes.length).toBe(16);
    expect(new TextDecoder().decode(new Uint8Array(gameVersion.serialBytes)).replace(/\0+$/, '')).toBe('MuKiUCT6');
    expect(gameVersion.features.summoner).toBe(false);
    expect(gameVersion.features.rageFighter).toBe(false);
  });
});

it('uses the current V56 loading poster and character hall only on their own screens', () => {
  expect(gameVersion.data.sceneArt).toEqual({
    loading: '/muss2/loading.png',
    hall: '/muss2/hall.png',
    characterMap: 74,
  });
});

it('sends the two actual DWORD rates separately at GameServer Protocol.h:144',()=>{
 const p=gameVersion.protocol.livePacket!(0xdeadbeef,70123,90654);
 expect(p.byteLength).toBe(16);
 expect(Array.from(new Uint8Array(p.buffer,0,4))).toEqual([0xc3,16,14,0]);
 expect([4,8,12].map(x=>p.getUint32(x,true))).toEqual([0xdeadbeef,70123,90654]);
});
it('uses a bounded desktop camera and adds samples at 1x only',()=>{
 const view=gameVersion.data.desktopView!;
 expect(view.distance).toBe(1000);
 expect(view.fov).toBe(35);
 expect(view.wheelZoom).toEqual({min:15,max:70,step:5,tilt:1.5,backoff:30});
 expect(gameVersion.data.desktopView?.sampleFloor).toBe(1.25);
});

it('has no master progression and sends the exact V56 move row index',()=>{
 expect(gameVersion.features.masterSkills).toBe(false);
 expect(gameVersion.protocol.nativeMoveList).toBe(true);
 expect(gameVersion.protocol.previewMoveGates).toEqual({23:119,24:140});
});

it('dispatches the aligned ten-byte V56 Move.h reply without treating padding as a subcode', () => {
  const definitions = ServerToClientPackets.filter(p => p.Code === 0x1c && Number(p.Length) === 10 && !('SubCode' in p));
  expect(definitions.map(d => d.Name)).toEqual(['MapChanged']);
  for (const pad of [0, 0x0f, 0xcd]) {
    const buffer = new DataView(Uint8Array.of(0xc3, 10, 0x1c, pad, 1, 0, 33, 117, 72, 4).buffer);
    const reply = new MapChangedPacket(buffer);
    expect([reply.IsMapChange, reply.MapNumber, reply.PositionX, reply.PositionY]).toEqual([true, 33, 117, 72]);
    buffer.setUint16(4, 0, true);
    expect(reply.IsMapChange).toBe(false);
  }
});

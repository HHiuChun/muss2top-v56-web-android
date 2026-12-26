import type { LoginPacketFields } from '@/version/contract';

/** SendRequestLogIn (wsclientinline.h:230-241). Protocol.cpp:688 reads 21, only the reply uses 01. */
export function nativeLoginPacket(fields: LoginPacketFields): DataView {
  const { username, password, version, serial, tick } = fields;
  if (username.length !== 10 || password.length !== 20 || version.length !== 5 || serial.length !== 16 || !Number.isInteger(tick) || tick < 0 || tick > 0xffffffff) throw new Error('Invalid native login fields');
  const p = new DataView(new ArrayBuffer(69)), bytes = new Uint8Array(p.buffer);
  bytes.set([0xc3, 69, 0xf1, 0x21]);
  bytes.set(username, 4);
  bytes.set(username, 14);
  bytes.set(password, 24);
  p.setUint32(44, tick, true); bytes.set(version, 48); bytes.set(serial, 53); return p;
}

// Protocol.h:144, CGLiveClientRecv: aligned header then three DWORDs.
export function nativeLivePacket(tick:number,attack:number,magic:number):DataView {
  const packet=new DataView(new ArrayBuffer(16));
  packet.setUint8(0,0xc3);
  packet.setUint8(1,packet.byteLength);
  packet.setUint8(2,0x0e);
  packet.setUint32(4,tick,true);
  packet.setUint32(8,attack,true);
  packet.setUint32(12,magic,true);
  return packet;
}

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

import { expect, it } from 'vitest';
import { packetSocket, rememberPacketSocket } from './packetSource';

it('keeps packet source identity isolated across sub and reconnect sockets', () => {
  const a = new DataView(new ArrayBuffer(4)), b = new DataView(new ArrayBuffer(4));
  const oldSocket = {} as WebSocket, currentSocket = {} as WebSocket;
  expect(packetSocket(a)).toBeUndefined();
  rememberPacketSocket(a, oldSocket); rememberPacketSocket(b, currentSocket);
  expect(packetSocket(a)).toBe(oldSocket); expect(packetSocket(a)).not.toBe(currentSocket);
  expect(packetSocket(b)).toBe(currentSocket);
});

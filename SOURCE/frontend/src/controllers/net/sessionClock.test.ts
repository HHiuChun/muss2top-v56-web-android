import { expect, it } from 'vitest';
import { sessionClock } from './sessionClock';

it('limits pre-world ticks to the accepted socket and records only timing and close status', () => {
  const socket = {} as WebSocket;
  sessionClock.open(socket, 0);
  expect(sessionClock.accepted(socket)).toBe(false);
  sessionClock.accept(socket);
  expect(sessionClock.accepted(socket)).toBe(true);
  expect(sessionClock.accepted({} as WebSocket)).toBe(false);
  sessionClock.received(socket, true, 3000);
  sessionClock.sent(socket, 5000);
  sessionClock.sent(socket, 60000);
  sessionClock.received(socket, false, 62000);
  sessionClock.closed(socket, 1011);
  expect(sessionClock.summary(socket, false, 64000)).toBe('WS1011 T64 H4 R2 G55 C61');
  expect(sessionClock.summary(socket, true, 64000)).toBe('GS T64 H4 R2 G55 C61');
  expect(sessionClock.summary(undefined, true)).toBe('');
  expect(sessionClock.summary({} as WebSocket, false)).toBe('');
});

it('reports a silent socket without inventing a heartbeat or integrity request', () => {
  const s = {} as WebSocket;
  sessionClock.open(s, 0);
  sessionClock.closed(s, 1006);
  expect(sessionClock.summary(s, false, 90000)).toBe('WS1006 T90 H- R- G- C-');
});

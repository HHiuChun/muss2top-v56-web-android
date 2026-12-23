/** Weak metadata lets version handlers reject packets from a superseded game socket. */
const sources = new WeakMap<DataView, WebSocket>();
export function rememberPacketSocket(packet: DataView, socket: WebSocket) { sources.set(packet, socket); }
export function packetSocket(packet: DataView) { return sources.get(packet); }

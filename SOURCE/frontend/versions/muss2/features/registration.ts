import { stringToBytes, Xor3Byte } from '@/controllers/net';
import type { LoginPacketFields } from '@/version/contract';

type Credentials = { id: string; password: string; pin: string };
type Client = Pick<LoginPacketFields, 'version' | 'serial' | 'tick'>;

// RegisterWin.cpp:218 and GS Protocol.cpp:1918. Keep the same printable password alphabet as login.
export function registrationError({ id, password, pin }: Credentials) {
  if (!/^[A-Za-z0-9]{4,10}$/.test(id)) return 'ID cần 4 đến 10 chữ cái không dấu hoặc chữ số.';
  if (!/^[!-~]{1,10}$/.test(password)) return 'Mật khẩu cần 1 đến 10 ký tự, không dấu và không khoảng trắng.';
  if (!/^[0-9]{7}$/.test(pin)) return 'Mã bí mật phải có đúng 7 chữ số.';
}

// wsclientinline.h:247 SendRequestCreate uses three separately padded ten-byte fields.
// The existing session handles the same outer transport as SendRequestLogIn.
export function registrationPacket(input: Credentials, { version, serial, tick }: Client): DataView {
  if (registrationError(input) || version.length !== 5 || serial.length !== 16 ||
      !Number.isInteger(tick) || tick < 0 || tick > 0xffffffff) {
    throw new Error('Invalid registration fields');
  }
  const frame = new DataView(new ArrayBuffer(59));
  const bytes = new Uint8Array(frame.buffer);
  bytes.set([0xc3, 59, 0xf1, 0x12]);
  [input.id, input.password, input.pin].forEach((value, i) => {
    const field = stringToBytes(value, 10);
    Xor3Byte(field);
    bytes.set(field, 4 + i * 10);
    field.fill(0);
  });
  frame.setUint32(34, tick, true);
  bytes.set(version, 38);
  bytes.set(serial, 43);
  return frame;
}

// No serial is echoed. Never retry on a socket with an unresolved request.
export class RegistrationRequest {
  private socket: object | null = null;
  get pending() { return this.socket !== null; }
  begin(socket: object) {
    if (this.pending) return false;
    this.socket = socket;
    return true;
  }
  clear() { this.socket = null; }
  receive(source: object | undefined, p: DataView) {
    if (!this.pending || source !== this.socket || p.byteLength !== 5 ||
        p.getUint8(0) !== 0xc1 || p.getUint8(1) !== 5 ||
        p.getUint8(2) !== 0xf1 || p.getUint8(3) !== 0x12) return;
    const code = p.getUint8(4);
    if (code !== 0 && code !== 1 && code !== 2) return;
    this.clear();
    return code;
  }
}

/** Direct port of the supplied Protect.cpp:45-80 and GameServer/HackCheck.cpp.
 * Same configured peer format; no key search or changes to server checks. */
export function legacyTransport(customerName: string, serial: string) {
  const customer = new Uint8Array(32), identity = new Uint8Array(17);
  customer.set(new TextEncoder().encode(customerName).slice(0, 32));
  identity.set(new TextEncoder().encode(serial).slice(0, 16));
  let combined = 0;
  for (let n = 0; n < customer.length; n++) {
    combined = (combined + (customer[n] ^ identity[n % identity.length])) & 0xffff;
    combined ^= (customer[n] - identity[n % identity.length]) & 0xff;
  }
  const first = (0x63 + (combined & 0xff)) & 0xff;
  const second = (0x91 + (combined >> 8)) & 0xff;
  return {
    encode(data: Uint8Array) { return data.map(value => ((value + second) ^ first) & 0xff); },
    decode(data: Uint8Array) { return data.map(value => ((value ^ first) - second) & 0xff); },
  };
}

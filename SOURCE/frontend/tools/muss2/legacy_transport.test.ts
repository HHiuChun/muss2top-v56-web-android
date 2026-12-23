import { describe, expect, it } from 'vitest';
import { legacyTransport } from './legacy_transport';

describe('existing Windows transport interoperability', () => {
  const transport = legacyTransport('MuKiUCT6', 'MuKiUCT6');
  it('preserves every byte through the existing encode/decode routines', () => {
    const raw = Uint8Array.from({ length: 256 }, (_, i) => i);
    expect(transport.decode(transport.encode(raw))).toEqual(raw);
    expect(raw[0]).toBe(0);
  });
  it('matches the greeting received from the configured GameServer', () => {
    const captured = Uint8Array.from([0x55,0xa2,0x85,0x96,0x95,0xbb,0xbe,0xca,0xc6,0xc6,0xc6,0xc5]);
    const greeting = transport.decode(captured);
    expect([...greeting.slice(0,5)]).toEqual([0xc1,12,0xf1,0,1]);
    expect(new TextDecoder().decode(greeting.slice(7))).toBe('40001');
  });
});

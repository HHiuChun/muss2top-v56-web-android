import { describe, expect, it } from 'vitest';
import { acceptsTarget, type Endpoint } from './gateway_policy';

describe('configured game endpoints', () => {
  const allowed: Endpoint[] = [{ host: '127.0.0.1', port: 44405 }, { host: 'game.example.com', port: 55901 }];
  it('denies every endpoint until a server is configured', () => {
    expect(acceptsTarget([], '127.0.0.1', '44405')).toBe(false);
  });
  it('allows only the exact configured host and port', () => {
    expect(acceptsTarget(allowed, 'GAME.EXAMPLE.COM', '55901')).toBe(true);
    expect(acceptsTarget(allowed, '127.0.0.1', '44405')).toBe(true);
    expect(acceptsTarget(allowed, '127.0.0.1', '22')).toBe(false);
    expect(acceptsTarget(allowed, '169.254.169.254', '80')).toBe(false);
    expect(acceptsTarget(allowed, 'other.example.com', '55901')).toBe(false);
    expect(acceptsTarget(allowed, 'game.example.com', '55901junk')).toBe(false);
  });
});

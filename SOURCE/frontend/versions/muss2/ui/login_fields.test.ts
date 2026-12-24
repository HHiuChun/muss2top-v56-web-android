import { expect, it } from 'vitest';
import { loginInputError } from './login_fields';

it('allows mixed case, leading zeros and printable punctuation up to the native limit', () => {
  expect(loginInputError('Aa00012345', 'Q9!@b#cd$1')).toBeUndefined();
  expect(loginInputError('Test', '')).toBeUndefined(); // shared session checks blank/token logins
});

it('flags oversized fields, whitespace and characters that would lose bytes on the wire', () => {
  for (const value of ['12345678901', ' A99', 'B99 ', 'abc\u00a0', 'ma\u0301', 'Mật', 'a\0b', '🐘']) {
    expect(loginInputError(value, 'sample')).toBeTruthy();
    expect(loginInputError('abc123', value)).toBeTruthy();
  }
});

import { expect, it } from 'vitest';
import { parseGachaCatalog, parseDonationConfig, donationUrl } from './catalog';

it('matches native duplicate gacha group replacement and UTF-8 names', () => {
  const data = '0\n1 1 100 450 850\n2 1 200 900 1700\n1 0 999 999 999\nend\n1\n1 "Nguyên Liệu" 6159 0 0 100 0 0 0 "1"\nend\n2\n1 "Mô tả" 1\nend\n3\nend';
  const rows = parseGachaCatalog(data);
  expect(rows).toHaveLength(2); expect(rows[0]).toMatchObject({ id: 1, name: 'Nguyên Liệu', allowBuy: false, prices: [999, 999, 999] });
  expect(rows[0].items[0]).toMatchObject({ index: 6159, benefit: 100 });
});
it('rejects malformed catalogs instead of inventing prices or dropping rows', () => {
  expect(() => parseGachaCatalog('0\n1 1 -1 450 850\nend')).toThrow();
  expect(() => parseGachaCatalog('0\n1 1 100 450\nend')).toThrow();
});
it('leaves QR payments off until dev fills and enables the public bank configuration', () => {
  expect(parseDonationConfig({ enabled: false })).toBeNull(); expect(parseDonationConfig({ enabled: true, bank: '', number: '' })).toBeNull();
  const config = parseDonationConfig({ enabled: true, bank: 'ACB', number: '01234567', accountName: 'CHU TAI KHOAN', prefix: 'dnt', minimum: 50000 });
  expect(config).not.toBeNull(); if (!config) throw new Error('Missing valid donation config');
  const address = donationUrl(config, 50000, 'tester1'); if (!address) throw new Error('Missing valid QR URL'); const url = new URL(address);
  expect(url.hostname).toBe('api.vietqr.io'); expect(url.searchParams.get('addInfo')).toBe('dnt tester1');
  expect(donationUrl(config, 1, 'tester1')).toBeNull(); expect(donationUrl(config, 50000, 'bad&account')).toBeNull();
});

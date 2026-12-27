import { expect, it, vi } from 'vitest';
import { desktopEntry, readDesktop } from './desktopBytes';

it('only matches the configured local resource and respects explicit opt out', () => {
  const manifest = { 'data/world1/mini_map.ozt': { size: 5, sha: 'a'.repeat(64) } };
  const entry = manifest['data/world1/mini_map.ozt'];
  expect(desktopEntry('./Data/World1/mini_map.OZT', manifest)).toEqual(entry);
  expect(desktopEntry('/Data/World1/mini_map.OZT?rev=2', manifest)).toBeUndefined();
  expect(desktopEntry('https://example.org/Data/World1/mini_map.OZT', manifest)).toBeUndefined();
  expect(desktopEntry('/Data/World1/mini_map.OZT', undefined)).toBeUndefined();
});
it('rejects missing, invalid and different contents even when the byte length matches', async () => {
  const e = { size: 3, sha: 'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad' };
  const get = vi.fn().mockResolvedValueOnce(new Response(null,{status:404})).mockResolvedValueOnce(new Response('xyz',{headers:{'content-encoding':'gzip'}}))
    .mockResolvedValueOnce(new Response('abc',{headers:{'content-encoding':'gzip'}}));
  expect(await readDesktop(e, get)).toBeNull();
  expect(await readDesktop(e, get)).toBeNull();
  expect(Array.from((await readDesktop(e, get))!)).toEqual([97,98,99]);
});

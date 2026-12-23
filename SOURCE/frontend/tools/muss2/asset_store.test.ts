import { afterEach, describe, expect, it } from 'vitest';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { deflateSync } from 'node:zlib';
import { AssetStore, assetPath } from './asset_store';

const temporary: string[] = [];
const fixtureRoot = resolve(fileURLToPath(new URL('../../../analysis/web_asset_tests/', import.meta.url)));
afterEach(() => temporary.splice(0).forEach(p => {
  if (!resolve(p).startsWith(fixtureRoot + sep)) throw new Error('Fixture left its workspace');
  rmSync(p, { recursive: true, force: true });
}));
const root = () => { mkdirSync(fixtureRoot, { recursive: true }); const p = mkdtempSync(join(fixtureRoot, 'assets-')); temporary.push(p); return p; };

describe('public asset paths', () => {
  it('accepts case-insensitive game resources only', () => {
    expect(assetPath('/Data/World1/TerrainHeight.OZB')).toBe('world1/terrainheight.ozb');
    expect(assetPath('/Data/Player/a.bmd')).toBe('player/a.bmd');
  });
  it.each(['/Data/../Main.exe', '/Data/%2e%2e/secret.txt', '/Data/a%5cb.txt', '/Data/a.dll', '/Data/Local/TripleHteam.MU', '/Data/.env', '/other/file.ozj', '/Data/%00x.ozj'])('rejects %s', path => {
    expect(assetPath(path)).toBeNull();
  });
});

describe('official asset store', () => {
  it('serves original files with case-insensitive names without exposing DLLs', () => {
    const p = root(); mkdirSync(join(p, 'World1')); writeFileSync(join(p, 'World1/a.OZJ'), 'image');
    writeFileSync(join(p, 'helper.dll'), 'private'); const store = new AssetStore(p);
    expect(store.read('/Data/world1/A.ozj')?.bytes.toString()).toBe('image');
    expect(store.read('/Data/helper.dll')).toBeNull();
    expect(store.read('/Data/missing.ozj')).toBeNull();
  });
  it('resolves and validates an existing compressed SharedStore alias', () => {
    const p = root(); mkdirSync(join(p, 'SharedStore/blobs'), { recursive: true });
    const original = Buffer.from('sprite payload'); const hash = createHash('sha256').update(new Uint8Array(original)).digest('hex');
    const blob = `${hash}.zbin`; const name = 'Data/Interface/test.ozj';
    const strings = Buffer.from(`${name}\0${blob}\0`); const index = Buffer.alloc(44 + strings.length);
    index.write('MSHARE1'); index.writeUInt32LE(1, 8); index.writeUInt32LE(0, 32);
    index.writeUInt32LE(name.length + 1, 36); index.writeUInt32LE(original.length, 40); index.set(new Uint8Array(strings), 44);
    writeFileSync(join(p, 'SharedStore/aliases.bin'), new Uint8Array(index));
    const compressed = deflateSync(new Uint8Array(original)); const header = Buffer.alloc(24); header.write('MUPACK1\0');
    header.writeUInt32LE(original.length, 8); header.writeUInt32LE(compressed.length, 16); header.writeUInt32LE(1, 20);
    writeFileSync(join(p, 'SharedStore/blobs', blob), new Uint8Array(Buffer.concat([new Uint8Array(header), new Uint8Array(compressed)])));
    const store = new AssetStore(p); expect(store.read('/Data/Interface/test.ozj')?.bytes).toEqual(original);
    expect(store.count).toBe(1);
  });
});

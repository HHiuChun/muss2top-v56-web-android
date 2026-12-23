// Run with bun: tools/muss2/export_assets.ts <output-root>. Never modifies the reference client.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve, sep } from 'node:path';
import { AssetStore } from './asset_store';
import { shipsDataFile } from '../copyData';

const config = JSON.parse(readFileSync('muss2.web.config.json', 'utf8'));
const target = resolve(process.argv[2]);
const output = join(target, 'client-reference', 'Data');
if (existsSync(output)) throw new Error('Asset export already exists; preserve the previous output');
mkdirSync(output, { recursive: true });
const canonical = (name: string) => {
  const parts = name.split('/');
  const top = parts[0];
  const names: Record<string, string> = { interface: 'Interface', effect: 'Effect', logo: 'Logo', local: 'Local', pbr: 'PBR', skill: 'Skill', item: 'Item', monster: 'Monster', player: 'Player' };
  parts[0] = names[top] ?? top.replace(/^world/, 'World').replace(/^object/, 'Object');
  return parts.join('/');
};
const rows: {path: string; bytes: number; etag: string; source: string}[] = [];
for (const [label, source] of [['official', join(config.clientRoot, 'Data')], ['browser_fallback', resolve('Data')]]) {
  if (!existsSync(source)) continue;
  const store = new AssetStore(source);
  for (const name of store.names()) {
    if (!shipsDataFile(canonical(name)) && !/^world(?:87|89|90)\//i.test(name)) continue;
    const file = resolve(output, name);
    if (!file.startsWith(output + sep)) throw new Error('Asset path leaves export directory');
    if (existsSync(file)) continue;
    const resource = store.read('/Data/' + name);
    if (!resource) throw new Error('Indexed resource missing');
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, new Uint8Array(resource.bytes));
    rows.push({ path: 'Data/' + name, bytes: resource.bytes.length, etag: resource.etag, source: label });
  }
}
mkdirSync(join(target, 'KIEM_TRA'), { recursive: true });
writeFileSync(join(target, 'KIEM_TRA/assets_export.json'), JSON.stringify({files: rows, reference_client_unchanged: true}, null, 2));
console.log(JSON.stringify({exported: rows.length, bytes: rows.reduce((sum,r) => sum+r.bytes,0), native_reference_not_modified: true}));

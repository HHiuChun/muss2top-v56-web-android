import process from 'node:process';
import console from 'node:console';
// Run from frontend after building, with paths to dist and the exported Data folder.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
const [dist, data] = process.argv.slice(2);
const index = JSON.parse(readFileSync('versions/muss2/data/desktopFiles.json','utf8'));
const find = (dir, part) => join(dir, readdirSync(dir).find(n => n.toLowerCase() === part) ?? part);
for (const [name, { sha, size }] of Object.entries(index)) {
  const parts = name.split('/');
  const raw = readFileSync(parts[0] === 'data' ? parts.slice(1).reduce(find,data) : join(dist,name));
  if (raw.length !== size || createHash('sha256').update(raw).digest('hex') !== sha)
    throw new Error('Unexpected source ' + name);
  const packed = gzipSync(raw, { level: 7 });
  if (!raw.equals(gunzipSync(packed))) throw new Error(name);
  mkdirSync(join(dist,'assets'), { recursive: true });
  writeFileSync(join(dist,'assets','pc-' + sha + '.bin'),packed);
  console.log(name, raw.length, packed.length);
}

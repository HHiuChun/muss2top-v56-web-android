import { existsSync, lstatSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join, resolve, sep } from 'node:path';
import { createHash } from 'node:crypto';
import { inflateSync } from 'node:zlib';

const EXTENSIONS = new Set(['bmd', 'ozj', 'ozt', 'ozb', 'att', 'map', 'obj', 'jpg', 'jpeg', 'png', 'tga', 'bmp', 'wav', 'ogg', 'mp3', 'ttf', 'woff', 'woff2', 'txt', 'json', 'glb']);
const MAX_FILE = 64 * 1024 * 1024;
const MAX_CACHE = 32 * 1024 * 1024;
const digest = (data: Buffer) => createHash('sha256').update(new Uint8Array(data)).digest('hex');

/** Names are looked up in a pre-indexed resource map, never joined from a URL. */
export function assetPath(url: string): string | null {
  let path: string;
  try { path = decodeURIComponent(url.split('?')[0]); } catch { return null; }
  if (!path.toLowerCase().startsWith('/data/') || /[\\\0]/.test(path)) return null;
  const name = path.slice(6).toLowerCase();
  if (name.split('/').some(part => !part || part === '.' || part === '..' || part.startsWith('.'))) return null;
  return EXTENSIONS.has(name.split('.').pop() || '') ? name : null;
}

type Entry = { path: string; blob?: string; size?: number };
export type Resource = { bytes: Buffer; type: string; etag: string };

export class AssetStore {
  private readonly files = new Map<string, Entry>();
  private readonly cache = new Map<string, { stamp: string; value: Resource }>();
  private cachedBytes = 0;
  readonly root: string;

  constructor(root: string) {
    this.root = resolve(root);
    if (!existsSync(this.root)) throw new Error('Configured client Data folder does not exist');
    this.walk(this.root);
    this.aliases();
  }

  get count() { return this.files.size; }
  names() { return [...this.files.keys()]; }

  private walk(folder: string) {
    if (lstatSync(folder).isSymbolicLink()) throw new Error('Asset folder must not contain symlinks');
    for (const file of readdirSync(folder, { withFileTypes: true })) {
      if (file.name.startsWith('.') || file.name.toLowerCase() === 'sharedstore') continue;
      const path = join(folder, file.name);
      if (file.isSymbolicLink()) throw new Error('Asset folder must not contain symlinks');
      if (file.isDirectory()) this.walk(path);
      else {
        const name = assetPath('/Data/' + path.slice(this.root.length + 1).split(sep).join('/'));
        if (name) this.files.set(name, { path });
      }
    }
  }

  private aliases() {
    const indexFile = join(this.root, 'SharedStore', 'aliases.bin');
    if (!existsSync(indexFile)) return;
    const data = readFileSync(indexFile);
    if (data.length < 24 || data.subarray(0, 7).toString() !== 'MSHARE1') throw new Error('Invalid resource index');
    const count = data.readUInt32LE(8), stringsAt = 24 + count * 20;
    if (stringsAt > data.length) throw new Error('Truncated resource index');
    const string = (offset: number) => {
      const start = stringsAt + offset, end = data.indexOf(0, start);
      if (start < stringsAt || start >= data.length || end < 0) throw new Error('Invalid resource string');
      return data.subarray(start, end).toString('ascii');
    };
    for (let i = 0; i < count; i++) {
      const at = 24 + i * 20;
      const name = assetPath('/' + string(data.readUInt32LE(at + 8)).replaceAll('\\', '/'));
      if (!name || this.files.has(name)) continue;
      const blob = string(data.readUInt32LE(at + 12));
      const size = data.readUInt32LE(at + 16);
      if (!/^[0-9a-f]{64}\.(?:bin|zbin)$/i.test(blob) || size > MAX_FILE) throw new Error('Invalid resource blob');
      const path = join(this.root, 'SharedStore', 'blobs', blob);
      if (lstatSync(path).isSymbolicLink()) throw new Error('Resource blob must not be a symlink');
      this.files.set(name, { path, blob, size });
    }
  }

  read(url: string): Resource | null {
    const name = assetPath(url);
    if (!name) return null;
    const entry = this.files.get(name);
    if (!entry) return null;
    const stat = statSync(entry.path), stamp = `${stat.size}:${stat.mtimeMs}`;
    const cached = this.cache.get(name);
    if (cached?.stamp === stamp) {
      this.cache.delete(name); this.cache.set(name, cached); return cached.value;
    }
    if (stat.size > MAX_FILE) throw new Error('Resource exceeds size limit');
    let bytes = readFileSync(entry.path);
    if (entry.blob) {
      if (bytes.subarray(0, 8).toString() === 'MUPACK1\0') {
        if (bytes.length < 24 || bytes.readUInt32LE(8) !== entry.size || bytes.readUInt32LE(16) !== bytes.length - 24 || bytes.readUInt32LE(20) !== 1) throw new Error('Invalid packed resource');
        bytes = inflateSync(new Uint8Array(bytes.subarray(24)), { maxOutputLength: MAX_FILE });
      }
      if (bytes.length !== entry.size || digest(bytes) !== entry.blob.split('.')[0]) throw new Error('Resource content mismatch');
    }
    const ext = name.split('.').pop() || '';
    const type = ({ png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg', json: 'application/json', txt: 'text/plain; charset=utf-8', mp3: 'audio/mpeg', ogg: 'audio/ogg', wav: 'audio/wav', ttf: 'font/ttf', woff2: 'font/woff2' } as Record<string, string>)[ext] || 'application/octet-stream';
    const value = { bytes, type, etag: '"' + digest(bytes) + '"' };
    if (cached) { this.cachedBytes -= cached.value.bytes.length; this.cache.delete(name); }
    while (this.cachedBytes + bytes.length > MAX_CACHE && this.cache.size) {
      const oldest = this.cache.keys().next().value;
      if (oldest === undefined) break;
      const entry = this.cache.get(oldest);
      if (!entry) break;
      this.cachedBytes -= entry.value.bytes.length; this.cache.delete(oldest);
    }
    if (bytes.length <= MAX_CACHE) { this.cache.set(name, { stamp, value }); this.cachedBytes += bytes.length; }
    return value;
  }
}

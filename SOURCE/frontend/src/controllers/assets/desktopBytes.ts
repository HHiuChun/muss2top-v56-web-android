// Lossless copies of selected large, immutable files only. A missing or
// stale pack (including a mixed deployment) always falls back to the source.
type Entry = { readonly size: number; readonly sha: string };
type Index = Readonly<Record<string, Entry>>;
let installed: Index | undefined;
export function installDesktopFiles(files: Index) {
  if (typeof DecompressionStream !== 'undefined' && globalThis.crypto?.subtle
    && typeof location !== 'undefined' && !new URLSearchParams(location.search).has('nogz')) installed = files;
}

export function desktopEntry(url: string, files = installed): Entry | undefined {
  const name = url.replace(/^\.?\//, '').toLowerCase();
  return files && Object.hasOwn(files,name) ? files[name] : undefined;
}
export const desktopUrl = (e: Entry) => '/assets/pc-' + e.sha + '.bin';

export async function readDesktop(e: Entry, get = fetch): Promise<Uint8Array | null> {
  try {
    const res = await get(desktopUrl(e));
    if (!res.ok || !res.body) return null;
    const buf = res.headers.get('content-encoding') === 'gzip'
      ? await res.arrayBuffer() : await new Response(res.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    if (buf.byteLength !== e.size) return null;
    const hash = new Uint8Array(await crypto.subtle.digest('SHA-256',buf));
    if (Array.from(hash,x => x.toString(16).padStart(2,'0')).join('') !== e.sha) return null;
    return new Uint8Array(buf);
  } catch {
    return null;
  }
}

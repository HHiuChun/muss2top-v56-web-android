import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import type { Plugin, ViteDevServer, PreviewServer } from 'vite';
import { AssetStore } from './asset_store';

/** Read-only bridge to the official client's resources, mounted on the web origin. */
export function muss2Assets(): Plugin {
  const mount = (server: ViteDevServer | PreviewServer) => {
    const config = JSON.parse(readFileSync(join(process.cwd(), 'muss2.web.config.json'), 'utf8'));
    const assets = new AssetStore(join(config.clientRoot, 'Data'));
    const fallbackRoot = join(process.cwd(), 'Data');
    const fallback = existsSync(fallbackRoot) ? new AssetStore(fallbackRoot) : null;
    server.middlewares.use((req, res, next) => {
      if (!req.url?.toLowerCase().startsWith('/data/')) return next();
      if (req.method !== 'GET' && req.method !== 'HEAD') { res.statusCode = 405; return res.end(); }
      try {
        const file = assets.read(req.url) ?? fallback?.read(req.url);
        if (!file) { res.statusCode = 404; return res.end('Resource not found'); }
        res.setHeader('Content-Type', file.type); res.setHeader('X-Content-Type-Options', 'nosniff');
        res.setHeader('ETag', file.etag); res.setHeader('Cache-Control', 'no-cache');
        if (req.headers['if-none-match'] === file.etag) { res.statusCode = 304; return res.end(); }
        res.setHeader('Content-Length', file.bytes.length);
        return res.end(req.method === 'HEAD' ? undefined : file.bytes);
      } catch { res.statusCode = 500; return res.end('Resource unavailable'); }
    });
  };
  return { name: 'muss2-official-assets', configureServer: mount, configurePreviewServer: mount };
}

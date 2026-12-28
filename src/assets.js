// The files of public/, and a version that changes when any of them does.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';

export const KINDS = { js: 'text/javascript; charset=utf-8', css: 'text/css; charset=utf-8', svg: 'image/svg+xml', png: 'image/png', woff2: 'font/woff2', ttf: 'font/ttf', pfb: 'application/octet-stream', bin: 'application/octet-stream', wasm: 'application/wasm', txt: 'text/plain; charset=utf-8', webmanifest: 'application/manifest+json' };

const root = new URL('../public/', import.meta.url), hash = createHash('sha256');
export const files = new Map();
for (const f of readdirSync(root, { recursive: true, withFileTypes: true }).filter(f => f.isFile()).map(f => `${f.parentPath}/${f.name}`.slice(root.pathname.length).replace(/^\/+/, '')).sort()) {
  const type = KINDS[f.split('.').pop()];
  if (!type) continue;
  const body = readFileSync(new URL(f, root));
  files.set(f, { body, type, packed: {} });
  hash.update(f).update(body);
}
export const version = hash.digest('hex').slice(0, 10);
/** The scripts that every page needs. The browser fetches them together instead of one after the other. */
export const scripts = [...files.keys()].filter(f => /^js\/(?!example)/.test(f) || /^vendor\/(preact|hooks|htm)\.js$/.test(f));

/** What a page may load: only the site's own files. */
export const POLICY = ["default-src 'none'", "script-src 'self' 'wasm-unsafe-eval'", "style-src 'self'", "font-src 'self' data:", "img-src 'self' blob: data:", "connect-src 'self'", "worker-src 'self'", "manifest-src 'self'", "base-uri 'none'", "form-action 'self'"].join('; ');

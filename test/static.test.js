// The edition of plain files: everything a page asks for is there.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';

const root = new URL('../', import.meta.url), dist = new URL('dist/', root), read = f => readFileSync(new URL(f, dist), 'utf8');
const build = env => execFileSync(process.execPath, ['scripts/static.js'], { cwd: root, env: { ...process.env, SITE_URL: '', CONTACT_EMAIL: '', OPERATOR_NAME: '', RENDER_EXTERNAL_URL: '', ...env } });
const PAGES = ['index.html', 'en/index.html', 'odigos/index.html', 'guide/index.html', 'app/index.html', 'example/index.html', 'privacy/index.html', 'terms/index.html', '404.html'];
/** The file that a web host would answer with. */
const fileFor = (address, base) => { const p = decodeURI(new URL(address, 'https://x.gr' + base).pathname); assert.ok(p.startsWith(base), address); const f = p.slice(base.length); return f === '' || f.endsWith('/') ? f + 'index.html' : f; };

for (const base of ['/', '/fakelos/']) test(`every link leads to a file, at ${base}`, () => {
  build({ SITE_URL: 'https://fakelos.example' + base, CONTACT_EMAIL: 'me@example.com', OPERATOR_NAME: 'Μαρία <b>' });
  for (const page of PAGES) {
    const html = read(page), links = [...html.matchAll(/(?:href|src)="([^"]+)"/g)].map(m => m[1].replaceAll('&#38;', '&')).filter(a => !/^(https?:|mailto:|#)/.test(a));
    assert.ok(links.length > 20, page);
    for (const a of links) {
      const file = fileFor(a, base), at = a.split('#')[1];
      assert.ok(existsSync(new URL(file, dist)), `${page}: ${a}`);
      if (at) assert.ok(read(file).includes(` id="${at}"`), `${page}: nothing at ${a}`);
    }
    // Asked as yes or no, because a failed match prints the whole page.
    assert.equal(/undefined|\[object|NaN| on\w+="|style="/.test(html), false, page); assert.ok(html.includes('http-equiv="Content-Security-Policy"'), page); assert.equal((html.match(/<script(?! type="(module|application\/json)")/g) || []).length, 0, 'no scripts inside the page');
    assert.deepEqual(links.filter(l => /\/(login|signup|account|api)$/.test(l)), [], page); assert.ok(!html.includes('Μαρία <b>'), 'the owner’s name is written as text');
  }
  assert.match(read('privacy/index.html'), /me@example\.com/); assert.match(read('index.html'), new RegExp(`<link rel="canonical" href="https://fakelos.example${base}">`)); assert.match(read('index.html'), /content="https:\/\/fakelos\.example\/(fakelos\/)?share-el\.png"/);
  for (const f of ['en', 'guide']) assert.match(read(f + '/index.html'), /<html lang="en">/); assert.match(read('odigos/index.html'), new RegExp(`<html lang="el">[^]*<link rel="alternate" hreflang="en" href="https://fakelos.example${base}guide/">`)); assert.match(read('sitemap.xml'), new RegExp(`<loc>https://fakelos.example${base}en/</loc>`));
  const manifest = JSON.parse(read('site.webmanifest')); assert.equal(manifest.start_url, base + 'app/'); for (const i of manifest.icons) assert.ok(existsSync(new URL(fileFor(i.src, base), dist)));
});

test('what is kept for use without a connection exists, and is all that the pages load', () => {
  build({});
  const sw = read('sw.js'), kept = [...sw.matchAll(/^const (?:FIRST|MORE) = (\[.*\]);$/gm)].flatMap(m => JSON.parse(m[1])), version = readdirSync(new URL('a/', dist));
  assert.equal(version.length, 1, 'no files of an earlier build'); assert.ok(kept.length > 30);
  for (const a of kept) assert.ok(existsSync(new URL(fileFor(a, '/'), dist)), a);
  // Every script and font, except the ones that only some PDFs need and the reader for photos, which is kept once it has been used.
  const all = readdirSync(new URL('a/', dist), { recursive: true, withFileTypes: true }).filter(f => f.isFile() && /\.(js|css|woff2|ttf)$/.test(f.name)).map(f => `${f.parentPath}/${f.name}`.split('/dist')[1]).filter(f => !f.includes('/pdf-fonts/') && !f.includes('/pdf-wasm/') && !f.includes('/ocr/'));
  assert.deepEqual(all.filter(f => !kept.includes(f)), []);
});

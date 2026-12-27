// Writes dist/: the site as plain files, for any web host. No server, no database, no accounts:
// every folder stays on its host's own device.
//   SITE_URL   the address it will have, for links and shared previews. Render fills in its own.
//              It may have a folder too: https://example.gr/fakelos
//   CONTACT_EMAIL, OPERATOR_NAME   shown on the privacy page and the terms
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { langOf } from '../public/js/env.js';
import { POLICY, files, scripts, version } from '../src/assets.js';
import { shell } from '../src/shell.js';

const env = process.env, root = new URL('../', import.meta.url), out = new URL('dist/', root);
const address = new URL((env.SITE_URL || env.RENDER_EXTERNAL_URL || 'http://localhost:4000').replace(/\/*$/, '/')), base = address.pathname, site = address.href.slice(0, -1);
const config = { accounts: false, mail: false, contact: (env.CONTACT_EMAIL || '').trim(), operator: (env.OPERATOR_NAME || '').trim() };
const put = async (path, body) => { const u = new URL(path, out); await mkdir(new URL('.', u), { recursive: true }); await writeFile(u, body); };

await rm(out, { recursive: true, force: true });
for (const [name, { body }] of files) await put(`a/${version}/${name}`, body);
for (const name of ['share-el.png', 'share-en.png', 'icon-192.png', 'icon-512.png']) await put(name, files.get(name).body);
await put('favicon.svg', files.get('icon.svg').body);
await put('site.webmanifest', JSON.stringify({ ...JSON.parse(files.get('site.webmanifest').body), start_url: base + 'app/', scope: base, icons: [192, 512].map(n => ({ src: `${base}icon-${n}.png`, sizes: `${n}x${n}`, type: 'image/png' })) }));

const pages = { '/': 'index.html', '/en': 'en/index.html', '/odigos': 'odigos/index.html', '/guide': 'guide/index.html', '/app': 'app/index.html', '/example': 'example/index.html', '/privacy': 'privacy/index.html', '/terms': 'terms/index.html', '/404': '404.html' };
for (const [path, file] of Object.entries(pages)) await put(file, shell({ path, lang: langOf(path) || 'el', mode: 'files', base, config, site, version, scripts, policy: POLICY }));
await put('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${site}/sitemap.xml\n`);
await put('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/en/', '/odigos/', '/guide/', '/privacy/', '/terms/'].map(p => `<url><loc>${site}${p}</loc></url>`).join('')}</urlset>\n`);

const kept = n => `${base}a/${version}/${n}`;
const first = [...Object.values(pages).filter(f => f !== '404.html').map(f => base + f.replace('index.html', '')), base + 'site.webmanifest', ...scripts.map(kept), ...['js/example.js', 'css/site.css', 'fonts/text.woff2', 'fonts/title.woff2', 'icon.svg'].map(kept)];
const more = ['vendor/pdf-lib.js', 'vendor/fontkit.js', 'vendor/pako.js', 'fonts/pdf-regular.ttf', 'fonts/pdf-bold.ttf', 'vendor/pdf.js', 'vendor/pdf.worker.js'].map(kept);
const sw = await readFile(new URL('./sw.js', import.meta.url), 'utf8');
await put('sw.js', Object.entries({ VERSION: `${Date.now().toString(36)}-${version}`, BASE: base, FIRST: first, MORE: more }).map(([k, v]) => `const ${k} = ${JSON.stringify(v)};\n`).join('') + sw);
console.log(`Site written to dist/ for ${site}/`);

// The HTML around every page. The server uses it for each visit, and scripts/static.js once for each file.
import { env, speak } from '../public/js/env.js';
import { Foot, Legal, Lost, Top } from '../public/js/pages/frame.js';
import { Landing } from '../public/js/pages/landing.js';
import { html } from '../public/js/ui.js';

const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const EMPTY = new Set(['path', 'input', 'img', 'br', 'hr']);

/** Turns the parts of a page that has no state into text. */
export function write(v) {
  if (v === null || v === undefined || typeof v === 'boolean') return '';
  if (Array.isArray(v)) return v.map(write).join('');
  if (typeof v !== 'object') return esc(v);
  const { type, props } = v;
  if (typeof type === 'function') return write(type(props));
  const said = Object.entries(props).map(([k, x]) => (k === 'children' || x === null || x === undefined || typeof x === 'function' || (x === false && k[4] !== '-') ? '' : x === true && k[4] !== '-' ? ` ${k}` : ` ${k}="${esc(x)}"`)).join('');
  return EMPTY.has(type) ? `<${type}${said}/>` : `<${type}${said}>${write(props.children)}</${type}>`;
}

/**
 * @param {object} o path, lang, mode ('server' or 'files'), base, config, me (what the account holds, or null),
 *   site (the address without a slash at the end), version and scripts (of public/), and policy for pages without a server
 */
export function shell({ path, lang, mode = 'server', base = '/', config, me = null, site, version, scripts, policy = '' }) {
  speak(lang); env.mode = mode; env.base = base; // nothing below waits, so another request cannot change the language half-way
  const t = env.t, landing = path === '/' || path === '/en', legal = path === '/privacy' || path === '/terms', lost = path === '/404', work = /^\/(app|example)/.test(path), has = !!me?.properties.length, a = `${base}a/${version}`;
  const address = site + (lang === 'en' ? (mode === 'files' ? '/en/' : '/en') : '/');
  const main = landing ? html`<${Landing} has=${has} config=${config} />` : legal ? html`<${Legal} which=${path.slice(1)} config=${config} />` : lost ? html`<${Lost} />` : html`<main id="main" class=${work ? 'desk' : 'page'}>${work && html`<div class="wrap"><p class="wait">${t.loading}</p></div>`}</main>`;
  const body = write([html`<${Top} me=${me?.user || null} has=${has} config=${config} path=${path} />`, main, html`<${Foot} config=${config} />`]);
  // Files are written once for everybody, so a page without a language of its own takes the reader's when it starts.
  const boot = JSON.stringify({ mode, base, lang: mode === 'files' && !landing ? '' : lang, config, me }).replace(/</g, '\\u003c');
  return `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
${policy && `<meta http-equiv="Content-Security-Policy" content="${esc(policy)}">\n`}<title>${esc(landing ? t.title.home : t.brand)}</title>
${landing ? `<meta name="description" content="${esc(t.title.homeText)}">
<link rel="canonical" href="${esc(address)}">
<link rel="alternate" hreflang="el" href="${esc(site)}/"><link rel="alternate" hreflang="en" href="${esc(site + (mode === 'files' ? '/en/' : '/en'))}"><link rel="alternate" hreflang="x-default" href="${esc(site)}/">
<meta property="og:type" content="website"><meta property="og:url" content="${esc(address)}"><meta property="og:site_name" content="${esc(t.brand)}">
<meta property="og:title" content="${esc(t.l.h1)}"><meta property="og:description" content="${esc(t.title.homeText)}"><meta property="og:image" content="${esc(site)}/share-${lang}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : legal ? '' : '<meta name="robots" content="noindex">'}
<meta name="theme-color" content="#1d4fa8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0f2b60" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${a}/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${a}/icon-180.png"><link rel="manifest" href="${base}site.webmanifest">
<link rel="preload" href="${a}/fonts/title.woff2" as="font" type="font/woff2" crossorigin><link rel="preload" href="${a}/fonts/text.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="${a}/css/site.css">
${scripts.map(f => `<link rel="modulepreload" href="${a}/${f}">`).join('')}
<script type="module" src="${a}/js/main.js"></script>
</head>
<body>
<div id="app">${body}</div>
<script type="application/json" id="boot">${boot}</script>
<noscript><p class="plan">${lang === 'el' ? 'Ο φάκελος χρειάζεται JavaScript. Ενεργοποιήστε το στις ρυθμίσεις του browser.' : 'The file needs JavaScript. Turn it on in your browser’s settings.'}</p></noscript>
</body>
</html>`;
}

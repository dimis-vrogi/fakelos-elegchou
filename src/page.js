// Writes the HTML of each address. The first page and the legal pages come complete, the rest fill in the browser.
import { env, speak } from '../public/js/env.js';
import { Foot, Legal, Top } from '../public/js/pages/frame.js';
import { Landing } from '../public/js/pages/landing.js';
import { html } from '../public/js/ui.js';
import { everything, publicConfig, publicUser } from './api.js';
import { config } from './config.js';
import { scripts, version } from './http.js';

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

const PAGES = /^\/(en|app(\/\w+(\/send)?)?|example|login|signup|forgot|reset|verify|account|admin|privacy|terms)?$/;

export async function page(path, user, wanted) {
  const known = PAGES.test(path), landing = path === '/' || path === '/en', lang = path === '/en' ? 'en' : path === '/' ? 'el' : user?.lang || (wanted === 'en' ? 'en' : 'el');
  const me = user ? await everything(user) : null, settings = publicConfig(), legal = path === '/privacy' || path === '/terms';
  speak(lang); env.preview = false; // nothing below waits, so another request cannot change the language half-way
  const t = env.t, title = landing ? t.title.home : t.brand;
  const main = landing ? html`<${Landing} has=${!!me?.properties.length} />` : legal ? html`<${Legal} which=${path.slice(1)} config=${settings} />` : html`<main id="main" class=${/^\/(app|example)/.test(path) ? 'desk' : 'page'}></main>`;
  const body = write([html`<${Top} me=${user && publicUser(user)} has=${!!me?.properties.length} config=${settings} path=${path} />`, main, html`<${Foot} config=${settings} />`]);
  const boot = JSON.stringify({ lang, config: settings, me }).replace(/</g, '\\u003c'), a = `/a/${version}`;
  return {
    status: known ? 200 : 404,
    html: `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title>
${landing ? `<meta name="description" content="${esc(t.title.homeText)}">
<link rel="canonical" href="${esc(config.url + (lang === 'en' ? '/en' : '/'))}">
<link rel="alternate" hreflang="el" href="${esc(config.url)}/"><link rel="alternate" hreflang="en" href="${esc(config.url)}/en"><link rel="alternate" hreflang="x-default" href="${esc(config.url)}/">
<meta property="og:type" content="website"><meta property="og:url" content="${esc(config.url + (lang === 'en' ? '/en' : '/'))}"><meta property="og:site_name" content="${esc(t.brand)}">
<meta property="og:title" content="${esc(t.l.h1)}"><meta property="og:description" content="${esc(t.title.homeText)}"><meta property="og:image" content="${esc(config.url)}/share-${lang}.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : legal ? '' : '<meta name="robots" content="noindex">'}
<meta name="theme-color" content="#1d4fa8" media="(prefers-color-scheme: light)"><meta name="theme-color" content="#0f2b60" media="(prefers-color-scheme: dark)">
<link rel="icon" href="${a}/icon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="${a}/icon-180.png"><link rel="manifest" href="/site.webmanifest">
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
</html>`,
  };
}

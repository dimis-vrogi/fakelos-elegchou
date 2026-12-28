// Starts the page and shows the right view for the address.
import { env, langOf, link, pageOf, speak } from './env.js';
import { Account, Admin, Forgot, LogIn, Reset, SignUp, Verify } from './pages/account.js';
import { AllProperties, Bars, Folder, NewProperty, Restore, Saving, Tabs } from './pages/folder.js';
import { Foot, Legal, Lost, Top } from './pages/frame.js';
import { Guide } from './pages/guide.js';
import { Landing } from './pages/landing.js';
import { Send } from './pages/send.js';
import { call, count, find, leaveExample, openExample, set, start, state, subscribe, sweep, toast } from './store.js';
import { html, render, useEffect, useLayoutEffect, useState } from './ui.js';

const boot = JSON.parse(document.getElementById('boot').textContent);
env.mode = boot.mode; env.base = boot.base || '/';

/* The language that was picked last. The first page has an address for each language, so there the address decides. */
const saved = () => { try { return localStorage.getItem('fakelos-lang'); } catch { return null; } };
const remember = lang => {
  try { localStorage.setItem('fakelos-lang', lang); } catch { /* private window */ }
  if (env.mode === 'server') document.cookie = `fakelos-lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`;
};
speak(env.mode === 'preview' ? saved() || (/^el/.test(navigator.language || '') ? 'el' : 'en') : env.mode === 'files' && !boot.lang ? saved() || 'el' : boot.lang);

const here = () => pageOf(location);
let show = () => {};
// People who use a screen reader or the keyboard start at the top of the new page.
const arrive = () => requestAnimationFrame(() => { const m = document.getElementById('main'); if (m && !m.contains(document.activeElement)) { m.tabIndex = -1; m.focus({ preventScroll: true }); } });
const go = (path, instead) => {
  const to = link(path);
  // The preview sits in a frame whose address may only change behind the # sign.
  if (env.mode === 'preview' && !instead) { if (location.hash !== to) location.hash = to; } else history[instead ? 'replaceState' : 'pushState'](null, '', to);
  show(); scrollTo(0, 0); arrive();
};

function Work({ path }) {
  const [, , id, what] = path.split('/');
  // A property that was deleted, or an old link: back to the list.
  useEffect(() => { sweep(id); });
  useEffect(() => { if (state.ready && here().path === path && id && id !== 'new' && !find(id)) go('/app', true); });
  if (!state.ready) return html`<p class="wait">${env.t.loading}</p>`;
  const p = id === 'new' ? null : find(id) || (state.properties.length === 1 ? state.properties[0] : null);
  if (!state.properties.length || id === 'new') return html`${state.properties.length > 0 && html`<${Tabs} at="new" />`}<${NewProperty} go=${go} />`;
  if (p && what === 'send') return html`<${Tabs} at=${p.id} /><${Send} key=${p.id} p=${p} />`;
  if (p) return html`<${Tabs} at=${p.id} /><${Folder} key=${p.id} p=${p} />`;
  return html`<${Tabs} at="" /><${AllProperties} />`;
}

const Toast = () => { const x = state.toast; return html`<div class="toasts" role="status">${x && html`<div class="toast"><span>${env.t.err[x.text] || x.text}</span>${x.undo && html`<button type="button" onClick=${x.undo}>${env.t.b.undo}</button>`}</div>`}</div>`; };

/** The twelve requirements on paper, for a walk through the property. */
async function printList() {
  try {
    const [{ makeList }, { saveFile }] = await Promise.all([import('./makepdf.js'), import('./save.js')]), ok = await saveFile(env.lang === 'el' ? 'lista-elegchou.pdf' : 'inspection-checklist.pdf', await makeList(env.lang), 'application/pdf');
    if (!ok) toast(ok === null ? env.t.s.noSave : env.t.s.declined);
  } catch (e) { toast(e.code || 'any'); }
}

function App() {
  const [, tick] = useState(0), { path, at } = here(), own = langOf(path);
  // The back button may lead to the same page in the other language.
  if (own && own !== env.lang && (env.mode !== 'preview' || path !== '/')) speak(own);
  const t = env.t, landing = path === '/' || path === '/en', guide = !!own && !landing, work = /^\/(app|example)(\/|$)/.test(path), has = state.mode !== 'example' && (state.properties.length > 0 || state.onDevice > 0);
  // At once, not after the first paint: what loads in between would never be shown.
  useLayoutEffect(() => { show = () => tick(n => n + 1); return subscribe(show); }, []);
  useEffect(() => {
    document.documentElement.lang = env.lang;
    const p = work ? find(path.split('/')[2]) : null;
    if (env.mode !== 'preview') document.title = landing ? t.title.home : guide ? t.g.title : p?.data.name ? `${p.data.name}, ${t.brand}` : t.brand;
    if (at && own) document.getElementById(at)?.scrollIntoView();
  }, [path, at, env.lang]);
  // The example lives at its own address. Leaving it by any link brings the real folder back.
  useEffect(() => {
    if (path === '/example') import('./example.js').then(m => m.example()).then(openExample).then(() => go('/app', true)).catch(e => { console.error(e); go('/', true); });
    else if (state.mode === 'example' && !work) leaveExample();
  }, [path]);
  const onLang = () => { const lang = env.lang === 'el' ? 'en' : 'el'; speak(lang); remember(lang); if (state.user) call('PATCH', '/api/me', { lang }).catch(() => {}); show(); };
  const Pages = { '/login': LogIn, '/signup': SignUp, '/forgot': Forgot, '/reset': Reset, '/verify': Verify, '/account': Account, '/admin': Admin }, One = state.config.accounts && Pages[path];
  const main = landing ? html`<${Landing} has=${has} config=${state.config} onList=${printList} />`
    : guide ? html`<${Guide} has=${has} onList=${printList} />`
    : work ? html`<main id="main" class="desk"><div class="wrap"><${Bars} go=${go} /><${Saving} />${path === '/example' ? html`<p class="wait">${t.loading}</p>` : html`<${Work} path=${path} />`}</div></main>`
    : path === '/privacy' || path === '/terms' ? html`<${Legal} which=${path.slice(1)} config=${state.config} />`
    : One ? html`<${One} go=${go} key=${path} />` : html`<${Lost} />`;
  return html`<${Top} me=${state.user} has=${state.properties.length > 0} config=${state.config} path=${path} onLang=${onLang} />${main}<${Foot} config=${state.config} />${state.restore && html`<${Restore} go=${go} />`}<${Toast} />`;
}

document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download') || a.classList.contains('skip')) return;
  const href = a.getAttribute('href'), u = new URL(href, location.href);
  if (env.mode === 'preview' ? !href.startsWith('#') : !u.protocol.startsWith('http') || u.origin !== location.origin || !u.pathname.startsWith(env.base) || /^\/(api|cal|a)\//.test(u.pathname)) return;
  e.preventDefault();
  if (a.dataset.lang) { remember(a.dataset.lang); speak(a.dataset.lang); }
  // Whoever goes on from an English address keeps English on the next visit too.
  else if (langOf(here().path) && env.lang !== (saved() || 'el')) remember(env.lang);
  state.wish = a.dataset.open || '';
  const { path, at } = pageOf(u);
  go(path + (env.mode === 'server' ? u.search : '') + (at && '#' + at));
  if (at) requestAnimationFrame(() => { const e = document.getElementById(at); if (!e) return; e.scrollIntoView(); e.tabIndex = -1; e.focus({ preventScroll: true }); });
});
addEventListener('popstate', () => show());
addEventListener('hashchange', () => show());

set({ config: boot.config });
const started = start(boot.me);
render(html`<${App} />`, document.getElementById('app'));
started.then(() => {
  if (env.mode !== 'server' || boot.me) return;
  let seen; try { seen = sessionStorage.getItem('seen'); sessionStorage.setItem('seen', '1'); } catch { seen = '1'; }
  if (!seen) count('visit');
});

/* Plain files also work without a connection: the first visit keeps the pages, and a started folder keeps the PDF parts too. */
if (env.mode === 'files') {
  addEventListener('beforeinstallprompt', e => { e.preventDefault(); set({ install: e }); });
  addEventListener('appinstalled', () => set({ install: null }));
}
if (env.mode === 'files' && 'serviceWorker' in navigator) addEventListener('load', () => {
  navigator.serviceWorker.register(env.base + 'sw.js', { scope: env.base }).then(() => navigator.serviceWorker.ready).then(r => {
    const more = () => { if (state.mode === 'device' && state.properties.length) { r.active?.postMessage('more'); if (navigator.standalone) navigator.storage?.persist?.().catch(() => {}); stop(); } }, stop = subscribe(more);
    more();
  }).catch(() => {});
});

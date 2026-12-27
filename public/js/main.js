// Starts the page and shows the right view for the address.
import { env, home, link, speak } from './env.js';
import { Account, Admin, Forgot, LogIn, Reset, SignUp, Verify } from './pages/account.js';
import { AllProperties, Bars, Folder, NewProperty, Saving, Tabs } from './pages/folder.js';
import { Foot, Legal, Lost, Top } from './pages/frame.js';
import { Landing } from './pages/landing.js';
import { Send } from './pages/send.js';
import { call, count, find, leaveExample, openExample, set, start, state, subscribe } from './store.js';
import { html, render, useEffect, useLayoutEffect, useState } from './ui.js';

const boot = JSON.parse(document.getElementById('boot').textContent), SECTIONS = ['rules', 'faq'];
env.preview = !!boot.preview;
const remember = lang => { try { localStorage.setItem('fakelos-lang', lang); } catch { /* private window */ } if (!env.preview) document.cookie = `fakelos-lang=${lang}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === 'https:' ? '; Secure' : ''}`; };
if (env.preview) { let saved; try { saved = localStorage.getItem('fakelos-lang'); } catch { /* private window */ } speak(saved || (/^el/.test(navigator.language || '') ? 'el' : 'en')); } else speak(boot.lang);

const here = () => {
  if (!env.preview) return { path: location.pathname, at: location.hash.slice(1) };
  const h = location.hash.slice(1);
  return SECTIONS.includes(h) ? { path: '/', at: h } : { path: '/' + h.replaceAll('-', '/'), at: '' };
};
let show = () => {};
// People who use a screen reader or the keyboard start at the top of the new page.
const arrive = () => requestAnimationFrame(() => { const m = document.getElementById('main'); if (m && !m.contains(document.activeElement)) { m.tabIndex = -1; m.focus({ preventScroll: true }); } });
const go = (path, instead) => {
  if (env.preview) { const h = link(path); if (instead) history.replaceState(null, '', h); else if (location.hash !== h) location.hash = h; show(); scrollTo(0, 0); return arrive(); }
  history[instead ? 'replaceState' : 'pushState'](null, '', path); show(); scrollTo(0, 0); arrive();
};

function Work({ path }) {
  const [, , id, what] = path.split('/');
  // A property that was deleted, or an old link: back to the list.
  useEffect(() => { if (state.ready && here().path === path && id && id !== 'new' && !find(id)) go('/app', true); });
  if (!state.ready) return html`<p class="wait">${env.t.loading}</p>`;
  const p = id === 'new' ? null : find(id) || (state.properties.length === 1 ? state.properties[0] : null);
  if (!state.properties.length || id === 'new') return html`${state.properties.length > 0 && html`<${Tabs} at="new" />`}<div class="folder one"><${NewProperty} go=${go} /></div>`;
  if (p && what === 'send') return html`<${Tabs} at=${p.id} /><${Send} key=${p.id} p=${p} />`;
  if (p) return html`<${Tabs} at=${p.id} /><${Folder} key=${p.id} p=${p} />`;
  return html`<${Tabs} at="" /><${AllProperties} />`;
}

const Toast = () => { const x = state.toast; return html`<div class="toasts" role="status">${x && html`<div class="toast"><span>${env.t.err[x.text] || x.text}</span>${x.undo && html`<button type="button" onClick=${x.undo}>${env.t.b.undo}</button>`}</div>`}</div>`; };

function App() {
  const [, tick] = useState(0), { path, at } = here(), t = env.t, landing = path === '/' || path === '/en', work = /^\/(app|example)(\/|$)/.test(path);
  // At once, not after the first paint: what loads in between would never be shown.
  useLayoutEffect(() => { show = () => tick(n => n + 1); return subscribe(show); }, []);
  useEffect(() => {
    document.documentElement.lang = env.lang;
    const p = work ? find(path.split('/')[2]) : null;
    if (!env.preview) document.title = landing ? t.title.home : p?.data.name ? `${p.data.name}, ${t.brand}` : t.brand;
    if (at && landing) document.getElementById(at)?.scrollIntoView();
  }, [path, at, env.lang]);
  // The example lives at its own address. Leaving it by any link brings the real folder back.
  useEffect(() => {
    if (path === '/example') import('./example.js').then(m => m.example()).then(openExample).then(() => go('/app', true)).catch(e => { console.error(e); go('/', true); });
    else if (state.mode === 'example' && !work) leaveExample();
  }, [path]);
  const onLang = () => { const lang = env.lang === 'el' ? 'en' : 'el'; speak(lang); remember(lang); if (state.user) call('PATCH', '/api/me', { lang }).catch(() => {}); show(); };
  const Pages = { '/login': LogIn, '/signup': SignUp, '/forgot': Forgot, '/reset': Reset, '/verify': Verify, '/account': Account, '/admin': Admin }, One = state.config.accounts && Pages[path];
  const main = landing ? html`<${Landing} has=${state.mode !== 'example' && (state.properties.length > 0 || state.onDevice > 0)} />`
    : work ? html`<main id="main" class="desk"><div class="wrap"><${Bars} go=${go} /><${Saving} />${path === '/example' ? html`<p class="wait">${t.loading}</p>` : html`<${Work} path=${path} />`}</div></main>`
    : path === '/privacy' || path === '/terms' ? html`<${Legal} which=${path.slice(1)} config=${state.config} />`
    : One ? html`<${One} go=${go} key=${path} />` : html`<${Lost} />`;
  return html`<${Top} me=${state.user} has=${state.properties.length > 0} config=${state.config} path=${path} onLang=${onLang} />${main}<${Foot} config=${state.config} /><${Toast} />`;
}

document.addEventListener('click', e => {
  const a = e.target.closest?.('a[href]');
  if (!a || e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || a.target || a.hasAttribute('download')) return;
  if (a.dataset.lang) { remember(a.dataset.lang); speak(a.dataset.lang); }
  state.wish = a.dataset.open || '';
  if (env.preview) {
    if (!a.getAttribute('href').startsWith('#') || a.classList.contains('skip')) return;
    e.preventDefault();
    const h = a.getAttribute('href').slice(1);
    if (SECTIONS.includes(h)) { location.hash = h; show(); document.getElementById(h)?.scrollIntoView(); } else go('/' + h.replaceAll('-', '/'));
  } else {
    const u = new URL(a.href);
    if (!u.protocol.startsWith('http') || u.origin !== location.origin || /^\/(api|cal)\//.test(u.pathname) || a.classList.contains('skip')) return;
    if (u.pathname === location.pathname && u.hash) return;
    e.preventDefault();
    go(u.pathname + u.search + u.hash);
    if (u.hash) requestAnimationFrame(() => document.getElementById(u.hash.slice(1))?.scrollIntoView());
  }
});
addEventListener('popstate', () => show());
addEventListener('hashchange', () => env.preview && show());

set({ config: boot.config });
const started = start(boot.me);
render(html`<${App} />`, document.getElementById('app'));
started.then(() => { if (!env.preview && !boot.me) { let seen; try { seen = sessionStorage.getItem('seen'); sessionStorage.setItem('seen', '1'); } catch { seen = '1'; } if (!seen) count('visit'); } });

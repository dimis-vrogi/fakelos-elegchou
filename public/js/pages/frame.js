// The top bar and the foot of every page. No state in here, so the server can write it too.
import { env, home, link } from '../env.js';
import { html } from '../ui.js';

const Folder = () => html`<svg class="logo" viewBox="0 0 32 26" aria-hidden="true"><path class="l1" d="M1 4a3 3 0 013-3h7l3 4h14a3 3 0 013 3v14a3 3 0 01-3 3H4a3 3 0 01-3-3z" /><path class="l2" d="M5 9h22v12H5z" /><path class="l3" d="M11.5 15l3.2 3.2 6-6" /></svg>`;

export function Top({ me, has, config, path, onLang }) {
  const t = env.t, landing = path === '/' || path === '/en', other = env.lang === 'el' ? '/en' : '/';
  return html`<header class="top"><a class="skip" href="#main">${t.nav.skip}</a><div class="wrap">
    <a class="brand" href=${home()}><${Folder} />${t.brand}</a>
    <nav aria-label=${t.nav.main}>
      ${landing && html`<a class="wide-only" href=${home('rules')}>${t.nav.rules}</a><a class="wide-only" href=${home('faq')}>${t.nav.faq}</a>`}
      ${(has || me) && !path.startsWith('/app') && html`<a href=${link('/app')}>${t.nav.file}</a>`}
      ${onLang && !landing ? html`<button type="button" lang=${env.lang === 'el' ? 'en' : 'el'} onClick=${onLang}>${t.other}</button>` : html`<a href=${link(other)} lang=${env.lang === 'el' ? 'en' : 'el'} hreflang=${env.lang === 'el' ? 'en' : 'el'} data-lang=${env.lang === 'el' ? 'en' : 'el'}>${t.other}</a>`}
      ${config.accounts && (me ? html`${me.admin && html`<a class="wide-only" href="/admin">${t.nav.admin}</a>`}<a href="/account">${t.nav.account}</a>` : html`<a href="/login">${t.nav.login}</a>`)}
    </nav></div></header>`;
}

export function Foot({ config }) {
  const t = env.t;
  return html`<footer class="foot"><div class="wrap"><p>${t.foot.free}</p><nav aria-label=${t.nav.foot}><a href=${link('/privacy')}>${t.foot.privacy}</a><a href=${link('/terms')}>${t.foot.terms}</a>${config.contact && html`<a href=${'mailto:' + config.contact}>${t.foot.contact}: ${config.contact}</a>`}</nav></div></footer>`;
}

export function Legal({ which, config }) {
  const [[h, first], ...rest] = env.t[which](config.contact, config.operator, config.accounts);
  return html`<main id="main" class="page"><div class="wrap text"><h1>${h}</h1>${first.map(p => html`<p>${p}</p>`)}${rest.map(([title, list]) => html`<h2>${title}</h2>${list.map(p => html`<p>${p}</p>`)}`)}</div></main>`;
}

export const Lost = () => html`<main id="main" class="page"><div class="wrap text"><h1>${env.t.lost.h}</h1><p>${env.t.lost.p}</p><p><a class="go" href=${home()}>${env.t.lost.go}</a></p></div></main>`;

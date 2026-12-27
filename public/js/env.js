// The language, and the kind of site we are in.
import { TEXT } from './text.js';

export const env = {
  lang: 'el', t: TEXT.el,
  // server: accounts and a database behind the pages. files: plain files on any web host.
  // preview: one single page, where the pages live behind the # sign.
  mode: 'server',
  base: '/', // where the site starts on its host
};
export const speak = lang => { env.lang = lang === 'en' ? 'en' : 'el'; env.t = TEXT[env.lang]; };

/** Pages with an address for each language, so that a search finds both. Elsewhere the reader's own choice counts. */
const TWINS = [{ el: '/', en: '/en' }, { el: '/odigos', en: '/guide' }];
export const twins = path => TWINS.find(t => t.el === path || t.en === path);
export const langOf = path => { const t = twins(path); return t ? (t.el === path ? 'el' : 'en') : ''; };

/** The address of a page. A property's own address ends in #id where no server could answer for it. */
export function link(path) {
  const [page, anchor = ''] = path.split('#'), [, name = '', ...rest] = page.split('/');
  if (env.mode === 'preview') return '#' + (anchor && (!name || name === 'en') ? anchor : [name, ...rest, anchor].filter(Boolean).join('-'));
  if (env.mode === 'files') return `${env.base}${name && name + '/'}${anchor || rest.length ? '#' + (anchor || rest.join('-')) : ''}`;
  return path;
}

const SECTIONS = ['rules', 'faq'];
/** The other way round: which page an address stands for. */
export function pageOf({ pathname = '/', hash = '' }) {
  const h = hash.replace(/^#/, '');
  if (env.mode === 'preview') {
    const [first, ...rest] = h.split('-');
    return SECTIONS.includes(h) ? { path: TWINS[0][env.lang], at: h } : twins('/' + first) ? { path: '/' + first, at: rest.join('-') } : { path: '/' + h.replaceAll('-', '/'), at: '' };
  }
  if (env.mode === 'server') return { path: pathname, at: h };
  const page = '/' + pathname.slice(env.base.length).replace(/(index\.html)?$/, '').replace(/\/+$/, '');
  return page === '/app' && h ? { path: '/app/' + h.replaceAll('-', '/'), at: '' } : { path: page, at: h };
}

const own = page => (anchor = '') => link(page[env.lang] + (anchor && '#' + anchor));
export const home = own(TWINS[0]), guide = own(TWINS[1]);

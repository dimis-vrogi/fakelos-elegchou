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

/** The address of a page. A property's own address ends in #id where no server could answer for it. */
export function link(path) {
  const [page, anchor = ''] = path.split('#'), [, name = '', ...rest] = page.split('/');
  if (env.mode === 'preview') return '#' + (anchor || [name, ...rest].filter(Boolean).join('-'));
  if (env.mode === 'files') return `${env.base}${name && name + '/'}${anchor || rest.length ? '#' + (anchor || rest.join('-')) : ''}`;
  return path;
}

const SECTIONS = ['rules', 'faq'];
/** The other way round: which page an address stands for. */
export function pageOf({ pathname = '/', hash = '' }) {
  const h = hash.replace(/^#/, '');
  if (env.mode === 'preview') return SECTIONS.includes(h) ? { path: env.lang === 'en' ? '/en' : '/', at: h } : { path: '/' + h.replaceAll('-', '/'), at: '' };
  if (env.mode === 'server') return { path: pathname, at: h };
  const page = '/' + pathname.slice(env.base.length).replace(/(index\.html)?$/, '').replace(/\/+$/, '');
  return page === '/app' && h ? { path: '/app/' + h.replaceAll('-', '/'), at: '' } : { path: page, at: h };
}

export const home = (anchor = '') => link((env.lang === 'en' ? '/en' : '/') + (anchor && '#' + anchor));

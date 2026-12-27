// The language and the kind of page we are in. The server sets this for each page it writes.
import { TEXT } from './text.js';

export const env = { lang: 'el', t: TEXT.el, preview: false };
export const speak = lang => { env.lang = lang === 'en' ? 'en' : 'el'; env.t = TEXT[env.lang]; };

/** The private preview has one address, so there the pages live behind the # sign. */
export const link = path => (env.preview ? '#' + path.replace(/^\/#?/, '').replaceAll('/', '-') : path);
export const home = (anchor = '') => link((env.lang === 'en' && !env.preview ? '/en' : '/') + (anchor && '#' + anchor));

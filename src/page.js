// Which page an address gets, for the visitor who asks.
import { langOf } from '../public/js/env.js';
import { everything, publicConfig } from './api.js';
import { config } from './config.js';
import { scripts, version } from './http.js';
import { shell } from './shell.js';

const PAGES = /^\/(en|odigos|guide|app(\/\w+(\/send)?)?|example|login|signup|forgot|reset|verify|account|admin|privacy|terms)?$/;

export async function page(path, user, wanted) {
  const lang = langOf(path) || user?.lang || (wanted === 'en' ? 'en' : 'el'), me = user ? await everything(user) : null;
  return { status: PAGES.test(path) ? 200 : 404, html: shell({ path, lang, config: publicConfig(), me, site: config.url, version, scripts }) };
}

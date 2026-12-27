// Puts the parts together. server.js starts it, and the tests start it with their own settings.
import { createServer } from 'node:http';
import { api, calendarFor } from './api.js';
import { whoIs } from './auth.js';
import { check, config } from './config.js';
import { checkFileKey, same, sha } from './crypto.js';
import * as db from './db.js';
import { Fail, asset, cookies, guard, json, limit, address, send, version } from './http.js';
import { daily, schedule } from './jobs.js';
import { page } from './page.js';

async function answer(req, res) {
  const url = new URL(req.url, 'http://site'), path = url.pathname;
  guard(res);
  if (path === '/healthz') return send(req, res, 200, 'text/plain; charset=utf-8', 'ok');
  if (path.startsWith('/api/')) return api(req, res, url);
  if (path === '/jobs/daily' && req.method === 'POST') {
    limit('jb:' + address(req), 30, 60);
    if (config.jobKey.length < 20 || !same(sha(String(req.headers['x-job-key'] || '')), sha(config.jobKey))) throw new Fail('any', 403);
    return json(req, res, await daily());
  }
  if (req.method !== 'GET' && req.method !== 'HEAD') throw new Fail('any', 405);
  const kept = path.match(/^\/a\/(\w+)\/(.+)$/);
  if (kept) return asset(req, res, decodeURIComponent(kept[2]), kept[1] === version);
  if (/^\/(share-(el|en)\.png|icon-(180|192|512)\.png|site\.webmanifest)$/.test(path)) return asset(req, res, path.slice(1), false);
  // The edition of plain files leaves a worker in the browser for use without a connection. If this address
  // used to be that edition, this retires the worker, because pages with an account must not stay in its cache.
  if (path === '/sw.js') return send(req, res, 200, 'text/javascript; charset=utf-8', "addEventListener('install',()=>skipWaiting());addEventListener('activate',e=>e.waitUntil(caches.keys().then(l=>Promise.all(l.map(n=>caches.delete(n)))).then(()=>registration.unregister())))");
  if (path === '/favicon.ico') return asset(req, res, 'icon.svg', false);
  if (path === '/robots.txt') return send(req, res, 200, 'text/plain; charset=utf-8', `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${config.url}/sitemap.xml\n`);
  if (path === '/sitemap.xml') return send(req, res, 200, 'application/xml; charset=utf-8', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${['/', '/en', '/odigos', '/guide', '/privacy', '/terms'].map(p => `<url><loc>${config.url}${p}</loc></url>`).join('')}</urlset>\n`);
  const cal = path.match(/^\/cal\/([\w-]{20,60})\.ics$/);
  if (cal) { limit('cl:' + address(req), 120, 60); return send(req, res, 200, 'text/calendar; charset=utf-8', await calendarFor(cal[1])); }
  const user = await whoIs(req), out = await page(path, user, cookies(req)['fakelos-lang']);
  if (user?.renew) res.setHeader('Set-Cookie', user.renew);
  return send(req, res, out.status, 'text/html; charset=utf-8', out.html);
}

export async function begin() {
  check();
  await db.open();
  await checkFileKey();
  const server = createServer((req, res) => {
    answer(req, res).catch(e => {
      const known = e instanceof Fail;
      if (!known) console.error(req.method, req.url.split('?')[0], e);
      if (res.headersSent) return res.destroy();
      // What is left of a refused upload is thrown away, so that the answer still arrives.
      req.resume();
      json(req, res, { error: known ? e.code : 'any' }, known ? e.status : 500).catch(() => res.destroy());
    });
  });
  server.requestTimeout = 120_000;
  await new Promise((yes, no) => { server.once('error', no); server.listen(config.port, yes); });
  schedule();
  const end = async () => { await new Promise(r => { server.close(r); server.closeIdleConnections(); setTimeout(r, 8000).unref(); }); await db.close(); };
  return { server, port: server.address().port, end };
}

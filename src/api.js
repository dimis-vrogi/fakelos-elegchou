import { ITEMS, MAX_FILE, MAX_FILES, clean, cleanCheck, review, sniff } from '../public/js/rules.js';
import { calendar } from '../public/js/ics.js';
import * as auth from './auth.js';
import { config } from './config.js';
import { newId, seal, unseal } from './crypto.js';
import * as db from './db.js';
import { Fail, address, json, limit, readBody, readJson } from './http.js';

const MAX_PROPERTIES = 100;
const FILE = `json_build_object('id', f.id, 'item', f.item, 'name', f.name, 'mime', f.mime, 'size', f.size, 'pages', f.pages, 'check', f.verdict, 'at', to_char(f.created_at at time zone 'Europe/Athens', 'YYYY-MM-DD'))`;

export const propertiesOf = userId => db.rows(`select p.id, p.data,
    coalesce((select json_agg(${FILE} order by f.created_at, f.id) from ~files f where f.property_id = p.id and f.deleted_at is null), '[]') as files
  from ~properties p where p.user_id = $1 and p.deleted_at is null order by p.created_at, p.id`, [userId]);

export const publicUser = u => ({ email: u.email, lang: u.lang, remind: u.remind, verified: !!u.verified_at, calendar: `${config.url}/cal/${u.cal}.ics`, admin: !!config.admin && u.email === config.admin });
export const publicConfig = () => ({ accounts: true, mail: config.mail, contact: config.contact, operator: config.operator });
export const everything = async u => ({ user: publicUser(u), properties: await propertiesOf(u.id) });

const own = async (user, id, extra = 'and deleted_at is null') => {
  const p = await db.one(`select id, data from ~properties where id = $1 and user_id = $2 ${extra}`, [id, user.id]);
  if (!p) throw new Fail('any', 404);
  return p;
};
const changesFrom = async req => { const c = clean(await readJson(req)); if (!c) throw new Fail('any'); return c; };
const fileName = v => String(v || '').replace(/[\u0000-\u001f\u007f/\\]/g, ' ').trim().slice(0, 120) || 'file';

const COUNTED = ['visit', 'example', 'start', 'signup', 'pdf', 'zip', 'letter', 'notice'];
const add = name => db.run('insert into ~counts (day, name, n) values (current_date, $1, 1) on conflict (day, name) do update set n = ~counts.n + 1', [name]);

/* Each route: [method, address, needs an account, what it does]. */
const routes = [
  ['POST', /^\/api\/signup$/, 0, async ({ req, res }) => { const u = await auth.signUp(req, res, await readJson(req)); await add('signup'); return [await everything(u), 201]; }],
  ['POST', /^\/api\/login$/, 0, async ({ req, res }) => [await everything(await auth.logIn(req, res, await readJson(req)))]],
  ['POST', /^\/api\/logout$/, 0, async ({ res, user }) => [await auth.logOut(res, user)]],
  ['POST', /^\/api\/forgot$/, 0, async ({ req }) => [await auth.forgot(req, await readJson(req))]],
  ['POST', /^\/api\/reset$/, 0, async ({ req, res }) => [await everything(await auth.reset(req, res, await readJson(req)))]],
  ['POST', /^\/api\/verify$/, 0, async ({ req }) => [await auth.verify(await readJson(req))]],
  ['POST', /^\/api\/count\/([a-z]+)$/, 0, async ({ req, id }) => { limit('ct:' + address(req), 120, 60); if (COUNTED.includes(id) && id !== 'signup') await add(id); return [null]; }],

  ['GET', /^\/api\/me$/, 1, async ({ user }) => [await everything(user)]],
  ['PATCH', /^\/api\/me$/, 1, async ({ req, user }) => {
    const b = await readJson(req);
    if (typeof b.remind === 'boolean') await db.run('update ~users set remind = $1 where id = $2', [b.remind, user.id]);
    if (b.lang) await db.run('update ~users set lang = $1 where id = $2', [auth.langOf(b.lang), user.id]);
    return [null];
  }],
  ['POST', /^\/api\/me\/verify$/, 1, async ({ user }) => [await auth.verifyAgain(user)]],
  ['POST', /^\/api\/me\/password$/, 1, async ({ req, user }) => [await auth.changePassword(user, await readJson(req))]],
  ['POST', /^\/api\/me\/delete$/, 1, async ({ req, res, user }) => [await auth.deleteAccount(res, user, await readJson(req))]],

  ['POST', /^\/api\/properties$/, 1, async ({ req, user }) => {
    const data = await changesFrom(req), id = newId();
    const made = await db.run(`insert into ~properties (id, user_id, data) select $1, $2, $3 where (select count(*) from ~properties where user_id = $2 and deleted_at is null) < ${MAX_PROPERTIES}`, [id, user.id, data]);
    if (!made) throw new Fail('props', 409);
    return [{ id, data, files: [] }, 201];
  }],
  ['PATCH', /^\/api\/properties\/(\w+)$/, 1, async ({ req, user, id }) => {
    const data = await changesFrom(req);
    // Only the changed fields are merged in, so two open devices don't undo each other.
    if (!(await db.run('update ~properties set data = data || $1, updated_at = now() where id = $2 and user_id = $3 and deleted_at is null', [data, id, user.id]))) throw new Fail('any', 404);
    return [null];
  }],
  ['DELETE', /^\/api\/properties\/(\w+)$/, 1, async ({ user, id }) => { await own(user, id); await db.run('update ~properties set deleted_at = now() where id = $1', [id]); return [null]; }],
  ['POST', /^\/api\/properties\/(\w+)\/restore$/, 1, async ({ user, id }) => { await own(user, id, ''); await db.run('update ~properties set deleted_at = null where id = $1', [id]); return [null]; }],

  ['POST', /^\/api\/properties\/(\w+)\/files$/, 1, async ({ req, user, id, query }) => {
    limit('fl:' + user.id, 300, 60);
    const item = query.get('item'), pages = Math.min(2000, Math.max(1, Number.parseInt(query.get('pages'), 10) || 1));
    if (!ITEMS.includes(item)) throw new Fail('any');
    await own(user, id);
    const body = await readBody(req, MAX_FILE), mime = sniff(body);
    if (!mime) throw new Fail('type', 415);
    const fid = newId(), sealed = seal(fid, body);
    const f = await db.tx(async c => {
      await c.q('select pg_advisory_xact_lock($1)', [user.id]);
      const [room] = await c.q(`select (select count(*) from ~files where property_id = $1 and deleted_at is null) as mine,
        (select coalesce(sum(f.size), 0) from ~files f join ~properties p on p.id = f.property_id where p.user_id = $2) as account,
        (select coalesce(sum(size), 0) from ~files) as site`, [id, user.id]);
      if (room.mine >= MAX_FILES) throw new Fail('many', 409);
      if (room.account + body.length > config.accountMb * 1048576) throw new Fail('space', 409);
      if (room.site + body.length > config.siteMb * 1048576) throw new Fail('full', 507);
      return (await c.q(`with f as (insert into ~files (id, property_id, item, name, mime, size, pages, body) values ($1, $2, $3, $4, $5, $6, $7, $8) returning *) select ${FILE} as f from f`, [fid, id, item, fileName(query.get('name')), mime, body.length, pages, sealed]))[0].f;
    });
    return [f, 201];
  }],
  ['GET', /^\/api\/files\/(\w+)$/, 1, async ({ res, user, id }) => {
    const f = await db.one('select f.id, f.mime, f.name, f.body from ~files f join ~properties p on p.id = f.property_id where f.id = $1 and p.user_id = $2', [id, user.id]);
    if (!f) throw new Fail('any', 404);
    const body = unseal(f.id, f.body);
    res.writeHead(200, { 'Content-Type': f.mime, 'Content-Length': body.length, 'Cache-Control': 'no-store', 'Content-Security-Policy': "default-src 'none'; sandbox", 'Content-Disposition': `attachment; filename*=UTF-8''${encodeURIComponent(f.name).replace(/['()*]/g, c => '%' + c.charCodeAt(0).toString(16))}` });
    res.end(body);
  }],
  ['PUT', /^\/api\/files\/(\w+)$/, 1, async ({ req, user, id }) => {
    limit('fl:' + user.id, 300, 60);
    const body = await readBody(req, MAX_FILE), mime = sniff(body);
    if (!mime) throw new Fail('type', 415);
    // Only for a photo that was turned: it keeps its kind, so its size hardly changes.
    const f = await db.one(`update ~files f set body = $1, size = $2, verdict = null from ~properties p where p.id = f.property_id and f.id = $3 and p.user_id = $4 and f.deleted_at is null and f.mime = $5 and $2 <= f.size * 2 + 200000 returning ${FILE} as f`, [seal(id, body), body.length, id, user.id, mime]);
    if (!f) throw new Fail('any', 404);
    return [f.f];
  }],
  // What the browser found in the file. It only concerns the host's own folder, so the host's browser may say it.
  ['PATCH', /^\/api\/files\/(\w+)$/, 1, async ({ req, user, id }) => {
    limit('ck:' + user.id, 600, 60);
    const check = cleanCheck((await readJson(req)).check);
    if (!check) throw new Fail('any');
    if (!(await db.run('update ~files f set verdict = $1 from ~properties p where p.id = f.property_id and f.id = $2 and p.user_id = $3 and f.deleted_at is null', [check, id, user.id]))) throw new Fail('any', 404);
    return [null];
  }],
  ['DELETE', /^\/api\/files\/(\w+)$/, 1, async ({ user, id }) => { await flag(user, id, 'now()'); return [null]; }],
  ['POST', /^\/api\/files\/(\w+)\/restore$/, 1, async ({ user, id }) => { await flag(user, id, 'null'); return [null]; }],

  ['GET', /^\/api\/admin$/, 2, async () => {
    const users = await db.rows(`select u.id, u.email, to_char(u.created_at, 'YYYY-MM-DD') as since, to_char(u.seen_at, 'YYYY-MM-DD') as seen, (select count(*) from ~properties p where p.user_id = u.id and p.deleted_at is null) as properties from ~users u order by u.id desc limit 500`);
    const all = await db.rows(`select p.data, coalesce((select json_agg(json_build_object('item', f.item, 'check', f.verdict)) from ~files f where f.property_id = p.id and f.deleted_at is null), '[]') as files from ~properties p where p.deleted_at is null`);
    const [sum] = await db.rows('select (select count(*) from ~users) as users, (select count(*) from ~files where deleted_at is null) as files, (select coalesce(sum(size), 0) from ~files) as bytes');
    const uses = await db.rows('select name, sum(n) as n from ~counts where day > current_date - 30 group by name');
    return [{ ...sum, properties: all.length, complete: all.filter(p => !review(p.data, p.files).bad.length).length, limit: config.siteMb * 1048576, uses: Object.fromEntries(uses.map(u => [u.name, Number(u.n)])), list: users }];
  }],
  ['POST', /^\/api\/admin\/link\/(\d+)$/, 2, async ({ id }) => [{ url: await auth.resetLinkFor(Number(id)) }]],
];

async function flag(user, id, value) {
  if (!(await db.run(`update ~files f set deleted_at = ${value} from ~properties p where p.id = f.property_id and f.id = $1 and p.user_id = $2`, [id, user.id]))) throw new Fail('any', 404);
}

export async function api(req, res, url) {
  // A page on another site cannot set this header without asking first, and the answer to that is no.
  const origin = req.headers.origin;
  if (req.method !== 'GET' && (req.headers['x-fakelos'] !== '1' || (origin && !(URL.canParse(origin) && new URL(origin).host === req.headers.host)))) throw new Fail('any', 403);
  for (const [method, pattern, level, work] of routes) {
    const m = req.method === method && url.pathname.match(pattern);
    if (!m) continue;
    const user = await auth.whoIs(req);
    if (level && !user) throw new Fail('auth', 401);
    if (level === 2 && !user.admin) throw new Fail('any', 404);
    if (user?.renew) res.setHeader('Set-Cookie', user.renew);
    const out = await work({ req, res, user, id: m[1], query: url.searchParams });
    if (res.headersSent) return; // the route sent a file by itself
    return json(req, res, out[0] ?? { ok: true }, out[1] || 200);
  }
  throw new Fail('any', 404);
}

/** The private calendar address. */
export async function calendarFor(cal) {
  const u = await db.one('select id, lang from ~users where cal = $1', [cal]);
  if (!u) throw new Fail('any', 404);
  return calendar(await propertiesOf(u.id), u.lang, config.url + '/app');
}

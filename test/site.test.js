// The whole server against a real PostgreSQL. Set TEST_DATABASE_URL to run it; everything in its schema is erased.
import assert from 'node:assert/strict';
import { existsSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test } from 'node:test';
import { addDays, today } from '../public/js/rules.js';

const url = process.env.TEST_DATABASE_URL, skip = url ? false : 'TEST_DATABASE_URL is not set', outbox = join(tmpdir(), `fakelos-mail-${process.pid}.jsonl`);
Object.assign(process.env, { DATABASE_URL: url || '', DB_SCHEMA: 'fakelos_test', PORT: '0', SITE_URL: 'http://site.test', FILE_KEY: 'k'.repeat(40), JOB_KEY: 'j'.repeat(24), ADMIN_EMAIL: 'boss@example.com', MAIL_FILE: outbox, ACCOUNT_MB: '1', SITE_MB: '3', RENDER: 'true' });

let base, site, db, jobs;
const mails = () => (existsSync(outbox) ? readFileSync(outbox, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) : []);
const PDF = Buffer.from('%PDF-1.4\nplain words that must not be readable in the database\n%%EOF');

/** A browser with its own cookies and its own address. */
let people = 0;
function person() {
  let cookie = '';
  const ip = `10.0.${++people >> 8}.${people & 255}`;
  const go = async (method, path, body, headers = {}) => {
    const raw = Buffer.isBuffer(body), r = await fetch(base + path, { method, redirect: 'manual', headers: { 'x-fakelos': '1', 'cf-connecting-ip': ip, ...(cookie && { cookie }), ...(body && { 'content-type': raw ? 'application/octet-stream' : 'application/json' }), ...headers }, body: body && (raw ? body : JSON.stringify(body)) });
    for (const c of r.headers.getSetCookie()) cookie = /Max-Age=0/.test(c) ? '' : c.split(';')[0];
    const bytes = Buffer.from(await r.arrayBuffer()), type = r.headers.get('content-type') || '';
    return { status: r.status, headers: r.headers, bytes, data: type.includes('json') ? JSON.parse(bytes) : bytes.toString() };
  };
  return { go, get cookie() { return cookie; }, set cookie(v) { cookie = v; } };
}
const signUp = async (email, password = 'long enough password') => { const p = person(), r = await p.go('POST', '/api/signup', { email, password }); assert.equal(r.status, 201); return p; };
const upload = (p, id, item = 'ins', name = 'a.pdf', body = PDF) => p.go('POST', `/api/properties/${id}/files?item=${item}&name=${encodeURIComponent(name)}&pages=1`, body);

before(async () => {
  if (skip) return;
  const pg = (await import('pg')).default, c = new pg.Client(url); await c.connect(); await c.query('drop schema if exists fakelos_test cascade'); await c.end();
  site = await (await import('../src/app.js')).begin(); db = await import('../src/db.js'); jobs = await import('../src/jobs.js');
  base = `http://127.0.0.1:${site.port}`;
});
after(async () => { if (site) await site.end(); rmSync(outbox, { force: true }); });

test('signing up, logging in and out', { skip }, async () => {
  const a = person();
  assert.equal((await a.go('POST', '/api/signup', { email: 'nope', password: 'long enough password' })).data.error, 'email');
  assert.equal((await a.go('POST', '/api/signup', { email: 'a@example.com', password: 'short' })).data.error, 'short');
  const r = await a.go('POST', '/api/signup', { email: ' Anna@Example.com ', password: 'long enough password', lang: 'en' });
  assert.equal(r.status, 201); assert.equal(r.data.user.email, 'anna@example.com'); assert.equal(r.data.user.verified, false);
  assert.doesNotMatch(JSON.stringify(r.data), /pass|s1\$/);
  assert.equal((await person().go('POST', '/api/signup', { email: 'anna@example.com', password: 'long enough password' })).data.error, 'taken');
  assert.equal((await person().go('POST', '/api/login', { email: 'anna@example.com', password: 'wrong password' })).data.error, 'wrong');
  assert.equal((await person().go('POST', '/api/login', { email: 'nobody@example.com', password: 'wrong password' })).data.error, 'wrong');
  assert.equal((await a.go('GET', '/api/me')).status, 200);
  const old = a.cookie; await a.go('POST', '/api/logout');
  a.cookie = old; assert.equal((await a.go('GET', '/api/me')).status, 401, 'the old cookie is dead');
});

test('a property keeps what changed and refuses the rest', { skip }, async () => {
  const p = await signUp('prop@example.com'), { data: made } = await p.go('POST', '/api/properties', { name: 'Κουκάκι', m2: 62 });
  assert.equal((await p.go('PATCH', `/api/properties/${made.id}`, { beds: 2 })).status, 200);
  assert.equal((await p.go('PATCH', `/api/properties/${made.id}`, { 'ins.until': '2027-08-01' })).status, 200);
  assert.equal((await p.go('PATCH', `/api/properties/${made.id}`, { hack: 1 })).status, 400);
  assert.equal((await p.go('POST', '/api/properties', { m2: 'big' })).status, 400);
  assert.deepEqual((await p.go('GET', '/api/me')).data.properties[0].data, { name: 'Κουκάκι', m2: 62, beds: 2, 'ins.until': '2027-08-01' });
  await p.go('DELETE', `/api/properties/${made.id}`); assert.equal((await p.go('GET', '/api/me')).data.properties.length, 0);
  assert.equal((await p.go('PATCH', `/api/properties/${made.id}`, { beds: 1 })).status, 404);
  await p.go('POST', `/api/properties/${made.id}/restore`); assert.equal((await p.go('GET', '/api/me')).data.properties.length, 1);
});

test('files come back as they went in, and the database cannot read them', { skip }, async () => {
  const p = await signUp('files@example.com'), { data: { id } } = await p.go('POST', '/api/properties', { name: 'x' }), f = await upload(p, id, 'ins', 'Ασφαλιστήριο.pdf');
  assert.equal(f.status, 201); assert.deepEqual([f.data.name, f.data.mime, f.data.size], ['Ασφαλιστήριο.pdf', 'application/pdf', PDF.length]);
  const back = await p.go('GET', `/api/files/${f.data.id}`);
  assert.ok(back.bytes.equals(PDF)); assert.equal(back.headers.get('cache-control'), 'no-store'); assert.match(back.headers.get('content-disposition'), /^attachment/); assert.match(back.headers.get('content-security-policy'), /sandbox/);
  const { body } = await db.one('select body from ~files where id = $1', [f.data.id]);
  assert.ok(!body.includes('plain words')); assert.ok(!body.includes('%PDF'));
  assert.equal((await upload(p, id, 'ins', 'x.html', Buffer.from('<script>alert(1)</script>'))).data.error, 'type');
  assert.equal((await upload(p, id, 'other')).status, 400);
  assert.equal((await upload(p, id, 'ins', 'big.pdf', Buffer.concat([PDF, Buffer.alloc(11 * 1048576)]))).status, 413);
  assert.equal((await upload(p, id, 'ins', 'full.pdf', Buffer.concat([PDF, Buffer.alloc(1100000)]))).data.error, 'space');
  await p.go('DELETE', `/api/files/${f.data.id}`); assert.equal((await p.go('GET', '/api/me')).data.properties[0].files.length, 0);
  await p.go('POST', `/api/files/${f.data.id}/restore`); assert.equal((await p.go('GET', '/api/me')).data.properties[0].files.length, 1);
});

test('a turned photo takes the place of the old one', { skip }, async () => {
  const p = await signUp('turn@example.com'), { data: { id } } = await p.go('POST', '/api/properties', { name: 'x' }), jpg = n => Buffer.concat([Buffer.from('ffd8ffe000104a4649460001', 'hex'), Buffer.alloc(n, 7), Buffer.from('ffd9', 'hex')]), { data: f } = await upload(p, id, 'ext', 'a.jpg', jpg(3000));
  const r = await p.go('PUT', `/api/files/${f.id}`, jpg(3500));
  assert.equal(r.status, 200); assert.equal(r.data.size, jpg(3500).length); assert.deepEqual([r.data.id, r.data.name, r.data.item], [f.id, 'a.jpg', 'ext']);
  assert.ok((await p.go('GET', `/api/files/${f.id}`)).bytes.equals(jpg(3500)));
  assert.equal((await p.go('PUT', `/api/files/${f.id}`, PDF)).status, 404, 'a photo stays a photo'); assert.equal((await p.go('PUT', `/api/files/${f.id}`, jpg(400000))).status, 404, 'and about as big'); assert.equal((await p.go('PUT', `/api/files/${f.id}`, Buffer.from('words'))).status, 415);
});

test('the check of a file is kept with it', { skip }, async () => {
  const p = await signUp('check@example.com'), { data: { id } } = await p.go('POST', '/api/properties', { name: 'x' }), { data: f } = await upload(p, id, 'permit', 'a.pdf', PDF), check = { v: 1, for: '|', read: 'text', has: ['permit', 'home'], no: [], dates: [], over: '', other: '', id: 'ab12', mine: true };
  assert.equal(f.check, null); assert.equal((await p.go('PATCH', `/api/files/${f.id}`, { check })).status, 200);
  assert.deepEqual((await p.go('GET', '/api/me')).data.properties[0].files[0].check, check);
  assert.equal((await p.go('PATCH', `/api/files/${f.id}`, { check: { ...check, has: ['anything'] } })).status, 400);
  assert.equal((await (await signUp('check2@example.com')).go('PATCH', `/api/files/${f.id}`, { check })).status, 404);
});

test('nobody reaches what belongs to someone else', { skip }, async () => {
  const a = await signUp('mine@example.com'), b = await signUp('other@example.com'), { data: { id } } = await a.go('POST', '/api/properties', { name: 'secret' }), { data: f } = await upload(a, id);
  for (const [m, path, body] of [['PATCH', `/api/properties/${id}`, { name: 'taken' }], ['DELETE', `/api/properties/${id}`], ['POST', `/api/properties/${id}/restore`], ['GET', `/api/files/${f.id}`], ['PUT', `/api/files/${f.id}`, PDF], ['DELETE', `/api/files/${f.id}`], ['POST', `/api/files/${f.id}/restore`]]) assert.equal((await b.go(m, path, body)).status, 404, `${m} ${path}`);
  assert.equal((await upload(b, id)).status, 404);
  assert.equal((await person().go('GET', `/api/files/${f.id}`)).status, 401);
  assert.equal((await b.go('GET', '/api/me')).data.properties.length, 0);
  assert.equal((await a.go('GET', '/api/me')).data.properties[0].data.name, 'secret');
});

test('a page on another site cannot act for the user', { skip }, async () => {
  const p = await signUp('csrf@example.com');
  assert.equal((await p.go('POST', '/api/properties', { name: 'x' }, { 'x-fakelos': '' })).status, 403);
  assert.equal((await p.go('POST', '/api/properties', { name: 'x' }, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await p.go('POST', '/api/properties', { name: 'x' }, { origin: 'null' })).status, 403);
  assert.equal((await p.go('POST', '/api/properties', { name: 'x' }, { origin: base })).status, 201);
});

test('reminders go once, only to confirmed addresses, and never without the key', { skip }, async () => {
  const p = await signUp('remind@example.com'), { data: { id } } = await p.go('POST', '/api/properties', { name: 'Νάξος', 'ins.until': addDays(today(), 6), 'pest.until': addDays(today(), 90), 'notice.on': addDays(today(), -6) });
  await upload(p, id);
  const count = () => mails().filter(m => m.to === 'remind@example.com').length, first = count();
  assert.equal(first, 1, 'the message that asks to confirm the address');
  await jobs.daily(); assert.equal(count(), first, 'nothing before the address is confirmed');
  const link = mails().find(m => m.to === 'remind@example.com').text.match(/verify\?t=([\w-]+)/)[1];
  assert.equal((await person().go('POST', '/api/verify', { token: link })).status, 200); assert.equal((await person().go('POST', '/api/verify', { token: link })).data.error, 'link', 'a link works once');
  assert.equal((await person().go('POST', '/jobs/daily', undefined, { 'x-job-key': 'wrong' })).status, 403);
  assert.equal((await person().go('POST', '/jobs/daily', undefined, { 'x-job-key': 'j'.repeat(24) })).data.sent, 1);
  const m = mails().filter(x => x.to === 'remind@example.com').at(-1);
  assert.match(m.subject, /μένουν 4 ημέρες/); assert.match(m.text, /Νάξος, Ασφάλιση αστικής ευθύνης: Λήγει σε 6 ημέρες/); assert.doesNotMatch(m.text, /μυοκτονίας/);
  await jobs.daily(); assert.equal(count(), first + 1, 'not twice');
  await jobs.daily(addDays(today(), 6)); assert.equal(count(), first + 2, 'again on the day itself');
  await p.go('PATCH', '/api/me', { remind: false }); await p.go('PATCH', `/api/properties/${id}`, { 'pest.until': today() }); await jobs.daily(); assert.equal(count(), first + 2, 'not when turned off');
});

test('a forgotten password', { skip }, async () => {
  const p = await signUp('forgot@example.com'), before = mails().length;
  assert.equal((await person().go('POST', '/api/forgot', { email: 'unknown@example.com' })).status, 200);
  assert.equal((await person().go('POST', '/api/forgot', { email: 'forgot@example.com' })).status, 200);
  for (let i = 0; i < 40 && mails().length === before; i++) await new Promise(r => setTimeout(r, 50));
  assert.equal(mails().length, before + 1, 'only the real account gets a message');
  const token = mails().at(-1).text.match(/reset\?t=([\w-]+)/)[1], q = person();
  assert.match(mails().at(-1).text, /http:\/\/site\.test\/reset/, 'the address comes from the settings, not from the request');
  assert.equal((await q.go('POST', '/api/reset', { token, password: 'a brand new password' })).status, 200);
  assert.equal((await q.go('GET', '/api/me')).status, 200); assert.equal((await p.go('GET', '/api/me')).status, 401, 'other devices are logged out');
  assert.equal((await person().go('POST', '/api/reset', { token, password: 'a brand new password' })).data.error, 'link');
  assert.equal((await person().go('POST', '/api/login', { email: 'forgot@example.com', password: 'a brand new password' })).status, 200);
});

test('changing the password and deleting the account', { skip }, async () => {
  const p = await signUp('leave@example.com'), q = person(), { data: { id } } = await p.go('POST', '/api/properties', { name: 'x' }); await upload(p, id); await q.go('POST', '/api/login', { email: 'leave@example.com', password: 'long enough password' });
  assert.equal((await p.go('POST', '/api/me/password', { now: 'wrong', next: 'another long password' })).data.error, 'pass');
  assert.equal((await p.go('POST', '/api/me/password', { now: 'long enough password', next: 'another long password' })).status, 200);
  assert.equal((await p.go('GET', '/api/me')).status, 200); assert.equal((await q.go('GET', '/api/me')).status, 401);
  assert.equal((await p.go('POST', '/api/me/delete', { password: 'wrong' })).status, 403);
  assert.equal((await p.go('POST', '/api/me/delete', { password: 'another long password' })).status, 200);
  assert.equal(await db.one('select 1 as x from ~properties where id = $1', [id]), null); assert.equal(await db.one('select 1 as x from ~files where property_id = $1', [id]), null);
});

test('what was deleted a week ago is erased', { skip }, async () => {
  const p = await signUp('tidy@example.com'), { data: { id } } = await p.go('POST', '/api/properties', { name: 'x' }), a = (await upload(p, id)).data, b = (await upload(p, id)).data;
  await p.go('DELETE', `/api/files/${a.id}`); await p.go('DELETE', `/api/files/${b.id}`); await db.run("update ~files set deleted_at = now() - interval '8 days' where id = $1", [a.id]);
  await jobs.daily();
  assert.equal((await p.go('POST', `/api/files/${a.id}/restore`)).status, 404); assert.equal((await p.go('POST', `/api/files/${b.id}/restore`)).status, 200);
});

test('the admin sees numbers and can hand out a password link', { skip }, async () => {
  const p = await signUp('plain@example.com'), boss = await signUp('boss@example.com');
  assert.equal((await p.go('GET', '/api/admin')).status, 404); assert.equal((await person().go('GET', '/api/admin')).status, 401);
  await p.go('POST', '/api/count/pdf'); await p.go('POST', '/api/count/anything');
  const { data } = await boss.go('GET', '/api/admin'), row = data.list.find(u => u.email === 'plain@example.com');
  assert.ok(data.users > 3); assert.equal(data.uses.pdf, 1); assert.equal(data.uses.anything, undefined); assert.ok(data.uses.signup > 3); assert.deepEqual(Object.keys(row).sort(), ['email', 'id', 'properties', 'seen', 'since']);
  const { data: { url: link } } = await boss.go('POST', `/api/admin/link/${row.id}`); assert.equal((await p.go('POST', `/api/admin/link/${row.id}`)).status, 404);
  assert.equal((await person().go('POST', '/api/reset', { token: link.split('t=')[1], password: 'given by the admin' })).status, 200);
});

test('pages, their language and their headers', { skip }, async () => {
  const el = await person().go('GET', '/'), en = await person().go('GET', '/en');
  assert.match(el.data, /<html lang="el">/); assert.match(en.data, /<html lang="en">/); assert.match(el.data, /Φαρμακείο πρώτων βοηθειών/); assert.match(en.data, /First-aid kit/);
  assert.match(el.headers.get('content-security-policy'), /default-src 'none'/); assert.equal(el.headers.get('cache-control'), 'no-store'); assert.doesNotMatch(el.data, / on\w+=|style="/);
  const guide = await Promise.all(['/odigos', '/guide'].map(p => person().go('GET', p))); assert.deepEqual(guide.map(g => [g.status, g.data.match(/<html lang="(..)">/)[1], (g.data.match(/<h3>/g) || []).length]), [[200, 'el', 16], [200, 'en', 16]]);
  assert.equal((await person().go('GET', '/privacy')).status, 200); assert.equal((await person().go('GET', '/nothing-here')).status, 404); assert.equal((await person().go('POST', '/')).status, 405);
  const p = await signUp('xss@example.com'); await p.go('POST', '/api/properties', { name: '</script><img src=x onerror=alert(1)>' });
  assert.doesNotMatch((await p.go('GET', '/app')).data, /<img src=x/);
  assert.equal((await person().go('GET', '/healthz')).data, 'ok'); assert.match((await person().go('GET', '/sitemap.xml')).data, /http:\/\/site\.test\/en/);
  assert.match((await person().go('GET', '/sw.js')).data, /unregister/);
});

test('the site\'s own files, and nothing around them', { skip }, async () => {
  const css = (await person().go('GET', '/')).data.match(/href="(\/a\/\w+\/css\/site\.css)"/)[1], r = await person().go('GET', css);
  assert.equal(r.status, 200); assert.match(r.headers.get('cache-control'), /immutable/);
  for (const bad of ['/a/x/../../package.json', '/a/x/..%2f..%2fpackage.json', '/a/x/%2e%2e/src/config.js', '/a/x/%2fetc%2fpasswd', '/.env', '/a/x/js/']) assert.notEqual((await person().go('GET', bad)).status, 200, bad);
});

test('the private calendar', { skip }, async () => {
  const p = await signUp('cal@example.com'); await p.go('POST', '/api/properties', { name: 'Σύρος', 'yde.until': '2030-05-01' });
  const { data } = await p.go('GET', '/api/me'), path = new URL(data.user.calendar).pathname, r = await person().go('GET', path);
  assert.equal(r.status, 200); assert.match(r.headers.get('content-type'), /text\/calendar/); assert.match(r.data, /DTSTART;VALUE=DATE:20300501/); assert.equal((await person().go('GET', '/cal/aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa.ics')).status, 404);
});

test('too many wrong passwords', { skip }, async () => {
  await signUp('slow@example.com'); const tries = [], guesser = person();
  for (let i = 0; i < 9; i++) tries.push((await guesser.go('POST', '/api/login', { email: 'slow@example.com', password: 'wrong password' })).status);
  assert.deepEqual(tries, [401, 401, 401, 401, 401, 401, 401, 401, 429]);
  assert.equal((await person().go('POST', '/api/login', { email: 'slow@example.com', password: 'long enough password' })).status, 200, 'the owner still gets in from elsewhere');
  const many = person(), made = [];
  for (let i = 0; i < 11; i++) made.push((await many.go('POST', '/api/signup', { email: `bulk${i}@example.com`, password: 'long enough password' })).status);
  assert.deepEqual([made.filter(s => s === 201).length, made.at(-1)], [10, 429]);
});

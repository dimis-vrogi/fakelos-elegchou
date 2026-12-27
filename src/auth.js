import { config } from './config.js';
import { NOBODY, checkPassword, hashPassword, sha, token } from './crypto.js';
import * as db from './db.js';
import { Fail, address, cookies, forgive, limit } from './http.js';
import { sendReset, sendVerify } from './mail.js';

const DAYS = 60;
const NAME = config.secure ? '__Host-fakelos' : 'fakelos';
const cookie = (value, seconds) => `${NAME}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${seconds}${config.secure ? '; Secure' : ''}`;

const emailOf = v => {
  const e = typeof v === 'string' ? v.trim().toLowerCase() : '';
  if (e.length > 200 || !/^[^\s@<>()",;:\\]+@[^\s@<>()",;:\\]+\.[^\s@<>()",;:\\.]{2,}$/.test(e)) throw new Fail('email');
  return e;
};
const passwordOf = v => {
  if (typeof v !== 'string' || v.length < 10) throw new Fail('short');
  if (v.length > 300) throw new Fail('any');
  return v;
};
export const langOf = v => (v === 'en' ? 'en' : 'el');

/** The logged-in user, or null. */
export async function whoIs(req) {
  const t = cookies(req)[NAME];
  if (!t) return null;
  const u = await db.one(`select u.*, s.hash as session, s.expires_at < now() + interval '${DAYS - 1} days' as stale, u.seen_at < now() - interval '1 hour' as away
    from ~sessions s join ~users u on u.id = s.user_id where s.hash = $1 and s.expires_at > now()`, [sha(t)]);
  if (u?.stale) await db.run(`update ~sessions set expires_at = now() + interval '${DAYS} days' where hash = $1`, [u.session]);
  if (u?.away) await db.run('update ~users set seen_at = now() where id = $1', [u.id]);
  return u && Object.assign(u, { renew: u.stale ? cookie(t, DAYS * 86400) : null, admin: !!config.admin && u.email === config.admin });
}

async function login(res, userId) {
  const t = token();
  await db.run(`insert into ~sessions (hash, user_id, expires_at) values ($1, $2, now() + interval '${DAYS} days')`, [sha(t), userId]);
  res.setHeader('Set-Cookie', cookie(t, DAYS * 86400));
}
async function makeLink(userId, kind, hours) {
  const t = token();
  await db.run('insert into ~links (hash, user_id, kind, expires_at) values ($1, $2, $3, now() + make_interval(hours => $4))', [sha(t), userId, kind, hours]);
  return `${config.url}/${kind}?t=${t}`;
}
/** A link works once. */
async function useLink(t, kind) {
  const l = typeof t === 'string' && t.length < 100 && (await db.one('delete from ~links where hash = $1 and kind = $2 returning user_id, expires_at > now() as live', [sha(t), kind]));
  if (!l || !l.live) throw new Fail('link');
  return l.user_id;
}

export async function signUp(req, res, b) {
  const email = emailOf(b.email), password = passwordOf(b.password), lang = langOf(b.lang);
  limit('up:' + address(req), 10, 60);
  if (await db.one('select 1 as x from ~users where email = $1', [email])) throw new Fail('taken', 409);
  const u = await db.one('insert into ~users (email, pass, lang, cal) values ($1, $2, $3, $4) on conflict do nothing returning *', [email, await hashPassword(password), lang, token(24)]);
  if (!u) throw new Fail('taken', 409);
  await login(res, u.id);
  if (config.mail) await sendVerify(u, await makeLink(u.id, 'verify', 72)).catch(e => console.error('email not sent:', e.message));
  return u;
}

export async function logIn(req, res, b) {
  const email = emailOf(b.email), key = `in:${address(req)}:${email}`;
  limit(key, 8, 15);
  limit('in:' + address(req), 60, 15);
  limit('in@' + email, 60, 60); // guesses that come from many addresses
  const u = await db.one('select * from ~users where email = $1', [email]);
  if (!(await checkPassword(String(b.password ?? '').slice(0, 300), u?.pass || NOBODY)) || !u) throw new Fail('wrong', 401);
  forgive(key);
  await login(res, u.id);
  return u;
}

export async function logOut(res, user) {
  if (user) await db.run('delete from ~sessions where hash = $1', [user.session]);
  res.setHeader('Set-Cookie', cookie('', 0));
}

export async function changePassword(user, b) {
  limit('pw:' + user.id, 8, 15);
  if (!(await checkPassword(String(b.now ?? '').slice(0, 300), user.pass))) throw new Fail('pass', 403);
  await db.run('update ~users set pass = $1 where id = $2', [await hashPassword(passwordOf(b.next)), user.id]);
  await db.run('delete from ~sessions where user_id = $1 and hash <> $2', [user.id, user.session]);
}

export async function forgot(req, b) {
  if (!config.mail) throw new Fail('any');
  const email = emailOf(b.email);
  limit('fg:' + address(req), 6, 60);
  limit('fg:' + email, 3, 60);
  const u = await db.one('select * from ~users where email = $1', [email]);
  // Not awaited: the answer must not take longer when the account exists.
  if (u) makeLink(u.id, 'reset', 1).then(l => sendReset(u, l)).catch(e => console.error('email not sent:', e.message));
}

export async function reset(req, res, b) {
  const password = passwordOf(b.password);
  limit('rs:' + address(req), 20, 60);
  const id = await useLink(b.token, 'reset');
  await db.run('update ~users set pass = $1 where id = $2', [await hashPassword(password), id]);
  await db.run('delete from ~sessions where user_id = $1', [id]);
  await login(res, id);
  return db.one('select * from ~users where id = $1', [id]);
}

export async function verify(b) {
  await db.run('update ~users set verified_at = coalesce(verified_at, now()) where id = $1', [await useLink(b.token, 'verify')]);
}
export async function verifyAgain(user) {
  if (!config.mail) throw new Fail('any');
  limit('va:' + user.id, 3, 60);
  await sendVerify(user, await makeLink(user.id, 'verify', 72));
}

export async function deleteAccount(res, user, b) {
  limit('pw:' + user.id, 8, 15);
  if (!(await checkPassword(String(b.password ?? '').slice(0, 300), user.pass))) throw new Fail('pass', 403);
  await db.run('delete from ~users where id = $1', [user.id]);
  res.setHeader('Set-Cookie', cookie('', 0));
}

/** For the admin page, while emails are off: a link to hand to a user who forgot the password. */
export const resetLinkFor = async id => ((await db.one('select 1 as x from ~users where id = $1', [id])) ? makeLink(id, 'reset', 24) : Promise.reject(new Fail('any', 404)));

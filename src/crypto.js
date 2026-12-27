import { createCipheriv, createDecipheriv, createHash, randomBytes, scrypt as scryptCb, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { config } from './config.js';
import * as db from './db.js';

const scrypt = promisify(scryptCb);

export const token = (bytes = 32) => randomBytes(bytes).toString('base64url');
export const sha = s => createHash('sha256').update(s).digest('hex');
/** A short id for addresses: letters and digits only, 60 bits. */
export const newId = () => Array.from(randomBytes(12), b => 'abcdefghjkmnpqrstuvwxyz234567890'[b & 31]).join('');
export const same = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));

/* ---------- passwords ---------- */

const COST = { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 };
export async function hashPassword(password) {
  const salt = randomBytes(16);
  return `s1$${salt.toString('base64url')}$${(await scrypt(password.normalize('NFKC'), salt, 32, COST)).toString('base64url')}`;
}
export async function checkPassword(password, stored) {
  const [, salt, hash] = stored.split('$');
  return same((await scrypt(password.normalize('NFKC'), Buffer.from(salt, 'base64url'), 32, COST)).toString('base64url'), hash);
}
// Checked when an email is unknown, so that both answers take the same time.
export const NOBODY = await hashPassword(token());

/* ---------- files: AES-256-GCM, with the file's id bound to its content ---------- */

const key = () => createHash('sha256').update('files:' + config.fileKey).digest();
export function seal(id, body) {
  const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', key(), iv);
  c.setAAD(Buffer.from(id));
  const text = Buffer.concat([c.update(body), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), text]);
}
export function unseal(id, sealed) {
  const d = createDecipheriv('aes-256-gcm', key(), sealed.subarray(0, 12));
  d.setAAD(Buffer.from(id));
  d.setAuthTag(sealed.subarray(12, 28));
  return Buffer.concat([d.update(sealed.subarray(28)), d.final()]);
}

/** Stops the site from starting with the wrong FILE_KEY, which would make stored files unreadable. */
export async function checkFileKey() {
  const mark = sha('mark:' + config.fileKey), old = await db.one("select value from ~meta where key = 'file_key'");
  if (!old) await db.run("insert into ~meta (key, value) values ('file_key', $1) on conflict do nothing", [mark]);
  else if (old.value !== mark) {
    if ((await db.one('select 1 as x from ~files limit 1'))) throw new Error('FILE_KEY is not the key that the stored files were encrypted with.');
    await db.run("update ~meta set value = $1 where key = 'file_key'", [mark]);
  }
}

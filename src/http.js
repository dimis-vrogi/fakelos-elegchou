import { promisify } from 'node:util';
import { brotliCompress, constants, gzip } from 'node:zlib';
import { POLICY, files } from './assets.js';
import { config } from './config.js';

export { scripts, version } from './assets.js';

/** An answer that is not a success. code is a key of err in public/js/text.js. */
export class Fail extends Error {
  constructor(code, status = 400) { super(code); this.code = code; this.status = status; }
}

export function guard(res) {
  res.setHeader('Content-Security-Policy', POLICY + "; frame-ancestors 'none'");
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
  res.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
  if (config.secure) res.setHeader('Strict-Transport-Security', 'max-age=31536000');
}

export const address = req => (config.proxied && (req.headers['cf-connecting-ip'] || String(req.headers['x-forwarded-for'] || '').split(',')[0].trim())) || req.socket.remoteAddress || '';
export const cookies = req => Object.fromEntries(String(req.headers.cookie || '').split(/; */).map(c => [c.slice(0, c.indexOf('=')), c.slice(c.indexOf('=') + 1)]));

/* ---------- reading ---------- */

export async function readBody(req, max) {
  if (Number(req.headers['content-length'] || 0) > max) throw new Fail('big', 413);
  const parts = [];
  let size = 0;
  for await (const part of req) {
    size += part.length;
    if (size > max) throw new Fail('big', 413);
    parts.push(part);
  }
  return Buffer.concat(parts);
}
export async function readJson(req) {
  if (!/^application\/json\b/.test(req.headers['content-type'] || '')) throw new Fail('any', 415);
  try {
    const v = JSON.parse((await readBody(req, 100_000)).toString('utf8'));
    if (v && typeof v === 'object' && !Array.isArray(v)) return v;
  } catch (e) { if (e instanceof Fail) throw e; }
  throw new Fail('any');
}

/* ---------- limits on repeated attempts ---------- */

const tries = new Map();
/** Allows n calls for each key in the given minutes, then answers "slow". */
export function limit(key, n, minutes) {
  const now = Date.now(), t = tries.get(key);
  if (!t || t.until < now) tries.set(key, { n: 1, until: now + minutes * 60_000 });
  else if (++t.n > n) throw new Fail('slow', 429);
}
export const forgive = key => tries.delete(key);
setInterval(() => { const now = Date.now(); for (const [k, t] of tries) if (t.until < now) tries.delete(k); }, 60_000).unref();

/* ---------- answering ---------- */

const br = promisify(brotliCompress), gz = promisify(gzip);
async function pack(req, body, quality) {
  const accepts = String(req.headers['accept-encoding'] || '');
  if (body.length < 1000) return [body, null];
  if (/\bbr\b/.test(accepts)) return [await br(body, { params: { [constants.BROTLI_PARAM_QUALITY]: quality } }), 'br'];
  if (/\bgzip\b/.test(accepts)) return [await gz(body), 'gzip'];
  return [body, null];
}
export async function send(req, res, status, type, body, headers = {}) {
  const [out, coding] = await pack(req, Buffer.from(body), 4);
  res.writeHead(status, { 'Content-Type': type, 'Cache-Control': 'no-store', Vary: 'Accept-Encoding', ...(coding && { 'Content-Encoding': coding }), 'Content-Length': out.length, ...headers });
  res.end(req.method === 'HEAD' ? undefined : out);
}
export const json = (req, res, data, status = 200, headers) => send(req, res, status, 'application/json; charset=utf-8', JSON.stringify(data), headers);

/* ---------- the files of public/, under an address that changes when they change ---------- */

export async function asset(req, res, path, forever) {
  const f = files.get(path);
  if (!f) throw new Fail('any', 404);
  const text = /^(text|image\/svg|application\/(wasm|manifest))|ttf/.test(f.type), accepts = String(req.headers['accept-encoding'] || ''), way = !text ? 'raw' : /\bbr\b/.test(accepts) ? 'br' : /\bgzip\b/.test(accepts) ? 'gzip' : 'raw';
  f.packed[way] ??= way === 'raw' ? Promise.resolve([f.body, null]) : pack(req, f.body, 9);
  const [body, coding] = await f.packed[way];
  res.writeHead(200, { 'Content-Type': f.type, 'Content-Length': body.length, 'Cache-Control': forever ? 'public, max-age=31536000, immutable' : 'public, max-age=3600', Vary: 'Accept-Encoding', ...(coding && { 'Content-Encoding': coding }) });
  res.end(req.method === 'HEAD' ? undefined : body);
}

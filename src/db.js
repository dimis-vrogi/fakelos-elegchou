import { readFile } from 'node:fs/promises';
import pg from 'pg';
import { config } from './config.js';

pg.types.setTypeParser(20, Number); // bigint ids and counts stay far below 2^53

let pool;
const named = sql => sql.replaceAll('~~', config.schema).replaceAll('~', config.schema + '.');

function connection() {
  const u = new URL(config.database), local = ['localhost', '127.0.0.1', '[::1]', ''].includes(u.hostname);
  for (const k of [...u.searchParams.keys()]) if (k.startsWith('ssl')) u.searchParams.delete(k);
  const ssl = config.databaseSsl === 'off' || (local && !config.databaseSsl) ? false : config.databaseCa ? { ca: config.databaseCa } : { rejectUnauthorized: config.databaseSsl !== 'no-verify' };
  return { connectionString: u.href, ssl };
}

export async function open() {
  pool = new pg.Pool({ ...connection(), max: 5, idleTimeoutMillis: 30_000, connectionTimeoutMillis: 15_000 });
  pool.on('error', e => console.error('database connection lost:', e.message));
  const schema = await readFile(new URL('./schema.sql', import.meta.url), 'utf8');
  await tx(async c => {
    await c.query('select pg_advisory_xact_lock(715517)');
    // "create schema" needs a right on the whole database, even when the schema is already there.
    const there = await c.query('select 1 from pg_namespace where nspname = $1', [config.schema]);
    await c.query(named(there.rowCount ? schema.replace(/create schema[^;]*;/, '') : schema));
  });
}

export const close = () => pool.end();
export const rows = async (sql, args = []) => (await pool.query(named(sql), args)).rows;
export const one = async (sql, args = []) => (await rows(sql, args))[0] || null;
export const run = async (sql, args = []) => (await pool.query(named(sql), args)).rowCount;

/** Runs fn in one transaction. Inside, c.q(sql, args) returns rows. */
export async function tx(fn) {
  const c = await pool.connect();
  c.q = async (sql, args = []) => (await c.query(named(sql), args)).rows;
  try {
    await c.query('begin');
    const out = await fn(c);
    await c.query('commit');
    return out;
  } catch (e) {
    await c.query('rollback').catch(() => {});
    throw e;
  } finally {
    c.release();
  }
}

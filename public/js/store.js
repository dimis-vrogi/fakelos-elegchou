// What the pages show, and where it is kept: on this device, in an account, or nowhere (the example).
import { unpack } from './backup.js';
import { findExpiry } from './dates.js';
import { examine } from './check.js';
import { ABOUT, DATED, GROUPS, ITEMS, MAX_FILES, clean, fresh, today } from './rules.js';
import { Problem, prepare, readWords } from './files.js';

/* ---------- on this device ---------- */

const note = (key, value) => { try { if (value === undefined) return localStorage.getItem(key) || ''; if (value) localStorage.setItem(key, value); else localStorage.removeItem(key); } catch { /* private window */ } return ''; };
/** The day of the last backup, and whether something changed since. */
export const backup = { last: () => note('fakelos-backup'), old: () => !!note('fakelos-changed'), done: day => { note('fakelos-backup', day); note('fakelos-changed', ''); } };

/** Keeps things in the browser's database, or in memory when there is none. */
class Shelf {
  constructor(name) { this.name = name; this.memory = { properties: new Map(), files: new Map(), bytes: new Map() }; }
  async open() {
    if (!this.name) return;
    try {
      this.db = await new Promise((yes, no) => {
        const r = indexedDB.open(this.name, 1);
        r.onupgradeneeded = () => { for (const s of ['properties', 'files', 'bytes']) r.result.createObjectStore(s, { keyPath: 'id' }); };
        r.onsuccess = () => yes(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(new Error('blocked'));
      });
    } catch { this.db = null; }
  }
  run(store, mode, work) {
    return new Promise((yes, no) => { const t = this.db.transaction(store, mode), r = work(t.objectStore(store)); t.oncomplete = () => yes(r.result); t.onerror = t.onabort = () => no(new Problem(t.error?.name === 'QuotaExceededError' ? 'device' : 'any')); });
  }
  all(store) { return this.db ? this.run(store, 'readonly', s => s.getAll()) : Promise.resolve([...this.memory[store].values()]); }
  get(store, id) { return this.db ? this.run(store, 'readonly', s => s.get(id)) : Promise.resolve(this.memory[store].get(id)); }
  mark() { if (this.name) note('fakelos-changed', '1'); }
  put(store, v) { this.mark(); return this.db ? this.run(store, 'readwrite', s => s.put(v)) : Promise.resolve(this.memory[store].set(v.id, v)); }
  del(store, id) { return this.db ? this.run(store, 'readwrite', s => s.delete(id)) : Promise.resolve(this.memory[store].delete(id)); }
}

const newId = () => Array.from(crypto.getRandomValues(new Uint8Array(10)), b => 'abcdefghjkmnpqrstuvwxyz234567890'[b & 31]).join('');

export class Device {
  constructor(name) { this.shelf = new Shelf(name); }
  async load() {
    await (this.ready ??= this.shelf.open());
    const [properties, files] = await Promise.all([this.shelf.all('properties'), this.shelf.all('files')]);
    // What was deleted on an earlier visit goes for good now.
    for (const f of files) if (f.gone || !properties.some(p => p.id === f.property && !p.gone)) { await this.shelf.del('files', f.id); await this.shelf.del('bytes', f.id); }
    for (const p of properties) if (p.gone) await this.shelf.del('properties', p.id);
    return properties.filter(p => !p.gone).sort((a, b) => a.made - b.made).map(p => ({ id: p.id, origin: p.origin, data: p.data, files: files.filter(f => f.property === p.id && !f.gone).sort((a, b) => a.made - b.made) }));
  }
  async create(data, origin) { if (this.shelf.db) navigator.storage?.persist?.().catch(() => {}); const p = { id: newId(), origin, data, made: Date.now() }; await this.shelf.put('properties', p); return { id: p.id, origin, data, files: [] }; }
  async change(id, fn) { this.shelf.mark(); const p = await this.shelf.get('properties', id); if (p) await this.shelf.put('properties', fn(p)); }
  patch(id, changes) { return this.change(id, p => ({ ...p, data: { ...p.data, ...changes } })); }
  remove(id) { return this.change(id, p => ({ ...p, gone: true })); }
  restore(id) { return this.change(id, p => ({ ...p, gone: false })); }
  async addFile(property, item, { name, mime, bytes, pages, at, check = null }) {
    const f = { id: newId(), property, item, name, mime, size: bytes.length, pages, at: at || today(), made: Date.now(), check };
    await this.shelf.put('bytes', { id: f.id, bytes });
    await this.shelf.put('files', f);
    return f;
  }
  async read(f) { const b = await this.shelf.get('bytes', f.id); if (!b) throw new Problem('broken'); return new Uint8Array(b.bytes); }
  async rewrite(f, bytes) { const x = { ...(await this.shelf.get('files', f.id)), size: bytes.length, check: null }; await this.shelf.put('bytes', { id: f.id, bytes }); await this.shelf.put('files', x); return x; }
  async setCheck(f, check) { const x = await this.shelf.get('files', f.id); if (x) await this.shelf.put('files', { ...x, check }); }
  async flag(f, gone) { const x = await this.shelf.get('files', f.id); if (x) await this.shelf.put('files', { ...x, gone }); }
  removeFile(f) { return this.flag(f, true); }
  restoreFile(f) { return this.flag(f, false); }
  async erase() { for (const s of ['properties', 'files', 'bytes']) for (const x of await this.shelf.all(s)) await this.shelf.del(s, x.id); }
}

/* ---------- in an account ---------- */

export async function call(method, path, body, more = {}) {
  let r;
  const raw = body instanceof Uint8Array;
  try {
    r = await fetch(path, { method, credentials: 'same-origin', headers: { 'X-Fakelos': '1', ...(body && { 'Content-Type': raw ? 'application/octet-stream' : 'application/json' }) }, body: body && (raw ? body : JSON.stringify(body)), ...more });
  } catch { throw new Problem('net'); }
  const type = r.headers.get('content-type') || '';
  if (r.ok && !type.includes('json')) return new Uint8Array(await r.arrayBuffer());
  const data = type.includes('json') ? await r.json().catch(() => ({})) : {};
  if (!r.ok) throw new Problem(data.error || (r.status >= 500 ? 'any' : 'net'), r.status);
  return data;
}

class Account {
  constructor() { this.bytes = new Map(); }
  async load() { return (await call('GET', '/api/me')).properties; }
  create(data) { return call('POST', '/api/properties', data); }
  patch(id, changes, more) { return call('PATCH', `/api/properties/${id}`, changes, more); }
  remove(id) { return call('DELETE', `/api/properties/${id}`); }
  restore(id) { return call('POST', `/api/properties/${id}/restore`); }
  async addFile(property, item, { name, bytes, pages, check }) {
    let f = await call('POST', `/api/properties/${property}/files?${new URLSearchParams({ item, name, pages })}`, bytes);
    this.bytes.set(f.id, bytes);
    if (check) { await this.setCheck(f, check); f = { ...f, check }; }
    return f;
  }
  setCheck(f, check) { return call('PATCH', `/api/files/${f.id}`, { check }); }
  async read(f) { if (!this.bytes.has(f.id)) this.bytes.set(f.id, await call('GET', `/api/files/${f.id}`)); return this.bytes.get(f.id); }
  async rewrite(f, bytes) { const x = await call('PUT', `/api/files/${f.id}`, bytes); this.bytes.set(f.id, bytes); return x; }
  removeFile(f) { return call('DELETE', `/api/files/${f.id}`); }
  restoreFile(f) { return call('POST', `/api/files/${f.id}/restore`); }
}

/* ---------- the store ---------- */

const listeners = new Set();
export const device = new Device('fakelos');
export const state = {
  lang: 'el', config: { accounts: false, mail: false, contact: '', operator: '' },
  mode: 'device', // device, account or example
  ready: false, user: null, properties: [], onDevice: 0, saving: '', busy: [], guess: {}, toast: null,
  wish: '', // the requirement to open next, when a link asked for one
  moving: false, // from this device to the account
  restore: null, // a backup that was read and waits for a yes
  install: null, // the browser's offer to install the site
};
let place = device;

export const subscribe = fn => { listeners.add(fn); return () => listeners.delete(fn); };
export function set(changes) { Object.assign(state, changes); for (const fn of listeners) fn(); }
export const find = id => state.properties.find(p => p.id === id);
const swap = (id, fn) => set({ properties: state.properties.map(p => (p.id === id ? fn(p) : p)) });

let toastTimer;
export function toast(text, undo) {
  clearTimeout(toastTimer);
  set({ toast: { text, undo: undo && (() => { set({ toast: null }); undo(); }) } });
  toastTimer = setTimeout(() => set({ toast: null }), undo ? 8000 : 4000);
}
const oops = e => { toast(e?.code || 'any'); if (!(e instanceof Problem)) console.error(e); };

/* Changes to an account wait half a second, so that typing a name is one save and not twenty. */
const waiting = new Map();
let timer, sending = null;
async function flush(more) {
  clearTimeout(timer);
  if (sending && !more) return sending;
  const batch = [...waiting]; waiting.clear();
  if (!batch.length) return;
  set({ saving: 'busy' });
  sending = (async () => {
    for (const [i, [id, changes]] of batch.entries()) {
      try { await place.patch(id, changes, more); } catch (e) {
        if (e.status === 404) continue; // the property was deleted on another device
        for (const [k, c] of batch.slice(i)) waiting.set(k, { ...c, ...waiting.get(k) }); // keep it for the next try
        set({ saving: 'failed' });
        if (e.code === 'auth') oops(e);
        return;
      }
    }
    set({ saving: 'done' });
  })().finally(() => { sending = null; if (waiting.size && state.saving !== 'failed') flush(); });
  return sending;
}
export const retry = () => flush();
if (typeof window !== 'undefined') {
  addEventListener('online', () => waiting.size && flush());
  addEventListener('pagehide', () => waiting.size && flush({ keepalive: true }));
}

export function patch(id, changes) {
  const ok = clean(changes);
  if (!ok) return;
  swap(id, p => ({ ...p, data: { ...p.data, ...ok } }));
  if (state.mode === 'account') { waiting.set(id, { ...waiting.get(id), ...ok }); clearTimeout(timer); timer = setTimeout(flush, 500); } else place.patch(id, ok).catch(oops);
}

export async function start(data, properties = null) {
  if (data) {
    place = new Account();
    set({ mode: 'account', user: data.user, properties: data.properties, ready: true, saving: '' });
    if (waiting.size) flush(); // what was typed while the session had run out
    device.load().then(l => set({ onDevice: l.length })).catch(() => {});
    return;
  }
  place = properties || device;
  const list = await place.load().catch(() => []);
  set({ mode: properties ? 'example' : 'device', user: null, properties: list, onDevice: properties ? state.onDevice : list.length, ready: true, saving: '' });
}
let signedIn = false;
export async function openExample(shelf) { signedIn = !!state.user; await flush(); await start(null, shelf); count('example'); }
/** Leaves the example and brings back what is really there. */
export async function leaveExample() {
  if (state.mode !== 'example') return;
  set({ ready: false });
  try { await start(signedIn ? await call('GET', '/api/me') : null); } catch (e) { oops(e); await start(null); }
}

export async function addProperty(data) {
  try { const p = await place.create(clean(data)); set({ properties: [...state.properties, p], onDevice: state.mode === 'device' ? state.onDevice + 1 : state.onDevice }); return p; } catch (e) { oops(e); return null; }
}
const put = (at, p) => [...state.properties.slice(0, at), p, ...state.properties.slice(at)];
export async function removeProperty(id, said) {
  const at = state.properties.findIndex(p => p.id === id), p = state.properties[at];
  if (!p) return;
  await flush();
  set({ properties: state.properties.filter(x => x.id !== id) });
  try { await place.remove(id); } catch (e) { set({ properties: put(at, p) }); return oops(e); }
  if (state.mode === 'device') set({ onDevice: state.properties.length });
  toast(said, async () => { try { await place.restore(id); set({ properties: put(at, p) }); if (state.mode === 'device') set({ onDevice: state.properties.length }); } catch (e) { oops(e); } });
}

let turn = 0;
export async function addFiles(id, item, list) {
  const jobs = [...list].map(file => ({ key: ++turn, property: id, item, name: file.name, step: 'reading', file }));
  set({ busy: [...state.busy.filter(b => !(b.step === 'error' && b.property === id && b.item === item)), ...jobs] });
  const step = (key, changes) => set({ busy: state.busy.map(b => (b.key === key ? { ...b, ...changes } : b)) });
  for (const { key, file } of jobs) {
    try {
      if ((find(id)?.files.length || 0) >= MAX_FILES) throw new Problem('many');
      const ready = await prepare(file, item);
      step(key, { step: 'uploading' });
      const f = await place.addFile(id, item, ready);
      texts.set(f.id, ready.text);
      swap(id, p => ({ ...p, files: [...p.files, f] }));
      if (ready.guess && !find(id)?.data[item + '.until']) set({ guess: { ...state.guess, [id + item]: ready.guess } });
      set({ busy: state.busy.filter(b => b.key !== key) });
    } catch (e) {
      if (!(e instanceof Problem)) console.error(e);
      step(key, { step: 'error', code: e.code || 'any' });
    }
  }
}
export const forget = key => set({ busy: state.busy.filter(b => b.key !== key) });
export const dropGuess = k => { const { [k]: _, ...guess } = state.guess; set({ guess }); };

export async function removeFile(id, f, said) {
  swap(id, p => ({ ...p, files: p.files.filter(x => x.id !== f.id) }));
  const back = () => swap(id, p => ({ ...p, files: [...p.files, f].sort((a, b) => ITEMS.indexOf(a.item) - ITEMS.indexOf(b.item)) }));
  try { await place.removeFile(f); } catch (e) { back(); return oops(e); }
  toast(said, async () => { try { await place.restoreFile(f); back(); } catch (e) { oops(e); } });
}
export const readFile = f => place.read(f);
/** Puts new content in the place of a file, for a photo that was turned. */
export async function rewriteFile(id, f, bytes) {
  const x = await place.rewrite(f, bytes);
  swap(id, p => ({ ...p, files: p.files.map(o => (o.id === f.id ? { ...o, size: x.size, check: null } : o)) }));
  texts.delete(f.id);
}

/** Moves a file to the requirement that it is really about. */
export async function moveFile(id, f, item) {
  try {
    const g = await place.addFile(id, item, { name: f.name, mime: f.mime, bytes: await place.read(f), pages: f.pages });
    if (texts.has(f.id)) texts.set(g.id, texts.get(f.id));
    await place.removeFile(f);
    swap(id, p => ({ ...p, files: [...p.files.filter(x => x.id !== f.id), g] }));
    const until = texts.get(g.id) && DATED.includes(item) && !find(id).data[item + '.until'] ? findExpiry(texts.get(g.id)) : null;
    if (until) set({ guess: { ...state.guess, [id + item]: until } });
  } catch (e) { oops(e); }
}

/* ---------- checking what is in the files ---------- */

const texts = new Map(); // the words of each file, for as long as the page is open, so that a corrected address is a quick check
const stuck = new Set(); // could not be checked now, for example without a connection
let sweeping = false, sweepTimer;
const keepCheck = async (id, f, check) => { await place.setCheck(f, check); swap(id, p => ({ ...p, files: p.files.map(x => (x.id === f.id ? { ...x, check } : x)) })); };

async function checkOne(id, f) {
  const p = find(id).data, photo = f.mime !== 'application/pdf', bytes = await place.read(f), known = texts.get(f.id) || '';
  const about = t => { const c = examine(t, { item: f.item, p }); return c.other !== '' || c.has.some(k => ABOUT[f.item].includes(k)); };
  const got = known && photo ? { text: known, read: f.check?.read || 'photo' } : await readWords(bytes, f.mime, { known, scattered: GROUPS[1].items.includes(f.item) || f.item === 'ac', good: about });
  texts.set(f.id, got.text || ' ');
  const sum = crypto.subtle ? [...new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))].slice(0, 6).map(b => b.toString(16).padStart(2, '0')).join('') : '';
  if (!find(id)?.files.some(x => x.id === f.id)) return;
  const check = examine(got.text, { item: f.item, p: find(id).data, photo, read: got.read, id: sum });
  if (got.read === 'photo' && DATED.includes(f.item) && !find(id).data[f.item + '.until'] && check.dates[0]) set({ guess: { ...state.guess, [id + f.item]: findExpiry(got.text) || check.dates[0] } });
  // The date in a paper about something else is not the date we need.
  if (!check.has.some(k => ABOUT[f.item].includes(k))) dropGuess(id + f.item);
  await keepCheck(id, f, check);
}
/** Checks every file that has no check yet, or whose check was for another address. One at a time, the open property first. */
export function sweep(first) {
  clearTimeout(sweepTimer);
  sweepTimer = setTimeout(async () => {
    if (sweeping || !state.ready) return;
    const all = [...state.properties].sort((a, b) => (b.id === first) - (a.id === first));
    const p = all.find(q => q.files.some(f => !fresh(q.data, f) && !stuck.has(f.id))), f = p?.files.find(x => !fresh(p.data, x) && !stuck.has(x.id));
    if (!f) return;
    sweeping = true;
    try { await checkOne(p.id, f); } catch (e) { stuck.add(f.id); if (!(e instanceof Problem)) console.error(e); }
    sweeping = false;
    set({}); // the page draws again and asks for the next one
  }, 250);
}
export const isStuck = f => stuck.has(f.id);
export const checkAgain = files => { for (const f of files) stuck.delete(f.id); set({}); };
/** The host looked at the files and vouches for them, or takes that back. */
export async function vouch(id, files, mine) { try { for (const f of files) if (f.check) await keepCheck(id, f, { ...f.check, mine }); } catch (e) { oops(e); } }

/** Uses a document of another property here too, with its expiry date. */
export async function copyFile(id, item, from, f) {
  try {
    if (find(id).files.length >= MAX_FILES) throw new Problem('many');
    const g = await place.addFile(id, item, { name: f.name, mime: f.mime, bytes: await place.read(f), pages: f.pages }), key = item + '.until';
    if (texts.has(f.id)) texts.set(g.id, texts.get(f.id));
    swap(id, p => ({ ...p, files: [...p.files, g] }));
    if (DATED.includes(item) && !find(id).data[key] && from.data[key]) patch(id, { [key]: from.data[key] });
  } catch (e) { oops(e); }
}

/* ---------- backup ---------- */

const twin = b => b.origin && state.properties.find(p => (p.origin || p.id) === b.origin);
/** Reads a backup file and shows what is in it. Nothing changes until the person says yes. */
export async function openBackup(file) {
  try {
    const b = await unpack(file);
    set({ restore: { made: b.made, properties: b.properties.map(p => ({ ...p, old: twin(p)?.id })) } });
  } catch (e) { oops(e); }
}
/** Brings the backup in. A property that is already here is replaced; the old one can be brought back with undo. */
export async function restoreBackup(said, onStep = () => {}) {
  const { properties, made: day } = state.restore, was = state.properties, made = [], old = [];
  await flush();
  try {
    for (const b of properties) {
      onStep(made.length + 1, properties.length);
      const p = await place.create(b.data, b.origin), files = [];
      made.push(p.id);
      for (const f of b.files) files.push(await place.addFile(p.id, f.item, { ...f, bytes: await f.read() }));
      const next = { ...p, origin: b.origin, files }, before = b.old && find(b.old);
      if (before) { await place.remove(before.id); old.push(before.id); swap(before.id, () => next); } else set({ properties: [...state.properties, next] });
    }
  } catch (e) {
    for (const id of made) await place.remove(id).catch(() => {});
    for (const id of old) await place.restore(id).catch(() => {});
    set({ properties: was, restore: null });
    return oops(e);
  }
  set({ restore: null });
  if (state.mode === 'device') { set({ onDevice: state.properties.length }); if (state.properties.length === made.length) backup.done(day); }
  toast(said, async () => {
    try { for (const id of made) await place.remove(id); for (const id of old) await place.restore(id); set({ properties: was }); if (state.mode === 'device') set({ onDevice: was.length }); } catch (e) { oops(e); }
  });
}
/** Several properties at once, from a pasted list. */
export async function addMany(rows) {
  for (const r of rows) if (!(await addProperty({ beds: 1, high: false, ...r }))) return false;
  return true;
}

/** Copies what is on this device into the account, one property at a time, and then clears the device. */
export async function moveToAccount() {
  if (state.moving) return;
  set({ moving: true });
  try {
    for (const p of await device.load()) {
      const made = await place.create(clean(p.data) || {}), files = [];
      try {
        for (const f of p.files) files.push(await place.addFile(made.id, f.item, { name: f.name, bytes: await device.read(f), pages: f.pages, check: f.check }));
      } catch (e) { await place.remove(made.id).catch(() => {}); throw e; } // all of a property or none of it, so that a second try makes no double
      set({ properties: [...state.properties, { ...made, files }] });
      await device.remove(p.id);
    }
  } finally { set({ moving: false, onDevice: (await device.load().catch(() => [])).length }); }
}
export async function clearDevice() { await device.erase(); set({ onDevice: 0 }); }

/** Counts that a feature was used, without saying by whom. Nothing is counted in the preview or the example. */
export function count(name) { if (state.config.accounts && (state.mode !== 'example' || name === 'example')) fetch(`/api/count/${name}`, { method: 'POST', headers: { 'X-Fakelos': '1' }, keepalive: true }).catch(() => {}); }

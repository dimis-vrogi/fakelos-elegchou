// What an inspection asks for, and whether a property has it.
// The browser and the server both use this file. No page code in here.
//
// Law 5170/2025, article 3, and Ministry of Tourism circular 19567/25.9.2025.
// When a rule changes, change it here, in text.js, and move this date.
export const RULES_CHECKED = '2026-12-27';

export const GROUPS = [
  { key: 'docs', items: ['ins', 'yde', 'pest', 'permit'] },
  { key: 'gear', items: ['ext', 'smoke', 'exit', 'aid', 'phones'] },
  { key: 'space', items: ['light', 'height', 'ac'] },
];
export const ITEMS = GROUPS.flatMap(g => g.items);
export const DOCS = GROUPS[0].items;
export const DATED = ['ins', 'yde', 'pest'];
export const COUNTED = ['ext', 'smoke'];
// The ten things the circular lists for the first-aid kit, and the label on the box.
export const KIT = ['peroxide', 'iodine', 'gauze', 'plaster', 'elastic', 'tape', 'pressure', 'burn', 'sting', 'gloves', 'label'];

export const SOON = 30; // days before a document runs out when it turns amber
export const NOTICE_DAYS = 10; // the law gives at least ten days

/* ---------- dates, always as 2027-01-31 ---------- */

const ISO = /^\d{4}-\d{2}-\d{2}$/;
export const isDate = s => typeof s === 'string' && ISO.test(s) && !Number.isNaN(Date.parse(s + 'T12:00Z')) && new Date(s + 'T12:00Z').toISOString().slice(0, 10) === s;
export const today = (zone = 'Europe/Athens') => new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
export const addDays = (s, n) => new Date(Date.parse(s + 'T12:00Z') + n * 864e5).toISOString().slice(0, 10);
export const daysTo = (s, now = today()) => Math.round((Date.parse(s + 'T12:00Z') - Date.parse(now + 'T12:00Z')) / 864e5);

/* ---------- what a property may hold ---------- */

const text = max => v => typeof v === 'string' && v.length <= max;
const count = (min, max) => v => v === null || (Number.isInteger(v) && v >= min && v <= max);
const date = v => v === '' || isDate(v);
const yes = v => typeof v === 'boolean';

const LOG = ['on', 'due', 'ref', 'office', 'sent', 'result', 'resultOn'];

export const FIELDS = {
  name: text(60), ama: text(30), address: text(140), m2: count(1, 5000), beds: count(0, 50), high: yes,
  manager: text(90), phone: text(40), hospital: text(60), taxi: text(60),
  'ins.until': date, 'yde.until': date, 'pest.until': date,
  'ext.have': count(0, 99), 'smoke.have': count(0, 99),
  'exit.ok': yes, 'phones.ok': yes, 'light.ok': yes, 'height.ok': yes, 'ac.ok': yes,
  kit: v => Array.isArray(v) && v.length <= KIT.length && new Set(v).size === v.length && v.every(k => KIT.includes(k)),
  'notice.on': date, 'notice.due': date, 'notice.ref': text(60), 'notice.office': text(120), 'notice.sent': date,
  'notice.result': v => ['', 'ok', 'fine'].includes(v), 'notice.resultOn': date,
  log: v => Array.isArray(v) && v.length <= 20 && v.every(e => e && typeof e === 'object' && !Array.isArray(e) && Object.entries(e).every(([k, x]) => LOG.includes(k) && FIELDS['notice.' + k](x))),
  ...Object.fromEntries(ITEMS.map(k => ['note.' + k, text(300)])),
};

/** Keeps known fields with valid values. Returns null when anything else is in there. */
export function clean(changes) {
  if (!changes || typeof changes !== 'object' || Array.isArray(changes)) return null;
  const out = {};
  for (const [k, v] of Object.entries(changes)) {
    if (!Object.hasOwn(FIELDS, k) || !FIELDS[k](v)) return null;
    out[k] = typeof v === 'string' ? v.replace(/\u0000/g, '') : v;
  }
  return out;
}

/* ---------- is it in place? ---------- */

/** How many a property needs: extinguishers by area, detectors for each bedroom and the kitchen. */
export const needs = (p, key) => (key === 'ext' ? Math.max(1, Math.ceil((p.m2 || 0) / 100)) : (p.beds || 0) + 1);

/**
 * The state of one requirement.
 * @returns {{state: 'ok'|'soon'|'bad', code: string, date?: string, days?: number, have?: number, need?: number}}
 */
export function status(p, files, key, now = today()) {
  const has = files.some(f => f.item === key);
  if (DATED.includes(key)) {
    const until = p[key + '.until'];
    if (!until) return { state: 'bad', code: has ? 'nodate' : 'missing' };
    const days = daysTo(until, now);
    if (days < 0) return { state: 'bad', code: 'expired', date: until, days };
    if (!has) return { state: 'bad', code: 'nofile', date: until, days };
    return { state: days <= SOON ? 'soon' : 'ok', code: days <= SOON ? 'soon' : 'valid', date: until, days };
  }
  if (key === 'permit') return has ? { state: 'ok', code: 'filed' } : { state: 'bad', code: 'missing' };
  if (COUNTED.includes(key)) {
    const have = p[key + '.have'] || 0, need = needs(p, key);
    return { state: have >= need ? 'ok' : 'bad', code: 'count', have, need };
  }
  if (key === 'aid') {
    const have = (p.kit || []).length;
    return have === KIT.length ? { state: 'ok', code: 'done' } : { state: 'bad', code: have ? 'kit' : 'missing', have, need: KIT.length };
  }
  if (key === 'ac' && p.high) return { state: 'ok', code: 'exempt' };
  return p[key + '.ok'] ? { state: 'ok', code: 'done' } : { state: 'bad', code: 'missing' };
}

/** Every requirement at once, for the score, the lists and the reminders. */
export function review(p, files, now = today()) {
  const items = ITEMS.map(key => ({ key, ...status(p, files, key, now) }));
  const bad = items.filter(i => i.state === 'bad'), soon = items.filter(i => i.state === 'soon');
  const next = items.filter(i => i.date && i.days >= 0).sort((a, b) => a.days - b.days)[0] || null;
  return { items, bad, soon, ready: items.length - bad.length, total: items.length, next };
}

/** The inspection notice, if one has arrived. The date written on the notice wins over the ten days. */
export function notice(p, now = today()) {
  const on = p['notice.on'];
  if (!on) return null;
  const due = p['notice.due'] || addDays(on, NOTICE_DAYS);
  return { on, due, own: !!p['notice.due'], left: daysTo(due, now), sent: p['notice.sent'] || '', ref: p['notice.ref'] || '', office: p['notice.office'] || '', result: p['notice.result'] || '', resultOn: p['notice.resultOn'] || '' };
}

export const NO_NOTICE = Object.fromEntries(LOG.map(k => ['notice.' + k, '']));
/** Puts the finished notice into the history and clears the place for the next one. */
export const nextNotice = p => ({ ...NO_NOTICE, log: [Object.fromEntries(LOG.filter(k => p['notice.' + k]).map(k => [k, p['notice.' + k]])), ...(p.log || [])].slice(0, 20) });

/** After a fine, a violation found within one year costs double. Returns the last day of that year, or null. */
export function doubleUntil(p, now = today()) {
  const fines = [{ result: p['notice.result'], resultOn: p['notice.resultOn'] }, ...(p.log || [])].filter(e => e.result === 'fine' && e.resultOn).map(e => e.resultOn).sort();
  if (!fines.length) return null;
  const [y, m, d] = fines.at(-1).split('-'), end = isDate(`${+y + 1}-${m}-${d}`) ? `${+y + 1}-${m}-${d}` : `${+y + 1}-02-28`;
  return end >= now ? end : null;
}

/** Which properties need attention first: a running notice, then gaps, then what runs out soonest. */
export function byUrgency(a, b) {
  const rank = x => (x.notice && !x.notice.sent ? x.notice.left - 1e6 : x.review.bad.length ? -x.review.bad.length * 100 : x.review.next ? x.review.next.days : 1e5);
  return rank(a) - rank(b);
}

/* ---------- files ---------- */

export const MAX_FILE = 10 * 1024 * 1024;
export const MAX_FILES = 60; // for each property
export const TYPES = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' };

/** The real type of a file, from its first bytes. */
export function sniff(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return 'image/png';
  for (let i = 0; i < Math.min(b.length - 4, 1024); i++) if (b[i] === 0x25 && b[i + 1] === 0x50 && b[i + 2] === 0x44 && b[i + 3] === 0x46 && b[i + 4] === 0x2d) return 'application/pdf';
  return null;
}

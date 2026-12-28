// What an inspection asks for, and whether a property has it.
// The browser and the server both use this file. No page code in here.
//
// Law 5170/2025, article 3, and Ministry of Tourism circular 19567/25.9.2025.
// When a rule changes, change it here, in text.js, and move this date.
export const RULES_CHECKED = '2026-12-28';

export const GROUPS = [
  { key: 'docs', items: ['ins', 'yde', 'pest', 'permit'] },
  { key: 'gear', items: ['ext', 'smoke', 'exit', 'aid', 'phones'] },
  { key: 'space', items: ['light', 'height', 'ac'] },
];
/** The paragraph of article 3 behind each requirement, and whether the law names the thing itself. If not, only the circular does. */
export const SOURCE = {
  ins: ['β', true], yde: ['γ', true], pest: ['δ', true], permit: ['α', false],
  ext: ['γ', true], smoke: ['γ', true], exit: ['γ', true], aid: ['δ', true], phones: ['δ', true],
  light: ['α', true], height: ['α', false], ac: ['α', true],
};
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
  // The next three lines are from before every tick needed a file. They no longer count for anything, but old backups have them.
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

/* ---------- the proof ---------- */

// What the program has to read in the files of each requirement before it ticks it. check.js knows how each one is
// recognised. 'until' is the date the host entered, found next to a word such as "expires". 'place' is the address or the
// AMA number of this property. 'photo' is a picture taken on the spot, as opposed to a PDF.
export const MUST = {
  ins: ['policy', 'liability', 'place', 'until'], yde: ['yde', 'rcd', 'place', 'until'], pest: ['rodent', 'insect', 'place', 'until'], permit: ['permit', 'home', 'place'],
  ext: ['photo', 'ext', 'kilos', 'rating'], smoke: ['photo', 'smoke'], exit: ['photo', 'exit'], aid: ['photo', 'labelEl', 'labelEn', ...KIT.slice(0, -1)],
  phones: ['photo', 'n112', 'n100', 'n199', 'n166', 'n210', 'n108', 'n1056', 'hospital', 'taxi'],
  light: ['light', 'air', 'share', 'place'], height: ['height', 'metres', 'place'], ac: ['ac', 'cool', 'heat'],
};
/** In the mountains an air conditioner is not required, but the altitude needs proof too. */
export const mustOf = (p, key) => (key === 'ac' && p.high ? ['altitude'] : MUST[key]);
// One of these shows that a file is about the requirement at all.
export const ABOUT = { ins: ['liability', 'policy'], yde: ['yde'], pest: ['rodent', 'insect'], permit: ['permit'], ext: ['ext'], smoke: ['smoke'], exit: ['exit'], aid: ['labelEl', 'labelEn', ...KIT.slice(0, -1)], phones: ['n112', 'n166', 'n210'], light: ['light', 'air'], height: ['height'], ac: ['ac', 'altitude'] };

const WORDS = new Set([...Object.values(MUST).flat(), 'altitude', 'stay', 'licence']);
export const CHECK = 1; // when the way of checking changes, every file is checked again
/** What a check depends on. When the host corrects the address, the documents are checked again. */
export const checkedFor = (p, key) => (key === 'phones' ? [p.hospital, p.taxi] : ['ins', 'yde', 'pest', 'permit', 'light', 'height'].includes(key) ? [p.address, p.ama] : []).map(x => (x || '').trim()).join('|');
export const fresh = (p, f) => f.check?.v === CHECK && f.check.for === checkedFor(p, f.item);

/** Keeps a stored check only when it has the right form. Returns null otherwise. */
export function cleanCheck(c) {
  if (!c || typeof c !== 'object' || c.v !== CHECK || typeof c.for !== 'string' || c.for.length > 200 || !['text', 'photo', 'none'].includes(c.read)) return null;
  const list = (v, max, ok) => Array.isArray(v) && v.length <= max && v.every(ok);
  if (!list(c.has, 40, x => WORDS.has(x)) || !list(c.no, 9, x => WORDS.has(x)) || !list(c.dates, 20, isDate) || !(c.over === '' || isDate(c.over)) || !(c.other === '' || ITEMS.includes(c.other)) || !/^[0-9a-f]{0,16}$/.test(c.id)) return null;
  return { v: CHECK, for: c.for.replace(/\u0000/g, ''), read: c.read, has: c.has, no: c.no, dates: c.dates, over: c.over, other: c.other, id: c.id, mine: c.mine === true };
}

/** What one or more files of a requirement show, and what is still not shown. */
export function proof(p, files, key) {
  const has = new Set(files.flatMap(f => f.check?.has || [])), until = p[key + '.until'];
  if (until && files.some(f => f.check?.dates.includes(until))) has.add('until');
  const must = mustOf(p, key);
  const gaps = must.filter(k => !has.has(k));
  return { must, has, gaps, against: gaps.filter(k => files.some(f => f.check?.no.includes(k))) };
}
export const about = f => ABOUT[f.item].some(k => f.check?.has.includes(k));

/* ---------- is it in place? ---------- */

/** How many a property needs: extinguishers by area, detectors for each bedroom and the kitchen. */
export const needs = (p, key) => (key === 'ext' ? Math.max(1, Math.ceil((p.m2 || 0) / 100)) : (p.beds || 0) + 1);

/**
 * The state of one requirement. Nothing is in place without a file.
 *   ok, soon  the program read the proof in the files; soon means it runs out within 30 days
 *   mine      the program could not read all of it, and the host looked and vouches for the file
 *   look      there is a file, but nobody has confirmed it yet
 *   bad       missing, run out, too few, or the paper itself says that it falls short
 * @returns {{state: 'ok'|'soon'|'mine'|'look'|'bad', code: string, date?: string, days?: number, have?: number, need?: number}}
 */
export function status(p, files, key, now = today()) {
  const own = files.filter(f => f.item === key), until = DATED.includes(key) ? p[key + '.until'] : '', out = {};
  if (until) { out.date = until; out.days = daysTo(until, now); if (out.days < 0) return { ...out, state: 'bad', code: 'expired' }; }
  if (COUNTED.includes(key)) Object.assign(out, { have: 0, need: needs(p, key) });
  if (!own.length) return { ...out, state: 'bad', code: until ? 'nofile' : COUNTED.includes(key) ? 'count' : 'missing' };
  if (own.some(f => !fresh(p, f))) return { ...out, state: 'look', code: 'wait' };
  // A file about something else must not travel along unnoticed.
  const stray = own.some(f => !about(f) && !f.check.mine);
  if (COUNTED.includes(key) ? own.some(f => proof(p, [f], key).against.length) : proof(p, own, key).against.length) return { ...out, state: 'bad', code: 'short' };
  if (COUNTED.includes(key)) {
    // One photo for each, and the same photo twice is still one.
    const sure = new Set(own.filter(f => !proof(p, [f], key).gaps.length).map(f => f.check.id)), said = new Set(own.filter(f => f.check.mine && !sure.has(f.check.id)).map(f => f.check.id));
    out.have = sure.size + said.size;
    if (stray || own.some(f => !f.check.mine && !sure.has(f.check.id))) return { ...out, state: 'look', code: 'look' };
    return { ...out, code: 'count', state: sure.size >= out.need ? 'ok' : out.have >= out.need ? 'mine' : 'bad' };
  }
  const over = own.map(f => f.check.over).filter(Boolean).sort().at(-1);
  if (stray && !until) return { state: 'look', code: 'look' };
  if (DATED.includes(key) && !until) return over && !own.some(f => f.check.dates.length) ? { state: 'bad', code: 'expired', date: over, days: daysTo(over, now) } : { state: 'bad', code: 'nodate' };
  const { gaps } = proof(p, own, key), code = until ? (out.days <= SOON ? 'soon' : 'valid') : key === 'permit' ? 'filed' : key === 'ac' && p.high ? 'exempt' : 'done';
  if (!gaps.length && !stray) return { ...out, state: code === 'soon' ? 'soon' : 'ok', code };
  return own.every(f => f.check.mine || !proof(p, [f], key).gaps.length) ? { ...out, state: 'mine', code } : { ...out, state: 'look', code: 'look' };
}

/** Whether a requirement may go into the PDF and the reply. */
export const inPlace = i => i.state !== 'bad' && i.state !== 'look';

/** Every requirement at once, for the score, the lists and the reminders. "bad" is all that still needs something. */
export function review(p, files, now = today()) {
  const items = ITEMS.map(key => ({ key, ...status(p, files, key, now) }));
  const bad = items.filter(i => !inPlace(i)), mine = items.filter(i => i.state === 'mine'), soon = items.filter(i => !bad.includes(i) && i.code === 'soon');
  const next = items.filter(i => i.date && i.days >= 0).sort((a, b) => a.days - b.days)[0] || null;
  return { items, bad, mine, soon, ready: items.length - bad.length - mine.length, total: items.length, next };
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

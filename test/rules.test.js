import assert from 'node:assert/strict';
import { test } from 'node:test';
import { findExpiry } from '../public/js/dates.js';
import { calendar } from '../public/js/ics.js';
import { reply } from '../public/js/letter.js';
import { FIELDS, ITEMS, KIT, CHECK, MUST, addDays, byUrgency, checkedFor, clean, cleanCheck, daysTo, doubleUntil, isDate, needs, nextNotice, notice, review, sniff, status } from '../public/js/rules.js';
import { TEXT, latin, sayStatus } from '../public/js/text.js';
import { remindersFor } from '../src/jobs.js';

const now = '2026-12-27', full = { ama: '00001234567', m2: 62, beds: 1, 'ins.until': '2027-08-01', 'yde.until': '2030-01-01', 'pest.until': '2027-06-30', address: 'Παραδείγματος 12', hospital: '2100000001', taxi: '2100000002' };
// Files whose check found everything
const seen = (item, more = {}) => ({ item, check: { v: CHECK, for: checkedFor(full, item), read: 'text', has: MUST[item].filter(k => k !== 'until'), no: [], dates: full[item + '.until'] ? [full[item + '.until']] : [], over: '', other: '', id: 'a1', mine: false, ...more } });
const files = [...ITEMS.map(k => seen(k)), seen('smoke', { id: 'b2' })];

test('dates count whole days, also over a change of the clock', () => {
  assert.equal(addDays('2027-03-27', 2), '2027-03-29');
  assert.equal(daysTo('2027-04-01', '2027-03-20'), 12);
  assert.equal(daysTo('2026-12-27', now), 0);
  assert.ok(isDate('2028-02-29')); assert.ok(!isDate('2027-02-29')); assert.ok(!isDate('27/12/2026'));
});

test('extinguishers go by area and detectors by bedrooms', () => {
  assert.deepEqual([1, 100, 101, 140, 200, 201].map(m2 => needs({ m2 }, 'ext')), [1, 1, 2, 2, 2, 3]);
  assert.deepEqual([0, 1, 3].map(beds => needs({ beds }, 'smoke')), [1, 2, 4]);
  assert.equal(needs({}, 'ext'), 1);
});

test('a complete property has all twelve', () => {
  const old = { ...full, 'ext.have': 1, 'smoke.have': 2, 'exit.ok': true, kit: KIT, 'phones.ok': true, 'light.ok': true, 'height.ok': true, 'ac.ok': true };
  assert.deepEqual([review(old, [], now).ready, review(old, [], now).bad.length], [0, 12], 'nothing is in place because someone said so');
  const r = review(full, files, now);
  assert.equal(r.total, 12); assert.equal(r.ready, 12); assert.deepEqual(r.bad, []); assert.equal(r.next.key, 'pest');
});

test('a document needs its file and a date that has not passed', () => {
  const s = (d, f = files) => status({ ...full, ...d }, f, 'ins', now);
  assert.equal(s({ 'ins.until': '' }).code, 'nodate');
  assert.equal(s({ 'ins.until': '' }, []).code, 'missing');
  assert.equal(s({}, []).code, 'nofile');
  assert.deepEqual([s({ 'ins.until': '2026-12-26' }).state, s({ 'ins.until': '2026-12-26' }).code], ['bad', 'expired']);
  assert.deepEqual([s({ 'ins.until': now }, [seen('ins', { dates: [now] })]).state, s({ 'ins.until': now }).days], ['soon', 0]);
  const dated = n => s({ 'ins.until': addDays(now, n) }, [seen('ins', { dates: [addDays(now, n)] })]).state;
  assert.equal(dated(30), 'soon'); assert.equal(dated(31), 'ok');
  assert.equal(s({ 'ins.until': addDays(now, 40) }).state, 'look', 'a date that the document does not show is not proof');
});

test('the other requirements', () => {
  assert.equal(status(full, [], 'permit', now).state, 'bad');
  assert.equal(status({ ...full, high: true }, [], 'ac', now).state, 'bad'); assert.equal(status({ ...full, high: true }, [seen('ac', { has: ['altitude'] })], 'ac', now).code, 'exempt'); assert.equal(status({ ...full, high: true }, files, 'ac', now).state, 'look');
  assert.deepEqual([status({ ...full, m2: 140 }, files, 'ext', now)].map(s => [s.state, s.have, s.need]), [['bad', 1, 2]]);
  assert.equal(review({}, [], now).ready, 0);
});

test('a file that the program could not read in full waits for the host, and never gets a tick', () => {
  const s = (more, p = full) => status(p, [seen('permit', more)], 'permit', now);
  assert.equal(s({}).state, 'ok'); assert.equal(s({ has: ['permit', 'home'] }).state, 'look'); assert.equal(s({ has: ['permit', 'home'], mine: true }).state, 'mine'); assert.equal(s({ has: [], other: 'ins' }).state, 'look');
  assert.deepEqual([status(full, [{ item: 'permit' }], 'permit', now).code, s({}, { ...full, address: 'Άλλη οδός 3' }).code], ['wait', 'wait'], 'unchecked, or checked for another address');
  assert.equal(status(full, [seen('permit'), seen('permit', { has: [] })], 'permit', now).state, 'look', 'an unrelated file does not travel along');
  assert.equal(status(full, [seen('permit', { has: ['permit'] }), seen('permit', { has: ['permit', 'home', 'place'] })], 'permit', now).state, 'ok', 'two pages together');
  const two = (...l) => { const r = status(full, l, 'smoke', now); return [r.state, r.have]; };
  assert.deepEqual(two(seen('smoke'), seen('smoke')), ['bad', 1], 'the same photo twice'); assert.deepEqual(two(seen('smoke'), seen('smoke', { id: 'c', has: ['photo'], mine: true })), ['mine', 2]);
  assert.deepEqual(['ext', 'height'].map(k => status(full, [seen(k, { has: [], no: [k === 'ext' ? 'kilos' : 'metres'], mine: true })], k, now).code), ['short', 'short'], 'nobody can vouch against the paper itself');
  const r = review(full, files.map(f => (f.item === 'exit' ? seen('exit', { has: ['photo'], mine: true }) : f)), now); assert.deepEqual([r.ready, r.mine.length, r.bad.length], [11, 1, 0]);
  assert.equal(status({ ...full, 'ins.until': '' }, [seen('ins', { dates: [], over: '2026-02-01' })], 'ins', now).code, 'expired', 'the paper itself says it has run out');
});

test('a stored check keeps its form', () => {
  const c = seen('ins').check; assert.deepEqual(cleanCheck(c), c); assert.equal(cleanCheck({ ...c, extra: 1 }).extra, undefined); assert.equal(cleanCheck({ ...c, mine: 'yes' }).mine, false);
  for (const bad of [null, {}, { ...c, v: 0 }, { ...c, has: ['x'] }, { ...c, has: 'photo' }, { ...c, dates: ['soon'] }, { ...c, other: 'x' }, { ...c, id: '<b>' }, { ...c, for: 'x'.repeat(201) }]) assert.equal(cleanCheck(bad), null);
});

test('the notice counts ten days, unless it names a date', () => {
  assert.equal(notice({}, now), null);
  assert.deepEqual([notice({ 'notice.on': '2026-12-24' }, now).due, notice({ 'notice.on': '2026-12-24' }, now).left], ['2027-01-03', 7]);
  assert.equal(notice({ 'notice.on': '2026-12-24', 'notice.due': '2027-01-15' }, now).left, 19);
  assert.equal(notice({ 'notice.on': '2026-12-01' }, now).left, -16);
});

test('only known fields with sensible values are kept', () => {
  assert.deepEqual(clean({ name: 'Νάξος', m2: 140, high: false }), { name: 'Νάξος', m2: 140, high: false });
  for (const bad of [{ x: 1 }, { m2: '140' }, { m2: -1 }, { m2: 2.5 }, { name: 'x'.repeat(61) }, { 'ins.until': '2027-13-01' }, { kit: ['peroxide', 'peroxide'] }, { kit: ['other'] }, { 'exit.ok': 1 }, { constructor: 1 }, [], null, 'x']) assert.equal(clean(bad), null, JSON.stringify(bad));
  assert.equal(clean(JSON.parse('{"__proto__": {"x": 1}}')), null);
  assert.ok(Object.keys(FIELDS).length > 30);
});

test('a file is judged by what is in it', () => {
  const b = (...x) => Uint8Array.from([...x, 0, 0, 0, 0, 0, 0]);
  assert.equal(sniff(b(0xff, 0xd8, 0xff)), 'image/jpeg');
  assert.equal(sniff(b(0x89, 0x50, 0x4e, 0x47)), 'image/png');
  assert.equal(sniff(new TextEncoder().encode('\n%PDF-1.7 ......')), 'application/pdf');
  assert.equal(sniff(new TextEncoder().encode('<script>alert(1)</script>')), null);
  assert.equal(sniff(new Uint8Array()), null);
});

test('the expiry date is found in the words of a document', () => {
  const f = t => findExpiry(t, now);
  assert.equal(f('Ημερομηνία έκδοσης 01/08/2026 Διάρκεια ασφάλισης: από 01/08/2026 έως 01/08/2027 12:00'), '2027-08-01');
  assert.equal(f('ΛΗΞΗ: 14 Μαρτίου 2027. Εκδόθηκε 14 Μαρτίου 2026'), '2027-03-14');
  assert.equal(f('Ισχύει έως 30.6.2027. Επόμενη επίσκεψη 15.9.2027'), '2027-06-30');
  assert.equal(f('Έναρξη 15/01/2027 Λήξη 15/01/2028'), '2028-01-15');
  assert.equal(f('5 Μαΐου 2027'), '2027-05-05');
  assert.equal(f('Επόμενος επανέλεγχος: 20/11/2040'), '2040-11-20');
  assert.equal(f('ΑΦΜ 012345678, 12/12/2020, 31/02/2027'), null);
});

test('both languages say everything', () => {
  const keys = (o, p = '') => Object.entries(o).flatMap(([k, v]) => (v && typeof v === 'object' && !Array.isArray(v) ? keys(v, `${p}${k}.`) : [`${p}${k}:${Array.isArray(v) ? v.length : typeof v}`]));
  assert.deepEqual(keys(TEXT.el), keys(TEXT.en));
  for (const lang of ['el', 'en']) for (const i of review({}, [], now).items) assert.ok(sayStatus(i, lang), i.key);
});

test('the reply lists what is there and never what is missing', () => {
  const p = { ...full, ama: '00001234567', 'pest.until': '', 'notice.on': '2026-12-24', 'notice.ref': '12/2026' }, { body, subject } = reply(p, files);
  assert.match(subject, /00001234567/); assert.match(body, /24 Δεκεμβρίου 2026 \(αρ\. πρωτ\. 12\/2026\)/); assert.match(body, /σε ισχύ έως/);
  assert.doesNotMatch(body, /μυοκτονίας|Λείπει|undefined|null/);
  assert.equal(body.match(/^\d+\. /gm).length, 11);
});

test('reminders go out at 30, 7 and 0 days, and catch up after a missed day', () => {
  const at = (until, extra = {}) => remindersFor({ id: 'p1', data: { 'ins.until': until, ...extra }, files }, now).map(r => r.key);
  assert.deepEqual(at(addDays(now, 31)), []);
  assert.deepEqual(at(addDays(now, 30)), [`p1:ins:${addDays(now, 30)}:30`]);
  assert.deepEqual(at(addDays(now, 12)), [`p1:ins:${addDays(now, 12)}:30`]);
  assert.deepEqual(at(addDays(now, 6)), [`p1:ins:${addDays(now, 6)}:7`]);
  assert.deepEqual(at(now), [`p1:ins:${now}:0`]); assert.deepEqual(at(addDays(now, -2)), [`p1:ins:${addDays(now, -2)}:0`]); assert.deepEqual(at(addDays(now, -20)), []);
  assert.deepEqual(at('', { 'notice.on': '2026-12-22' }), ['p1:notice:2027-01-01:5']);
  assert.deepEqual(at('', { 'notice.on': '2026-12-22', 'notice.sent': '2026-12-26' }), []);
});

test('the calendar file keeps to its line length and escapes commas', () => {
  const c = calendar([{ id: 'a', data: { ...full, name: 'Σπίτι, με κήπο και ένα πολύ μεγάλο όνομα στη Χώρα Νάξου' }, files }], 'el', 'https://x.gr/app');
  for (const l of c.split('\r\n')) assert.ok(Buffer.byteLength(l) <= 75, l);
  assert.equal(c.match(/BEGIN:VEVENT/g).length, 3); assert.match(c.replace(/\r\n /g, ''), /Σπίτι\\, με κήπο/); assert.match(c, /TRIGGER:-P29DT15H/);
});

test('urgent properties come first', () => {
  const x = (id, data, f = files) => ({ id, review: review(data, f, now), notice: notice(data, now) });
  const list = [x('fine', full), x('gaps', full, files.filter(f => f.item !== 'exit')), x('more gaps', full, []), x('notice', { ...full, 'notice.on': '2026-12-24' })].sort(byUrgency).map(i => i.id);
  assert.deepEqual(list, ['notice', 'more gaps', 'gaps', 'fine']);
});

test('file names in Latin letters', () => {
  assert.equal(latin('Ασφάλιση αστικής ευθύνης.pdf'), 'asfalisi-astikis-evthynis.pdf'); assert.equal(latin('🏠'), 'arxeio');
  assert.equal(ITEMS.length, 12);
});

test('a finished notice goes into the history, and a fine counts for one year', () => {
  const p = { ...full, 'notice.on': '2026-11-02', 'notice.ref': '55/2026', 'notice.sent': '2026-11-08', 'notice.result': 'fine', 'notice.resultOn': '2026-12-20' };
  assert.equal(doubleUntil(p, now), '2027-12-20'); assert.equal(doubleUntil(full, now), null); assert.equal(doubleUntil({ ...p, 'notice.result': 'ok' }, now), null);
  const next = { ...p, ...nextNotice(p) };
  assert.equal(notice(next, now), null); assert.deepEqual(next.log, [{ on: '2026-11-02', ref: '55/2026', sent: '2026-11-08', result: 'fine', resultOn: '2026-12-20' }]);
  assert.equal(doubleUntil(next, now), '2027-12-20'); assert.equal(doubleUntil(next, '2027-12-20'), '2027-12-20'); assert.equal(doubleUntil(next, '2027-12-21'), null);
  assert.equal(doubleUntil({ log: [{ result: 'fine', resultOn: '2028-02-29' }] }, '2028-03-01'), '2029-02-28');
  // The later of two fines decides.
  assert.equal(doubleUntil({ log: [{ result: 'fine', resultOn: '2026-01-05' }, { result: 'fine', resultOn: '2026-06-01' }] }, now), '2027-06-01');
  assert.deepEqual(clean(nextNotice(p)), nextNotice(p));
  assert.equal(nextNotice({ ...p, log: Array(20).fill({ on: '2026-01-01' }) }).log.length, 20);
  for (const bad of [[{ on: 'x' }], [{ other: 1 }], ['x'], [null], 'x', Array(21).fill({ on: '2026-01-01' })]) assert.equal(clean({ log: bad }), null, JSON.stringify(bad).slice(0, 40));
});

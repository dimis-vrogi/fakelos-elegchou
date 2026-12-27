// Backups, pasted lists and addresses.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { deflateRawSync } from 'node:zlib';
import { pack, unpack } from '../public/js/backup.js';
import { env, home, langOf, link, pageOf, speak } from '../public/js/env.js';
import { parseList } from '../public/js/paste.js';
import { unzip, zip } from '../public/js/zip.js';

const utf8 = s => new TextEncoder().encode(s), text = b => new TextDecoder().decode(b), entry = (name, body) => ({ name, read: async () => (typeof body === 'string' ? utf8(body) : body) });
const PDF = utf8('%PDF-1.4\nhello\n%%EOF'), JPG = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 0xff, 0xd9]);

test('a ZIP comes back as it went in, and a damaged one is noticed', async () => {
  const z = await zip([entry('a.txt', 'hello'), entry('φάκελος/β.txt', ''), entry('c.bin', new Uint8Array(70_000).fill(9))]), bytes = new Uint8Array(await z.arrayBuffer());
  assert.equal(Buffer.from(bytes.subarray(0, 4)).toString('hex'), '504b0304'); assert.equal(new DataView(bytes.buffer).getUint32(14, true), 0x3610a686);
  const m = await unzip(z);
  assert.deepEqual([...m.keys()], ['a.txt', 'φάκελος/β.txt', 'c.bin']); assert.equal(text(await m.get('a.txt')()), 'hello'); assert.equal((await m.get('φάκελος/β.txt')()).length, 0); assert.equal((await m.get('c.bin')()).length, 70_000);
  bytes[500] ^= 1; const hurt = await unzip(new Blob([bytes])); assert.equal(text(await hurt.get('a.txt')()), 'hello'); await assert.rejects(hurt.get('c.bin')());
  for (const bad of [new Blob([bytes.subarray(0, 60_000)]), new Blob([]), new Blob(['words '.repeat(30)])]) await assert.rejects(unzip(bad));
});

test('a ZIP that another program packed again also opens', async () => {
  const body = utf8('one two three '.repeat(40)), squeezed = deflateRawSync(body), name = utf8('x.txt'), stored = new Uint8Array(await (await zip([entry('x.txt', body)])).arrayBuffer()), sum = new DataView(stored.buffer).getUint32(14, true);
  const head = Buffer.alloc(30), index = Buffer.alloc(46), end = Buffer.alloc(22);
  head.writeUInt32LE(0x04034b50); head.writeUInt16LE(8, 8); head.writeUInt32LE(sum, 14); head.writeUInt32LE(squeezed.length, 18); head.writeUInt32LE(body.length, 22); head.writeUInt16LE(name.length, 26);
  index.writeUInt32LE(0x02014b50); index.writeUInt16LE(8, 10); index.writeUInt32LE(sum, 16); index.writeUInt32LE(squeezed.length, 20); index.writeUInt32LE(body.length, 24); index.writeUInt16LE(name.length, 28);
  end.writeUInt32LE(0x06054b50); end.writeUInt16LE(1, 8); end.writeUInt16LE(1, 10); end.writeUInt32LE(46 + name.length, 12); end.writeUInt32LE(30 + name.length + squeezed.length, 16);
  const m = await unzip(new Blob([head, name, squeezed, index, name, end])); assert.equal(text(await m.get('x.txt')()), text(body));
});

const folder = [
  { id: 'abcdefgh23', data: { name: 'Κουκάκι', m2: 62, beds: 1, high: false, 'ins.until': '2027-08-01', log: [{ on: '2026-11-02', result: 'ok' }] }, files: [{ id: 'f1', item: 'ins', name: 'Ασφαλιστήριο.pdf', pages: 3, at: '2026-12-01' }, { id: 'f2', item: 'ext', name: 'φωτό.jpg', pages: 1, at: '2026-12-02' }] },
  { id: 'jkmnpqrs45', origin: 'fromphone7', data: { name: 'Νάξος' }, files: [] },
];

test('a backup opens with everything in it', async () => {
  const steps = [], file = await pack(folder, async f => (f.id === 'f1' ? PDF : JPG), (a, b) => steps.push(`${a}/${b}`)), b = await unpack(file);
  assert.deepEqual(steps, ['1/2', '2/2']); assert.match(b.made, /^\d{4}-\d{2}-\d{2}$/);
  assert.deepEqual(b.properties.map(p => p.origin), ['abcdefgh23', 'fromphone7'], 'a property keeps the name it had on the first device');
  assert.deepEqual(b.properties[0].data, folder[0].data);
  assert.deepEqual(b.properties[0].files.map(({ item, name, mime, pages, at }) => [item, name, mime, pages, at]), [['ins', 'Ασφαλιστήριο.pdf', 'application/pdf', 3, '2026-12-01'], ['ext', 'φωτό.jpg', 'image/jpeg', 1, '2026-12-02']]);
  assert.deepEqual(await b.properties[0].files[0].read(), PDF);
});

test('a backup that someone changed brings in only what is in order', async () => {
  const make = (info, ...more) => zip([entry('fakelos.json', typeof info === 'string' ? info : JSON.stringify({ app: 'fakelos', version: 1, made: 'soon', ...info })), ...more]);
  const b = await unpack(await make({ properties: [{ id: '../x', data: { name: 'ok', beds: -4, extra: 1, 'ins.until': 'never' }, files: [{ path: 'a', item: 'ins', name: 'a.pdf' }, { path: 'a', item: 'other', name: 'a' }, { path: 'b', item: 'ins', name: 'b' }, { path: 'none', item: 'ins' }] }] }, entry('a', PDF), entry('b', '<script>')));
  assert.equal(b.made, ''); assert.deepEqual(b.properties[0].data, { name: 'ok' }); assert.equal(b.properties[0].origin, ''); assert.deepEqual(b.properties[0].files.map(f => [f.name, f.pages]), [['a.pdf', 1]]);
  const code = async p => { try { await unpack(await p); return 'opened'; } catch (e) { return e.code; } };
  assert.equal(await code(make({ version: 2, properties: [{}] })), 'newer');
  for (const bad of [make({ properties: [] }), make({}), make({ app: 'other', properties: [{}] }), make('{'), zip([entry('photo.jpg', JPG)]), new Blob(['words'])]) assert.equal(await code(bad), 'backup');
});

test('rows copied from Excel become properties', () => {
  const both = [{ name: 'Νάξος', ama: '00007654321', address: 'Χώρα Νάξου', m2: 140, beds: 3 }, { name: 'Σύρος', ama: '00009999999', address: 'Ερμούπολη', m2: 48, beds: 0 }];
  assert.deepEqual(parseList('Όνομα\tΑΜΑ\tΔιεύθυνση\tτ.μ.\tΥπνοδωμάτια\r\nΝάξος\t00007654321\tΧώρα Νάξου\t140\t3\r\nΣύρος\t00009999999\tΕρμούπολη\t48\t0\r\n'), both);
  assert.deepEqual(parseList('Νάξος\t00007654321\tΧώρα Νάξου\t139,5 τ.μ.\t3\n\nΣύρος\t00009999999\tΕρμούπολη\t48\t0'), both, 'without a first row of titles, and with units');
  assert.deepEqual(parseList('Bedrooms;Address;Title;Registration;m2\n3;"Χώρα Νάξου";Νάξος;00007654321;140\n0;Ερμούπολη;Σύρος;00009999999;48'), both, 'in any order');
  assert.deepEqual(parseList('Κουκάκι\nΠαγκράτι'), [{ name: 'Κουκάκι' }, { name: 'Παγκράτι' }]);
  assert.deepEqual(parseList('  \n '), []); assert.equal(parseList(Array(300).fill('α').join('\n')).length, 100);
  assert.deepEqual(parseList('α\tβ\tγ\t99999\t900'), [{ name: 'α', ama: 'β', address: 'γ' }], 'numbers that cannot be right are left out');
});

test('every page has one address in each edition, and the address leads back to it', () => {
  const was = { ...env };
  const way = (mode, base, lang, path) => { speak(lang); env.mode = mode; env.base = base; const u = new URL(link(path), 'https://x.gr' + base), { path: p, at } = pageOf(u); return p + (at && '#' + at); };
  for (const [mode, base] of [['server', '/'], ['files', '/'], ['files', '/fakelos/'], ['preview', '/']]) for (const path of ['/', '/app', '/app/new', '/app/abc123', '/app/abc123/send', '/example', '/privacy', '/terms', '/#faq', '/odigos', '/odigos#aid']) assert.equal(way(mode, base, 'el', path), path, `${mode} ${base} ${path}`);
  for (const [mode, base] of [['server', '/'], ['files', '/fakelos/'], ['preview', '/']]) for (const path of ['/en', '/en#rules', '/guide', '/guide#fines']) assert.equal(way(mode, base, 'en', path), path, `${mode} ${path}`);
  assert.deepEqual(['/', '/en', '/odigos', '/guide', '/app', '/privacy'].map(langOf), ['el', 'en', 'el', 'en', '', '']);
  speak('el'); env.mode = 'files'; env.base = '/fakelos/';
  assert.equal(link('/app/abc123/send'), '/fakelos/app/#abc123-send'); assert.equal(link('/'), '/fakelos/'); assert.equal(home('faq'), '/fakelos/#faq'); assert.deepEqual(pageOf(new URL('https://x.gr/fakelos/index.html')), { path: '/', at: '' });
  Object.assign(env, was);
});

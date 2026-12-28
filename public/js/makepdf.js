// Builds the one PDF in the browser: cover with contents, phone sheet, then every document and photo.
import { DOCS, GROUPS, ITEMS, KIT, RULES_CHECKED, SOURCE, inPlace, notice, review, today } from './rules.js';
import { NAME, TEXT, sayProof, showDate } from './text.js';
import { Problem, drawPage, openPdf, toJpeg } from './files.js';

const W = 595.28, H = 841.89, M = 48, FOOT = 26;

async function start(lang, title) {
  const font = async n => { const r = await fetch(new URL(`../fonts/${n}.ttf`, import.meta.url)); if (!r.ok) throw new Error('font'); return r.arrayBuffer(); };
  const [lib, kit, plain, bold] = await Promise.all([import('../vendor/pdf-lib.js'), import('../vendor/fontkit.js'), font('pdf-regular'), font('pdf-bold')]).catch(() => { throw new Problem('net'); });
  const doc = await lib.PDFDocument.create();
  doc.registerFontkit(kit.default);
  doc.setTitle(title); doc.setLanguage(lang); doc.setCreator(NAME.el); doc.setProducer(NAME.el);
  const c = (r, g, b) => lib.rgb(r / 255, g / 255, b / 255);
  return { lib, doc, f: await doc.embedFont(plain, { subset: false }), b: await doc.embedFont(bold, { subset: false }), ink: c(20, 32, 58), soft: c(84, 96, 122), line: c(205, 212, 226), sea: c(29, 79, 168), pale: c(238, 243, 253), white: c(255, 255, 255), flower: c(195, 18, 107) };
}

function wrap(font, text, size, width) {
  const out = [];
  for (const para of String(text).split('\n')) {
    let line = '';
    for (let word of para.split(/\s+/)) {
      const next = line ? line + ' ' + word : word;
      if (font.widthOfTextAtSize(next, size) <= width) { line = next; continue; }
      if (line) out.push(line);
      while (font.widthOfTextAtSize(word, size) > width) { let n = word.length - 1; while (n > 1 && font.widthOfTextAtSize(word.slice(0, n), size) > width) n--; out.push(word.slice(0, n)); word = word.slice(n); }
      line = word;
    }
    out.push(line);
  }
  return out;
}

/* ---------- the footer line that each page gets ---------- */

/** Adds a strip below the page as it is seen, so that nothing on the document itself is covered. */
function strip(k, page, left, right) {
  const turn = ((page.getRotation().angle % 360) + 360) % 360, b = page.getCropBox(), box = { ...b };
  if (turn === 0) { box.y -= FOOT; box.height += FOOT; } else if (turn === 90) box.width += FOOT; else if (turn === 180) box.height += FOOT; else { box.x -= FOOT; box.width += FOOT; }
  page.setMediaBox(box.x, box.y, box.width, box.height); page.setCropBox(box.x, box.y, box.width, box.height);
  const wide = turn % 180 ? b.height : b.width;
  // From distance along the foot and height above it, to a point on the unturned page.
  const at = (along, up) => (turn === 0 ? [b.x + along, box.y + up] : turn === 90 ? [b.x + b.width + FOOT - up, b.y + along] : turn === 180 ? [b.x + b.width - along, b.y + b.height + FOOT - up] : [box.x + up, b.y + b.height - along]);
  const angle = k.lib.degrees(turn === 270 ? -90 : turn);
  const say = (text, along) => { const [x, y] = at(along, 9); page.drawText(text, { x, y, size: 8, font: k.f, color: k.soft, rotate: angle }); };
  const [x1, y1] = at(0, FOOT), [x2, y2] = at(wide, FOOT);
  page.drawLine({ start: { x: x1, y: y1 }, end: { x: x2, y: y2 }, thickness: 0.6, color: k.line });
  const room = wide - 56 - k.f.widthOfTextAtSize(right, 8);
  say(wrap(k.f, left, 8, Math.max(40, room))[0], 16);
  say(right, wide - 16 - k.f.widthOfTextAtSize(right, 8));
}
function foot(k, page, left, right) {
  page.drawLine({ start: { x: M, y: 38 }, end: { x: W - M, y: 38 }, thickness: 0.6, color: k.line });
  page.drawText(wrap(k.f, left, 8, W - 2 * M - 90)[0], { x: M, y: 25, size: 8, font: k.f, color: k.soft });
  page.drawText(right, { x: W - M - k.f.widthOfTextAtSize(right, 8), y: 25, size: 8, font: k.f, color: k.soft });
}

/* ---------- pages of our own ---------- */

const A4 = (k, i) => (i === undefined ? k.doc.addPage([W, H]) : k.doc.insertPage(i, [W, H]));

function sheet(k, page, p, T) {
  const t = T.p, mid = (text, y, size, font, color = k.ink) => page.drawText(text, { x: (W - font.widthOfTextAtSize(text, size)) / 2, y, size, font, color });
  mid(t.sheet, H - 84, 28, k.b); mid(t.sheetEn, H - 112, 16, k.f, k.soft);
  const el = TEXT.el, rows = [...el.numbers.map(([n, name], i) => [n, name, t.numbersEn[i]]), [p.hospital || '', el.hospital, t.hospitalEn], [p.taxi || '', el.taxi, t.taxiEn]];
  const top = H - 140, step = 58;
  rows.forEach(([n, a, b], i) => {
    const y = top - i * step, first = i === 0;
    if (first) page.drawRectangle({ x: M, y: y - step + 8, width: W - 2 * M, height: step - 4, color: k.sea });
    else page.drawLine({ start: { x: M, y: y + 4 }, end: { x: W - M, y: y + 4 }, thickness: 0.6, color: k.line });
    let size = 30; while (size > 11 && k.b.widthOfTextAtSize(n, size) > 200) size--;
    if (n) page.drawText(n, { x: M + 14, y: y - 33, size, font: k.b, color: first ? k.white : k.ink });
    else page.drawLine({ start: { x: M + 14, y: y - 36 }, end: { x: M + 190, y: y - 36 }, thickness: 1, color: k.soft });
    page.drawText(wrap(k.b, a, 13, 250)[0], { x: M + 236, y: y - 21, size: 13, font: k.b, color: first ? k.white : k.ink });
    page.drawText(b, { x: M + 236, y: y - 38, size: 11, font: k.f, color: first ? k.white : k.soft });
  });
  const y = top - rows.length * step - 14;
  page.drawText(t.where, { x: M, y, size: 11, font: k.b, color: k.ink });
  const lines = p.address ? wrap(k.f, p.address, 15, W - 2 * M).slice(0, 2) : [];
  if (lines.length) lines.forEach((l, i) => page.drawText(l, { x: M, y: y - 21 - i * 19, size: 15, font: k.f, color: k.ink }));
  else page.drawLine({ start: { x: M, y: y - 28 }, end: { x: W - M, y: y - 28 }, thickness: 1, color: k.soft });
}

function kitLabel(k, page, T) {
  const t = T.p, w = W - 2 * M, h = 250, x = M, y = H - M - h, cross = 76, cx = x + 78, cy = y + h / 2;
  page.drawRectangle({ x, y, width: w, height: h, borderColor: k.ink, borderWidth: 2, color: k.white });
  const green = k.lib.rgb(0, 0.52, 0.36);
  page.drawRectangle({ x, y, width: 156, height: h, color: green });
  page.drawRectangle({ x: cx - cross / 2, y: cy - 13, width: cross, height: 26, color: k.white });
  page.drawRectangle({ x: cx - 13, y: cy - cross / 2, width: 26, height: cross, color: k.white });
  const fit = (text, width) => { let s = 44; while (k.b.widthOfTextAtSize(text, s) > width) s--; return s; };
  const s = Math.min(fit(t.label, w - 200), 44), s2 = Math.min(fit(t.labelEn, w - 200), 34);
  page.drawText(t.label, { x: x + 178, y: cy + 14, size: s, font: k.b, color: k.ink });
  page.drawText(t.labelEn, { x: x + 178, y: cy - 14 - s2 * 0.7, size: s2, font: k.b, color: k.ink });
}

/** Works out the cover first and draws it later, when the page numbers are known. */
function planCover(k, p, items, T, lang) {
  const t = T.p, pages = [[]];
  let y = H - M;
  const put = op => pages.at(-1).push(op), room = need => { if (y - need < 60) { pages.push([]); y = H - M; } };
  const text = (s, x, size, font = k.f, color = k.ink) => { const at = y; put(pg => pg.drawText(typeof s === 'function' ? s() : s, { x, y: at, size, font, color })); };
  const rule = () => { const at = y; put(pg => pg.drawLine({ start: { x: M, y: at }, end: { x: W - M, y: at }, thickness: 0.6, color: k.line })); };

  put(pg => pg.drawRectangle({ x: 0, y: H - 14, width: W, height: 14, color: k.sea }));
  y -= 32;
  for (const l of wrap(k.b, t.title, 23, W - 2 * M)) { text(l, M, 23, k.b); y -= 28; }
  y -= 2;
  for (const l of wrap(k.f, t.basis, 10, W - 2 * M)) { text(l, M, 10, k.f, k.soft); y -= 14; }
  y -= 10;

  const n = notice(p), facts = [[t.to, n?.office], [t.prop, p.name], [t.ama, p.ama], [t.address, p.address], [t.manager, p.manager], [t.phone, p.phone], [t.size, p.m2 ? T.f.m2N(p.m2) : ''], [t.beds, p.beds === null || p.beds === undefined ? '' : String(p.beds)], [t.alt, p.high ? t.altV : ''], [t.ref, n ? [n.ref, t.dated(showDate(n.on, lang, 'long'))].filter(Boolean).join(' ') : ''], [t.made, showDate(today(), lang, 'long')]].filter(f => f[1]);
  for (const [name, value] of facts) {
    const lines = wrap(k.b, value, 10.5, W - 2 * M - 190);
    room(lines.length * 14 + 8); rule(); y -= 15; text(name, M, 10.5, k.f, k.soft);
    lines.forEach((l, i) => { if (i) y -= 14; text(l, M + 190, 10.5, k.b); });
    y -= 7;
  }
  rule(); y -= 34; room(80);
  text(t.contents, M, 16, k.b); text(t.page, W - M - k.f.widthOfTextAtSize(t.page, 9), 9, k.f, k.soft); y -= 12;
  items.forEach((it, i) => {
    const name = wrap(k.b, T.items[it.key].t, 10.5, 216), proof = wrap(k.f, sayProof(it.key, it, lang), 10.5, 205), note = p['note.' + it.key] ? wrap(k.f, p['note.' + it.key], 9.5, W - 2 * M - 60) : [];
    room(Math.max(name.length, proof.length) * 14 + note.length * 12 + 12); rule(); y -= 15;
    const top = y;
    text(`${i + 1}.`, M, 10.5, k.b);
    name.forEach((l, j) => { y = top - j * 14; text(l, M + 20, 10.5, k.b); });
    proof.forEach((l, j) => { y = top - j * 14; text(l, M + 245, 10.5); });
    y = top;
    put(pg => { const s = it.first ? String(it.first) : ''; if (s) pg.drawText(s, { x: W - M - k.b.widthOfTextAtSize(s, 10.5), y: top, size: 10.5, font: k.b, color: k.ink }); });
    y = top - (Math.max(name.length, proof.length) - 1) * 14;
    for (const l of note) { y -= 13; text(l, M + 20, 9.5, k.f, k.soft); }
    y -= 7;
  });
  rule();
  return pages;
}

/* ---------- the documents ---------- */

async function addPdf(k, bytes) {
  try {
    const src = await k.lib.PDFDocument.load(bytes, { updateMetadata: false });
    const pages = await k.doc.copyPages(src, src.getPageIndices());
    return { pages: pages.map(pg => k.doc.addPage(pg)), flat: false };
  } catch {
    // Many insurers lock their PDFs against editing. Those pages go in as pictures.
    const src = await openPdf(bytes), pages = [];
    try {
      for (let i = 1; i <= src.numPages; i++) {
        const canvas = await drawPage(src, i, 1500), img = await k.doc.embedJpg(await toJpeg(canvas, 0.82)), size = (await src.getPage(i)).getViewport({ scale: 1 });
        const pg = k.doc.addPage([size.width, size.height]);
        pg.drawImage(img, { x: 0, y: 0, width: size.width, height: size.height });
        canvas.width = canvas.height = 0;
        pages.push(pg);
      }
    } finally { src.loadingTask.destroy(); }
    return { pages, flat: true };
  }
}

/** Photographed papers get a page each, photos of the property go two to a page. */
async function addPhotos(k, list, title, big) {
  const per = big ? 1 : 2, pages = [];
  for (let i = 0; i < list.length; i += per) {
    const pg = A4(k); pages.push(pg);
    pg.drawText(wrap(k.b, title, 13, W - 2 * M)[0], { x: M, y: H - M - 6, size: 13, font: k.b, color: k.ink });
    const high = (H - 2 * M - 44) / per - (big ? 0 : 14);
    for (const [j, { name, bytes }] of list.slice(i, i + per).entries()) {
      const img = await k.doc.embedJpg(bytes), top = H - M - 24 - j * (high + 28), s = Math.min((W - 2 * M) / img.width, (high - 18) / img.height), w = img.width * s, h = img.height * s;
      pg.drawImage(img, { x: M + (W - 2 * M - w) / 2, y: top - h, width: w, height: h });
      pg.drawText(wrap(k.f, name, 8.5, W - 2 * M)[0], { x: M, y: top - h - 13, size: 8.5, font: k.f, color: k.soft });
    }
  }
  return pages;
}

/**
 * The whole file.
 * @param {{data: object, files: object[]}} property
 * @param {(file: object) => Promise<Uint8Array>} read gives the content of one file
 * @returns {Promise<{bytes: Uint8Array, pages: number, flat: string[], skipped: string[]}>}
 */
export async function makeFile(property, read, { lang = 'el', onStep = () => {} } = {}) {
  const T = TEXT[lang], t = T.p, p = property.data, k = await start(lang, `${t.title}${p.name ? ': ' + p.name : ''}`);
  const items = review(p, property.files).items.filter(inPlace), flat = [], skipped = [], marks = [];
  const use = ITEMS.filter(key => items.some(i => i.key === key)).flatMap(key => property.files.filter(f => f.item === key));
  let step = 0;
  for (const it of items) {
    const mine = property.files.filter(f => f.item === it.key), pages = [], photos = [];
    for (const f of mine) {
      onStep(++step, use.length);
      try {
        const bytes = await read(f);
        if (f.mime === 'application/pdf') { const a = await addPdf(k, bytes); pages.push(...a.pages); if (a.flat) flat.push(f.name); } else photos.push({ name: f.name, bytes });
      } catch (e) { if (e?.code === 'net' || e?.code === 'auth') throw e; skipped.push(f.name); }
    }
    pages.push(...(await addPhotos(k, photos, T.items[it.key].t, DOCS.includes(it.key))));
    it.pages = pages;
    for (const pg of pages) marks.push([pg, it]);
  }
  const shown = items.some(i => i.key === 'phones'), cover = planCover(k, p, items, T, lang), front = cover.length + (shown ? 1 : 0);
  if (shown) sheet(k, A4(k, 0), p, T);
  for (let i = cover.length - 1; i >= 0; i--) A4(k, 0);
  const all = k.doc.getPages(), total = all.length, who = [T.brand, p.name, p.ama && `${T.f.ama} ${p.ama}`].filter(Boolean).join(', ');
  let at = front;
  for (const it of items) { it.first = it.pages.length ? at + 1 : it.key === 'phones' ? cover.length + 1 : 0; at += it.pages.length; }
  cover.forEach((ops, i) => { for (const op of ops) op(all[i]); });
  for (let i = 0; i < front; i++) foot(k, all[i], who, t.pageOf(i + 1, total));
  marks.forEach(([pg, it], i) => strip(k, pg, `${items.indexOf(it) + 1}. ${T.items[it.key].t}. ${who}`, t.pageOf(front + i + 1, total)));
  return { bytes: await k.doc.save(), pages: total, flat, skipped };
}

/** The phone sheet, or the label for the first-aid box, on its own page for printing. */
export async function makeSheet(p, which, lang = 'el') {
  const T = TEXT[lang], k = await start(lang, which === 'label' ? T.p.label : T.p.sheet), pg = A4(k);
  if (which === 'label') kitLabel(k, pg, T); else sheet(k, pg, p, T);
  return k.doc.save();
}

/** The empty checklist on paper: what to look for on a walk through the property. */
export async function makeList(lang = 'el') {
  const T = TEXT[lang], t = T.p, k = await start(lang, t.list), pages = [A4(k)];
  let y = H - 58;
  const pg = () => pages.at(-1), box = (x, top, size) => pg().drawRectangle({ x, y: top - size + 2, width: size, height: size, borderColor: k.ink, borderWidth: 1.2, color: k.white });
  const room = need => { if (y - need < 56) { pages.push(A4(k)); y = H - M; } };
  pg().drawRectangle({ x: 0, y: H - 14, width: W, height: 14, color: k.sea });
  pg().drawText(t.list, { x: M, y, size: 22, font: k.b, color: k.ink }); y -= 19;
  pg().drawText(t.listP, { x: M, y, size: 10.5, font: k.f, color: k.soft }); y -= 26;
  [[t.listFor, M, 300], [t.listOn, M + 320, 179]].forEach(([label, x, wide]) => { pg().drawText(label, { x, y, size: 10, font: k.f, color: k.soft }); const w = k.f.widthOfTextAtSize(label, 10) + 8; pg().drawLine({ start: { x: x + w, y: y - 2 }, end: { x: x + wide, y: y - 2 }, thickness: 0.8, color: k.soft }); });
  y -= 14;
  for (const g of GROUPS) {
    room(70); y -= 20; pg().drawText(T.groups[g.key], { x: M, y, size: 13, font: k.b, color: k.sea }); y -= 8;
    for (const key of g.items) {
      const it = T.items[key], rule = wrap(k.f, it.rule, 10, W - 2 * M - 26);
      room(42 + rule.length * 13); pg().drawLine({ start: { x: M, y }, end: { x: W - M, y }, thickness: 0.6, color: k.line }); y -= 16;
      box(M, y + 9, 13); pg().drawText(it.t, { x: M + 24, y, size: 11.5, font: k.b, color: k.ink });
      for (const l of rule) { y -= 13; pg().drawText(l, { x: M + 24, y, size: 10, font: k.f, color: k.ink }); }
      y -= 12; pg().drawText(T.l.byLine(...SOURCE[key]), { x: M + 24, y, size: 8.5, font: k.f, color: k.soft });
      if (key === 'aid') {
        y -= 5; const wide = (W - 2 * M - 24) / 2, rows = Math.ceil(KIT.length / 2), sides = [KIT.slice(0, rows), KIT.slice(rows)], from = y; let low = y;
        sides.forEach((side, i) => { y = from; for (const part of side) { const lines = wrap(k.f, T.kit[part], 9, wide - 22); y -= 12; box(M + 24 + i * wide, y + 7, 9); lines.forEach((l, j) => { if (j) y -= 11; pg().drawText(l, { x: M + 38 + i * wide, y, size: 9, font: k.f, color: k.ink }); }); } low = Math.min(low, y); });
        y = low;
      }
      y -= 10;
    }
  }
  pages.forEach((p, i) => foot(k, p, `${T.l.src[0][0]}. ${T.l.src[1][0]}. ${T.l.checked(showDate(RULES_CHECKED, lang, 'long'))}`, t.pageOf(i + 1, pages.length)));
  return k.doc.save();
}

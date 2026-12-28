// The folder of each property: what it needs, what it has, and the inspection countdown.
import { env, link } from '../env.js';
import { calendar, dates } from '../ics.js';
import { makeSheet } from '../makepdf.js';
import { pack } from '../backup.js';
import { parseList } from '../paste.js';
import { ALSO } from '../check.js';
import { COUNTED, DATED, DOCS, GROUPS, ITEMS, NO_NOTICE, about, byUrgency, doubleUntil, fresh, needs, nextNotice, notice, proof, review, today } from '../rules.js';
import { saveFile } from '../save.js';
import { addFiles, addMany, addProperty, backup, checkAgain, clearDevice, copyFile, count, dropGuess, forget, isStuck, leaveExample, moveFile, moveToAccount, openBackup, patch, readFile, removeFile, removeProperty, restoreBackup, retry, set, state, toast, vouch } from '../store.js';
import { latin, sayStatus, showDate, showSize } from '../text.js';
import { Check, Dialog, Field, Icon, Mark, html, useEffect, useMemo, useRef, useState } from '../ui.js';
import { Basis } from './basis.js';
import { Viewer } from './viewer.js';

const nameOf = p => p.data.name || env.t.f.unnamed;
const whole = v => (v === '' ? null : Math.max(0, Number.parseInt(v, 10) || 0));

/* ---------- the property's own details ---------- */

function Basics({ d, set, first }) {
  const t = env.t.f;
  return html`<div class="fields">
    <${Field} id="d-name" label=${t.name} hint=${first && t.nameHint} value=${d.name} maxlength="60" onInput=${v => set({ name: v })} wide autofocus=${first} />
    ${!first && html`<${Field} id="d-ama" label=${t.ama} value=${d.ama} maxlength="30" inputmode="numeric" onInput=${v => set({ ama: v })} wide /><${Field} id="d-address" label=${t.address} value=${d.address} maxlength="140" autocomplete="off" onInput=${v => set({ address: v })} wide />`}
    <${Field} id="d-m2" label=${t.m2} type="number" inputmode="numeric" min="1" max="5000" value=${d.m2} onInput=${v => set({ m2: Math.min(5000, whole(v) || 0) || null })} />
    <${Field} id="d-beds" label=${t.beds} type="number" inputmode="numeric" min="0" max="50" value=${d.beds} onInput=${v => set({ beds: whole(v) === null ? null : Math.min(50, whole(v)) })} />
    ${!first && html`<${Field} id="d-manager" label=${t.manager} value=${d.manager} maxlength="90" autocomplete="name" onInput=${v => set({ manager: v })} wide /><${Field} id="d-phone" label=${t.phone} value=${d.phone} maxlength="40" type="tel" autocomplete="tel" onInput=${v => set({ phone: v })} wide />`}
    <div class="wide"><${Check} id="d-high" label=${t.high} on=${d.high} onChange=${v => set({ high: v })} /></div>
  </div><p class="calc" role="status">${d.m2 ? t.calc(needs(d, 'ext'), needs(d, 'smoke')) : ''}</p>`;
}

export function NewProperty({ go }) {
  const t = env.t.f, last = state.properties.at(-1)?.data, [d, setD] = useState({ name: '', m2: null, beds: 1, high: false });
  const make = async e => {
    e.preventDefault();
    const p = await addProperty({ ...d, ...(last?.manager && { manager: last.manager }), ...(last?.phone && { phone: last.phone }) });
    if (p) { count('start'); go('/app/' + p.id); }
  };
  return html`<div class="folder"><form class="paper first" onSubmit=${make}><h1>${t.newH}</h1><p>${t.newP}</p><${Basics} d=${d} set=${c => setD(x => ({ ...x, ...c }))} first />
    <button class="go big" type="submit">${t.create}</button></form>
    <aside class="side"><section class="paper"><h2>${t.manyH}</h2><${Many} go=${go} /></section><section class="paper"><h2>${t.haveH}</h2><p>${t.haveP}</p><${OpenBackup} /></section></aside></div>`;
}

/** For managers: rows pasted from Excel become properties. */
function Many({ go }) {
  const t = env.t.f, [text, setText] = useState(''), rows = useMemo(() => parseList(text), [text]), here = r => !!r.ama && state.properties.some(p => p.data.ama === r.ama), fresh = rows.filter(r => !here(r));
  const add = async () => { if (await addMany(fresh)) { count('start'); go('/app'); } };
  return html`<p>${t.manyP}</p><textarea id="many" rows="5" aria-label=${t.manyH} value=${text} onInput=${e => setText(e.target.value)}></textarea>
    ${text.trim() && !rows.length && html`<p class="error" role="status">${t.manyNone}</p>`}
    ${rows.length > 0 && html`<ul class="rows">${rows.map(r => html`<li><b>${r.name || t.unnamed}</b><small>${[r.ama && `${t.ama} ${r.ama}`, r.address, r.m2 && t.m2N(r.m2), typeof r.beds === 'number' && t.bedsN(r.beds), here(r) && t.manyHere].filter(Boolean).join(', ')}</small></li>`)}</ul>${fresh.length > 0 && html`<button type="button" class="go" onClick=${add}>${t.manyGo(fresh.length)}</button>`}`}`;
}

/* ---------- backup ---------- */

const OpenBackup = () => html`<label class="ghost pickfile"><${Icon} n="open" />${env.t.f.open}<input type="file" aria-label=${env.t.f.open} onChange=${e => { const f = e.target.files[0]; e.target.value = ''; if (f) openBackup(f); }} /></label>`;

/** Saves a backup of every property, and says how far it is. */
function useBackup() {
  const [busy, setBusy] = useState('');
  return [busy, async () => {
    setBusy(env.t.saving.busy);
    try {
      // Its own ending, because some browsers unpack a .zip as soon as it arrives. The preview may only save endings that claude.ai knows.
      const ok = await saveFile(`hostfolder-antigrafo-${today()}.${env.mode === 'preview' ? 'zip' : 'hostfolder'}`, await pack(state.properties, readFile, (a, b) => setBusy(env.t.s.step(a, b))), 'application/octet-stream');
      if (!ok) toast(ok === null ? env.t.s.noSave : env.t.s.declined);
      else if (state.mode === 'device') { backup.done(today()); set({}); }
    } catch (e) { if (!e.code) console.error(e); toast(e.code || 'any'); }
    setBusy('');
  }];
}

/** The first line of a folder that lives only in this browser: whether there is a backup, and the button for one. */
function SafeLine() {
  const t = env.t.f, [busy, save] = useBackup(), last = backup.last(), old = backup.old();
  return html`<section class=${'paper safe-line' + (last ? '' : ' none')}><p role="status">${busy || html`<b>${last ? t.copyLast(showDate(last, env.lang)) : t.copyNone}</b> ${!last ? t.copyNoneP : old ? t.copyOld : t.copyFine}`}</p>
    <button type="button" class=${last && !old ? 'plain' : 'ghost'} disabled=${!!busy} onClick=${save}><${Icon} n="save" />${t.backup}</button></section>`;
}

/** @param only leaves out the button that opens a backup */
export function Backup({ only }) {
  const t = env.t.f, [busy, save] = useBackup(), last = state.mode === 'device' && backup.last();
  return html`${(busy || last) && html`<small role="status">${busy || `${t.copyLast(showDate(last, env.lang))} ${backup.old() ? t.copyOld : ''}`}</small>`}<div class="acts"><button type="button" class="ghost" disabled=${!!busy || !state.properties.length} onClick=${save}><${Icon} n="save" />${t.backup}</button>${!only && html`<${OpenBackup} />`}</div>`;
}

/** Shows what is in a backup before anything changes. */
export function Restore({ go }) {
  const t = env.t.f, { made, properties } = state.restore, [busy, setBusy] = useState('');
  const bring = async () => { const n = properties.length; await restoreBackup(t.restored(n), (a, b) => setBusy(t.opening(a, b))); if (state.properties.length) go('/app'); };
  return html`<${Dialog} title=${t.open} t=${env.t} onClose=${() => !busy && set({ restore: null })}><div class="ask"><p>${t.restoreP(properties.length, made && showDate(made, env.lang, 'long'))}</p>
    <ul class="rows">${properties.map(p => html`<li><b>${p.data.name || t.unnamed}</b><small>${t.filesN(p.files.length)}. ${p.old ? t.restoreOld : t.restoreNew}.</small></li>`)}</ul>
    <div class="acts"><button type="button" class="go" disabled=${!!busy} onClick=${bring}>${t.restoreGo}</button><button type="button" class="ghost" disabled=${!!busy} onClick=${() => set({ restore: null })}>${env.t.b.cancel}</button><span class="soft" role="status">${busy}</span></div></div><//>`;
}

function Details({ p, open, onToggle }) {
  const t = env.t.f, d = p.data;
  return html`<section class=${'details' + (open ? ' open' : '')} id="details"><button type="button" class="sum" aria-expanded=${open} onClick=${onToggle}>
      <span><b>${nameOf(p)}</b><small>${[d.ama ? `${t.ama} ${d.ama}` : t.noAma, d.m2 && t.m2N(d.m2), typeof d.beds === 'number' && t.bedsN(d.beds)].filter(Boolean).join(', ')}</small></span><span class="edit">${open ? env.t.b.close : env.t.b.edit}</span></button>
    ${open && html`<div class="panel"><${Basics} d=${d} set=${c => patch(p.id, c)} /><button type="button" class="plain bad" onClick=${() => removeProperty(p.id, t.deleted(nameOf(p)))}><${Icon} n="bin" />${t.del}</button></div>`}</section>`;
}

/* ---------- one requirement ---------- */

function Files({ p, item, onView }) {
  const t = env.t.f, files = p.files.filter(f => f.item === item), busy = state.busy.filter(b => b.property === p.id && b.item === item), [over, setOver] = useState(false), [pick, setPick] = useState(false), guess = state.guess[p.id + item];
  // A photo of another property's extinguisher proves nothing here. A policy or a certificate may cover both.
  const others = !DOCS.includes(item) ? [] : state.properties.filter(q => q.id !== p.id).flatMap(q => q.files.filter(f => f.item === item).map(f => [q, f]));
  const take = list => list?.length && addFiles(p.id, item, list);
  return html`<div class=${'files' + (over ? ' over' : '')} onDragOver=${e => { e.preventDefault(); setOver(true); }} onDragLeave=${() => setOver(false)} onDrop=${e => { e.preventDefault(); setOver(false); take(e.dataTransfer.files); }}>
    ${files.map(f => html`<div class="file" key=${f.id}><button type="button" class="open" onClick=${() => onView(f)}><${Icon} n=${f.mime === 'application/pdf' ? 'file' : 'photo'} /><span><b>${f.name}</b><small>${[f.mime === 'application/pdf' && t.pages(f.pages), showSize(f.size, env.lang)].filter(Boolean).join(', ')}</small></span></button>
      <button type="button" class="round" aria-label=${`${env.t.b.del}: ${f.name}`} onClick=${() => removeFile(p.id, f, t.fileDel(f.name))}><${Icon} n="bin" /></button></div>`)}
    ${busy.map(b => html`<div class=${'file ' + b.step} key=${b.key} role="status"><span class="open"><${Icon} n="file" /><span><b>${b.name}</b><small>${b.step === 'error' ? env.t.err[b.code] || env.t.err.any : b.step === 'reading' ? t.reading : state.mode === 'account' ? t.uploading : t.reading}</small></span></span>${b.step === 'error' && html`<button type="button" class="round" aria-label=${env.t.b.close} onClick=${() => forget(b.key)}><${Icon} n="close" /></button>`}</div>`)}
    <label class="pick"><${Icon} n="plus" /><span>${over ? t.drop : files.length ? t.another : t.file}</span><input type="file" multiple accept="image/jpeg,image/png,image/webp,application/pdf" aria-label=${`${t.file}: ${env.t.items[item].t}`} onChange=${e => { take(e.target.files); e.target.value = ''; }} /></label>
    ${others.length > 0 && !files.length && (pick ? html`<div class="others"><p>${t.otherP}</p><ul>${others.map(([q, f]) => html`<li><button type="button" onClick=${() => { setPick(false); copyFile(p.id, item, q, f); }}>${nameOf(q)}: ${f.name}</button></li>`)}</ul></div>` : html`<button type="button" class="plain" onClick=${() => setPick(true)}><${Icon} n="copy" />${t.other}</button>`)}
    ${guess && html`<p class="guess" role="status"><span>${t.guess(showDate(guess, env.lang, 'long'))}</span><button type="button" class="go" onClick=${() => { patch(p.id, { [item + '.until']: guess }); dropGuess(p.id + item); }}>${env.t.b.yes}</button><button type="button" class="ghost" onClick=${() => dropGuess(p.id + item)}>${env.t.b.no}</button></p>`}
  </div>`;
}

/** What the program read in the files, what it did not find, and what only the host can see. */
function Findings({ p, item, s }) {
  const t = env.t, c = t.c, files = p.files.filter(f => f.item === item), todo = files.filter(f => !fresh(p.data, f)), stuck = todo.filter(isStuck);
  if (!files.length) return null;
  if (stuck.length) return html`<div class="found" role="status"><p>${c.stuck}</p><button type="button" class="ghost" onClick=${() => checkAgain(stuck)}>${t.b.retry}</button></div>`;
  if (todo.length) return html`<div class="found busy" role="status"><p>${c.busy}</p><small>${c.busyP}</small></div>`;
  const each = COUNTED.includes(item) ? files.map(f => [f]) : [files], sets = each.map(list => ({ list, ...proof(p.data, list, item) }));
  const open = files.filter(f => !f.check.mine && (!COUNTED.includes(item) || proof(p.data, [f], item).gaps.length)), lacks = sets.some(x => x.gaps.length) || files.some(f => !about(f)), mine = lacks && files.some(f => f.check.mine);
  const hint = k => (k === 'place' && !p.data.address && !p.data.ama ? c.noPlace : (k === 'hospital' || k === 'taxi') && !p.data[k] ? c.noNumber : k === 'until' && !p.data[item + '.until'] ? c.noDate : '');
  return html`<div class="found"><h4>${c.h}</h4>
    ${files.filter(f => !about(f)).map(f => html`<div class="stray"><p><b>${f.name}</b>: ${f.check.read === 'none' ? c.none : f.check.other ? c.other(t.items[f.check.other].t) : DOCS.includes(item) ? c.stray(t.items[item].t) : c.dumb}</p>${f.check.other && html`<button type="button" class="ghost" onClick=${() => moveFile(p.id, f, f.check.other)}>${c.move(t.items[f.check.other].t)}</button>`}</div>`)}
    ${sets.filter(x => x.list.some(about)).map(x => html`${COUNTED.includes(item) && files.length > 1 && html`<p class="of">${x.list[0].name}</p>`}<ul>${x.must.map(k => html`<li class=${x.has.has(k) ? 'yes' : 'no'}><${Icon} n=${x.has.has(k) ? 'tick' : 'close'} /><span>${c.k[k]}<span class="unseen">: ${x.has.has(k) ? c.yes : c.no}</span>${x.against.includes(k) && html` <small>${c.against}</small>`}${!x.has.has(k) && hint(k) && html` <small>${hint(k)}</small>`}</span></li>`)}</ul>`)}
    ${(ALSO[item] || []).filter(k => k !== 'altitude' && files.some(about) && !files.some(f => f.check.has.includes(k))).map(k => html`<p class="soft">${c.also[k]}</p>`)}
    ${COUNTED.includes(item) && new Set(files.map(f => f.check.id)).size < files.length && html`<p class="soft">${c.twice}</p>`}
    <p class="soft">${c.eye[item]}</p>
    ${mine ? html`<p class="vouch"><${Mark} state="mine" />${c.mine} <button type="button" class="plain" onClick=${() => vouch(p.id, files, false)}>${t.b.undo}</button></p>`
    : lacks && open.length > 0 && !['expired', 'short'].includes(s.code) && html`<p>${c.askP}</p><button type="button" class="ghost" onClick=${() => vouch(p.id, open, true)}><${Icon} n="person" />${c.ask}</button>`}</div>`;
}

/** Prints by making a one-page PDF, which works on phones too. */
function Print({ which, p, children }) {
  const [busy, setBusy] = useState(false);
  const make = async () => {
    setBusy(true);
    try {
      const ok = await saveFile(which === 'label' ? 'epigrafi-farmakeiou.pdf' : `tilefona-anagkis-${latin(p.data.name || '')}.pdf`, await makeSheet(p.data, which, env.lang), 'application/pdf');
      if (!ok) toast(ok === null ? env.t.s.noSave : env.t.s.declined);
    } catch (e) { console.error(e); toast('any'); }
    setBusy(false);
  };
  return html`<button type="button" class="ghost" disabled=${busy} onClick=${make}><${Icon} n="print" />${children}</button>`;
}

function Room() {
  const t = env.t.f, [v, setV] = useState(''), n = Number.parseFloat(String(v).replace(',', '.')), say = x => (Math.ceil(x * 100) / 100).toLocaleString(env.lang === 'el' ? 'el-GR' : 'en-GB', { maximumFractionDigits: 2 });
  return html`<div class="room"><${Field} id="room" label=${t.room} value=${v} inputmode="decimal" onInput=${setV} /><p role="status">${n > 0 && n < 500 ? t.roomOut(say(n * 0.1), say(n * 0.05)) : ''}</p></div>`;
}

function Item({ p, s, open, onToggle, next, onNext, onView }) {
  const t = env.t, k = s.key, it = t.items[k], d = p.data, [noted, setNoted] = useState(false), hasFile = p.files.some(f => f.item === k), put = c => patch(p.id, c);
  return html`<section class=${`item ${s.state}${open ? ' open' : ''}`} id=${'r-' + k}>
    <h3><button type="button" aria-expanded=${open} aria-controls=${'p-' + k} onClick=${onToggle}><${Mark} state=${s.state} /><span class="name">${it.t}</span><span class="say">${sayStatus(s, env.lang)}</span><${Icon} n="down" /></button></h3>
    ${open && html`<div class="panel" id=${'p-' + k}>
      <${Basis} k=${k} />
      ${COUNTED.includes(k) && html`<p>${t.c.each(needs(d, k))}</p>`}
      ${k === 'aid' && html`<div class="acts"><${Print} which="label" p=${p}>${t.f.kitLabel}<//></div>`}
      ${k === 'phones' && html`<div class="fields"><${Field} id="v-hospital" label=${t.hospital} type="tel" value=${d.hospital} maxlength="60" onInput=${v => put({ hospital: v })} /><${Field} id="v-taxi" label=${t.taxi} type="tel" value=${d.taxi} maxlength="60" onInput=${v => put({ taxi: v })} /></div><div class="acts"><${Print} which="sheet" p=${p}>${t.f.sheet}<//></div>`}
      ${k === 'light' && html`<${Room} />`}
      ${!hasFile && html`<p class="soft">${k === 'ac' && d.high ? t.c.show.high : t.c.show[k]}</p>`}
      <${Files} p=${p} item=${k} onView=${onView} />
      ${DATED.includes(k) && html`<${Field} id=${'v-' + k} label=${t.f.until} type="date" value=${d[k + '.until']} onInput=${v => { put({ [k + '.until']: v }); dropGuess(p.id + k); }} />`}
      <${Findings} p=${p} item=${k} s=${s} />
      ${noted || d['note.' + k] ? html`<div class="field"><label for=${'n-' + k}>${t.f.note}</label><textarea id=${'n-' + k} rows="2" maxlength="300" value=${d['note.' + k] || ''} onInput=${e => put({ ['note.' + k]: e.target.value })}></textarea><small>${t.f.noteHint}</small></div>` : html`<button type="button" class="plain" onClick=${() => setNoted(true)}>${t.f.addNote}</button>`}
      ${s.state !== 'bad' && s.state !== 'look' && (next ? html`<button type="button" class="go next" onClick=${onNext}>${t.f.next(t.items[next].t)}</button>` : html`<a class="go next" href=${link(`/app/${p.id}/send`)}>${t.f.send}</a>`)}
    </div>`}</section>`;
}

/* ---------- the side of the folder ---------- */

function Score({ p, r, sent }) {
  const t = env.t.f, done = !r.bad.length, sure = done && !r.mine.length;
  return html`<section class=${'paper score' + (sure ? ' done' : '')}>
    <p class="tally"><strong>${r.ready}</strong> ${t.of(r.total)}</p>
    <div class="meter" aria-hidden="true">${r.items.map(i => html`<i class=${i.state}></i>`)}</div>
    ${sure && html`<span class="stamp" aria-hidden="true">${t.stamp}</span>`}
    <p>${sure ? t.all12 : done ? t.allMine : t.left(r.bad.length)} ${r.mine.length > 0 && html`${t.mineN(r.mine.length)} `}${r.soon.length ? t.soonN(r.soon.length) : r.next ? t.nextOut(env.t.items[r.next.key].t, showDate(r.next.date, env.lang)) : ''}</p>
    <a class=${sent ? 'ghost big' : 'go big'} href=${link(`/app/${p.id}/send`)}><${Icon} n="send" />${t.send}</a></section>`;
}

const Visit = () => html`<details class="more"><summary>${env.t.f.visit}</summary><ul class="tips">${env.t.f.visitList.map(x => html`<li>${x}</li>`)}</ul></details>`;

function Past({ log }) {
  const t = env.t.f, d = s => showDate(s, env.lang);
  return log?.length > 0 && html`<details class="more"><summary>${t.past}</summary><ul class="rows">${log.map(e => html`<li><b>${t.pastOn(d(e.on))}</b><small>${[e.ref, e.sent ? t.pastSent(d(e.sent)) : t.pastNot, e.result === 'ok' && t.pastOk, e.result === 'fine' && t.pastFine(e.resultOn ? d(e.resultOn) : '')].filter(Boolean).join(', ')}</small></li>`)}</ul></details>`;
}

function Notice({ p, r, onOpen }) {
  const t = env.t.f, n = notice(p.data), put = c => patch(p.id, c), twice = doubleUntil(p.data), warn = twice && html`<p class="gaps">${t.double(showDate(twice, env.lang, 'long'))}</p>`;
  if (!n) return html`<section class="paper notice"><h2>${t.noticeH}</h2><p>${t.noticeP}</p>${warn}<button type="button" class="ghost" onClick=${() => { put({ ...NO_NOTICE, 'notice.on': today() }); count('notice'); }}><${Icon} n="mail" />${t.noticeGo}</button><${Visit} /><${Past} log=${p.data.log} /></section>`;
  if (n.sent) return html`<section class="paper notice"><h2>${t.sentOn(showDate(n.sent, env.lang, 'long'))}</h2>
    ${!n.result ? html`<p>${t.askH}</p><div class="acts"><button type="button" class="ghost" onClick=${() => put({ 'notice.result': 'ok', 'notice.resultOn': today() })}>${t.askOk}</button><button type="button" class="ghost" onClick=${() => put({ 'notice.result': 'fine', 'notice.resultOn': today() })}>${t.askFine}</button></div>`
    : n.result === 'ok' ? html`<p>${t.okSaid}</p>` : html`<div class="fields"><${Field} id="n-fine" label=${t.fineOn} type="date" max=${today()} value=${n.resultOn} onInput=${v => put({ 'notice.resultOn': v })} wide /></div>`}${warn}
    <${Visit} /><${Past} log=${p.data.log} />
    <div class="acts"><button type="button" class="plain" onClick=${() => put(n.result ? { 'notice.result': '', 'notice.resultOn': '' } : { 'notice.sent': '' })}>${env.t.b.undo}</button><button type="button" class="plain" onClick=${() => put({ ...nextNotice(p.data), 'notice.on': today() })}>${t.noticeNew}</button></div></section>`;
  const gone = Math.max(0, Math.min(10, 10 - n.left));
  return html`<section class="paper notice on"><p class="left"><strong>${n.left < 0 ? t.overH : t.leftDays(n.left)}</strong><span>${n.left < 0 ? t.over(showDate(n.due, env.lang)) : t.leftTo(n.left, showDate(n.due, env.lang))}</span></p>
    <div class="strip" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => html`<i class=${i < gone ? 'gone' : ''}></i>`)}</div>
    ${r.bad.length > 0 && html`<h2>${t.first}</h2><ul class="todo">${r.bad.map(i => html`<li><button type="button" onClick=${() => onOpen(i.key)}>${env.t.items[i.key].t}</button></li>`)}</ul>`}
    <div class="fields"><${Field} id="n-on" label=${t.on} type="date" value=${n.on} max=${today()} onInput=${v => v && put({ 'notice.on': v })} wide /></div>${!n.own && html`<small>${t.min}</small>`}
    <details class="more"><summary>${t.more}</summary><div class="fields"><${Field} id="n-due" label=${t.due} type="date" value=${p.data['notice.due']} onInput=${v => put({ 'notice.due': v })} wide /><${Field} id="n-ref" label=${t.ref} value=${n.ref} maxlength="60" onInput=${v => put({ 'notice.ref': v })} wide /><${Field} id="n-office" label=${t.office} value=${n.office} maxlength="120" onInput=${v => put({ 'notice.office': v })} wide /></div>
      <button type="button" class="plain bad" onClick=${() => put(NO_NOTICE)}>${t.noticeOff}</button></details><${Visit} /><${Past} log=${p.data.log} />${warn}</section>`;
}

function Remind({ p }) {
  const t = env.t.f, any = dates([p], env.lang).length > 0, mail = state.mode === 'account' && state.config.mail && state.user?.remind;
  const save = async () => { const ok = await saveFile(`lixeis-${latin(p.data.name || '')}.ics`, new TextEncoder().encode(calendar([p], env.lang)), 'text/calendar'); if (!ok) toast(ok === null ? env.t.s.noSave : env.t.s.declined); };
  return html`<section class="paper"><h2>${t.remindH}</h2><p>${!any ? t.noDates : mail ? t.remindMail : t.remindCal}</p>${any && html`<button type="button" class="ghost" onClick=${save}><${Icon} n="date" />${t.cal}</button>`}</section>`;
}

/** Without accounts the folder lives in this browser, so its card says how long that lasts and what to do about it. */
function KeepHere() {
  // Safari, and every browser on an iPhone, erases what a page has kept after seven days of use without a visit.
  // A page opened from its own icon is left alone, but it starts empty.
  const t = env.t.f, apple = /^Apple/.test(navigator.vendor), icon = navigator.standalone || matchMedia('(display-mode: standalone)').matches, offer = state.install;
  return html`<section class="paper keep"><h2>${t.copyH}</h2><p>${icon ? t.copyIcon : apple ? t.copyApple : t.copyP}</p><${Backup} />
    ${env.mode === 'files' && apple && !icon && navigator.maxTouchPoints > 1 && html`<details class="more"><summary>${t.homeH}</summary><ol class="tips">${t.home.map(x => html`<li>${x}</li>`)}</ol></details>`}
    ${offer && html`<button type="button" class="plain" onClick=${async () => { set({ install: null }); await offer.prompt(); }}><${Icon} n="save" />${t.install}</button><small>${t.installP}</small>`}</section>`;
}

const Keep = () => state.mode === 'device' && (state.config.accounts ? html`<section class="paper keep"><h2>${env.t.f.keepH}</h2><p>${env.t.f.keepP}</p><a class="go" href="/signup">${env.t.f.keep}</a></section>` : html`<${KeepHere} />`);

/* ---------- the pages ---------- */

export const Saving = () => state.saving && state.mode === 'account' && html`<p class=${'saving ' + state.saving} role="status">${env.t.saving[state.saving]}${state.saving === 'failed' && html` <button type="button" class="plain" onClick=${retry}>${env.t.b.retry}</button>`}</p>`;

export function Bars({ go }) {
  const t = env.t.f;
  if (state.mode === 'example') return html`<div class="bar"><p>${t.exampleBar}</p><button type="button" class="go" onClick=${async () => { await leaveExample(); go(state.properties.length ? '/app' : '/app/new'); }}>${t.exampleGo}</button></div>`;
  if (env.mode === 'preview') return html`<div class="bar"><p>${t.previewBar}</p></div>`;
  if (state.moving) return html`<div class="bar" role="status"><p>${t.moving}</p></div>`;
  if (state.mode === 'account' && state.onDevice > 0) return html`<div class="bar"><p>${t.moveH(state.onDevice)}</p><button type="button" class="go" onClick=${() => moveToAccount().catch(e => toast(e.code || 'any'))}>${t.move}</button><button type="button" class="ghost" onClick=${clearDevice}>${t.moveNo}</button></div>`;
  return null;
}

export function Tabs({ at }) {
  const t = env.t.f, ref = useRef();
  useEffect(() => { ref.current?.querySelector('[aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' }); }, [at]);
  const tab = (id, label, icon) => html`<a key=${id} href=${link(id ? '/app/' + id : '/app')} aria-current=${at === id ? 'page' : undefined}>${icon && html`<${Icon} n=${icon} />`}<span>${label}</span></a>`;
  return html`<nav class="tabs" ref=${ref} aria-label=${t.all}>${state.properties.length > 1 && tab('', t.all)}${state.properties.map(p => tab(p.id, nameOf(p)))}${tab('new', t.add, 'plus')}</nav>`;
}

export function AllProperties() {
  const t = env.t.f, T = env.t, [find, setFind] = useState(''), plain = s => latin(s || ''), wanted = find.trim() && plain(find);
  const list = state.properties.filter(p => !wanted || [p.data.name, p.data.address, p.data.ama].some(x => x && plain(x).includes(wanted))).map(p => ({ p, review: review(p.data, p.files), notice: notice(p.data) })).sort(byUrgency);
  const step = x => (x.review.bad.length ? t.tMissing(`${T.items[x.review.bad[0].key].t}: ${sayStatus(x.review.bad[0], env.lang)}`, x.review.bad.length - 1) : x.review.mine.length ? t.mineN(x.review.mine.length) : x.review.next ? t.tFine(showDate(x.review.next.date, env.lang)) : t.tNone);
  return html`<div class="folder one"><section class="paper all"><h1>${t.all}</h1>${state.properties.length > 8 && html`<${Field} id="find" type="search" label=${t.find} value=${find} onInput=${setFind} />`}${!list.length && html`<p>${t.findNone}</p>`}<ul>${list.map(x => html`<li key=${x.p.id}><a href=${link('/app/' + x.p.id)}>
      <span class="who"><b>${nameOf(x.p)}</b>${x.notice && !x.notice.sent && html`<em>${x.notice.left < 0 ? t.tNoticeOver : t.tNoticeLeft(x.notice.left)}</em>`}</span>
      <span class="num"><strong>${x.review.ready}</strong> ${t.of(x.review.total)}<span class="meter" aria-hidden="true">${x.review.items.map(i => html`<i class=${i.state}></i>`)}</span></span>
      <span class="then">${step(x)}</span></a></li>`)}</ul></section>${state.mode !== 'example' && html`<section class="paper"><h2>${t.allCopy}</h2><p>${t.allCopyP}</p><${Backup} /></section>`}</div>`;
}

export function Folder({ p }) {
  const r = review(p.data, p.files), n = notice(p.data), live = n && !n.sent, [wish] = useState(state.wish), [open, setOpen] = useState(() => new Set(ITEMS.includes(wish) ? [wish] : r.bad.length ? [r.bad[0].key] : [])), [info, setInfo] = useState(wish === 'details'), [view, setView] = useState(null);
  const toggle = k => setOpen(o => { const s = new Set(o); if (!s.delete(k)) s.add(k); return s; });
  const show = k => { setOpen(new Set([k])); requestAnimationFrame(() => { const e = document.getElementById('r-' + k); e?.scrollIntoView({ block: 'start', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' }); e?.querySelector('button')?.focus({ preventScroll: true }); }); };
  useEffect(() => { state.wish = ''; if (ITEMS.includes(wish)) show(wish); }, []);
  const after = k => { const i = r.items.findIndex(x => x.key === k), rest = [...r.items.slice(i + 1), ...r.items.slice(0, i)]; return rest.find(x => r.bad.includes(x))?.key; };
  return html`<div class="folder">${state.mode === 'device' && !state.config.accounts && (p.files.length > 0 || backup.last()) && html`<${SafeLine} />`}<div class="paper list"><h1 class="unseen">${nameOf(p)}</h1><${Details} p=${p} open=${info} onToggle=${() => setInfo(!info)} />
      ${GROUPS.map(g => html`<h2 class="group">${env.t.groups[g.key]}</h2>${g.items.map(k => html`<${Item} key=${p.id + k} p=${p} s=${r.items.find(i => i.key === k)} open=${open.has(k)} onToggle=${() => toggle(k)} next=${after(k)} onNext=${() => show(after(k))} onView=${setView} />`)}`)}</div>
    <aside class="side">${live && html`<${Notice} p=${p} r=${r} onOpen=${show} />`}<${Score} p=${p} r=${r} sent=${!!n?.sent} />${!live && html`<${Notice} p=${p} r=${r} onOpen=${show} />`}<${Remind} p=${p} /><${Keep} /></aside>
    ${view && html`<${Viewer} file=${view} property=${p.id} onClose=${() => setView(null)} />`}</div>`;
}

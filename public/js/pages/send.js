// Check the file, save it and answer the inspection email.
import { env, link } from '../env.js';
import { reply } from '../letter.js';
import { makeFile } from '../makepdf.js';
import { ITEMS, inPlace, notice, review, today } from '../rules.js';
import { saveFile } from '../save.js';
import { backup, count, patch, readFile, state, toast } from '../store.js';
import { TEXT, latin, sayProof, showDate, showSize } from '../text.js';
import { Copy, Icon, html, useEffect, useMemo, useRef, useState } from '../ui.js';
import { zip } from '../zip.js';
import { Backup } from './folder.js';
import { Viewer } from './viewer.js';

const fileName = (p, end) => ['fakelos-elegchou', latin(p.name || ''), today()].filter(x => x && x !== 'arxeio').join('-') + end;

/** What the inspector will read, drawn as a page. The PDF has the same words. */
function Paper({ p, items, lang, onView }) {
  const T = TEXT[lang], t = T.p, d = p.data, n = notice(d);
  const facts = [[t.to, n?.office], [t.prop, d.name], [t.ama, d.ama], [t.address, d.address], [t.manager, d.manager], [t.phone, d.phone], [t.size, d.m2 && T.f.m2N(d.m2)], [t.beds, typeof d.beds === 'number' && String(d.beds)], [t.ref, n && [n.ref, t.dated(showDate(n.on, lang, 'long'))].filter(Boolean).join(' ')], [t.made, showDate(today(), lang, 'long')]].filter(f => f[1]);
  return html`<div class="a4" lang=${lang}><h2>${t.title}</h2><p class="basis">${t.basis}</p>
    <dl>${facts.map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>
    <h3>${t.contents}</h3>
    ${items.length ? html`<ol>${items.map(i => { const mine = p.files.filter(f => f.item === i.key); return html`<li><b>${T.items[i.key].t}</b><span>${sayProof(i.key, i, lang)}</span>${d['note.' + i.key] && html`<small>${d['note.' + i.key]}</small>`}${mine.length > 0 && html`<span class="mine">${mine.map(f => html`<button type="button" onClick=${() => onView(f)}><${Icon} n=${f.mime === 'application/pdf' ? 'file' : 'photo'} />${f.name}</button>`)}</span>`}</li>`; })}</ol>` : html`<p>${env.t.s.empty}</p>`}
    ${items.some(i => i.key === 'phones') && html`<h3>${t.sheet}</h3><ul class="nums">${T.numbers.map(([a, b]) => html`<li><b>${a}</b>${b}</li>`)}${d.hospital && html`<li><b>${d.hospital}</b>${T.hospital}</li>`}${d.taxi && html`<li><b>${d.taxi}</b>${T.taxi}</li>`}</ul>`}</div>`;
}

export function Send({ p }) {
  const t = env.t.s, d = p.data, r = review(d, p.files), items = r.items.filter(inPlace), n = notice(d);
  const [lang, setLang] = useState('el'), [say, setSay] = useState([]), [busy, setBusy] = useState(false), [view, setView] = useState(null), [ready, setReady] = useState(null), [copy, setCopy] = useState(false), body = useRef();
  const mail = useMemo(() => reply(d, p.files, 'el'), [d, p.files]), [text, setText] = useState(mail.body), was = useRef(mail.body);
  // A reply the person has not touched follows the changes in the folder.
  useEffect(() => { if (text === was.current) setText(mail.body); was.current = mail.body; }, [mail.body]);

  const keep = async (name, bytes, type) => { const ok = await saveFile(name, bytes, type); return ok ? null : ok === null ? t.noSave : t.declined; };
  const work = async fn => { setBusy(true); setSay([t.making]); try { setSay(await fn()); } catch (e) { if (!e.code) console.error(e); setSay([env.t.err[e.code] || env.t.err.any]); } setBusy(false); };
  const pdf = () => work(async () => {
    const out = await makeFile(p, readFile, { lang, onStep: (a, b) => setSay([t.step(a, b)]) }), no = await keep(fileName(d, '.pdf'), out.bytes, 'application/pdf');
    if (!no) count('pdf');
    // The PDF alone does not bring the folder back. Without an account only a backup does.
    if (!no && state.mode === 'device' && !state.config.accounts && backup.old()) setCopy(true);
    // Phones can hand the finished file straight to the mail app. It takes a press of its own.
    const file = new File([out.bytes], fileName(d, '.pdf'), { type: 'application/pdf' });
    if (env.mode !== 'preview' && navigator.canShare?.({ files: [file] })) setReady(file);
    return [no || t.made(out.pages, showSize(out.bytes.length, env.lang)), out.bytes.length > 20 * 1048576 && t.big, ...out.flat.map(t.flat), ...out.skipped.map(t.skip)].filter(Boolean);
  });
  const originals = () => work(async () => {
    const used = new Set(), entries = [];
    for (const f of [...p.files].sort((a, b) => ITEMS.indexOf(a.item) - ITEMS.indexOf(b.item))) {
      const base = `${String(ITEMS.indexOf(f.item) + 1).padStart(2, '0')}-${latin(f.name).replace(/\.(pdf|jpg)$/, '')}`, end = f.mime === 'application/pdf' ? '.pdf' : '.jpg';
      let name = base + end; for (let i = 2; used.has(name); i++) name = `${base}-${i}${end}`;
      used.add(name); entries.push({ name, read: () => readFile(f) });
    }
    const file = await zip(entries), no = await keep(fileName(d, '.zip'), file, 'application/zip');
    if (!no) count('zip');
    return [no || t.zipped(entries.length, showSize(file.size, env.lang))];
  });
  const lacks = [['ama', env.t.f.ama], ['address', env.t.f.address], ['manager', env.t.f.manager]].filter(([k]) => !d[k]).map(x => x[1]);

  return html`<div class="folder send"><header class="paper head"><a class="plain" href=${link('/app/' + p.id)}><${Icon} n="back" />${t.back}</a><h1>${t.h}</h1></header><div class="paper list"><${Paper} p=${p} items=${items} lang=${lang} onView=${setView} /></div>
    <aside class="side">
      <section class="paper"><p class=${r.bad.length ? 'gaps' : ''}>${r.bad.length ? t.gaps(r.bad.length) : t.none}</p>${r.mine.length > 0 && html`<p>${t.mine(r.mine.map(i => env.t.items[i.key].t).join(', '))}</p>`}
        ${r.bad.length > 0 && html`<ul class="todo">${r.bad.map(i => html`<li><a href=${link('/app/' + p.id)} data-open=${i.key}>${env.t.items[i.key].t}</a></li>`)}</ul>`}
        ${lacks.length > 0 && html`<p class="soft">${t.lacks(lacks.join(', '))} <a href=${link('/app/' + p.id)} data-open="details">${env.t.b.edit}</a></p>`}
        <button type="button" class="go big" disabled=${busy || !items.length} onClick=${pdf}><${Icon} n="save" />${t.pdf}</button>
        <div class="says" role="status">${say.map(s => html`<p>${s}</p>`)}</div>
        ${ready && !busy && html`<button type="button" class="ghost" onClick=${() => navigator.share({ files: [ready], title: mail.subject, text }).catch(() => {})}><${Icon} n="send" />${t.share}</button><small>${t.shareP}</small>`}
        ${copy && html`<p>${t.copy}</p><${Backup} only />`}
        ${env.lang === 'en' && html`<div class="field"><label for="s-lang">${t.lang}</label><select id="s-lang" value=${lang} onChange=${e => setLang(e.target.value)}>${['el', 'en'].map(l => html`<option value=${l}>${t.langs[l]}</option>`)}</select></div>`}
        ${p.files.length > 0 && html`<button type="button" class="ghost" disabled=${busy} onClick=${originals}><${Icon} n="save" />${t.zip}</button><small>${t.zipP}</small>`}</section>
      <section class="paper letter"><h2>${t.mailH}</h2><p>${t.mailP}</p><textarea id="s-mail" lang="el" ref=${body} rows="14" aria-label=${t.mailH} value=${text} onInput=${e => setText(e.target.value)}></textarea>
        <div class="acts"><${Copy} text=${() => text} t=${env.t} cls="go" onDone=${() => count('letter')} /><a class="ghost" href=${`mailto:?subject=${encodeURIComponent(mail.subject)}&body=${encodeURIComponent(text)}`}><${Icon} n="mail" />${t.mailTo}</a></div>
        ${env.lang === 'en' && html`<details class="more"><summary>${t.mailEn}</summary><p class="pre">${reply(d, p.files, 'en').body}</p></details>`}</section>
      ${n && html`<section class="paper">${n.sent ? html`<p>${t.sentOk(showDate(n.sent, env.lang, 'long'))}</p>` : html`<button type="button" class="ghost" onClick=${() => { patch(p.id, { 'notice.sent': today() }); toast(t.sentOk(showDate(today(), env.lang, 'long'))); }}><${Icon} n="tick" />${t.sent}</button>`}</section>`}
    </aside>${view && html`<${Viewer} file=${view} property=${p.id} onClose=${() => setView(null)} />`}</div>`;
}

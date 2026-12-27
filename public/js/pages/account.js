// Log in, sign up, passwords, the account page and the admin page.
import { env } from '../env.js';
import { showDate, showSize } from '../text.js';
import { call, count, moveToAccount, set, start, state, toast } from '../store.js';
import { Check, Copy, html, useEffect, useState } from '../ui.js';
import { Backup } from './folder.js';

const say = e => env.t.err[e?.code] || env.t.err.any;

function Password({ id, label, value, onInput, fresh, hint }) {
  const t = env.t.a, [seen, setSeen] = useState(false);
  return html`<div class="field wide"><label for=${id}>${label}</label><div class="with"><input id=${id} type=${seen ? 'text' : 'password'} autocomplete=${fresh ? 'new-password' : 'current-password'} value=${value} onInput=${e => onInput(e.target.value)} required minlength=${fresh ? 10 : undefined} aria-describedby=${hint ? id + '-h' : undefined} /><button type="button" class="plain" aria-pressed=${seen} onClick=${() => setSeen(!seen)}>${seen ? t.hide : t.show}</button></div>${hint && html`<small id=${id + '-h'}>${hint}</small>`}</div>`;
}
const Email = ({ value, onInput }) => html`<div class="field wide"><label for="a-email">${env.t.a.email}</label><input id="a-email" type="email" autocomplete="email" inputmode="email" value=${value} onInput=${e => onInput(e.target.value)} required /></div>`;

/** A form that sends once, shows what went wrong and keeps what was typed. */
function useForm(first, send) {
  const [d, setD] = useState(first), [busy, setBusy] = useState(false), [error, setError] = useState('');
  const submit = async e => { e.preventDefault(); if (busy) return; setBusy(true); setError(''); try { await send(d); } catch (x) { if (!x.code) console.error(x); setError(say(x)); } setBusy(false); };
  return { d, put: c => setD(o => ({ ...o, ...c })), busy, submit, error: error && html`<p class="error" role="alert">${error}</p>` };
}
const Page = ({ title, children }) => html`<main id="main" class="page desk"><div class="wrap slim"><section class="paper"><h1>${title}</h1>${children}</section></div></main>`;

export function SignUp({ go }) {
  const t = env.t.a, f = useForm({ email: '', password: '' }, async d => {
    const data = await call('POST', '/api/signup', { ...d, lang: env.lang });
    await start(data); go('/app');
    await moveToAccount().catch(e => toast(e.code || 'any'));
  });
  return html`<${Page} title=${t.up}><p>${t.upP}${state.onDevice > 0 ? ' ' + (state.onDevice === 1 ? t.carry1 : t.carry(state.onDevice)) : ''}</p>
    <form onSubmit=${f.submit}><${Email} value=${f.d.email} onInput=${email => f.put({ email })} /><${Password} id="a-pass" label=${t.pass} hint=${t.passHint} fresh value=${f.d.password} onInput=${password => f.put({ password })} />${f.error}
    <button class="go big" disabled=${f.busy}>${t.upGo}</button></form>
    <p class="soft">${t.agree[0]}<a href="/terms">${t.agree[1]}</a>${t.agree[2]}<a href="/privacy">${t.agree[3]}</a>${t.agree[4]}</p><p>${t.have} <a href="/login">${t.in}</a></p><//>`;
}

export function LogIn({ go }) {
  const t = env.t.a, f = useForm({ email: '', password: '' }, async d => { await start(await call('POST', '/api/login', d)); go('/app'); });
  return html`<${Page} title=${t.in}><form onSubmit=${f.submit}><${Email} value=${f.d.email} onInput=${email => f.put({ email })} /><${Password} id="a-pass" label=${t.pass} value=${f.d.password} onInput=${password => f.put({ password })} />${f.error}
    <button class="go big" disabled=${f.busy}>${t.inGo}</button></form><p><a href="/forgot">${t.forgot}</a></p><p>${t.no} <a href="/signup">${t.upGo}</a></p><//>`;
}

export function Forgot() {
  const t = env.t.a, [done, setDone] = useState(false), f = useForm({ email: '' }, async d => { await call('POST', '/api/forgot', d); setDone(true); });
  return html`<${Page} title=${t.forgotH}>${!state.config.mail ? html`<p>${t.forgotOff(state.config.contact)}</p>` : done ? html`<p role="status">${t.forgotOk}</p>` : html`<p>${t.forgotP}</p><form onSubmit=${f.submit}><${Email} value=${f.d.email} onInput=${email => f.put({ email })} />${f.error}<button class="go big" disabled=${f.busy}>${t.forgotGo}</button></form>`}<p><a href="/login">${t.in}</a></p><//>`;
}

const secret = () => new URLSearchParams(location.search).get('t') || '';
export function Reset({ go }) {
  const t = env.t.a, [token] = useState(secret), f = useForm({ password: '' }, async d => { await start(await call('POST', '/api/reset', { ...d, token })); go('/app', true); });
  return html`<${Page} title=${t.resetH}><form onSubmit=${f.submit}><${Password} id="a-pass" label=${t.pass} hint=${t.passHint} fresh value=${f.d.password} onInput=${password => f.put({ password })} />${f.error}<button class="go big" disabled=${f.busy}>${t.resetGo}</button></form><//>`;
}
export function Verify() {
  const [said, setSaid] = useState(env.t.loading), [token] = useState(secret);
  useEffect(() => { call('POST', '/api/verify', { token }).then(() => { setSaid(env.t.a.verifyOk); if (state.user) set({ user: { ...state.user, verified: true } }); }, e => setSaid(say(e))); }, []);
  return html`<${Page} title=${env.t.a.email}><p role="status">${said}</p><p><a class="go" href="/app">${env.t.nav.file}</a></p><//>`;
}

export function Account({ go }) {
  const t = env.t.u, u = state.user, [again, setAgain] = useState(''), [sure, setSure] = useState(false);
  const pw = useForm({ now: '', next: '' }, async d => { await call('POST', '/api/me/password', d); pw.put({ now: '', next: '' }); toast(t.passOk); });
  const del = useForm({ password: '' }, async d => { await call('POST', '/api/me/delete', d); await start(null); go('/'); toast(t.delOk); });
  if (!u) return html`<${LogIn} go=${go} />`;
  const remind = async v => { set({ user: { ...u, remind: v } }); try { await call('PATCH', '/api/me', { remind: v }); } catch (e) { set({ user: { ...u, remind: !v } }); toast(e.code || 'any'); } };
  return html`<${Page} title=${t.h}><p><b>${u.email}</b> <button type="button" class="plain" onClick=${async () => { try { await call('POST', '/api/logout'); } catch (e) { return toast(e.code || 'any'); } await start(null); go('/'); }}>${t.out}</button></p>
    <h2>${t.mailH}</h2>${state.config.mail ? html`<${Check} id="u-remind" label=${t.mailOn} on=${u.remind} onChange=${remind} />${!u.verified && html`<p class="soft">${t.verify(u.email)} <button type="button" class="plain" onClick=${async () => { try { await call('POST', '/api/me/verify'); setAgain(t.againOk); } catch (e) { setAgain(say(e)); } }}>${again || t.again}</button></p>`}` : html`<p>${t.mailOff}</p>`}
    <h2>${t.calH}</h2><p>${t.calP}</p><div class="with"><input id="u-cal" readonly value=${u.calendar} aria-label=${t.calH} onFocus=${e => e.target.select()} /><${Copy} text=${u.calendar} t=${env.t} cls="ghost" /></div>
    <h2>${env.t.f.allCopy}</h2><p>${env.t.f.allCopyP}</p><${Backup} />
    <h2>${t.passH}</h2><form onSubmit=${pw.submit}><${Password} id="u-now" label=${t.passNow} value=${pw.d.now} onInput=${now => pw.put({ now })} /><${Password} id="u-next" label=${t.passNew} hint=${env.t.a.passHint} fresh value=${pw.d.next} onInput=${next => pw.put({ next })} />${pw.error}<button class="ghost" disabled=${pw.busy}>${t.passGo}</button></form>
    <h2>${t.delH}</h2><p>${t.delP}</p>${sure ? html`<form onSubmit=${del.submit}><${Password} id="u-del" label=${t.delPass} value=${del.d.password} onInput=${password => del.put({ password })} />${del.error}<div class="acts"><button class="go" disabled=${del.busy}>${t.delGo}</button><button type="button" class="ghost" onClick=${() => setSure(false)}>${env.t.b.cancel}</button></div></form>` : html`<button type="button" class="plain bad" onClick=${() => setSure(true)}>${t.delGo}</button>`}<//>`;
}

export function Admin() {
  const t = env.t.ad, [d, setD] = useState(null), [error, setError] = useState(''), [links, setLinks] = useState({});
  useEffect(() => { call('GET', '/api/admin').then(setD, e => setError(say(e))); }, []);
  if (!d) return html`<${Page} title=${t.h}><p>${error || env.t.loading}</p><//>`;
  const give = async id => { try { const { url } = await call('POST', `/api/admin/link/${id}`); setLinks(l => ({ ...l, [id]: url })); } catch (e) { toast(e.code || 'any'); } };
  return html`<main id="main" class="page desk"><div class="wrap"><section class="paper admin"><h1>${t.h}</h1><p>${t.p}</p>
    <dl class="figures">${[[t.users, d.users], [t.props, d.properties], [t.full, d.complete], [t.files, d.files], [t.space, `${showSize(d.bytes, env.lang)} / ${showSize(d.limit, env.lang)}`]].map(([k, v]) => html`<div><dt>${k}</dt><dd>${v}</dd></div>`)}</dl>
    <h2>${t.uses}</h2><dl class="figures">${Object.entries(t.what).map(([k, name]) => html`<div><dt>${name}</dt><dd>${d.uses[k] || 0}</dd></div>`)}</dl>
    <h2>${t.users}</h2><div class="scroll"><table><thead><tr><th>${t.email}</th><th>${t.props}</th><th>${t.since}</th><th>${t.seen}</th><th></th></tr></thead><tbody>${d.list.map(u => html`<tr><td>${u.email}</td><td>${u.properties}</td><td>${showDate(u.since, env.lang)}</td><td>${showDate(u.seen, env.lang)}</td><td>${links[u.id] ? html`<${Copy} text=${links[u.id]} t=${env.t} cls="go" /><small>${t.linkOk}</small>` : html`<button type="button" class="ghost" onClick=${() => give(u.id)}>${t.link}</button>`}</td></tr>`)}</tbody></table></div></section></div></main>`;
}

import { appendFile } from 'node:fs/promises';
import { TEXT } from '../public/js/text.js';
import { config } from './config.js';

const esc = s => String(s).replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);

async function deliver({ to, subject, text, html }) {
  if (config.mailFile) return appendFile(config.mailFile, JSON.stringify({ to, subject, text }) + '\n');
  if (!config.mail) return;
  const [, name, from] = config.mailFrom.match(/^(.*?)\s*<(.+)>$/) || [null, '', config.mailFrom];
  const call = config.resend
    ? ['https://api.resend.com/emails', { Authorization: `Bearer ${config.resend}` }, { from: config.mailFrom, to: [to], subject, text, html, ...(config.contact && { reply_to: config.contact }) }]
    : ['https://api.brevo.com/v3/smtp/email', { 'api-key': config.brevo }, { sender: { email: from, name: name || undefined }, to: [{ email: to }], subject, textContent: text, htmlContent: html, ...(config.contact && { replyTo: { email: config.contact } }) }];
  const r = await fetch(call[0], { method: 'POST', headers: { 'Content-Type': 'application/json', ...call[1] }, body: JSON.stringify(call[2]), signal: AbortSignal.timeout(15_000) });
  if (!r.ok) throw new Error(`the email service answered ${r.status}`);
}

/** parts: strings, arrays of strings (a list) or {go, url} (the button). */
export function compose(lang, parts, footer) {
  const t = TEXT[lang].mail, all = [t.hi, ...parts, t.bye, ...(footer ? [footer] : [])];
  const text = all.map(p => (Array.isArray(p) ? p.map(x => '- ' + x).join('\n') : p.url ? `${p.go}:\n${p.url}` : p)).join('\n\n');
  const html = `<div style="font:16px/1.5 Arial,sans-serif;color:#14203a;max-width:560px">${all.map((p, i) => (Array.isArray(p) ? `<ul style="padding-left:20px">${p.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : p.url ? `<p><a href="${esc(p.url)}" style="display:inline-block;background:#c3126b;color:#fff;text-decoration:none;padding:12px 18px;border-radius:8px;font-weight:bold">${esc(p.go)}</a></p>` : `<p${footer && i === all.length - 1 ? ' style="font-size:13px;color:#54607a"' : ''}>${esc(p)}</p>`)).join('')}</div>`;
  return { text, html };
}

export const sendTo = (user, subject, parts, footer) => deliver({ to: user.email, subject, ...compose(user.lang, parts, footer) });
export const sendVerify = (u, url) => { const t = TEXT[u.lang].mail; return sendTo(u, t.verifyS, [t.verify, { go: t.verifyGo, url }]); };
export const sendReset = (u, url) => { const t = TEXT[u.lang].mail; return sendTo(u, t.resetS, [t.reset, { go: t.resetGo, url }]); };

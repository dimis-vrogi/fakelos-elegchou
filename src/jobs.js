// Once a day: reminders by email, and erasing what was deleted a week ago.
import { DATED, daysTo, notice, status, today } from '../public/js/rules.js';
import { TEXT, sayStatus, showDate } from '../public/js/text.js';
import { config } from './config.js';
import * as db from './db.js';
import { sendTo } from './mail.js';

const BEFORE = [0, 7, 30], NOTICE = [0, 2, 5]; // days left when a reminder goes out

/** The reminders that one property needs today. Each key is sent once, and a missed day is caught up. */
export function remindersFor(p, now = today()) {
  const out = [], step = (list, left) => list.find(d => left <= d);
  for (const key of DATED) {
    const s = status(p.data, p.files, key, now);
    if (!s.date || s.days < -7) continue;
    const at = s.days < 0 ? 0 : step(BEFORE, s.days);
    if (at !== undefined) out.push({ kind: 'doc', key: `${p.id}:${key}:${s.date}:${at}`, property: p, item: key, status: { ...s, state: 'soon', code: s.days < 0 ? 'expired' : 'soon' } });
  }
  const n = notice(p.data, now);
  if (n && !n.sent && n.left >= -3) {
    const at = n.left < 0 ? -1 : step(NOTICE, n.left);
    if (at !== undefined) out.push({ kind: 'notice', key: `${p.id}:notice:${n.due}:${at}`, property: p, notice: n });
  }
  return out;
}

export function letterFor(user, list) {
  const T = TEXT[user.lang], t = T.mail, docs = list.filter(r => r.kind === 'doc'), notices = list.filter(r => r.kind === 'notice').sort((a, b) => a.notice.left - b.notice.left);
  const name = p => p.data.name || T.f.unnamed;
  return {
    subject: notices.length ? t.noticeS(notices[0].notice.left) : t.dueS(docs.length),
    parts: [
      ...notices.map(r => t.noticeP(name(r.property), showDate(r.notice.due, user.lang, 'long'))),
      ...(docs.length ? [t.due, docs.map(r => `${name(r.property)}, ${T.items[r.item].t}: ${sayStatus(r.status, user.lang)}`)] : []),
      { go: t.go, url: config.url + '/app' },
    ],
    footer: t.off,
  };
}

async function remind(now) {
  const list = await db.rows(`select u.id as user_id, u.email, u.lang, p.id, p.data,
      coalesce((select json_agg(json_build_object('item', f.item, 'check', f.verdict)) from ~files f where f.property_id = p.id and f.deleted_at is null), '[]') as files
    from ~users u join ~properties p on p.user_id = u.id where u.remind and u.verified_at is not null and p.deleted_at is null order by u.id, p.created_at`);
  const users = Map.groupBy(list, r => r.user_id);
  let sent = 0;
  for (const mine of users.values()) {
    const user = { id: mine[0].user_id, email: mine[0].email, lang: mine[0].lang }, due = mine.flatMap(p => remindersFor(p, now));
    if (!due.length) continue;
    const old = new Set((await db.rows('select key from ~sent where key = any($1)', [due.map(r => r.key)])).map(r => r.key)), fresh = due.filter(r => !old.has(r.key));
    if (!fresh.length) continue;
    const m = letterFor(user, fresh);
    try {
      await sendTo(user, m.subject, m.parts, m.footer);
      await db.run('insert into ~sent (key, user_id) select unnest($1::text[]), $2 on conflict do nothing', [fresh.map(r => r.key), user.id]);
      sent++;
    } catch (e) { console.error('reminder not sent, it will be tried again:', e.message); }
  }
  return sent;
}

async function tidy() {
  await db.run("delete from ~files where deleted_at < now() - interval '7 days'");
  await db.run("delete from ~properties where deleted_at < now() - interval '7 days'");
  await db.run('delete from ~sessions where expires_at < now()');
  await db.run('delete from ~links where expires_at < now()');
  await db.run('delete from ~counts where day < current_date - 400');
  await db.run("delete from ~sent where sent_at < now() - interval '400 days'");
}

let running = null;
/** Safe to call as often as you like: each reminder goes out once. */
export function daily(now = today()) {
  running ??= (async () => {
    const sent = config.mail ? await remind(now) : 0;
    await tidy();
    return { sent };
  })().finally(() => { running = null; });
  return running;
}

/** While the site is awake it looks every hour, from nine in the morning in Greece. */
export function schedule() {
  const look = () => {
    const hour = Number(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Athens', hour: '2-digit', hour12: false }).format(new Date()));
    if (hour >= 9 && hour < 22) daily().catch(e => console.error('daily work failed:', e.message));
  };
  setTimeout(look, 20_000).unref();
  setInterval(look, 3600_000).unref();
}

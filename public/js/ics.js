// The expiry dates as a calendar file. Used by the browser and by the server.
import { DATED, addDays, notice } from './rules.js';
import { TEXT } from './text.js';

const esc = s => s.replace(/[\\;,]/g, c => '\\' + c).replace(/\r?\n/g, '\\n');
/** Lines may hold 75 bytes at most; longer ones continue on the next line. */
function fold(line) {
  const out = [];
  let part = '', size = 0;
  for (const c of line) {
    const n = new TextEncoder().encode(c).length;
    if (size + n > 73) { out.push(part); part = ' '; size = 1; }
    part += c; size += n;
  }
  return [...out, part].join('\r\n');
}

export function dates(properties, lang) {
  const T = TEXT[lang], out = [];
  for (const p of properties) {
    const name = p.data.name || T.f.unnamed;
    for (const key of DATED) if (p.data[key + '.until']) out.push({ id: `${p.id}-${key}`, on: p.data[key + '.until'], title: T.ics.ends(T.items[key].t, name), before: [30, 7] });
    const n = notice(p.data);
    if (n && !n.sent) out.push({ id: `${p.id}-notice`, on: n.due, title: T.ics.due(name), before: [5, 2] });
  }
  return out;
}

export function calendar(properties, lang, url) {
  const day = s => s.replaceAll('-', ''), stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+/, '');
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Fakelos Elegchou//EL', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${esc(TEXT[lang].ics.name)}`, 'REFRESH-INTERVAL;VALUE=DURATION:PT12H', 'X-PUBLISHED-TTL:PT12H'];
  for (const e of dates(properties, lang)) {
    lines.push('BEGIN:VEVENT', `UID:${e.id}@fakelos`, `DTSTAMP:${stamp}`, `DTSTART;VALUE=DATE:${day(e.on)}`, `DTEND;VALUE=DATE:${day(addDays(e.on, 1))}`, `SUMMARY:${esc(e.title)}`, 'TRANSP:TRANSPARENT');
    if (url) lines.push(`URL:${url}`);
    // The day starts at midnight, so the alarm rings at nine in the morning.
    for (const d of e.before) lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, `TRIGGER:-P${d - 1}DT15H`, 'END:VALARM');
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR');
  return lines.map(fold).join('\r\n') + '\r\n';
}

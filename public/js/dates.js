// Finds the expiry date in the words of a document, so that the host only has to confirm it.
import { addDays, isDate, today } from './rules.js';

const MONTHS = ['ιανουαρ|jan', 'φεβρουαρ|φλεβαρ|feb', 'μαρτ|mar', 'απριλ|apr', 'μαι|may', 'ιουν|jun', 'ιουλ|jul', 'αυγουστ|aug', 'σεπτεμβρ|sep', 'οκτωβρ|oct', 'νοεμβρ|nov', 'δεκεμβρ|dec'];
export const plain = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/ς/g, 'σ').replace(/\s+/g, ' ');
const pad = n => String(n).padStart(2, '0');

const END = /(ληξη|ληγει|ληξεωσ|λiξη|ισχυει (εωσ|μεχρι|ωσ)|ισχυσ|σε ισχυ|εωσ|μεχρι|επομεν\S* (επαν)?ελεγχ|επανελεγχ|επαναλ[ηα]ψ|expir|valid (until|to|thru)|until)/g;
const OTHER = /(γεννησ|εκδοσ|εκδοθ|υπογραφ|εναρξ|απο|ημερομηνια ελεγχου|issued|from|start)\S*[ :]*$/;

/** Every date in the text, the most likely expiry date first. sure: it stands next to a word such as "expires". */
export function findDates(text, now = today()) {
  const s = plain(text), found = [], last = addDays(now, 365 * 21);
  const note = (y, m, d, at) => {
    const date = `${y}-${pad(m)}-${pad(d)}`;
    if (!isDate(date) || date > last) return;
    const before = s.slice(Math.max(0, at - 80), at), marks = [...before.matchAll(END)], close = marks.length ? before.length - marks.at(-1).index : 0;
    found.push({ date, score: (marks.length ? 100 - close : 0) - (OTHER.test(before) ? 60 : 0) });
  };
  // No look-behind in these patterns: iPhones before iOS 16.4 cannot read a script that has it.
  const at = m => m.index + m[0].search(/\d/);
  for (const m of s.matchAll(/(?:^|\D)(\d{1,2}) ?[/.\-] ?(\d{1,2}) ?[/.\-] ?(20\d{2})(?!\d)/g)) note(m[3], +m[2], +m[1], at(m));
  for (const m of s.matchAll(/(?:^|\D)(20\d{2})-(\d{2})-(\d{2})(?!\d)/g)) note(m[1], +m[2], +m[3], at(m));
  for (const m of s.matchAll(/(?:^|\D)(\d{1,2})(?:η|ησ|st|nd|rd|th)? ([α-ωa-z]{3,12})\.?,? (20\d{2})(?!\d)/g)) {
    const i = MONTHS.findIndex(x => new RegExp(`^(${x})`).test(m[2]));
    if (i >= 0) note(m[3], i + 1, +m[1], at(m));
  }
  return found.map(f => ({ ...f, sure: f.score > 0 })).sort((a, b) => b.score - a.score || (a.date < b.date ? 1 : -1));
}
/** @returns the most likely expiry date as 2027-01-31, or null */
export const findExpiry = (text, now = today()) => findDates(text, now).find(f => f.date > now)?.date || null;

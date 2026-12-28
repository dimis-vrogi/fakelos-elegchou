// Reads the words of a document and says what they prove. No page code in here.
// It only reports what it finds. Whether that is enough for a requirement is decided in rules.js.
import { findDates, plain } from './dates.js';
import { ABOUT, CHECK, DATED, DOCS, MUST, checkedFor, mustOf, today } from './rules.js';
import { latin } from './text.js';

// Patterns work on plain(): small letters, no accents, σ for ς. \b does not know Greek letters.
const FIND = {
  policy: /ασφαλιστηρι|συμβολαι\S* (?:αστικησ |περιουσι\S* )?ασφαλ|ασφαλιστικ\S* συμβολ|insurance (?:policy|certificate|contract)|policy (?:no|number|schedule)/,
  liability: /αστικ\S* ευθυν|(?:civil|public|third.party|general) liability/,
  stay: /βραχυχρονι|short.?term (?:rental|let)|airbnb|τουριστικ\S* (?:καταλυμ|επιπλωμεν)/,
  yde: /υπευθυν\S* δηλωσ\S* (?:αδειουχου )?(?:ηλεκτρολογου )?εγκαταστατ|υπευθυν\S* δηλωσ[^]{0,120}ηλεκτρ|ηλεκτρ[^]{0,120}υπευθυν\S* δηλωσ|declaration[^]{0,80}electric|electric[^]{0,80}declaration/,
  rcd: /ρελε\S* (?:\S+ )?(?:διαρρο|διαφυγ)|αντιηλεκτροπληξ|διαφορικ\S* (?:ρευμα|προστασ|διακοπτ|ρελε)|διαταξ\S* (?:προστασ\S* )?διαφορικ|δ\.?δ\.?[ερ]\.?(?![a-zα-ω])|residual.current|(?:^|[^a-z])(?:rcd|rccb|rcbo)(?![a-z])/,
  rodent: /μυοκτον|τρωκτικ|ποντικ|rodent|deratiz|deratis/, insect: /απεντομ|εντομοκτον|disinsect|insect control|insecticid/,
  licence: /αρ\S* (?:πρωτ\S* )?αδει|αδει\S* (?:ασκησ|λειτουργ)|υπαα?τ|licen[cs]e/,
  permit: /οικοδομικ\S* αδει|αδει\S* (?:οικοδομ|δομησ)|τακτοποιησ|αυθαιρετ|ν\S* ?(?:4495|4178|4014|3843)|εξαιρεσ\S* (?:απο )?(?:την )?κατεδαφισ|building permit|legali[sz]ation/,
  home: /κατοικ|κυρι\S* χρησ|διαμερισμ|dwelling|residen(?:ce|tial)|apartment|primary use/,
  ext: /πυροσβεστηρ|extinguisher/, smoke: /(?:ανιχν\S*|συναγερμ\S*) (?:\S+ )?καπν|smoke (?:alarm|detector|sensor)|en ?14604/, exit: /εξοδοσ|emergency exit|fire exit/,
  labelEl: /πρωτ\S* βοηθ/, labelEn: /first.?aid/,
  peroxide: /οξυζεν|υπεροξειδ\S* (?:του )?υδρογ|hydrogen peroxide/, iodine: /ποβιδον|povidone|betadine|ιωδιουχ/, gauze: /γαζ[αε]|gauze/, plaster: /λευκοπλαστ|fabric plaster/, elastic: /ελαστικ\S* επιδεσμ|elastic bandage/, tape: /(?:αυτοκολλητ\S*|στερεωσ\S*) (?:\S+ )?(?:ταινι|επιδεσμ)|ταινι\S* (?:στερεωσ|επιδεσμ)|adhesive tape/,
  pressure: /αιμοστατικ|πιεστικ\S* (?:\S+ )?επιδεσμ|pressure (?:bandage|dressing)|h(?:a)?emostat/, burn: /εγκαυμ|(?:^|[^a-z])burn/, sting: /αμμωνι|τσιμπημ|ammonia/, gloves: /γαντι|gloves/,
  light: /φυσικ\S* φωτισμ|φωτισμ\S* και (?:\S+ )?αερισμ|natural light/, air: /αερισμ|ventilation/, height: /(?:^|[^α-ω])(?:υψοσ|υψουσ|υψη)(?![α-ω])|ceiling height/,
  ac: /κλιματιστικ|air.?condition|αντλι\S* θερμ|heat pump|(?:^|[^a-z])btu/, cool: /ψυξ|cooling/, heat: /θερμανσ|heating/,
};
// "No", "without" or "excluded" just before the words, or a "no" just after them, means that the paper does not say it is there.
const NOT_BEFORE = /(?:^|[^a-zα-ω])(?:δεν|μη|χωρισ|ουτε|εκτοσ|πλην|αποκλει\S*|εξαιρ\S*|not|no|without|exclud\S*|except)(?: [^ .;]+){0,4} ?$/;
const NOT_AFTER = /^(?:[^.;:]{0,30}:|[^ .;]*)[ .:_\-]*(?:(?:ναι|yes)[^a-zα-ω]{1,12})?(?:οχι|no)(?![a-zα-ω]|[.:]? ?\d)|^[^ .;]*(?: [^ .;]+)? (?:δεν (?:καλυπτ|υπαρχ|εχει|περιλαμβ)|εξαιρ|αποκλει|(?:is|are) (?:not|excluded))/;

function says(s, pattern) {
  const all = new RegExp(pattern.source, 'g');
  for (const m of s.matchAll(all)) if (!NOT_BEFORE.test(s.slice(Math.max(0, m.index - 60), m.index)) && !NOT_AFTER.test(s.slice(m.index + m[0].length, m.index + m[0].length + 60))) return true;
  return false;
}
const numbers = (s, pattern) => [...s.matchAll(pattern)].map(m => Number.parseFloat(m[1].replace(',', '.')));

// Worth telling the host, but the rules do not ask the paper for it.
export const ALSO = { ins: ['stay'], pest: ['licence'], ac: ['altitude'] };

/* ---------- is it this property? ---------- */

const words = s => latin(s).split(/[-.]+/).filter(Boolean);
const SKIP = new Set(['odos', 'odou', 'leoforos', 'leoforou', 'leof', 'plateia', 'plateias', 'street', 'str', 'avenue', 'ave', 'and', 'kai', 'arithmos', 'arith']);
/** One wrong letter, which text read from a photo often has. */
function nearly(a, b) {
  if (Math.abs(a.length - b.length) > 1) return false;
  let i = 0, x = a.length, y = b.length;
  while (i < x && i < y && a[i] === b[i]) i++;
  while (x > i && y > i && a[x - 1] === b[y - 1]) { x--; y--; }
  return Math.max(x, y) - i <= 1;
}
// Greek names change their ending: Πειραιάς, Πειραιώς.
const same = (a, b) => a === b || (a.length >= 5 && b.length >= 5 && Math.abs(a.length - b.length) <= 2 && b.startsWith(a.slice(0, a.length >= 7 ? -2 : -1))) || (a.length >= 6 && nearly(a, b));

/** Whether a text names the address or the AMA number of a property. */
export function isPlace(text, { address = '', ama = '' }) {
  const id = String(ama || '').replace(/\D/g, '');
  if (id.length >= 8 && text.replace(/(\d)[ .\-]+(?=\d)/g, '$1').split(/\D+/).includes(id)) return true;
  const own = words(address || ''), at = own.findIndex(w => /^\d{1,3}[a-z]?$/.test(w)), street = own.slice(0, at < 0 ? undefined : at).filter(w => w.length > 3 && !SKIP.has(w) && !/\d/.test(w)), all = words(text);
  if (!street.length) return false;
  if (at < 0) return street.every(w => all.some(x => same(w, x)));
  const no = Number.parseInt(own[at], 10);
  return all.some((w, i) => /^\d{1,3}[a-z]?$/.test(w) && Number.parseInt(w, 10) === no && street.every(s => all.slice(Math.max(0, i - 5), i + 5).some(x => same(s, x))));
}

/* ---------- one document ---------- */

/**
 * What the words of a file prove for a requirement.
 * @param {string} text the words, as read from the file
 * @param {object} o item, p (the property's data), photo (a picture and not a PDF), read (how the words were read), id
 * @returns a check, in the form that cleanCheck in rules.js accepts
 */
export function examine(text, { item, p, photo = false, read = 'text', id = '', now = today() }) {
  const s = plain(text), has = new Set(photo ? ['photo'] : []), no = new Set(), near = s.replace(/(\d)[ .\-](?=\d)/g, '$1');
  for (const [k, pattern] of Object.entries(FIND)) if (says(s, pattern)) has.add(k);
  // The receipt for the premium names the cover too, but it is not the policy.
  if (/αποδειξ\S* (?:πληρωμ|εισπραξ)|payment receipt/.test(s) && !/καλυψ|coverage|limits? of/.test(s)) has.delete('policy');
  if (isPlace(text, p)) has.add('place');
  // Extinguisher: 6 kg or 6 litres and more, rated 21A 113B or better. A and B may be Greek letters.
  const size = numbers(s, /(?:^|[^\d.,])(\d{1,2}(?:[.,]\d)?) ?(?:kgs?|kilos?|κιλ|χλγ|lt|lit|λιτρ|λτ)/g);
  // "no" holds what the paper itself contradicts, such as 2 kg. The host cannot vouch for that.
  if (size.some(n => n >= 6 && n <= 12)) has.add('kilos'); else if (size.length) no.add('kilos');
  if (numbers(s, /(?:^|\D)(\d{2}) ?[aα](?![a-zα-ω])/g).some(n => n >= 21) && numbers(s, /(?:^|\D)(\d{2,3}) ?[bβ](?![a-zα-ω])/g).some(n => n >= 113)) has.add('rating');
  // The phone list
  for (const n of ['112', '100', '199', '166', '108', '1056']) if (new RegExp(`(?:^|\\D)${n}(?!\\d)`).test(s)) has.add('n' + n);
  if (near.includes('2107793777')) has.add('n210');
  for (const k of ['hospital', 'taxi']) { const n = String(p[k] || '').replace(/\D/g, ''); if (n.length >= 4 && near.replace(/[^\d]+/g, ' ').split(' ').includes(n)) has.add(k); }
  // Windows of at least 10% that open at least 5%: two percentages, neither of them below
  const share = numbers(s, /(?:^|[^\d.,])(\d{1,2}(?:[.,]\d{1,2})?) ?%/g).sort((a, b) => b - a);
  if (share.length > 1 && share[0] >= 10 && share.at(-1) >= 5) has.add('share'); else if (share.length > 1) no.add('share');
  // Heights in metres right after the word, the lowest of them at least 2.50
  const high = [...s.matchAll(/(?:^|[^α-ω])(?:υψοσ|υψουσ|υψη|ceiling height)(?![α-ω])([^]{0,60})/g)].flatMap(m => numbers(m[1], /(?:^|[^\d.,])([1-9][.,]\d{1,2})(?!\d)/g));
  if (high.length) (Math.min(...high) >= 2.5 ? has : no).add('metres');
  const up = numbers(s.replace(/(\d)\.(?=\d{3}(?!\d))/g, '$1'), /(?:υψομετρ|altitude|elevation)[^\d]{0,40}(\d{2,4})/g);
  if (up.length) (up.some(n => n >= 600) ? has : no).add('altitude');
  const dates = DATED.includes(item) ? findDates(text, now).filter(d => d.sure) : [], coming = [...new Set(dates.filter(d => d.date >= now).map(d => d.date))].slice(0, 20), gone = dates.filter(d => d.date < now).map(d => d.date).sort();
  const mine = ABOUT[item].some(k => has.has(k)), other = mine ? '' : DOCS.find(k => k !== item && ABOUT[k].some(x => has.has(x))) || '';
  // Only what belongs to the requirement is kept, so that a check says nothing else about the document.
  const wanted = new Set([...MUST[item], ...(ALSO[item] || [])]);
  return { v: CHECK, for: checkedFor(p, item), read, has: [...has].filter(k => wanted.has(k)), no: [...no].filter(k => mustOf(p, item).includes(k)), dates: coming, over: gone.at(-1) || '', other, id, mine: false };
}

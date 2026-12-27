// The reply to the inspection email. It lists what is in place, never what is missing.
import { notice, review } from './rules.js';
import { TEXT, sayProof, showDate } from './text.js';

export function reply(p, files, lang = 'el') {
  const T = TEXT[lang], t = T.letter, n = notice(p), have = review(p, files).items.filter(i => i.state !== 'bad');
  const proof = i => { const s = sayProof(i.key, i, lang); return s.charAt(0).toLocaleLowerCase(lang) + s.slice(1); };
  const about = [p.ama && `${t.ama}: ${p.ama}`, p.address && `${t.address}: ${p.address}`].filter(Boolean);
  return {
    subject: t.subject(p.ama),
    body: [n?.office && t.to(n.office), t.hello, t.intro(n ? showDate(n.on, lang, 'long') : '', n?.ref), about.join('\n'), have.length ? [t.list, ...have.map((i, k) => `${k + 1}. ${T.items[i.key].t}: ${proof(i)}`)].join('\n') : '', t.bye, [t.sign, p.manager || t.name, p.phone].filter(Boolean).join('\n')].filter(Boolean).join('\n\n'),
  };
}

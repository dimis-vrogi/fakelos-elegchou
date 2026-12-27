// The first page. No state in here: the server writes it for search engines and slow phones.
import { env, guide, link } from '../env.js';
import { GROUPS, RULES_CHECKED } from '../rules.js';
import { sayStatus, showDate } from '../text.js';
import { Icon, Mark, html } from '../ui.js';

// An invented property, only to show what a folder looks like.
const SHOWN = { ins: ['ok', 'valid', '2027-07-26'], yde: ['bad', 'missing'], pest: ['soon', 'soon', 14], permit: ['ok', 'filed'], ext: ['ok', 'done'], smoke: ['bad', 'count', 1, 2], exit: ['ok', 'done'], aid: ['ok', 'done'], phones: ['ok', 'done'], light: ['ok', 'done'], height: ['ok', 'done'], ac: ['ok', 'done'] };
const shown = key => { const [state, code, a, b] = SHOWN[key]; return { state, code, date: a, days: a, have: a, need: b }; };

const Cover = () => {
  const t = env.t;
  return html`<figure class="cover"><div class="tab">Κουκάκι</div><div class="card"><div class="paper">
    <div class="cover-head"><b>${t.l.cover}</b><span><strong>10</strong> ${t.f.of(12)}</span></div>
    ${GROUPS.map(g => html`<p class="kind">${t.groups[g.key]}</p><ul>${g.items.map(key => { const s = shown(key); return html`<li class=${s.state}><${Mark} state=${s.state} /><span>${t.items[key].t}</span>${s.state !== 'ok' && html`<em>${sayStatus(s, env.lang)}</em>`}</li>`; })}</ul>`)}
  </div></div><figcaption>${t.l.coverNote}</figcaption></figure>`;
};

export function Landing({ has, config, onList }) {
  const t = env.t, l = t.l;
  return html`<main id="main">
    <section class="hero"><div class="wrap two">
      <div class="lead"><h1>${l.h1}</h1><p>${l.sub}</p>
        <div class="acts"><a class="go big" href=${link('/app')}>${has ? l.mine : l.go}</a><a class="ghost big" href=${link('/example')}>${l.ex}</a></div>${!has && html`<small>${config.accounts ? l.free : l.stays}</small>`}</div>
      <${Cover} />
    </div></section>

    <section class="plan"><div class="wrap"><h2>${l.planH}</h2>
      <ol class="strip" aria-hidden="true">${Array.from({ length: 10 }, (_, i) => html`<li class=${i === 9 ? 'last' : i === 0 ? 'one' : ''}>${i + 1}</li>`)}</ol>
      <ol class="three">${l.plan.map(([h, p]) => html`<li><h3>${h}</h3><p>${p}</p></li>`)}</ol>
    </div></section>

    <section class="rules" id="rules"><div class="wrap"><h2>${l.rulesH}</h2><p class="sub">${l.rulesP}</p><div class="acts"><a class="ghost" href=${guide()}><${Icon} n="file" />${l.guide}</a><button type="button" class="ghost" onClick=${onList}><${Icon} n="print" />${l.list}</button></div>
      <div class="cols">${GROUPS.map(g => html`<div><h3>${t.groups[g.key]}</h3><dl>${g.items.map(k => html`<dt>${t.items[k].t}</dt><dd>${t.items[k].rule}</dd>`)}</dl></div>`)}</div>
    </div></section>

    <section class="fines"><div class="wrap"><h2>${l.finesH}</h2>
      <ol class="steps">${l.fines.map(([n, p]) => html`<li><b>${n}</b><span>${p}</span></li>`)}</ol>
      <p class="news"><b>${l.newsH}.</b> ${l.news} <a href=${l.src[2][1]} rel="noopener">${l.newsLink}</a></p>
    </div></section>

    <section class="faq" id="faq"><div class="wrap"><h2>${l.faqH}</h2>
      <div class="qa">${l.faq.map(([q, a], i) => html`<details><summary>${q}</summary><p>${i === 1 && !config.accounts ? l.onDevice : a}</p></details>`)}</div>
      <div class="src"><h2>${l.srcH}</h2><ul>${l.src.map(([name, url, what]) => html`<li><a href=${url} rel="noopener">${name}</a><span>${what}</span></li>`)}</ul><p>${l.checked(showDate(RULES_CHECKED, env.lang, 'long'))}</p></div>
      <p class="again"><a class="go big" href=${link('/app')}>${has ? l.mine : l.go}</a></p>
    </div></section>
  </main>`;
}

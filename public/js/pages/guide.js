// Every requirement in detail, for reading before there is a folder. No state in here, so the server can write it too.
import { env, guide, link } from '../env.js';
import { GROUPS, KIT, RULES_CHECKED } from '../rules.js';
import { showDate } from '../text.js';
import { Icon, html } from '../ui.js';
import { Basis } from './basis.js';

const Points = ({ list }) => html`<ul class="tips">${list.map(x => html`<li>${x}</li>`)}</ul>`;

export function Guide({ has, onList }) {
  const t = env.t, l = t.l, g = t.g;
  return html`<main id="main" class="desk guide"><div class="wrap"><div class="folder">
    <article class="paper list"><h1>${g.h1}</h1><p class="intro">${g.intro}</p>
      ${GROUPS.map(group => html`<h2>${t.groups[group.key]}</h2>${group.items.map(k => html`<section id=${k}><h3>${t.items[k].t}</h3><${Basis} k=${k} />
        ${k === 'aid' && html`<p>${g.kit}</p><${Points} list=${KIT.map(x => t.kit[x])} />`}
        ${k === 'phones' && html`<p>${g.numbers}</p><ul class="nums">${t.numbers.map(([n, who]) => html`<li><b>${n}</b>${who}</li>`)}</ul><p>${g.local}</p>`}</section>`)}`)}
      <h2 id="how">${g.how}</h2><section><h3>${l.now}</h3>${l.nowP.map(x => html`<p>${x}</p>`)}<h3>${l.newsH}</h3><p>${l.news} <a href=${l.src[2][1]} rel="noopener">${l.newsLink}</a></p><h3>${l.faq[4][0]}</h3><p>${l.faq[4][1]}</p><p>${l.faq[5][1]}</p><h3>${t.f.visit}</h3><${Points} list=${t.f.visitList} /></section>
      <h2 id="fines">${l.finesH}</h2><section><ul class="nums">${l.fines.map(([n, what]) => html`<li><b>${n}</b>${what}</li>`)}</ul></section>
      <h2>${l.srcH}</h2><section><ul class="tips">${l.src.map(([name, url, what]) => html`<li><a href=${url} rel="noopener">${name}</a>. ${what}</li>`)}</ul><p>${l.checked(showDate(RULES_CHECKED, env.lang, 'long'))} ${g.note}</p></section>
    </article>
    <aside class="side"><nav class="paper" aria-label=${g.contents}><h2>${g.contents}</h2><ul>${GROUPS.flatMap(group => group.items).map(k => html`<li><a href=${guide(k)}>${t.items[k].t}</a></li>`)}<li><a href=${guide('how')}>${g.how}</a></li><li><a href=${guide('fines')}>${l.finesH}</a></li></ul></nav>
      <section class="paper"><p>${g.cta}</p><a class="go big" href=${link('/app')}>${has ? l.mine : l.go}</a><button type="button" class="ghost" onClick=${onList}><${Icon} n="print" />${l.list}</button></section></aside>
  </div></div></main>`;
}

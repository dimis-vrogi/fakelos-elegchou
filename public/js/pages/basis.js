// Who says what about a requirement: the law, the Ministry's circular, or only us. No state in here.
import { env } from '../env.js';
import { SOURCE } from '../rules.js';
import { LINKS } from '../text.js';
import { html } from '../ui.js';

export function Basis({ k, children }) {
  const t = env.t.l.by, it = env.t.items[k], [para] = SOURCE[k];
  return html`<dl class="who-says"><div class="law"><dt><a href=${LINKS.law} rel="noopener">${t.law}</a> <small>${t.para(para)}</small></dt><dd>${it.law}</dd></div>
    <div class="circ"><dt><a href=${LINKS.circular} rel="noopener">${t.circular}</a></dt><dd>${it.rule}${it.more?.map(x => html` ${x}`)}${children}</dd></div>
    <div class="own"><dt>${t.own}</dt><dd>${it.tips.length > 1 ? html`<ul>${it.tips.map(x => html`<li>${x}</li>`)}</ul>` : it.tips[0]}</dd></div></dl>`;
}

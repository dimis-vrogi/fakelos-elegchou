// Turns rows copied from Excel or Google Sheets into properties.
import { latin } from './text.js';

const HEADS = { name: /^(onoma|akinito|titlos|katalyma|name|property|title|listing)/, ama: /^(ama|arithmos mitroou|registration|ar\.? ?mitroou)/, address: /^(die[vfy]thyns|odos|address|street)/, m2: /^(t\.? ?m|tm|emvad|tetragon|m2|m²|sqm|area|size|mikta)/, beds: /^(ypnodo|ypnod|dom|bed|room)/ };
const plain = s => latin(s.replace(/²/g, '2')).replace(/-/g, ' ');
const number = s => { const m = String(s || '').replace(',', '.').match(/\d+(\.\d+)?/); return m ? Math.ceil(Number(m[0])) : null; };

/** @returns [{name, ama, address, m2, beds}] with empty values left out */
export function parseList(text) {
  const lines = text.replace(/\r/g, '').split('\n').filter(l => l.trim());
  if (!lines.length) return [];
  const cut = lines.some(l => l.includes('\t')) ? '\t' : lines.some(l => l.includes(';')) ? ';' : ',';
  const rows = lines.map(l => l.split(cut).map(c => c.trim().replace(/^"|"$/g, '')));
  let order = ['name', 'ama', 'address', 'm2', 'beds'];
  const heads = rows[0].map(c => Object.keys(HEADS).find(k => HEADS[k].test(plain(c))) || '');
  if (heads.filter(Boolean).length >= 2 || (rows[0].length === 1 && heads[0])) { order = heads; rows.shift(); }
  return rows.slice(0, 100).map(cells => {
    const get = k => { const i = order.indexOf(k); return i < 0 ? '' : cells[i] || ''; }, p = { name: get('name').slice(0, 60) }, m2 = number(get('m2')), beds = number(get('beds'));
    if (get('ama')) p.ama = get('ama').slice(0, 30);
    if (get('address')) p.address = get('address').slice(0, 140);
    if (m2 >= 1 && m2 <= 5000) p.m2 = m2;
    if (beds !== null && beds <= 50) p.beds = beds;
    return p;
  }).filter(p => p.name || p.ama || p.address);
}

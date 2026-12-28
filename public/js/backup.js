// One file with every property and document, to keep or to open on another device.
import { ITEMS, MAX_FILE, MAX_FILES, clean, cleanCheck, isDate, sniff, today } from './rules.js';
import { Problem } from './files.js';
import { latin } from './text.js';
import { unzip, zip } from './zip.js';

const NAME = 'fakelos.json';

/** @param read gives the content of one file. @returns a Blob */
export async function pack(properties, read, onStep = () => {}) {
  const entries = [], all = properties.reduce((n, p) => n + p.files.length, 0);
  const list = properties.map(p => ({
    id: p.origin || p.id, data: p.data,
    files: p.files.map(f => {
      const n = entries.length + 1, path = `files/${String(n).padStart(4, '0')}-${latin(f.name)}`;
      entries.push({ name: path, read: () => { onStep(n, all); return read(f); } });
      return { path, item: f.item, name: f.name, pages: f.pages, at: f.at, check: f.check || null };
    }),
  }));
  const info = new TextEncoder().encode(JSON.stringify({ app: 'fakelos', version: 1, made: today(), properties: list }));
  return zip([{ name: NAME, read: () => info }, ...entries]);
}

/**
 * Reads a backup from start to end, so that a damaged one is found before anything changes, and keeps only what is in order.
 * @returns {{made, properties: [{origin, data, files: [{item, name, mime, pages, at, read}]}]}}
 */
export async function unpack(blob) {
  let parts, info;
  try {
    parts = await unzip(blob);
    info = JSON.parse(new TextDecoder().decode(await parts.get(NAME)()));
  } catch { throw new Problem('backup'); }
  if (info?.app !== 'fakelos' || !Array.isArray(info.properties) || !info.properties.length) throw new Problem('backup');
  if (info.version > 1) throw new Problem('newer');
  const properties = [];
  for (const p of info.properties) {
    // One odd field must not cost the rest of the property.
    const data = Object.assign({}, ...Object.entries(p?.data || {}).map(([k, v]) => clean({ [k]: v }) || {})), files = [];
    for (const f of (Array.isArray(p?.files) ? p.files : []).slice(0, MAX_FILES)) {
      const read = parts.get(f?.path), bytes = read && await read().catch(() => { throw new Problem('backup'); }), mime = bytes && sniff(bytes);
      if (!mime || bytes.length > MAX_FILE || !ITEMS.includes(f.item)) continue;
      files.push({ item: f.item, name: String(f.name || 'file').slice(0, 120), mime, pages: Math.min(2000, Math.max(1, Math.trunc(f.pages) || 1)), at: isDate(f.at) ? f.at : today(), check: cleanCheck(f.check), read });
    }
    properties.push({ origin: /^\w{4,40}$/.test(p?.id) ? p.id : '', data, files });
  }
  return { made: isDate(info.made) ? info.made : '', properties };
}

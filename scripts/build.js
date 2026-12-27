// Copies the browser libraries from node_modules into public/vendor, so that
// the pages load nothing from other sites.
import { cp, mkdir, readFile, rm, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url), nm = new URL('node_modules/', root), out = new URL('public/vendor/', root);
await rm(out, { recursive: true, force: true });
await mkdir(out, { recursive: true });

const strip = s => s.replace(/\n?\/\/# sourceMappingURL=.*$/m, '');
const copy = async (from, to, edit = s => s) => writeFile(new URL(to, out), edit(strip(await readFile(new URL(from, nm), 'utf8'))));

await copy('preact/dist/preact.module.js', 'preact.js');
await copy('preact/hooks/dist/hooks.module.js', 'hooks.js', s => s.replace(/from"preact"/g, 'from"./preact.js"'));
await copy('htm/dist/htm.module.js', 'htm.js');
await copy('pdf-lib/dist/pdf-lib.esm.min.js', 'pdf-lib.js');
await copy('@pdf-lib/fontkit/dist/fontkit.es.min.js', 'fontkit.js', s => s.replace(/from"pako"/g, 'from"./pako.js"'));
// pako ships no module build: wrap the part that fontkit uses.
await copy('pako/dist/pako_inflate.min.js', 'pako.js', s => `const module = { exports: {} }, exports = module.exports;\n${s}\nexport default module.exports;\n`);
await copy('pdfjs-dist/legacy/build/pdf.min.mjs', 'pdf.js');
await copy('pdfjs-dist/legacy/build/pdf.worker.min.mjs', 'pdf.worker.js');
await cp(new URL('pdfjs-dist/standard_fonts/', nm), new URL('pdf-fonts/', out), { recursive: true });
await cp(new URL('pdfjs-dist/wasm/', nm), new URL('pdf-wasm/', out), { recursive: true });
console.log('Libraries copied to public/vendor');

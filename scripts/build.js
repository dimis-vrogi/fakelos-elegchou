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
// Reads the letters in photos and scans: the program, its three builds for older and newer browsers, and the Greek and English data.
await mkdir(new URL('ocr/', out));
await copy('tesseract.js/dist/tesseract.esm.min.js', 'ocr/tesseract.js');
// Version 7.0.0 names a language by its data instead of its code when the data is handed over directly.
await copy('tesseract.js/dist/worker.min.js', 'ocr/worker.js', s => {
  const wrong = '?t:t.data})).join("+")';
  if (s.split(wrong).length !== 2) throw new Error('The reader changed. Look at this line again.');
  return s.replace(wrong, '?t:t.code})).join("+")');
});
for (const n of ['lstm', 'simd-lstm', 'relaxedsimd-lstm']) await cp(new URL(`tesseract.js-core/tesseract-core-${n}.wasm.js`, nm), new URL(`ocr/tesseract-core-${n}.wasm.js`, out));
for (const l of ['ell', 'eng']) await cp(new URL(`@tesseract.js-data/${l}/4.0.0_best_int/${l}.traineddata.gz`, nm), new URL(`ocr/${l}.bin`, out));
console.log('Libraries copied to public/vendor');

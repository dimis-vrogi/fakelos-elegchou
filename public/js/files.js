// Gets a chosen file ready: photos are made smaller, PDFs are checked and read.
import { DATED, MAX_FILE, sniff } from './rules.js';
import { findExpiry } from './dates.js';

export class Problem extends Error {
  constructor(code, status) { super(code); this.code = code; this.status = status; }
}

const near = p => new URL(p, import.meta.url).href;
let lib;
const pdfjs = () => (lib ??= import('../vendor/pdf.js').then(m => { m.GlobalWorkerOptions.workerSrc = near('../vendor/pdf.worker.js'); return m; }).catch(() => { lib = null; throw new Problem('net'); }));

/** Opens a PDF for reading or drawing. The caller closes it with doc.loadingTask.destroy(). */
export async function openPdf(bytes) {
  const { getDocument } = await pdfjs();
  try {
    return await getDocument({ data: bytes.slice(), standardFontDataUrl: near('../vendor/pdf-fonts/'), wasmUrl: near('../vendor/pdf-wasm/'), verbosity: 0 }).promise;
  } catch (e) {
    throw new Problem(e?.name === 'PasswordException' ? 'locked' : 'broken');
  }
}

/** Draws one page on a canvas of about the given width in pixels. */
export async function drawPage(doc, number, width) {
  const page = await doc.getPage(number), base = page.getViewport({ scale: 1 }), viewport = page.getViewport({ scale: Math.min(4, width / base.width) }), canvas = document.createElement('canvas');
  canvas.width = Math.round(viewport.width); canvas.height = Math.round(viewport.height);
  await page.render({ canvas, viewport, background: '#fff' }).promise;
  page.cleanup();
  return canvas;
}

export const toJpeg = (canvas, quality = 0.86) => new Promise((yes, no) => canvas.toBlob(async b => (b ? yes(new Uint8Array(await b.arrayBuffer())) : no(new Problem('broken'))), 'image/jpeg', quality));

async function readPdf(bytes, item) {
  const doc = await openPdf(bytes);
  try {
    let text = '';
    if (DATED.includes(item)) for (let i = 1; i <= Math.min(6, doc.numPages); i++) text += (await (await doc.getPage(i)).getTextContent()).items.map(x => x.str + (x.hasEOL ? ' ' : '')).join(' ') + '\n';
    return { pages: doc.numPages, guess: text ? findExpiry(text) : null };
  } finally { doc.loadingTask.destroy(); }
}

async function decode(file) {
  try { return await createImageBitmap(file, { imageOrientation: 'from-image' }); } catch { /* some phones only manage it with an image element */ }
  const url = URL.createObjectURL(file);
  try { const img = new Image(); img.src = url; await img.decode(); return img; } catch { throw new Problem('type'); } finally { setTimeout(() => URL.revokeObjectURL(url), 5000); }
}

/** Draws the photo again at most 2,000 pixels wide or tall. That also drops the place and camera details. */
async function shrink(file) {
  const img = await decode(file), w = img.width || img.naturalWidth, h = img.height || img.naturalHeight, k = Math.min(1, 2000 / Math.max(w, h)), canvas = document.createElement('canvas');
  if (!w || !h) throw new Problem('broken');
  canvas.width = Math.round(w * k); canvas.height = Math.round(h * k);
  const c = canvas.getContext('2d');
  c.fillStyle = '#fff'; c.fillRect(0, 0, canvas.width, canvas.height); c.drawImage(img, 0, 0, canvas.width, canvas.height);
  img.close?.();
  return toJpeg(canvas);
}

/** Turns a photo a quarter to the right. */
export async function turnPhoto(bytes, type) {
  const img = await decode(new Blob([bytes], { type })), w = img.width || img.naturalWidth, h = img.height || img.naturalHeight, canvas = document.createElement('canvas'), c = canvas.getContext('2d');
  canvas.width = h; canvas.height = w;
  c.translate(h, 0); c.rotate(Math.PI / 2); c.drawImage(img, 0, 0);
  img.close?.();
  return toJpeg(canvas, 0.9);
}

/** @returns {{name, mime, bytes, pages, guess}} */
export async function prepare(file, item) {
  const mime = sniff(new Uint8Array(await file.slice(0, 1100).arrayBuffer()));
  if (mime === 'application/pdf') {
    if (file.size > MAX_FILE) throw new Problem('big');
    const bytes = new Uint8Array(await file.arrayBuffer());
    return { name: file.name, mime, bytes, ...(await readPdf(bytes, item)) };
  }
  if (!mime && !/^image\//.test(file.type) && !/\.(heic|heif|webp|avif)$/i.test(file.name)) throw new Problem('type');
  const bytes = await shrink(file);
  return { name: file.name.replace(/\.\w+$/, '') + '.jpg', mime: 'image/jpeg', bytes, pages: 1, guess: null };
}

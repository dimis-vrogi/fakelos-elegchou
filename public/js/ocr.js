// Reads the letters in a picture, Greek and Latin, on this device. The picture goes nowhere.
// The reader is about 7 MB. It is fetched the first time a photo or a scan needs it.
import reader from '../vendor/ocr/tesseract.js';
import { env } from './env.js';
import { Problem } from './files.js';

const near = p => new URL(`../vendor/ocr/${p}`, import.meta.url).href;
let worker = null, timer, queue = Promise.resolve();

async function start() {
  const langs = await Promise.all(['ell', 'eng'].map(async code => { 
    // claude.ai does not serve .bin files, so the preview has the same data as text.
    const words = env.mode === 'preview', r = await fetch(near(code + (words ? '.txt' : '.bin')));
    if (!r.ok) throw new Error(code);
    return { code, data: words ? Uint8Array.from(atob(await r.text()), c => c.charCodeAt(0)) : new Uint8Array(await r.arrayBuffer()) };
  }));
  return reader.createWorker(langs, 1, { workerPath: near('worker.js'), corePath: near('').replace(/\/$/, ''), workerBlobURL: false, cacheMethod: 'none', errorHandler: () => {} });
}

/** @param scattered for a label or a sign in a photo, where the words are not in lines */
export function recognise(canvas, scattered = false) {
  const work = queue.then(async () => {
    clearTimeout(timer);
    try { worker ??= await start(); } catch (e) { console.warn('reader:', e); throw new Problem('net'); }
    await worker.setParameters({ tessedit_pageseg_mode: scattered ? '11' : '3' });
    const { data } = await worker.recognize(canvas);
    // It takes a lot of memory, so it goes when nothing has come for a minute.
    timer = setTimeout(() => { worker?.terminate(); worker = null; }, 60_000);
    return data.text;
  });
  queue = work.catch(() => {});
  return work;
}

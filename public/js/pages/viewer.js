// Shows a document or a photo on top of the page.
import { env } from '../env.js';
import { drawPage, openPdf } from '../files.js';
import { readFile } from '../store.js';
import { Dialog, html, useEffect, useRef, useState } from '../ui.js';

export function Viewer({ file, onClose }) {
  const t = env.t, box = useRef(), [say, setSay] = useState(t.loading);
  useEffect(() => {
    let alive = true, doc, url;
    (async () => {
      try {
        const bytes = await readFile(file);
        if (!alive) return;
        if (file.mime !== 'application/pdf') {
          url = URL.createObjectURL(new Blob([bytes], { type: file.mime }));
          const img = Object.assign(new Image(), { src: url, alt: file.name }); await img.decode();
          if (alive) { box.current.append(img); setSay(''); }
          return;
        }
        doc = await openPdf(bytes);
        const width = Math.min(1600, box.current.clientWidth * Math.min(2, devicePixelRatio || 1));
        for (let i = 1; alive && i <= doc.numPages; i++) {
          const canvas = await drawPage(doc, i, width);
          canvas.setAttribute('role', 'img'); canvas.setAttribute('aria-label', t.p.pageOf(i, doc.numPages));
          if (alive) { box.current.append(canvas); setSay(i < doc.numPages ? t.loading : ''); }
        }
      } catch (e) { if (alive) setSay(t.err[e.code] || t.err.broken); }
    })();
    return () => { alive = false; doc?.loadingTask.destroy(); if (url) URL.revokeObjectURL(url); };
  }, []);
  return html`<${Dialog} title=${file.name} onClose=${onClose} t=${t} cls="viewer"><div class="sheets" ref=${box}></div>${say && html`<p class="note" role="status">${say}</p>`}<//>`;
}

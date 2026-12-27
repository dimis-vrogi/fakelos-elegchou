// Shows a document or a photo on top of the page.
import { env } from '../env.js';
import { drawPage, openPdf, turnPhoto } from '../files.js';
import { readFile, rewriteFile, toast } from '../store.js';
import { Dialog, Icon, html, useEffect, useRef, useState } from '../ui.js';

export function Viewer({ file, property, onClose }) {
  const t = env.t, box = useRef(), [say, setSay] = useState(t.loading), [turns, setTurns] = useState(0), [busy, setBusy] = useState(false), photo = file.mime !== 'application/pdf';
  useEffect(() => {
    let alive = true, doc, url;
    (async () => {
      try {
        const bytes = await readFile(file);
        if (!alive) return;
        if (photo) {
          url = URL.createObjectURL(new Blob([bytes], { type: file.mime }));
          const img = Object.assign(new Image(), { src: url, alt: file.name }); await img.decode();
          if (alive) { box.current.replaceChildren(img); setSay(''); }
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
  }, [turns]);
  const turn = async () => {
    setBusy(true);
    try { await rewriteFile(property, file, await turnPhoto(await readFile(file), file.mime)); setTurns(n => n + 1); } catch (e) { toast(e.code || 'any'); }
    setBusy(false);
  };
  return html`<${Dialog} title=${file.name} onClose=${onClose} t=${t} cls="viewer">${photo && property && html`<p class="tools"><button type="button" class="ghost" disabled=${busy} onClick=${turn}><${Icon} n="turn" />${t.f.turn}</button></p>`}<div class="sheets" ref=${box}></div>${say && html`<p class="note" role="status">${say}</p>`}<//>`;
}

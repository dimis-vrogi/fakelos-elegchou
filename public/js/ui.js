// The small set of parts that every page uses.
import { Fragment, h, render } from '../vendor/preact.js';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from '../vendor/hooks.js';
import htm from '../vendor/htm.js';

export const html = htm.bind(h);
export { Fragment, render, useEffect, useLayoutEffect, useMemo, useRef, useState };

const PATHS = {
  tick: 'M5 12.5l4.5 4.5L19 7', down: 'M6 9l6 6 6-6', back: 'M15 5l-7 7 7 7', plus: 'M12 5v14M5 12h14', minus: 'M5 12h14', close: 'M6 6l12 12M18 6L6 18',
  file: 'M7 3h7l4 4v14H7zM14 3v4h4', photo: 'M4 7h4l1.5-2h5L16 7h4v12H4zM12 16.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z', bin: 'M5 7h14M10 4h4M7 7l1 13h8l1-13M10 11v5M14 11v5',
  save: 'M12 4v11M7.5 11L12 15.5 16.5 11M5 20h14', open: 'M12 15.5v-11M7.5 8.5L12 4l4.5 4.5M5 20h14', turn: 'M19 12a7 7 0 11-2.3-5.2M17 3v4h-4', copy: 'M9 9h10v11H9zM5 15V4h10', print: 'M7 9V4h10v5M7 17H4v-7h16v7h-3M7 14h10v6H7z', date: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4', mail: 'M3 6h18v13H3zM3 7l9 7 9-7', send: 'M4 12l16-8-5 16-3.5-6.5z', person: 'M12 12a4 4 0 100-8 4 4 0 000 8zM4 21c.8-4 4-6 8-6s7.2 2 8 6',
};
export const Icon = ({ n }) => html`<svg class="icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d=${PATHS[n]} /></svg>`;

/** The mark in front of a requirement: ticked, half-full or empty. */
export const Mark = ({ state }) => html`<span class=${'mark ' + state} aria-hidden="true">${state === 'ok' && html`<${Icon} n="tick" />`}</span>`;

export const Field = ({ id, label, hint, value, onInput, type = 'text', wide, ...rest }) => html`
  <div class=${'field' + (wide ? ' wide' : '')}>
    <label for=${id}>${label}</label>
    <input id=${id} type=${type} value=${value ?? ''} onInput=${e => onInput(e.target.value)} aria-describedby=${hint ? id + '-h' : undefined} ...${rest} />
    ${hint && html`<small id=${id + '-h'}>${hint}</small>`}
  </div>`;

export const Check = ({ id, label, on, onChange }) => html`<label class="check" for=${id}><input id=${id} type="checkbox" checked=${!!on} onChange=${e => onChange(e.target.checked)} /><span>${label}</span></label>`;

export const Stepper = ({ id, label, value, onChange, max = 99 }) => {
  const v = value || 0, set = n => onChange(Math.max(0, Math.min(max, n)));
  return html`<div class="field stepper"><label for=${id}>${label}</label><div>
    <button type="button" class="step" aria-label=${'−1 ' + label} disabled=${v === 0} onClick=${() => set(v - 1)}><${Icon} n="minus" /></button>
    <input id=${id} type="number" inputmode="numeric" min="0" max=${max} value=${v} onInput=${e => set(Number.parseInt(e.target.value, 10) || 0)} />
    <button type="button" class="step" aria-label=${'+1 ' + label} onClick=${() => set(v + 1)}><${Icon} n="plus" /></button></div></div>`;
};

/** Copies text and says so on the button for two seconds. */
export function Copy({ text, t, onDone, cls = 'plain' }) {
  const [done, setDone] = useState(false);
  const copy = async () => {
    const value = typeof text === 'function' ? text() : text;
    try { await navigator.clipboard.writeText(value); } catch {
      const area = Object.assign(document.createElement('textarea'), { value }); // older browsers and strict frames
      area.className = 'offscreen'; document.body.append(area); area.select();
      const ok = document.execCommand('copy'); area.remove();
      if (!ok) return;
    }
    setDone(true); onDone?.(); setTimeout(() => setDone(false), 2000);
  };
  return html`<button type="button" class=${cls} onClick=${copy}>${done ? t.b.copied : t.b.copy}</button>`;
}

/** A dialog in the browser's own top layer: Escape closes it and focus stays inside. */
export function Dialog({ title, onClose, t, children, cls = '' }) {
  const ref = useRef();
  useEffect(() => { const d = ref.current, was = document.activeElement; d.showModal(); return () => { d.open && d.close(); was?.focus?.(); }; }, []);
  return html`<dialog ref=${ref} class=${cls} aria-label=${title} onClose=${onClose} onClick=${e => e.target === ref.current && ref.current.close()}>
    <div class="dialog-in"><header><h2>${title}</h2><button type="button" class="round" aria-label=${t.b.close} onClick=${() => ref.current.close()}><${Icon} n="close" /></button></header>${children}</div></dialog>`;
}

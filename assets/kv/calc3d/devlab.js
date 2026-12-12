// Shared pieces of the Calculo 3D reference pages (Milestone 3A.0, developer only): reading typed expressions,
// showing results with their kind, and the controls developers use to test the 3D view (drawing method, a simulated
// graphics reset). Finished explorers in Milestone 3A will reuse the first two; the developer controls stay here.
import * as S from '../calc/sym.js';
import { describe } from '../calc/result.js';
import { createView3d } from '../view3d/view3d.js';

export const $ = (s, r = document) => r.querySelector(s);
export const params = new URLSearchParams(location.search);

// The drawing method from the address (?renderer=ogl|three|canvas), for testing; the default is the view's own.
export function rendererChoice() { const r = params.get('renderer'); return ['ogl', 'three', 'canvas'].includes(r) ? r : 'auto'; }

// A text input for an expression: parsed on every change (debounced), errors shown beside it, the reading shown back
// ("Read as …") so a learner can see how "e^xy" was understood, and the domain conditions listed.
export function expressionInput(input, { variables, onChange, msg, readAs, conditions }) {
  let timer = null, last = null;
  const run = () => {
    try {
      const F = S.fromText(input.value, variables);
      input.removeAttribute('aria-invalid'); if (msg) msg.textContent = '';
      if (readAs) readAs.textContent = `Read as ${S.pretty(F.expr)}`;
      if (conditions) conditions.textContent = F.conditions.length ? `Defined where ${F.conditions.map(S.describeCondition).join('; ')}.` : 'Defined everywhere.';
      last = F; onChange(F);
    } catch (e) {
      input.setAttribute('aria-invalid', 'true'); if (msg) msg.textContent = e.message;
    }
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(run, 250); });
  input.addEventListener('change', () => { clearTimeout(timer); run(); });
  run();
  return { get current() { return last; }, set(v) { input.value = v; run(); } };
}

// A readout line: the label and the result in words (exact, ≈ with method, or why there is no number).
export function show(el, result) { el.textContent = describe(result); el.dataset.kind = result.kind; }

// Coordinates snapped to a grid of step (0.05 by default) and written as decimals, so a point moved by keyboard or
// by dragging is evaluated exactly at a decimal point rather than at a float that only looks like one.
export const snap = (x, step = 0.05) => Math.round(x / step) * step;
export const dec = (x, places = 2) => { const s = (Math.round(x * 10 ** places) / 10 ** places).toFixed(places).replace(/\.?0+$/, ''); return s === '-0' ? '0' : s; };

// The 3D view, plus the developer controls under it.
export async function view3d(el, opts) {
  const view = await createView3d(el, { backend: rendererChoice(), ...opts });
  const box = document.createElement('div'); box.className = 'c3-devtools';
  box.innerHTML = `<label>Drawing method <select class="c3-renderer"><option value="ogl">WebGL, OGL</option><option value="three">WebGL, three.js</option><option value="canvas">Canvas 2D (fallback)</option></select></label>
<button type="button" class="kv-btn kv-btn--quiet c3-lose">Simulate a graphics reset</button> <span class="c3-backend" aria-live="polite"></span>`;
  el.after(box);
  window.kvView3d = view;   // developer pages only: lets tests and the benchmark runner reach the view
  const sel = $('.c3-renderer', box), info = $('.c3-backend', box), lose = $('.c3-lose', box);
  const refresh = () => { const i = view.info(); sel.value = i.backend; info.textContent = `Drawing with ${i.backend === 'canvas' ? 'Canvas 2D' : `WebGL ${i.webgl} (${i.backend})`}.`; lose.disabled = i.backend === 'canvas'; };
  view.on('backend', refresh); refresh();
  sel.addEventListener('change', async () => { await view.useBackend(sel.value); refresh(); });
  lose.addEventListener('click', () => {
    const c = el.querySelector('canvas'), gl = c && (c.getContext('webgl2') || c.getContext('webgl'));
    const ext = gl && gl.getExtension('WEBGL_lose_context');
    if (!ext) { info.textContent = 'This browser cannot simulate a graphics reset.'; return; }
    ext.loseContext(); setTimeout(() => ext.restoreContext(), 1000);
  });
  return view;
}

export function setText(el, text) { if (el && el.textContent !== text) el.textContent = text; }

// What a sampled graph leaves out, in words, for a page's notes and description. Each category is a different
// reason (sample.js): undefined somewhere in the cell, not decided, outside the window, a sampled jump, or drawn but
// possibly hiding detail finer than the grid.
export function gridNotes(g, windowText) {
  const out = [], drawn = g.cells.reduce((a, b) => a + b, 0), cells = (k) => `${k} cell${k === 1 ? '' : 's'}`;
  if (g.excluded) out.push(`${cells(g.excluded)} not drawn because f is undefined somewhere in ${g.excluded === 1 ? 'it' : 'them'}${g.domainEdge ? '; at the edge of f’s domain the surface stops up to one cell short of it' : ''}`);
  if (!drawn && g.domainEdge) out.push('f is defined only on regions too small for this grid to draw; a finer mesh may show them');
  if (g.unresolved) out.push(`${cells(g.unresolved)} not drawn because it could not be decided whether f is defined throughout ${g.unresolved === 1 ? 'it' : 'them'}`);
  if (g.broken) out.push(`${cells(g.broken)} not drawn because f jumps across ${g.broken === 1 ? 'it' : 'them'}`);
  if (g.clipped) out.push(`${cells(g.clipped)} outside the window ${windowText}, not drawn`);
  if (g.underResolved) out.push(`${g.underResolved} drawn cell${g.underResolved === 1 ? '' : 's'} may hide detail finer than the grid, such as a narrow peak or a fast oscillation; a finer mesh shows more`);
  return out;
}

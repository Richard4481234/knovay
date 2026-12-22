// Shared pieces of the Calculo 3D explorers (Milestone 3A): the 3D view, reading typed expressions and exact numbers,
// investigations kept in the lab's own progress store, shareable links, and announcements. No mathematics lives here
// (assets/kv/calc/ holds it). The developer controls of the 3A.0 reference pages (devlab.js) are not used here.
import * as S from '../calc/sym.js';
import { coordinate } from '../calc/evaluate.js';
import { sig, describe as describeResult } from '../calc/result.js';
import { createView3d } from '../view3d/view3d.js';
import { investigations as listUI } from '../la/ui.js';

export const LAB = 'calculo-3d';
export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const params = new URLSearchParams(typeof location !== 'undefined' ? location.search : '');
export { sig };

// The drawing method: WebGL (OGL) unless the address asks for the Canvas 2D fallback (?renderer=canvas, used by the
// tests and by anyone who wants the simpler drawing). The three.js comparison backend is not offered on explorer
// pages: it stays on the developer reference pages until the device testing is complete.
export function rendererChoice() { return params.get('renderer') === 'canvas' ? 'canvas' : 'auto'; }
// reuse: the view this one replaces, if any. It is reset in place (same canvas and WebGL context, which are slow to
// create) instead of being destroyed and built again; the result is the same as a new view (Milestone 3B).
export async function explorerView(el, opts, reuse = null) {
  const view = reuse && !reuse.destroyed ? reuse.reset({ backend: rendererChoice(), ...opts }) : await createView3d(el, { backend: rendererChoice(), ...opts });
  window.kvView3d = view;   // read by the browser tests and the benchmark runner; it changes nothing on its own
  return view;
}

// ---------------------------------------------------------------- numbers and text
export const setText = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
export const snap = (x, step = 0.05) => Math.round(x / step) * step;
export const dec = (x, places = 2) => { const s = (Math.round(x * 10 ** places) / 10 ** places).toFixed(places).replace(/\.?0+$/, ''); return s === '-0' ? '0' : s.replace('-', '−'); };
// "1/2" → text the engine reads back exactly; dec() of a snapped decimal is exact as a decimal
export const exactText = (x, places = 2) => dec(x, places).replace('−', '-');
export const approx = (x, d = 6) => (Number.isFinite(x) ? `≈${sig(x, d)}` : 'undefined');
// a vector's components, with any component below 10⁻¹² of the largest shown as 0 (rounding noise, not a value)
export const vecText = (v, d = 4) => { const m = Math.max(...v.map((x) => (Number.isFinite(x) ? Math.abs(x) : 0))); return `(${v.map((x) => (Number.isFinite(x) ? sig(Math.abs(x) < 1e-12 * m ? 0 : x, d) : 'undefined')).join(', ')})`; };
export const pretty = (node) => S.pretty(node);

// ---------------------------------------------------------------- inputs
// A typed expression: parsed on every change (debounced), errors beside it, the reading shown back, and the domain
// conditions listed. onChange(F, { byLearner }) runs only for a valid expression.
export function expressionInput(input, { variables, onChange, onInvalid, msg, readAs, conditions }) {
  let timer = null, last = null, ran = null;
  // The browser also fires 'change' when the field loses focus after typing, for instance when the learner clicks
  // Cancel: the same text is not read again, so a cancelled calculation is not started again by that click (3C).
  const fresh = () => input.value !== ran;
  const run = (byLearner) => {
    ran = input.value;
    try {
      const F = S.fromText(input.value, variables);
      input.removeAttribute('aria-invalid'); if (msg) msg.textContent = '';
      if (readAs) readAs.textContent = `Read as ${S.pretty(F.expr)}`;
      if (conditions) conditions.textContent = F.conditions.length ? `Defined where ${F.conditions.map(S.describeCondition).join('; ')}.` : 'Defined everywhere.';
      last = F; onChange(F, { byLearner });
    } catch (e) {
      input.setAttribute('aria-invalid', 'true');
      if (readAs) readAs.textContent = '';
      if (conditions) conditions.textContent = '';
      if (msg) msg.textContent = e.message + (last && !onInvalid ? ' The view still uses the last valid expression.' : '');
      if (onInvalid) onInvalid();
    }
  };
  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { if (fresh()) run(true); }, 300); });
  input.addEventListener('change', () => { clearTimeout(timer); if (fresh()) run(true); });
  run(false);
  return { get current() { return last; }, set(v, byLearner = false) { input.value = v; run(byLearner); } };
}
// An exact number (a constant expression: 3, −2/5, 0.25, sqrt(2), 2pi/3): returns { node, value } or an error.
export function readNumber(text, { name = 'This entry' } = {}) {
  const s = String(text == null ? '' : text).trim();
  if (!s) return { error: `${name}: type a number` };
  const c = coordinate(s);
  if (c.error) return { error: `${name}: ${c.error}` };
  if (!c.node) return { error: `${name}: not an exact number` };
  const value = S.toFloat(c.node, {});
  if (!Number.isFinite(value)) return { error: `${name}: not a finite number` };
  if (Math.abs(value) > 1e6) return { error: `${name}: keep numbers below a million in size` };
  return { node: c.node, value, text: s };
}

// ---------------------------------------------------------------- progress and investigations
// Kept only in this browser, in the lab's own entry ("kv-learn:lab:calculo-3d"); Linearia's progress is never read
// or written here. Nothing is sent anywhere.
export async function labProgress(explorer) {
  try {
    const [{ createLabStore }, { browserStorage }] = await Promise.all([import('../learn/labstore.js'), import('../learn/progress.js')]);
    const { storage, persistent } = browserStorage(), P = createLabStore(LAB, storage);
    P.visit(explorer);
    return { done: (id) => P.done(explorer, id), complete: (id) => P.complete(explorer, id), notice: P.notice(), persistent, status: P.status };
  } catch (e) {
    const mem = new Set();
    return { done: (id) => mem.has(id), complete: (id) => mem.add(id), notice: null, persistent: false, status: () => 'not-saved' };
  }
}
// Investigations complete only from the learner's own actions (never on load or from an example alone): pages call
// the returned check(state, byLearner) after every change, with byLearner false for presets and links.
export async function setupInvestigations(explorer, list) {
  const root = $('.la-invs') || document, P = await labProgress(explorer);
  const note = $('#c3-inv-note');
  if (note) {
    const t = [];
    if (!P.persistent) t.push('Progress cannot be saved in this browser (storage is blocked), so it lasts only for this visit.');
    if (P.notice === 'damaged') t.push('Saved progress in this browser could not be read, so it starts fresh; a copy was kept.');
    if (P.notice === 'newer') t.push('Saved progress came from a newer version of Knovay and could not be used here.');
    note.textContent = t.join(' '); note.hidden = !t.length;
  }
  return listUI(root, list, P, (msg) => announce(msg));
}

// ---------------------------------------------------------------- announcements and links
export function announce(text) { const live = $('#c3-live'); if (!live) return; live.textContent = ''; setTimeout(() => { live.textContent = text; }, 40); }
// The fragment the page was opened with, kept before any page code runs: a page's first drawing writes its own
// state into the address, and it can finish before the page reads the link (3B.1: found by CI, A2 opened from a link
// sometimes showed its first example instead). Each explorer reads the link once, at startup.
const OPENED_HASH = typeof location === 'undefined' ? '' : location.hash;
// Read the fragment the page was opened with ("#k=v&k=v"), defensively: at most 600 characters, keys of lower-case letters.
export function readHash() {
  const out = new Map(), h = OPENED_HASH;
  if (!h || h.length < 2 || h.length > 600) return out;
  for (const part of h.slice(1).split('&')) {
    const i = part.indexOf('='); if (i < 1) continue;
    const k = part.slice(0, i); if (!/^[a-z]{1,8}$/.test(k) || out.has(k)) continue;
    try { out.set(k, decodeURIComponent(part.slice(i + 1).replace(/\+/g, ' ')).slice(0, 300)); } catch (e) { /* ignored */ }
  }
  return out;
}
export function writeHash(state) {
  const h = '#' + Object.entries(state).filter(([, v]) => v != null && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(Array.isArray(v) ? v.join(',') : v)}`).join('&');
  try { history.replaceState(null, '', h); } catch (e) { /* a sandboxed page may refuse */ }
}
// "Copy a link" buttons: the address with the current state in its fragment.
export function linkButton(btn, status) {
  if (!btn) return;
  btn.addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(location.href); setText(status, 'Link copied. It opens this page with what you set.'); }
    catch (e) { setText(status, `Copy this link: ${location.href}`); }
  });
}
// Example buttons ("chips").
export function chips(el, list, onPick) {
  for (const item of list) {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'la-chip'; b.textContent = item.name;
    b.addEventListener('click', () => onPick(item)); el.append(b);
  }
}

// What a sampled graph leaves out, in words (calc/sample.js says what each kind of cell means). A gap at the edge of
// the domain is the grid's, not the function's: an excluded curve or point has no thickness.
export function gridNotes(g, windowText) {
  const out = [], drawn = g.cells.reduce((a, b) => a + b, 0), cells = (k) => `${k} cell${k === 1 ? '' : 's'}`;
  if (g.excluded) out.push(`${cells(g.excluded)} not drawn because f is undefined somewhere in ${g.excluded === 1 ? 'it' : 'them'}${g.domainEdge ? '; at the edge of f’s domain the surface stops up to one cell short of it (the gap is the grid’s, not the function’s)' : ''}`);
  if (!drawn && g.domainEdge) out.push('f is defined only on regions too small for this grid to draw');
  if (g.unresolved) out.push(`${cells(g.unresolved)} not drawn because it could not be decided whether f is defined throughout ${g.unresolved === 1 ? 'it' : 'them'}`);
  if (g.broken) out.push(`${cells(g.broken)} not drawn because f jumps across ${g.broken === 1 ? 'it' : 'them'}`);
  if (g.clipped) out.push(`${cells(g.clipped)} reach${g.clipped === 1 ? 'es' : ''} beyond the window ${windowText}, so the surface is cut off there`);
  if (g.underResolved) out.push(`${g.underResolved} drawn cell${g.underResolved === 1 ? '' : 's'} may hide detail finer than the grid, such as a narrow peak or a fast oscillation`);
  return out;
}
// Does a point satisfy every domain condition (floating point, for shading and sampling, never for exact claims)?
export function conditionTester(conditions, order = ['x', 'y']) {
  const tests = conditions.map((c) => ({ rel: c.rel, g: S.compileFloat({ expr: c.expr, conditions: [], variables: order }, order) }));
  return (p) => tests.every(({ rel, g }) => { const v = g(p); if (!Number.isFinite(v)) return false; return rel === '>0' ? v > 0 : rel === '>=0' ? v >= 0 : rel === '!=0' ? v !== 0 : rel === '[-1,1]' ? v >= -1 && v <= 1 : false; });
}

// A result for a readout: as result.describe, except that an exact value whose written form is long (an exact
// expression the engine cannot simplify, such as one with sin(1) and cos(1) in it) is shown by its decimal, marked ≈
// and said to come from the exact expression.
export function shortResult(r, max = 36) {
  const t = describeResult(r);
  if (r.kind === 'exact' && t.length > max && Number.isFinite(r.value)) return `≈${sig(r.value, 6)} (from an exact expression too long to show)`;
  return t;
}
// A point marked in the view: a dot centred on it, and its name beside it.
export const markPoint = (p, text) => [{ position: p, text: '●', dx: -4.5, dy: 5, cls: 'c3-dot' }, ...(text ? [{ position: p, text }] : [])];

// A table of values (the drawing's numbers as text), inside a <details> the page provides: rows × columns, each cell
// filled by cell(row, column). Used for f on a grid of points and for r(t) at evenly spaced t.
export function valueTable(el, { caption, rowHead, colHead, rows, cols, cell }) {
  if (!el) return;
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  el.innerHTML = `<table class="c3-table c3-values"><caption>${esc(caption)}</caption><thead><tr><th scope="col">${esc(rowHead)} \\ ${esc(colHead)}</th>${cols.map((c) => `<th scope="col">${esc(c.label)}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr><th scope="row">${esc(r.label)}</th>${cols.map((c) => `<td>${esc(cell(r, c))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}

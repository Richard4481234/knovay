// Shared page helpers for the linear algebra lab: reading entries, showing numbers (exact or marked "≈"), matrices,
// announcements, and local progress for the explorers' investigations. No mathematics lives here (see linalg.js).

import { Q, parseExact } from './rational.js';
import { evaluate as evalApprox } from '../learn/expr.js';
import { sci } from './numeric.js';

export const $ = (sel, root = document) => root.querySelector(sel);
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
export function h(tag, attrs = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k === 'class') el.className = v; else if (k === 'text') el.textContent = v; else if (k.startsWith('on')) el.addEventListener(k.slice(2), v); else el.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) el.append(c.nodeType ? c : String(c));
  return el;
}

// ------------------------------------------------------------------ numbers

// A value is a Q (exact) or a JS number (approximate). isExact tells them apart.
export const isExact = (x) => x instanceof Q;
const MINUS = '−';
// "≈0.866": three significant decimals after the point is enough to read a picture; exact values never get "≈".
// Scale-aware since Milestone 2C: 10^−8 prints as "≈1 × 10⁻⁸", not "≈0". Only an exactly computed 0 prints as "≈0";
// whether a tiny value should count as zero depends on the matrix it belongs to, and the pages say that separately.
export function approxText(x, digits = 3) {
  if (Number.isNaN(x)) return 'undefined';
  if (!Number.isFinite(x)) return x > 0 ? '≈∞' : '≈' + MINUS + '∞';
  if (x === 0) return '≈0';
  const ax = Math.abs(x);
  if (ax >= 1e-3 && ax < 1e6) return '≈' + (x < 0 ? MINUS : '') + String(Number(ax.toFixed(digits)));   // computed from approximations, so always marked, even when it looks whole
  return '≈' + sci(x, digits);
}
// Exact values as fractions ("−3/4") or, when asked and possible, as exact decimals ("−0.75").
export function numText(x, { decimals = false } = {}) {
  if (isExact(x)) return (decimals && x.toExactDecimal()) || x.toString();
  return approxText(x);
}
// Words for screen readers: "minus 3 over 4", "about 0.866".
export function numSpeech(x) {
  if (isExact(x)) { const s = x.toString().replace('−', 'minus '); return x.isInteger() ? s : s.replace('/', ' over '); }
  // "≈−2.5 × 10⁻¹²" is read as "about minus 2.5 times 10 to the power minus 12": superscripts are not read reliably
  const t = approxText(x).replace(/ × 10([⁻⁰¹²³⁴⁵⁶⁷⁸⁹]+)/, (m, e) => ' times 10 to the power ' + [...e].map((k) => (k === '⁻' ? 'minus ' : '⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(k))).join('')).replace('∞', 'infinity');
  return t.startsWith('≈') ? 'about ' + t.slice(1).replace('−', 'minus ') : t.replace('−', 'minus ');
}
// A number as HTML: integers plain, fractions stacked, approximations with ≈.
export function numHTML(x, opts = {}) {
  if (isExact(x) && !x.isInteger() && !(opts.decimals && x.toExactDecimal())) {
    const neg = x.sign() < 0, a = x.abs();
    // The stacked digits are drawn by CSS from data attributes, so the page's text (for screen readers, copying and
    // searching) is just "−3/4".
    return `<span class="la-q"><span class="la-vh">${neg ? '−' : ''}${a.n}/${a.d}</span><span class="la-qv" aria-hidden="true" data-s="${neg ? '−' : ''}"><span class="la-frac" data-n="${a.n}" data-d="${a.d}"></span></span></span>`;
  }
  return `<span class="la-q${isExact(x) ? '' : ' la-approx'}">${numText(x, opts)}</span>`;
}
// Read what a learner typed. Rational input (3, −2/5, 0.25, (1/3+1/6)·2) is exact; with allowApprox, expressions
// such as sqrt(2)/2 or cos(30°)… become approximate numbers, marked as such.
export function readEntry(text, { allowApprox = false } = {}) {
  const s = String(text == null ? '' : text).trim();
  if (!s) return { ok: false, error: 'Type a number' };
  const r = parseExact(s);
  if (r.ok) return { ok: true, value: r.value, exact: true };
  if (r.inexact && allowApprox) {
    try {
      const v = evalApprox(s.replace(/(\d+(?:\.\d+)?)\s*°/g, '($1*pi/180)'), {});
      if (Number.isFinite(v) && Math.abs(v) < 1e9) return { ok: true, value: v, exact: false };
      return { ok: false, error: Number.isNaN(v) ? 'That is not a real number' : 'That number is too large: approximate entries must stay below 10⁹ in size' };
    } catch (e) { return { ok: false, error: e.message || 'Not a number' }; }
  }
  if (r.inexact) return { ok: false, error: 'Exact values only here: use whole numbers, fractions such as 2/3, or decimals' };
  return { ok: false, error: r.error };
}
// The field to use for a set of values: exact when every value is a Q.
export const allExact = (vals) => vals.flat(Infinity).every(isExact);

// ------------------------------------------------------------------ matrices on the page

// A bracketed matrix as an HTML table. opts: label (for screen readers), aug (index of the column after the bar),
// pivots [[row, col]…], cls (extra class), decimals.
export function matrixHTML(M, opts = {}) {
  const piv = new Set((opts.pivots || []).map(([i, j]) => `${i},${j}`));
  const rows = M.map((r, i) => `<tr>${r.map((x, j) => `<td class="${[opts.aug === j ? 'la-aug' : '', piv.has(`${i},${j}`) ? 'la-pivot' : '', opts.rowClass ? opts.rowClass(i) : ''].filter(Boolean).join(' ')}">${numHTML(x, opts)}</td>`).join('')}</tr>`).join('');
  const label = opts.label ? ` aria-label="${opts.label}, ${M.length} by ${M[0].length}"` : '';
  return `<table class="la-matrix${opts.cls ? ' ' + opts.cls : ''}"${label}><tbody>${rows}</tbody></table>`;
}
export const vectorHTML = (v, opts) => matrixHTML(v.map((x) => [x]), opts);

// A polite live region; updates are debounced so dragging does not flood a screen reader.
export function announcer(el, delay = 700) {
  let t = null, last = '';
  return (text, now = false) => {
    clearTimeout(t);
    const go = () => { if (text !== last) { el.textContent = text; last = text; } };
    if (now) go(); else t = setTimeout(go, delay);
  };
}
export const reduceMotion = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

// ------------------------------------------------------------------ investigations and local progress

// The explorers keep which investigations a learner completed in the same browser store as the guided lessons
// (localStorage "kv-learn", see learn/progress.js), under labs.<explorer>. Nothing is sent anywhere.
export async function labProgress(explorer) {
  try {
    const { createProgress, browserStorage } = await import('../learn/progress.js');
    const P = createProgress(browserStorage().storage);
    return {
      done: (id) => P.labDone(explorer, id),
      complete: (id) => P.labComplete(explorer, id),
      visit: () => P.labVisit(explorer),
      list: () => P.labState(explorer),
      notice: P.notice,
    };
  } catch {
    const mem = new Set();
    return { done: (id) => mem.has(id), complete: (id) => mem.add(id), visit: () => {}, list: () => ({ visited: null, done: {} }), notice: null };
  }
}
// Investigations: each has { id, when(state) }, and completes only after the learner changed something (never on
// page load or from a preset alone, unless the investigation says presets count).
export function investigations(root, list, progress, announce) {
  const items = new Map(list.map((x) => [x.id, x]));
  for (const x of list) mark(x.id, progress.done(x.id));
  function mark(id, done) {
    const li = root.querySelector(`[data-inv="${id}"]`); if (!li) return;
    li.classList.toggle('is-done', !!done);
    const st = li.querySelector('.la-inv-status'); if (st) st.textContent = done ? 'Done' : 'Not done yet';
  }
  return (state, byLearner) => {
    if (!byLearner) return;
    for (const [id, x] of items) {
      if (progress.done(id)) continue;
      let ok = false; try { ok = !!x.when(state); } catch { ok = false; }
      if (ok) { progress.complete(id); mark(id, true); announce && announce(`Investigation done: ${x.title}`, true); }
    }
  };
}

// Secondary readouts and explanations (Milestone 2C, interface): <details data-collapse-phone open> stays open on
// wider screens and starts closed on phones, where the page is long. The summary names what is inside, and
// nothing essential (the matrix, the main readouts, the drawing) is ever put in one.
export function collapseOnPhones(root = document, query = '(max-width: 600px)') {
  if (!matchMedia(query).matches) return;
  for (const d of root.querySelectorAll('details[data-collapse-phone]')) d.open = false;
}

// "Enlarge" for a drawing (Milestone 2C, interface): the figure fills the screen, which helps on a phone held
// sideways. Not a dialog: the drawing stays the same live element, so its handles and readouts keep working. Esc or
// the same button returns it, and focus goes back to the button. The button sits inside the figure, so it is
// reachable in both states.
export function expandable(fig, { name = 'drawing' } = {}) {
  if (!fig || fig.querySelector('.la-expand')) return;
  const btn = document.createElement('button');
  btn.type = 'button'; btn.className = 'kv-btn kv-btn--quiet la-btn-sm la-expand';
  const set = (on) => {
    fig.classList.toggle('la-expanded', on); document.documentElement.classList.toggle('la-has-expanded', on);
    btn.textContent = on ? 'Back to the page' : 'Enlarge'; btn.setAttribute('aria-pressed', String(on));
    btn.setAttribute('aria-label', on ? `Return the ${name} to the page` : `Enlarge the ${name} to fill the screen`);
  };
  btn.addEventListener('click', () => { set(!fig.classList.contains('la-expanded')); btn.focus(); });
  fig.addEventListener('keydown', (e) => { if (e.key === 'Escape' && fig.classList.contains('la-expanded')) { set(false); btn.focus(); } });
  set(false);
  fig.prepend(btn);
}

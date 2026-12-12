// "A new coordinate system" (Milestone 2C): a basis b₁ = (p, q), b₂ = (r, s), the fixed vector v = (3, 1) and a chosen
// map A. The drawing keeps v where it is (changing coordinates never moves a vector), draws the grid that B makes,
// the walk c₁·b₁ then c₂·b₂ that reaches v, and A·b₁, A·b₂ as thin arrows: when [A]_B is diagonal, each A·bᵢ lies
// along its bᵢ. Exact, through models.basis2 and Linearia's engine; a dependent basis is reported, never inverted.
import { SIMS } from './manifest.js';
import { basis2, BASIS_MAPS, BASIS_V } from '../models.js';
import { h, fmt, numberControl, choiceControl, readouts, adapter } from './common.js';
import { createPlane, gridMarkup, tickMarkup, imageGridMarkup, arrowMarkup, labelMarkup, polylineMarkup, addHandle } from '../../la/plane.js';

const M = SIMS.basis2;
const NS = 'http://www.w3.org/2000/svg';
// whole numbers and halves print exactly; anything else to two decimals
const fq = (x) => { const r = Math.round(x * 100) / 100; return fmt(r, Number.isInteger(r) ? 0 : Number.isInteger(r * 2) ? 1 : 2); };
const LABELS = { sym: 'A = [[2, 1], [1, 2]]', upper: 'A = [[3, 1], [0, 2]]', shear: 'A = [[1, 1], [0, 1]] (a shear)' };

export function mount(slotParent, init = {}) {
  const values = { p: 1, q: 0, r: 0, s: 1, map: 'sym', ...init };
  const root = h('div', { class: 'kl-sim kl-sim--basis' });
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ class: 'kl-sim-svg la-plane', viewBox: '0 0 600 600', role: 'group', 'aria-labelledby': 'kl-bs-title', 'aria-describedby': 'kl-bs-desc' })) svg.setAttribute(k, v);
  svg.innerHTML = '<title id="kl-bs-title">The vector v, the basis b₁, b₂ and the grid it makes</title><desc id="kl-bs-desc"></desc>';
  const P = createPlane(svg, { range: 4, layers: ['grid0', 'grid1', 'lines', 'vectors', 'labels'] });
  const c = {};
  for (const k of ['p', 'q', 'r', 's']) c[k] = numberControl(k, M.controls[k], values[k], (v) => c[k].onInput(v));
  c.map = choiceControl('map', M.controls.map, values.map, (v) => c.map.onInput(v), LABELS);
  const ro = readouts([['detP', 'det P (P has columns b₁, b₂)'], ['c1', 'Coordinates of v in B'], ['m11', 'Matrix of A in B: P⁻¹AP'], ['diag', 'Is it diagonal?']], 'v and A in the basis B');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, svg), h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((x) => x.el)), ro.el), live);
  slotParent.append(root);

  const mapOf = (st) => BASIS_MAPS[st.map].M;
  const app = (A, x) => [A[0][0] * x[0] + A[0][1] * x[1], A[1][0] * x[0] + A[1][1] * x[1]];
  function draw(st) {
    P.set('grid0', gridMarkup(P, { cls: 'la-grid la-grid-soft' }) + tickMarkup(P, 1));
    const b1 = [st.p, st.q], b2 = [st.r, st.s];
    P.set('grid1', imageGridMarkup(P, b1, b2, { rank: st.indep ? 2 : (Math.hypot(...b1) + Math.hypot(...b2) > 0 ? 1 : 0), cls: 'la-b-grid' }).markup);
    const A = mapOf(st), vec = [], lab = [];
    if (st.indep) {
      const mid = [st.c1 * b1[0], st.c1 * b1[1]];
      P.set('lines', polylineMarkup(P, [[0, 0], mid, BASIS_V], 'la-path-b'));
    } else P.set('lines', '');
    vec.push(arrowMarkup(P, [0, 0], app(A, b1), 'la-arrow la-c1 la-thin', { head: 10, width: 5 }), arrowMarkup(P, [0, 0], app(A, b2), 'la-arrow la-c2 la-thin', { head: 10, width: 5 }));
    vec.push(arrowMarkup(P, [0, 0], b1, 'la-arrow la-c1'), arrowMarkup(P, [0, 0], b2, 'la-arrow la-c2'), arrowMarkup(P, [0, 0], BASIS_V, 'la-arrow la-v'));
    lab.push(labelMarkup(P, b1, 'b₁', 'la-label la-label-c1', b1), labelMarkup(P, b2, 'b₂', 'la-label la-label-c2', b2), labelMarkup(P, BASIS_V, 'v', 'la-label la-label-v', BASIS_V));
    lab.push(labelMarkup(P, app(A, b1), 'A·b₁', 'la-label la-label-c1', app(A, b1)), labelMarkup(P, app(A, b2), 'A·b₂', 'la-label la-label-c2', app(A, b2)));
    P.set('vectors', vec.join('')); P.set('labels', lab.join(''));
    handles.forEach((hd) => hd.place());
    svg.querySelector('desc').textContent = describe(st);
  }
  const mtx = (st) => `[[${fq(st.m11)}, ${fq(st.m12)}], [${fq(st.m21)}, ${fq(st.m22)}]]`;
  const describe = (st) => `b₁ = (${fmt(st.p, 1)}, ${fmt(st.q, 1)}), b₂ = (${fmt(st.r, 1)}, ${fmt(st.s, 1)}). ${st.indep ? `v = (3, 1) has coordinates (${fq(st.c1)}, ${fq(st.c2)}) in B. The matrix of A in B is ${mtx(st)}${st.diag ? ', which is diagonal' : ''}.` : 'b₁ and b₂ are dependent, so they are not a basis: no coordinates.'}`;
  const F = {
    detP: (st) => (st.indep ? fq(st.detP) : '0: b₁ and b₂ are dependent, not a basis'),
    c1: (st) => (st.indep ? `(${fq(st.c1)}, ${fq(st.c2)}): v = ${fq(st.c1)}·b₁ + ${fq(st.c2)}·b₂` : 'none (not a basis)'),
    m11: (st) => (st.indep ? mtx(st) : 'none (P has no inverse)'),
    diag: (st) => (!st.indep ? '–' : st.diag ? 'yes: b₁ and b₂ are eigenvectors of A' : 'no'),
  };
  const ad = adapter({ root, controls: c, values, ro, compute: (v) => basis2(v), draw, describe, readout: (st) => ro.update(st, F) });
  const locked = new Set();
  const snap = (pt) => pt.map((x) => Math.max(-3, Math.min(3, Math.round(x * 2) / 2)));
  const handles = [['p', 'q', 'la-h-c1', 'Tip of b₁'], ['r', 's', 'la-h-c2', 'Tip of b₂']].map(([kx, ky, cls, name]) => addHandle(P, svg, {
    cls, get: () => (locked.has(kx) || locked.has(ky) ? null : [values[kx], values[ky]]),
    label: (pt) => `${name}, now at (${fmt(pt[0], 1)}, ${fmt(pt[1], 1)}). Drag it, or use the arrow keys (steps of one half).`,
    snap, keyStep: () => 0.5,
    set: (pt, how) => { if (how === 'end') return; values[kx] = pt[0]; values[ky] = pt[1]; ad.update(true); },
  }));
  const lock0 = ad.lock, unlock0 = ad.unlock;
  ad.lock = (keys) => { keys.forEach((k) => locked.add(k)); lock0(keys); handles.forEach((hd) => hd.place()); };
  ad.unlock = (keys) => { keys.forEach((k) => locked.delete(k)); unlock0(keys); handles.forEach((hd) => hd.place()); };
  ad.update(false);
  return ad;
}

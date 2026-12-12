// "Which directions matter most?" (Milestone 2D). Two parts, chosen by the lesson with `view`:
//   turn: a 2 × 2 matrix and a unit vector v that the learner turns (drag its tip round the circle, or the slider).
//         The drawing shows v, A·v and the image of the unit circle, an ellipse. The learner looks for the directions
//         stretched most and least; the singular directions and the eigen-directions are drawn only when the lesson
//         allows it, and a matrix without real eigenvalues gets no eigen-lines.
//   rank: a 6 × 6 picture of 0s and 1s and its rank k approximation, with the error and the energy kept.
// Through models.svd2: σ from a cancellation-free 2 × 2 formula, the picture's rank decided exactly.
import { SIMS } from './manifest.js';
import { svd2, SVD_PICS } from '../models.js';
import { h, fmt, numberControl, flagControl, choiceControl, readouts, adapter } from './common.js';
import { createPlane, gridMarkup, tickMarkup, arrowMarkup, labelMarkup, lineMarkup, polylineMarkup, fmtSvg, addHandle } from '../../la/plane.js';
import { svd } from '../../la/numeric.js';
import { eig2 } from '../../la/eig2.js';
import { EXACT } from '../../la/linalg.js';
import { Q } from '../../la/rational.js';

const M = SIMS.svd2;
const NS = 'http://www.w3.org/2000/svg';
const LABELS = { turn: 'Turning a vector', rank: 'A picture, rebuilt', cross: SVD_PICS.cross.name, stripes: SVD_PICS.stripes.name, face: SVD_PICS.face.name };
const f3 = (x) => fmt(x, 3);

export function mount(slotParent, init = {}) {
  const values = { view: 'turn', a: 3, b: 0, c: 4, d: 5, theta: 0, showSV: false, showEig: false, pic: 'cross', k: 1, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--svd' });
  const uid = Math.random().toString(36).slice(2, 7);
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ class: 'kl-sim-svg la-plane', viewBox: '0 0 600 600', role: 'group', 'aria-labelledby': `kl-sv-${uid}-t`, 'aria-describedby': `kl-sv-${uid}-d` })) svg.setAttribute(k, v);
  svg.innerHTML = `<title id="kl-sv-${uid}-t">A unit vector v, A·v, and the ellipse that A makes of the unit circle</title><desc id="kl-sv-${uid}-d"></desc>`;
  const pics = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ class: 'kl-sim-svg la-bars', viewBox: '0 0 600 330', role: 'img', 'aria-labelledby': `kl-sp-${uid}-t`, 'aria-describedby': `kl-sp-${uid}-d` })) pics.setAttribute(k, v);
  pics.innerHTML = `<title id="kl-sp-${uid}-t">A picture and its rank k approximation</title><desc id="kl-sp-${uid}-d"></desc><g data-layer="pics"></g>`;
  const P = createPlane(svg, { range: 8, layers: ['grid0', 'fill', 'lines', 'vectors', 'labels'] });
  const c = {};
  c.view = choiceControl('view', M.controls.view, values.view, (v) => c.view.onInput(v), LABELS);
  for (const k of ['a', 'b', 'c', 'd', 'theta']) c[k] = numberControl(k, M.controls[k], values[k], (v) => c[k].onInput(v));
  for (const k of ['showSV', 'showEig']) c[k] = flagControl(k, M.controls[k], values[k], (v) => c[k].onInput(v));
  c.pic = choiceControl('pic', M.controls.pic, values.pic, (v) => c.pic.onInput(v), LABELS);
  c.k = numberControl('k', M.controls.k, values.k, (v) => c.k.onInput(v));
  const ro = readouts([['stretch', 'Stretch |A·v|'], ['off', 'Distance of A·v from v’s line'], ['s1', 'Singular values σ₁, σ₂'], ['relErr', 'Relative error'], ['energy', 'Energy kept'], ['store', 'Numbers to store']], 'Which directions matter?');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, svg, pics), h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((x) => x.el)), ro.el), live);
  slotParent.append(root);

  const vOf = (st) => [Math.cos((st.theta * Math.PI) / 180), Math.sin((st.theta * Math.PI) / 180)];
  const app = (st, v) => [st.a * v[0] + st.b * v[1], st.c * v[0] + st.d * v[1]];
  function drawTurn(st) {
    P.R = [3, 4, 5, 8].find((r) => r >= Math.max(1.3, st.s1) * 1.15) || 8;
    P.set('grid0', gridMarkup(P, { cls: 'la-grid', step: 1 }) + tickMarkup(P, P.R > 5 ? 2 : 1));
    const circ = [], ell = [];
    for (let i = 0; i <= 96; i++) { const t = (i / 96) * 2 * Math.PI, u = [Math.cos(t), Math.sin(t)]; circ.push(u); ell.push(app(st, u)); }
    P.set('fill', polylineMarkup(P, circ, 'la-unit') + polylineMarkup(P, ell, 'la-image-curve'));
    const v = vOf(st), Av = app(st, v), lines = [lineMarkup(P, [0, 0], v, st.eigdir ? 'la-vline is-eig' : 'la-vline')];
    if (values.showEig && st.realEig) {
      const A = [[st.a, st.b], [st.c, st.d]].map((r) => r.map((x) => Q.of(Math.round(x * 2), 2))), E = eig2(EXACT, A);
      for (const sp of E.spaces || []) for (const b of sp.basis || []) { const d = (sp.kind === 'symbolic' ? sp.approx[0] : b).map((x) => (typeof x === 'number' ? x : x.toNumber ? x.toNumber() : Number(x))); if (Math.hypot(...d) > 0) lines.push(lineMarkup(P, [0, 0], d, 'la-eig-line')); }
    }
    const vec = [];
    if (values.showSV) {
      const d = svd([[st.a, st.b], [st.c, st.d]]);
      for (let i = 0; i < 2; i++) { const vi = [d.V[0][i], d.V[1][i]], ui = [d.U[0][i] * d.S[i], d.U[1][i] * d.S[i]]; lines.push(lineMarkup(P, [0, 0], vi, 'la-sv-line')); if (d.S[i] > 1e-12) vec.push(arrowMarkup(P, [0, 0], ui, 'la-arrow la-v la-thin', { head: 10, width: 5 })); }
    }
    P.set('lines', lines.join(''));
    vec.push(arrowMarkup(P, [0, 0], v, 'la-arrow la-c1'), st.stretch < 1e-9 ? `<circle class="la-zero-dot" cx="${fmtSvg(P.x(0))}" cy="${fmtSvg(P.y(0))}" r="7"/>` : arrowMarkup(P, [0, 0], Av, 'la-arrow la-sum'));
    P.set('vectors', vec.join(''));
    P.set('labels', labelMarkup(P, v, 'v', 'la-label la-label-c1', v) + (st.stretch < 1e-9 ? '' : labelMarkup(P, Av, 'A·v', 'la-label', Av)));
    handle.place();
    svg.querySelector('desc').textContent = describe(st);
  }
  function drawRank(st) {
    const rows = SVD_PICS[st.pic].rows.map((r) => [...r].map(Number)), m = rows.length, n = rows[0].length, d = svd(rows);
    const Ak = rows.map((_, i) => rows[0].map((_, j) => { let s = 0; for (let t = 0; t < st.k; t++) s += (t < st.rank ? d.S[t] : 0) * d.U[i][t] * d.V[j][t]; return s; }));
    const cell = 40, grid = (M, x0, title) => `<text class="la-bar-name" x="${x0}" y="22">${title}</text>` + M.map((r, i) => r.map((x, j) => { const g = Math.round(255 * (1 - Math.max(0, Math.min(1, x)))); return `<rect x="${x0 + j * cell}" y="${32 + i * cell}" width="${cell - 1}" height="${cell - 1}" fill="rgb(${g},${g},${g})"/>`; }).join('')).join('');
    pics.querySelector('[data-layer="pics"]').innerHTML = grid(rows, 20, 'The picture') + grid(Ak, 320, `Rank ${st.k} approximation`);
    pics.querySelector('desc').textContent = describe(st);
  }
  function draw(st) {
    const r = values.view === 'rank';
    svg.toggleAttribute('hidden', r); pics.toggleAttribute('hidden', !r);
    for (const k of ['a', 'b', 'c', 'd', 'theta', 'showSV', 'showEig']) c[k].el.hidden = r;
    for (const k of ['pic', 'k']) c[k].el.hidden = !r;
    for (const [k, inR] of [['stretch', false], ['off', false], ['s1', false], ['relErr', true], ['energy', true], ['store', true]]) { const tr = ro.el.querySelector(`[data-readout="${k}"]`); if (tr) tr.style.display = inR === r ? '' : 'none'; }
    if (r) drawRank(st); else drawTurn(st);
  }
  const describe = (st) => (values.view === 'rank'
    ? `${SVD_PICS[st.pic].name}, rebuilt from ${st.k} singular value${st.k === 1 ? '' : 's'}: relative error ${f3(st.relErr)}, energy kept ${(100 * st.energy).toFixed(1)}%.${st.exactK ? ' Exact: k is at least the rank.' : ''}`
    : `v points at ${st.theta}°. A·v has length ${f3(st.stretch)}${st.isMax ? ', the largest possible' : st.isMin ? ', the smallest possible' : ''}${st.eigdir ? '; it lies on v’s line' : ''}.`);
  const F = {
    stretch: (st) => `${f3(st.stretch)}${st.isMax ? ': the largest' : st.isMin ? ': the smallest' : ''}`,
    off: (st) => (st.eigdir ? '0: on v’s line (an eigen-direction)' : f3(st.off)),
    s1: (st) => `σ₁ = ${f3(st.s1)}, σ₂ = ${f3(st.s2)}`,
    relErr: (st) => `${f3(st.relErr)}${st.exactK ? ': exact' : ''}`,
    energy: (st) => `${(100 * st.energy).toFixed(1)}%`,
    store: (st) => `${st.store} for the factors; ${st.full} for the picture`,
  };
  // how far v has been turned since the matrix last changed, for "turn v all the way round"
  let seen = null;
  const compute = (v) => { const s = svd2(v), key = `${s.a},${s.b},${s.c},${s.d}`; if (!seen || seen.key !== key) seen = { key, lo: s.theta, hi: s.theta }; seen.lo = Math.min(seen.lo, s.theta); seen.hi = Math.max(seen.hi, s.theta); return { ...s, view: v.view, swept: seen.hi - seen.lo }; };
  const ad = adapter({ root, controls: c, values, ro, compute, draw, describe, readout: (st) => ro.update(st, F) });
  let locked = false;
  const handle = addHandle(P, svg, {
    cls: 'la-h-v', get: () => (locked || values.view !== 'turn' ? null : vOf({ theta: Math.round(values.theta) })),
    label: () => `Tip of v, pointing at ${Math.round(values.theta)}°. Drag it round the circle, or use the arrow keys (Shift for 10°).`,
    snap: (p) => { let t = Math.round((Math.atan2(p[1], p[0]) * 180) / Math.PI); if (t < 0) t += 360; return [Math.cos((t * Math.PI) / 180), Math.sin((t * Math.PI) / 180)]; },
    keyStep: (shift) => (shift ? 10 : 1),
    key: (dir, shift) => { values.theta = (Math.round(values.theta) + dir * (shift ? 10 : 1) + 360) % 360; ad.update(true); },
    set: (p, how) => { if (how === 'end') return; let t = Math.round((Math.atan2(p[1], p[0]) * 180) / Math.PI); if (t < 0) t += 360; values.theta = t % 360; ad.update(true); },
  });
  const lock0 = ad.lock, unlock0 = ad.unlock;
  ad.lock = (keys) => { if (keys.includes('theta')) locked = true; lock0(keys); handle.place(); };
  ad.unlock = (keys) => { if (keys.includes('theta')) locked = false; unlock0(keys); handle.place(); };
  ad.update(false);
  return ad;
}

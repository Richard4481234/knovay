// A 2×2 matrix acting on the plane, for the linear algebra lesson. The same drawing as the Matrix Transformation
// Laboratory (assets/kv/la/plane.js), with the lesson framework's controls: four entries (sliders and number boxes)
// and two draggable column tips. The state is computed exactly (models.matrix2).
import { SIMS } from './manifest.js';
import { matrix2 } from '../models.js';
import { h, fmt, numberControl, flagControl, readouts, adapter } from './common.js';
import { createPlane, gridMarkup, tickMarkup, imageGridMarkup, arrowMarkup, polygonMarkup, labelMarkup, lineMarkup, addHandle } from '../../la/plane.js';

const M = SIMS.matrix2;
const NS = 'http://www.w3.org/2000/svg';
const SQUARE = [[0, 0], [1, 0], [1, 1], [0, 1]];
const F_SHAPE = [[0, 0], [0.5, 0], [0.5, 0.9], [1.1, 0.9], [1.1, 1.4], [0.5, 1.4], [0.5, 1.9], [1.4, 1.9], [1.4, 2.4], [0, 2.4]];

export function mount(slotParent, init = {}) {
  const values = { a: 1, b: 0, c: 0, d: 1, letter: true, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--matrix' });
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ class: 'kl-sim-svg la-plane', viewBox: '0 0 600 600', role: 'group', 'aria-labelledby': 'kl-mx-title', 'aria-describedby': 'kl-mx-desc' })) svg.setAttribute(k, v);
  svg.innerHTML = '<title id="kl-mx-title">The plane after the matrix acts on it</title><desc id="kl-mx-desc"></desc>';
  const P = createPlane(svg, { range: 4, layers: ['grid0', 'fill', 'grid1', 'lines', 'vectors', 'labels'] });
  const c = {};
  for (const k of ['a', 'b', 'c', 'd']) c[k] = numberControl(k, M.controls[k], values[k], (v) => c[k].onInput(v));
  c.letter = flagControl('letter', M.controls.letter, values.letter, (v) => c.letter.onInput(v));
  const ro = readouts([['det', 'det A = ad − bc'], ['area', 'Area factor |det A|'], ['orient', 'Orientation'], ['rank', 'Rank']], 'What A does');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, svg), h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((x) => x.el)), ro.el), live);
  slotParent.append(root);

  const fmtQ = (x) => fmt(Math.round(x * 100) / 100, Number.isInteger(Math.round(x * 100) / 100) ? 0 : 2);
  const F = { det: (st) => fmtQ(st.det), area: (st) => fmtQ(st.area), orient: (st) => (st.orient > 0 ? 'kept' : st.orient < 0 ? 'reversed' : 'lost (flattened)'), rank: (st) => String(st.rank) };
  const apply = (p, st) => [st.a * p[0] + st.b * p[1], st.c * p[0] + st.d * p[1]];

  function draw(st) {
    P.set('grid0', gridMarkup(P, { cls: 'la-grid' }) + tickMarkup(P, 1));
    const a1 = [st.a, st.c], a2 = [st.b, st.d];
    P.set('grid1', imageGridMarkup(P, a1, a2, { rank: st.rank }).markup);
    P.set('fill', polygonMarkup(P, SQUARE.map((p) => apply(p, st)), 'la-shape') + (values.letter ? polygonMarkup(P, F_SHAPE.map((p) => apply([p[0] - 1.9, p[1] + 0.4], st)), 'la-shape la-shape-open') : ''));
    const lines = [], labels = [];
    if (st.rank === 1) {
      const im = Math.hypot(...a1) > 1e-9 ? a1 : a2;
      const ker = Math.hypot(st.a, st.b) > 1e-9 ? [-st.b, st.a] : [-st.d, st.c];
      lines.push(lineMarkup(P, [0, 0], im, 'la-image-line'), lineMarkup(P, [0, 0], ker, 'la-kernel-line'));
      const s1 = 2.9 / Math.hypot(...im), s2 = 2.3 / Math.hypot(...ker);
      labels.push(labelMarkup(P, [im[0] * s1, im[1] * s1], 'image', 'la-label la-label-image', [-im[1], im[0]]), labelMarkup(P, [ker[0] * s2, ker[1] * s2], 'kernel → 0', 'la-label la-label-kernel', [ker[1], -ker[0]]));
    }
    P.set('lines', lines.join(''));
    P.set('vectors', arrowMarkup(P, [0, 0], a1, 'la-arrow la-c1') + arrowMarkup(P, [0, 0], a2, 'la-arrow la-c2'));
    labels.push(labelMarkup(P, a1, 'A·î', 'la-label la-label-c1', a1), labelMarkup(P, a2, 'A·ĵ', 'la-label la-label-c2', a2));
    P.set('labels', labels.join(''));
    handles.forEach((hd) => hd.place());
    svg.querySelector('desc').textContent = describe(st);
  }
  const describe = (st) => `A sends î to (${fmt(st.a)}, ${fmt(st.c)}) and ĵ to (${fmt(st.b)}, ${fmt(st.d)}). Determinant ${fmtQ(st.det)}: ${st.rank === 2 ? `areas are multiplied by ${fmtQ(st.area)} and orientation is ${st.orient > 0 ? 'kept' : 'reversed'}` : st.rank === 1 ? 'the plane is flattened onto a line' : 'everything lands on 0'}.`;

  const ad = adapter({ root, controls: c, values, ro, compute: (v) => matrix2(v), draw, describe, readout: (st) => ro.update(st, F) });
  // the two column tips can be dragged (when their entries are not locked by the lesson)
  const locked = new Set();
  const snap = (p) => p.map((x) => Math.max(-4, Math.min(4, Math.round(x * 10) / 10)));
  const handles = [['a', 'c', 'la-h-c1', 'Tip of column 1, where î lands'], ['b', 'd', 'la-h-c2', 'Tip of column 2, where ĵ lands']].map(([kx, ky, cls, name]) => addHandle(P, svg, {
    cls, get: () => (locked.has(kx) || locked.has(ky) ? null : [values[kx], values[ky]]),
    label: (p) => `${name}, now at (${fmt(p[0])}, ${fmt(p[1])}). Drag it, or use the arrow keys (Shift for steps of 1).`,
    snap, keyStep: (shift) => (shift ? 1 : 0.1),
    set: (p, how) => { if (how === 'end') return; values[kx] = p[0]; values[ky] = p[1]; ad.update(true); },
  }));
  const lock0 = ad.lock, unlock0 = ad.unlock;
  ad.lock = (keys) => { keys.forEach((k) => locked.add(k)); lock0(keys); handles.forEach((hd) => hd.place()); };
  ad.unlock = (keys) => { keys.forEach((k) => locked.delete(k)); unlock0(keys); handles.forEach((hd) => hd.place()); };
  ad.update(false);
  return ad;
}

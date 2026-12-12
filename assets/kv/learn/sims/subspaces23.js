// "Where does the dimension go?" (Milestone 2C): a 2 × 3 matrix A with whole-number entries. A takes ℝ³ (the
// domain, drawn in 3D) to ℝ² (the codomain, drawn flat). The domain shows the null space and the row space; the
// codomain shows the column space and the left null space. Everything is computed exactly by models.subspaces23,
// which uses Linearia's engine (assets/kv/la/spaces.js); the drawing uses Linearia's 3D view and plane.
import { SIMS } from './manifest.js';
import { subspaces23 } from '../models.js';
import { h, numberControl, readouts, adapter } from './common.js';
import { createSpace } from '../../la/space3.js';
import { createPlane, gridMarkup, tickMarkup, lineMarkup, labelMarkup, fmtSvg } from '../../la/plane.js';

const M = SIMS.subspaces23;
const NS = 'http://www.w3.org/2000/svg';
const KEYS = ['a', 'b', 'c', 'd', 'e', 'f'];
const word = (k) => ['only the zero vector', 'a line', 'a plane', 'all of ℝ³'][k];
const word2 = (k) => ['only the zero vector', 'a line', 'all of ℝ²'][k];

function svgEl(id, title) {
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ class: 'kl-sim-svg la-plane', viewBox: '0 0 600 600', role: 'group', 'aria-labelledby': `${id}-t`, 'aria-describedby': `${id}-d`, tabindex: '0' })) svg.setAttribute(k, v);
  svg.innerHTML = `<title id="${id}-t">${title}</title><desc id="${id}-d"></desc>`;
  return svg;
}

export function mount(slotParent, init = {}) {
  const values = { a: 1, b: 0, c: 0, d: 0, e: 1, f: 0, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--spaces' });
  const dom = svgEl('kl-sp-dom', 'The domain ℝ³: the null space and the row space');
  const cod = svgEl('kl-sp-cod', 'The codomain ℝ²: the column space and the left null space');
  cod.removeAttribute('tabindex');
  let ad = null;
  const V = createSpace(dom, { R: 2.6, onChange: () => { if (ad) draw(ad.get()); } });
  const P = createPlane(cod, { range: 3.5, layers: ['grid0', 'fill', 'lines', 'labels'] });
  const cams = h('div', { class: 'la-cams kl-cams' });
  V.cameraButtons(cams, 'Domain view: ');

  const c = {};
  for (const k of KEYS) c[k] = numberControl(k, M.controls[k], values[k], (v) => c[k].onInput(v));
  const ro = readouts([['rank', 'Rank (pivots)'], ['colDim', 'dim column space'], ['rowDim', 'dim row space'], ['nullity', 'dim null space (nullity)'], ['leftNullity', 'dim left null space'], ['total', 'rank + nullity']], 'Dimensions');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  const matrixView = h('p', { class: 'kl-sp-matrix', 'aria-live': 'off' });
  root.append(
    h('div', { class: 'kl-sim-stage kl-sp-stage' },
      h('figure', { class: 'kl-sp-fig' }, dom, h('figcaption', { text: 'Domain ℝ³ (drag to turn it): null space in red, row space in blue' }), cams),
      h('figure', { class: 'kl-sp-fig' }, cod, h('figcaption', { text: 'Codomain ℝ²: column space in green, left null space in purple' }))),
    h('div', { class: 'kl-sim-panel' }, matrixView, h('div', { class: 'kl-ctls kl-ctls--grid3' }, ...KEYS.map((k) => c[k].el)), ro.el), live);
  slotParent.append(root);

  function draw(st) {
    const B = st.bases || subspaces23(st).bases;
    matrixView.textContent = `A = [[${st.a}, ${st.b}, ${st.c}], [${st.d}, ${st.e}, ${st.f}]]`;
    const items = [];
    const space = (basis, cls, name) => {
      const k = basis.length;
      if (k === 3) items.push({ kind: 'space', cls: `la-sp-cube la-sp-${cls}`, tag: `${name}: all of ℝ³`, tagCls: `la-label-sp-${cls}` });
      else if (k === 2) items.push({ kind: 'plane', basis, cls: `la-sp-plane la-sp-${cls}`, tag: `${name}: a plane`, tagCls: `la-label-sp-${cls}` });
      else if (k === 1) items.push({ kind: 'line', dir: basis[0], cls: `la-sp-line la-sp-${cls}`, tag: `${name}: a line`, tagCls: `la-label-sp-${cls}` });
      else items.push({ kind: 'point', at: [0, 0, 0], tag: `${name}: only 0`, tagCls: `la-label-sp-${cls}` });
    };
    space(B.row, 'row', 'Row space'); space(B.null, 'null', 'Null space');
    V.render(items, { title: 'The domain ℝ³', desc: `Null space: ${word(st.nullity)}. Row space: ${word(st.rank)}. They meet only at 0, at right angles.` });

    P.set('grid0', gridMarkup(P, { cls: 'la-grid' }) + tickMarkup(P, 1));
    const lines = [], labels = [], fill = [];
    const R = P.R;
    if (st.rank === 2) {
      fill.push(`<rect class="la-sp-fill la-sp-col" x="0" y="0" width="600" height="600"/>`);
      labels.push(labelMarkup(P, [-R + 0.3, R - 0.5], 'column space: all of ℝ²', 'la-label la-label-sp-col', [1, 0]));
    } else if (st.rank === 1) {
      const u = B.col[0], w = B.leftNull[0], s1 = 2.6 / Math.hypot(...u), s2 = 2 / Math.hypot(...w);
      lines.push(lineMarkup(P, [0, 0], u, 'la-sp-line la-sp-col'), lineMarkup(P, [0, 0], w, 'la-sp-line la-sp-lnull'));
      labels.push(labelMarkup(P, [u[0] * s1, u[1] * s1], 'column space', 'la-label la-label-sp-col', [-u[1], u[0]]), labelMarkup(P, [w[0] * s2, w[1] * s2], 'left null space', 'la-label la-label-sp-lnull', [w[1], -w[0]]));
    } else {
      fill.push(`<rect class="la-sp-fill la-sp-lnull" x="0" y="0" width="600" height="600"/>`);
      labels.push(labelMarkup(P, [-R + 0.3, R - 0.5], 'left null space: all of ℝ²', 'la-label la-label-sp-lnull', [1, 0]));
    }
    fill.push(`<circle class="la-origin" cx="${fmtSvg(P.x(0))}" cy="${fmtSvg(P.y(0))}" r="5"/>`);
    if (st.rank === 0) labels.push(labelMarkup(P, [0.2, -0.4], 'column space: only 0', 'la-label la-label-sp-col', [1, -1]));
    P.set('fill', fill.join('')); P.set('lines', lines.join('')); P.set('labels', labels.join(''));
    cod.querySelector('desc').textContent = `Column space: ${word2(st.rank)}. Left null space: ${word2(st.leftNullity)}.`;
  }
  const describe = (st) => `Rank ${st.rank}. The null space in ℝ³ is ${word(st.nullity)} (dimension ${st.nullity}); the column space in ℝ² is ${word2(st.rank)}. Rank plus nullity is ${st.total}, the number of columns.`;
  const F = Object.fromEntries(['rank', 'colDim', 'rowDim', 'nullity', 'leftNullity', 'total'].map((k) => [k, (st) => String(st[k])]));
  ad = adapter({ root, controls: c, values, ro, compute: (v) => subspaces23(v), draw, describe, readout: (st) => ro.update(st, F) });
  ad.update(false);
  return ad;
}

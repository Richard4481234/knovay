// "Does order matter?" (Milestone 2C): two named 2 × 2 transformations A and B. The first panel shows the letter F
// moved by B and then by A, which is the product A·B; the second panel, shown only when the learner (or the lesson)
// turns on "Show the other order too", shows A first and then B, which is B·A. Everything is computed exactly by
// models.compose2 through Linearia's rational numbers.
import { SIMS } from './manifest.js';
import { compose2, COMPOSE_MAPS } from '../models.js';
import { h, fmt, choiceControl, flagControl, readouts, adapter } from './common.js';
import { createPlane, gridMarkup, tickMarkup, polygonMarkup, labelMarkup } from '../../la/plane.js';
import { F_SHAPE, apply } from '../../la/shapes.js';

const M = SIMS.compose2;
const NS = 'http://www.w3.org/2000/svg';
const LABELS = Object.fromEntries(Object.entries(COMPOSE_MAPS).map(([k, v]) => [k, v.name]));

function panel(id, title) {
  const svg = document.createElementNS(NS, 'svg');
  for (const [k, v] of Object.entries({ class: 'kl-sim-svg la-plane', viewBox: '0 0 600 600', role: 'img', 'aria-labelledby': `${id}-t`, 'aria-describedby': `${id}-d` })) svg.setAttribute(k, v);
  svg.innerHTML = `<title id="${id}-t">${title}</title><desc id="${id}-d"></desc>`;
  return { svg, P: createPlane(svg, { range: 3.5, layers: ['grid0', 'fill', 'labels'] }) };
}

export function mount(slotParent, init = {}) {
  const values = { A: 'rot90', B: 'shear', both: false, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--compose' });
  const p1 = panel('kl-cp-ab', 'First B, then A: the product A·B'), p2 = panel('kl-cp-ba', 'First A, then B: the product B·A');
  const c = {
    A: choiceControl('A', M.controls.A, values.A, (v) => c.A.onInput(v), LABELS),
    B: choiceControl('B', M.controls.B, values.B, (v) => c.B.onInput(v), LABELS),
  };
  c.both = flagControl('both', M.controls.both, values.both, (v) => c.both.onInput(v));
  const ro = readouts([['detA', 'det A'], ['detB', 'det B'], ['detAB', 'det(A·B)'], ['detBA', 'det(B·A)'], ['same', 'A·B and B·A']], 'The two products');
  const cap2 = h('figcaption', { text: 'First A, then B: B·A. Grey outline: the start; dashed blue: after A; solid: after both.' });
  const wait2 = h('p', { class: 'kl-cp-wait', text: 'The other order, first A and then B, is hidden. Turn on “Show the other order too” when you are ready to compare.' });
  const fig2 = h('figure', { class: 'kl-cp-fig' }, p2.svg, cap2, wait2);
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage kl-cp-stage' }, h('figure', { class: 'kl-cp-fig' }, p1.svg, h('figcaption', { text: 'First B, then A: A·B. Grey outline: the start; dashed blue: after B; solid: after both.' })), fig2),
    h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((x) => x.el)), ro.el), live);
  slotParent.append(root);

  const shape = (P, Mx, cls) => polygonMarkup(P, F_SHAPE.map((p) => apply(Mx, [p[0] - 0.7, p[1] - 1.2])), cls);
  const I = [[1, 0], [0, 1]];
  const mul = (X, Y) => [0, 1].map((i) => [0, 1].map((j) => X[i][0] * Y[0][j] + X[i][1] * Y[1][j]));
  function drawPanel({ P, svg }, first, second, firstName, secondName) {
    P.set('grid0', gridMarkup(P, { cls: 'la-grid' }));
    const both = mul(second, first);
    P.set('fill', shape(P, I, 'la-shape la-shape-ghost') + shape(P, first, 'la-shape la-shape-mid') + shape(P, both, 'la-shape'));
    P.set('labels', tickMarkup(P, 1));   // above the shapes, so the numbers keep their contrast
    svg.querySelector('desc').textContent = `The letter F, first moved by ${firstName}, then by ${secondName}. Result matrix: [[${both[0].map((x) => fmt(x, 0)).join(', ')}], [${both[1].map((x) => fmt(x, 0)).join(', ')}]].`;
  }
  function draw(st) {
    drawPanel(p1, st.MB, st.MA, `B (${LABELS[st.B]})`, `A (${LABELS[st.A]})`);
    p2.svg.style.display = values.both ? '' : 'none'; cap2.hidden = !values.both; wait2.hidden = !!values.both;
    if (values.both) drawPanel(p2, st.MA, st.MB, `A (${LABELS[st.A]})`, `B (${LABELS[st.B]})`);
  }
  const describe = (st) => `A is ${LABELS[st.A]}, B is ${LABELS[st.B]}. ${values.both ? (st.same ? 'The two orders give the same result.' : 'The two orders give different results.') : 'Only the order "first B, then A" is shown.'} det(A·B) = ${fmt(st.detAB, 0)}.`;
  const mtx = (X) => `[[${X[0].map((x) => fmt(x, 0)).join(', ')}], [${X[1].map((x) => fmt(x, 0)).join(', ')}]]`;
  const F = {
    detA: (st) => fmt(st.detA, 0), detB: (st) => fmt(st.detB, 0),
    detAB: (st) => `${fmt(st.detAB, 0)}; A·B = ${mtx(st.AB)}`,
    detBA: (st) => (values.both ? `${fmt(st.detBA, 0)}; B·A = ${mtx(st.BA)}` : 'hidden until you show the other order'),
    same: (st) => (values.both ? (st.same ? 'equal: the order does not matter for this pair' : 'different: the order matters') : 'hidden until you show the other order'),
  };
  const ad = adapter({ root, controls: c, values, ro, compute: (v) => ({ ...compose2(v), shown: v.both ? 1 : 0 }), draw, describe, readout: (st) => ro.update(st, F) });
  ad.update(false);
  return ad;
}

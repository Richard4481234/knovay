// "Is it a saddle?" (Milestone 3B, Calculo 3D): critical points of four surfaces and the second-derivative test.
//   family   f = x² + kxy + y²: one critical point, the origin (a whole line of them when k = ±2); H = [[2, k], [k, 2]],
//            eigenvalues 2 − k and 2 + k, D = 4 − k²: a minimum for |k| < 2, a saddle for |k| > 2, inconclusive at ±2
//   cubic    f = x³ − 3x + y²: critical points (−1, 0) (a saddle, H = diag(−6, 2)) and (1, 0) (a minimum, diag(6, 2))
//   quartic+ f = x⁴ + y⁴ and quartic− f = x⁴ − y⁴: H = 0 at the origin, D = 0: the test says nothing (a minimum and a
//            saddle respectively)
// The learner picks the point and a verdict; the state says whether the verdict is the test's. Everything is exact
// (the Hessians are integers, or 2 and k with k on a 0.25 grid).
import { SIMS } from './manifest.js';
import { h, fmt, numberControl, choiceControl, readouts, adapter } from './common.js';
import { createView3d } from '../../view3d/view3d.js';
import { gridSurface, tubes, ramp, hex } from '../../view3d/meshes.js';
import { sampleGraph, contours } from '../../calc/sample.js';

const M = SIMS.saddle, BOX = { x: [-2, 2], y: [-2, 2], z: [-3, 3] };
const SURF = {
  family: (k) => (p) => p[0] ** 2 + k * p[0] * p[1] + p[1] ** 2,
  cubic: () => (p) => p[0] ** 3 - 3 * p[0] + p[1] ** 2,
  'quartic+': () => (p) => p[0] ** 4 + p[1] ** 4,
  'quartic-': () => (p) => p[0] ** 4 - p[1] ** 4,
};
const NAME = { family: 'x² + kxy + y²', cubic: 'x³ − 3x + y²', 'quartic+': 'x⁴ + y⁴', 'quartic-': 'x⁴ − y⁴' };
const VERDICT = { minimum: 1, maximum: 2, saddle: 3, inconclusive: 4 };
export function saddleState(v) {
  let p = [0, 0], H;
  if (v.surf === 'family') H = [2, v.k, 2];
  else if (v.surf === 'cubic') { p = v.which === 'left' ? [-1, 0] : [1, 0]; H = [6 * p[0], 0, 2]; }
  else H = [0, 0, 0];
  const [a, b, d] = H, D = a * d - b * b, m = (a + d) / 2, r = Math.hypot((a - d) / 2, b), l1 = m - r, l2 = m + r;
  const test = D > 0 ? (a > 0 ? 'minimum' : 'maximum') : D < 0 ? 'saddle' : 'inconclusive';
  const f = SURF[v.surf](v.k);
  return { surf: v.surf, k: v.k, which: v.which, px: p[0], py: p[1], z: f(p), fxx: a, fxy: b, fyy: d, D, l1, l2, test: VERDICT[test], verdict: v.verdict, right: v.verdict !== 'none' && VERDICT[v.verdict] === VERDICT[test] ? 1 : 0, line: v.surf === 'family' && Math.abs(v.k) === 2 ? 1 : 0 };
}

export function mount(slotParent, init = {}) {
  const values = { surf: 'cubic', k: 1, which: 'right', verdict: 'none', ...init };
  const root = h('div', { class: 'kl-sim kl-sim--saddle' });
  const viewEl = h('div', { class: 'kl-sim-view' }), mapId = `kl-sd-${Math.random().toString(36).slice(2, 7)}`;
  const map = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, val] of Object.entries({ class: 'kl-sim-svg c3-map', viewBox: '0 0 400 400', role: 'img', 'aria-labelledby': `${mapId}-t`, 'aria-describedby': `${mapId}-d` })) map.setAttribute(k, val);
  const mapDesc = h('p', { class: 'kl-sim-caption', id: `${mapId}-d` }), mapTitle = h('p', { class: 'kl-vh', id: `${mapId}-t`, text: 'Contour map near the critical point' });
  const c = {};
  c.surf = choiceControl('surf', M.controls.surf, values.surf, (val) => c.surf.onInput(val), { family: 'x² + kxy + y²', cubic: 'x³ − 3x + y²', 'quartic+': 'x⁴ + y⁴', 'quartic-': 'x⁴ − y⁴' });
  c.k = numberControl('k', M.controls.k, values.k, (val) => c.k.onInput(val));
  c.which = choiceControl('which', M.controls.which, values.which, (val) => c.which.onInput(val), { left: '(−1, 0)', right: '(1, 0)' });
  c.verdict = choiceControl('verdict', M.controls.verdict, values.verdict, (val) => c.verdict.onInput(val), { none: 'Not decided yet', minimum: 'A local minimum', maximum: 'A local maximum', saddle: 'A saddle point', inconclusive: 'The test cannot tell' });
  const ro = readouts([['pt', 'Critical point'], ['H', 'The Hessian H'], ['D', 'D = f_xx f_yy − f_xy²'], ['eig', 'Eigenvalues of H'], ['you', 'Your verdict']], 'The second-derivative test');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, viewEl, h('figure', { class: 'kl-sim-fig' }, map, mapTitle, mapDesc)), h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((x) => x.el)), ro.el), live);
  slotParent.append(root);

  let view = null, st0 = null, drawn = '';
  createView3d(viewEl, { bounds: BOX, label: 'The surface near a critical point, with the quadratic approximation', describe: () => (st0 ? describe(st0) : ''), axesOptions: { step: 1 } }).then((vw) => { view = vw; view.on('backend', () => { drawn = ''; if (st0) draw(st0); }); if (st0) draw(st0); }).catch(() => { viewEl.textContent = 'The 3D view could not start in this browser; the map and the numbers below show the same surface.'; });

  function draw(st) {
    st0 = st; drawMap(st);
    c.k.el.hidden = st.surf !== 'family'; c.which.el.hidden = st.surf !== 'cubic';
    if (!view) return;
    const f = SURF[st.surf](st.k), key = `${st.surf},${st.k},${view.backend}`;
    if (drawn !== key) { view.set('surface', gridSurface(sampleGraph(f, BOX, view.detail.surface, { zWindow: BOX.z }), { color: (p) => ramp((p[2] + 3) / 6), clipZ: BOX.z })); drawn = key; }
    // the quadratic approximation f(p) + ½ dᵀHd and the eigenvector directions
    const Q = (q) => { const dx = q[0] - st.px, dy = q[1] - st.py; return st.z + 0.5 * (st.fxx * dx * dx + 2 * st.fxy * dx * dy + st.fyy * dy * dy); };
    const r = 0.8, g = sampleGraph(Q, { x: [st.px - r, st.px + r], y: [st.py - r, st.py + r] }, 14, { zWindow: BOX.z });
    view.set('quad', gridSurface(g, { color: () => [0.6, 0.38, 0.85], opacity: 0.5, clipZ: BOX.z }));
    const th = 0.5 * Math.atan2(2 * st.fxy, st.fxx - st.fyy), e = [[Math.cos(th), Math.sin(th)], [-Math.sin(th), Math.cos(th)]];
    view.set('eig', tubes(e.map((u) => [-1, 0, 1].map((s) => { const q = [st.px + s * r * u[0], st.py + s * r * u[1]]; return [...q, Q(q)]; })), { radius: 0.02, color: hex('#7E22CE') }));
    view.labels([{ position: [st.px, st.py, st.z], text: '●', dx: -4.5, dy: 5 }]);
    view.describe();
  }
  function drawMap(st) {
    const f = SURF[st.surf](st.k), X = (x) => ((x + 2) / 4) * 400, Y = (y) => 400 - ((y + 2) / 4) * 400, g = sampleGraph(f, BOX, 96);
    const levels = []; for (let k = -12; k <= 12; k++) levels.push(k * 0.25);
    const all = contours(f, g, levels), path = (segs) => segs.map(([a, b]) => `M${X(a[0]).toFixed(1)} ${Y(a[1]).toFixed(1)}L${X(b[0]).toFixed(1)} ${Y(b[1]).toFixed(1)}`).join('');
    let s = `<path class="c3-axis" d="M0 ${Y(0)}H400M${X(0)} 0V400"/>`;
    levels.forEach((L, i) => { s += `<path class="${Math.abs(L - st.z) < 1e-9 ? 'c3-level-hi' : 'c3-level'}" d="${path(all[i])}"/>`; });
    if (st.line) s += `<path class="c3-level-hi" d="M${X(-2)} ${Y(st.k > 0 ? 2 : -2)}L${X(2)} ${Y(st.k > 0 ? -2 : 2)}"/>`;
    s += `<circle class="c3-probe" cx="${X(st.px)}" cy="${Y(st.py)}" r="6"/>`;
    map.innerHTML = s;
    mapDesc.textContent = `Seen from above, x and y from −2 to 2, level curves every 0.25 (orange: the level of the critical point${st.line ? ', here a whole line of critical points' : ''}). Around a minimum the curves are closed loops; at a saddle the level of the point crosses itself.`;
  }
  const NAMES = { 1: 'a local minimum', 2: 'a local maximum', 3: 'a saddle point', 4: 'the test cannot tell' };
  const describe = (st) => `f = ${NAME[st.surf].replace('k', fmt(st.k, 2))} at (${fmt(st.px, 0)}, ${fmt(st.py, 0)}): D = ${fmt(st.D, 2)}, eigenvalues ${fmt(st.l1, 2)} and ${fmt(st.l2, 2)}.`;
  const F = {
    pt: (st) => `(${fmt(st.px, 0)}, ${fmt(st.py, 0)}) of f = ${NAME[st.surf].replace('k', fmt(st.k, 2))}${st.line ? ', one of a whole line of critical points' : ''}`,
    H: (st) => `[[${fmt(st.fxx, 2)}, ${fmt(st.fxy, 2)}], [${fmt(st.fxy, 2)}, ${fmt(st.fyy, 2)}]]`,
    D: (st) => fmt(st.D, 4),
    eig: (st) => `${fmt(st.l1, 3)} and ${fmt(st.l2, 3)}`,
    you: (st) => (st.verdict === 'none' ? 'not decided yet' : `${NAMES[VERDICT[st.verdict]]}: ${st.right ? 'this is what the second-derivative test says' : 'not what the test says; look at the signs of the eigenvalues'}`),
  };
  const ad = adapter({ root, controls: c, values, ro, compute: (v) => saddleState(v), draw, describe, readout: (st) => ro.update(st, F) });
  ad.update(false);
  return ad;
}

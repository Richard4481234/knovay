// "The best box on a budget" (Milestone 3B, Calculo 3D): an open box (no lid) with base x by y and height z, made of
// S square metres of material: xy + 2xz + 2yz = S. The learner chooses x and y; z is then fixed by the budget,
// z = (S − xy)/(2(x + y)), and the volume is V = xyz. The optimum is x = y = √(S/3), z = x/2, V* = (S/3)^(3/2)/2, with
// Lagrange multiplier λ = √(S/3)/4 = dV*/dS: for S = 12, x = y = 2, z = 1, V = 4 and λ = 1/2 exactly (on the controls'
// grid). The state reports V, the angle between ∇V and ∇g in (x, y, z), and the closed forms.
import { SIMS } from './manifest.js';
import { h, fmt, numberControl, readouts, adapter } from './common.js';
import { createView3d } from '../../view3d/view3d.js';
import { patch, ramp } from '../../view3d/meshes.js';
import { sampleGraph, contours } from '../../calc/sample.js';

const M = SIMS.box, BOX = { x: [-2, 2], y: [-2, 2], z: [0, 4] };
export const boxV = (S) => (p) => { const xy = p[0] * p[1], z = (S - xy) / (2 * (p[0] + p[1])); return z > 0 ? xy * z : NaN; };
export function boxState(v) {
  const { x, y, S } = v, z = (S - x * y) / (2 * (x + y)), ok = z > 0, V = ok ? x * y * z : NaN;
  const gV = [y * z, x * z, x * y], gg = [y + 2 * z, x + 2 * z, 2 * x + 2 * y];
  const dot = gV[0] * gg[0] + gV[1] * gg[1] + gV[2] * gg[2], nV = Math.hypot(...gV), ng = Math.hypot(...gg);
  const angle = ok ? (Math.acos(Math.max(-1, Math.min(1, dot / (nV * ng)))) * 180) / Math.PI : 180;
  const xs = Math.sqrt(S / 3);
  return { x, y, S, z: ok ? z : NaN, V: ok ? V : 0, feasible: ok ? 1 : 0, angle, lamHere: ok ? dot / (ng * ng) : NaN, Vbest: (xs ** 3) / 2, xbest: xs, lam: xs / 4, gap: ok ? (xs ** 3) / 2 - V : NaN };
}

export function mount(slotParent, init = {}) {
  const values = { x: 1, y: 3, S: 12, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--box' });
  const viewEl = h('div', { class: 'kl-sim-view' }), mapId = `kl-bx-${Math.random().toString(36).slice(2, 7)}`;
  const map = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, val] of Object.entries({ class: 'kl-sim-svg c3-map', viewBox: '0 0 400 400', role: 'img', 'aria-labelledby': `${mapId}-t`, 'aria-describedby': `${mapId}-d` })) map.setAttribute(k, val);
  const mapDesc = h('p', { class: 'kl-sim-caption', id: `${mapId}-d` }), mapTitle = h('p', { class: 'kl-vh', id: `${mapId}-t`, text: 'Map of the volume over the choices of x and y' });
  const c = {};
  for (const k of ['x', 'y', 'S']) c[k] = numberControl(k, M.controls[k], values[k], (val) => c[k].onInput(val));
  const ro = readouts([['z', 'Height z (fixed by the budget)'], ['V', 'Volume V = xyz'], ['angle', 'Angle between ∇V and ∇g'], ['Vbest', 'The best possible for this budget'], ['lam', 'λ at the best box']], 'The box');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, viewEl, h('figure', { class: 'kl-sim-fig' }, map, mapTitle, mapDesc)), h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((q) => q.el)), ro.el), live);
  slotParent.append(root);

  let view = null, st0 = null;
  createView3d(viewEl, { bounds: BOX, label: 'The open box', describe: () => (st0 ? describe(st0) : ''), axesOptions: { step: 1 } }).then((vw) => { view = vw; view.on('backend', () => { if (st0) draw(st0); }); if (st0) draw(st0); }).catch(() => { viewEl.textContent = 'The 3D view could not start in this browser; the map and the numbers below describe the same box.'; });

  function draw(st) {
    st0 = st; drawMap(st);
    if (!view) return;
    if (!st.feasible) { for (const k of ['bottom', 'front', 'back', 'left', 'right']) view.remove(k); view.labels([]); view.describe(); return; }
    const x = st.x, y = st.y, z = Math.min(st.z, 4), col = (t) => ramp(t), op = 0.85;
    view.set('bottom', patch([0, 0, 0], [x, 0, 0], [0, y, 0], { color: col(0.2), opacity: 1, n: 2 }));
    view.set('front', patch([0, -y / 2, z / 2], [x, 0, 0], [0, 0, z], { color: col(0.55), opacity: op, n: 2 }));
    view.set('back', patch([0, y / 2, z / 2], [x, 0, 0], [0, 0, z], { color: col(0.55), opacity: op, n: 2 }));
    view.set('left', patch([-x / 2, 0, z / 2], [0, y, 0], [0, 0, z], { color: col(0.75), opacity: op, n: 2 }));
    view.set('right', patch([x / 2, 0, z / 2], [0, y, 0], [0, 0, z], { color: col(0.75), opacity: op, n: 2 }));
    view.labels(st.z > 4 ? [{ position: [0, 0, 4], text: `z = ${fmt(st.z, 2)} (cut at 4)` }] : []);
    view.describe();
  }
  function drawMap(st) {
    const f = boxV(st.S), B = { x: [0.2, 3.5], y: [0.2, 3.5] }, X = (x) => ((x - 0.2) / 3.3) * 400, Y = (y) => 400 - ((y - 0.2) / 3.3) * 400, g = sampleGraph(f, B, 96);
    const levels = []; const top = st.Vbest; for (let k = 1; k <= 8; k++) levels.push((top * k) / 9);
    const all = contours(f, g, [...levels, st.feasible ? st.V : -1]), path = (segs) => segs.map(([a, b]) => `M${X(a[0]).toFixed(1)} ${Y(a[1]).toFixed(1)}L${X(b[0]).toFixed(1)} ${Y(b[1]).toFixed(1)}`).join('');
    let s = '';
    levels.forEach((L, i) => { s += `<path class="c3-level" d="${path(all[i])}"/>`; });
    if (st.feasible) s += `<path class="c3-level-hi" d="${path(all[all.length - 1])}"/>`;
    s += `<circle class="c3-probe" cx="${X(st.x)}" cy="${Y(st.y)}" r="6"/>`;
    map.innerHTML = s;
    mapDesc.textContent = `x from 0.2 to 3.5 left to right, y from 0.2 to 3.5 bottom to top. Each point is a choice of base; its height z is then fixed by the budget. Grey curves: equal volume, in ninths of the best possible; orange: the volume of your box.`;
  }
  // the best possible volume is said only while its readout is shown (a task may ask the learner to find it)
  const describe = (st) => (st.feasible ? `Base ${fmt(st.x, 2)} by ${fmt(st.y, 2)}, height ${fmt(st.z, 3)}: volume ${fmt(st.V, 4)}${ro.visible('Vbest') ? ` (the best possible is ${fmt(st.Vbest, 4)})` : ''}.` : `A base of ${fmt(st.x, 2)} by ${fmt(st.y, 2)} uses up the whole budget of ${fmt(st.S, 0)}: no material is left for the sides.`);
  const F = {
    z: (st) => (st.feasible ? fmt(st.z, 4) : 'none: the base alone uses the whole budget'),
    V: (st) => (st.feasible ? fmt(st.V, 4) : '0'),
    angle: (st) => (st.feasible ? `${fmt(st.angle, 2)}°` : '—'),
    Vbest: (st) => `x = y = √(S/3) ≈ ${fmt(st.xbest, 4)}, volume ≈ ${fmt(st.Vbest, 4)}`,
    lam: (st) => fmt(st.lam, 4),
  };
  const ad = adapter({ root, controls: c, values, ro, compute: (v) => boxState(v), draw, describe, readout: (st) => ro.update(st, F) });
  // hiding or showing a readout changes what the view's description may say
  for (const k of ['hide', 'show']) { const base = ad[k]; ad[k] = (keys) => { base(keys); if (view) view.describe(); }; }
  ad.update(false);
  return ad;
}

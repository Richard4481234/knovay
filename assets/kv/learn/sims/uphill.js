// "Walk uphill fastest" (Milestone 3B, Calculo 3D): the hill f(x, y) = 6 − x² − 2y². At a point P the learner turns
// a direction arrow u = (cos θ, sin θ); the slope D_u f = ∇f · u is shown, and ∇f = (−2x, −4y) on demand. The state
// reports the slope, |∇f|, and how far θ is from the directions of steepest ascent (∇f/|∇f|), steepest descent and the
// level curve (where D_u f = 0). Every number is in closed form, and f is a polynomial, so all of it is exact up to
// the rounding of cos θ and sin θ.
import { SIMS } from './manifest.js';
import { h, fmt, numberControl, flagControl, readouts, adapter } from './common.js';
import { createView3d } from '../../view3d/view3d.js';
import { gridSurface, tubes, arrows, ramp, hex } from '../../view3d/meshes.js';
import { sampleGraph, contours } from '../../calc/sample.js';

const M = SIMS.uphill, BOX = { x: [-2.5, 2.5], y: [-2.5, 2.5], z: [-2, 6.5] };
export const uphillF = (p) => 6 - p[0] ** 2 - 2 * p[1] ** 2;
const angDiff = (a, b) => { const d = Math.abs(((a - b) % 360 + 540) % 360 - 180); return d; };
export function uphillState(v) {
  const gx = -2 * v.px, gy = -4 * v.py, g = Math.hypot(gx, gy), t = (v.theta * Math.PI) / 180, u = [Math.cos(t), Math.sin(t)];
  const du = gx * u[0] + gy * u[1], up = g > 0 ? (Math.atan2(gy, gx) * 180) / Math.PI : NaN;
  return {
    px: v.px, py: v.py, theta: v.theta, z: uphillF([v.px, v.py]), gx, gy, grad: g, du,
    upErr: g > 0 ? angDiff(v.theta, up) : 180, downErr: g > 0 ? angDiff(v.theta, up + 180) : 180, levelErr: g > 0 ? Math.min(angDiff(v.theta, up + 90), angDiff(v.theta, up - 90)) : 180,
    ratio: g > 0 ? du / g : 0, showGrad: v.showGrad ? 1 : 0,
  };
}

export function mount(slotParent, init = {}) {
  const values = { px: 1, py: 0.5, theta: 0, showGrad: false, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--uphill' });
  const viewEl = h('div', { class: 'kl-sim-view' }), mapId = `kl-up-${Math.random().toString(36).slice(2, 7)}`;
  const map = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, val] of Object.entries({ class: 'kl-sim-svg c3-map', viewBox: '0 0 400 400', role: 'img', 'aria-labelledby': `${mapId}-t`, 'aria-describedby': `${mapId}-d` })) map.setAttribute(k, val);
  const mapDesc = h('p', { class: 'kl-sim-caption', id: `${mapId}-d` }), mapTitle = h('p', { class: 'kl-vh', id: `${mapId}-t`, text: 'Contour map of the hill' });
  const c = {};
  for (const k of ['px', 'py', 'theta']) c[k] = numberControl(k, M.controls[k], values[k], (val) => c[k].onInput(val));
  c.showGrad = flagControl('showGrad', M.controls.showGrad, values.showGrad, (val) => c.showGrad.onInput(val));
  const ro = readouts([['z', 'Height at P'], ['du', 'Slope in your direction, D_u f'], ['grad', 'The gradient ∇f'], ['len', 'Steepness |∇f|']], 'Walking on the hill');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, viewEl, h('figure', { class: 'kl-sim-fig' }, map, mapTitle, mapDesc)), h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((x) => x.el)), ro.el), live);
  slotParent.append(root);

  let view = null, st0 = null, drawn = '';
  createView3d(viewEl, { bounds: BOX, label: 'The hill as a surface, with the direction you face at P', describe: () => (st0 ? describe(st0) : ''), axesOptions: { step: 1 } }).then((vw) => { view = vw; view.on('backend', () => { drawn = ''; if (st0) draw(st0); }); if (st0) draw(st0); }).catch(() => { viewEl.textContent = 'The 3D view could not start in this browser; the contour map and the numbers below show the same hill.'; });

  function draw(st) {
    st0 = st; drawMap(st);
    if (!view) return;
    if (drawn !== view.backend) { view.set('surface', gridSurface(sampleGraph(uphillF, BOX, view.detail.surface, { zWindow: BOX.z }), { color: (p) => ramp((p[2] + 2) / 8.5), clipZ: BOX.z })); drawn = view.backend; }
    const t = (st.theta * Math.PI) / 180, u = [Math.cos(t), Math.sin(t)], L = 1.2, P = [st.px, st.py, st.z];
    // the walk in direction u, on the surface, and its tangent line with slope D_u f
    const walk = []; for (let i = -20; i <= 20; i++) { const s = (i / 20) * L, q = [st.px + s * u[0], st.py + s * u[1]]; walk.push([...q, uphillF(q)]); }
    view.set('walk', tubes([walk], { radius: 0.035, color: hex('#0A6E52') }));
    view.set('tangent', tubes([[[P[0] - L * u[0], P[1] - L * u[1], P[2] - L * st.du], [P[0] + L * u[0], P[1] + L * u[1], P[2] + L * st.du]]], { radius: 0.025, color: hex('#C2410C') }));
    const arr = [{ origin: [st.px, st.py, BOX.z[0]], vector: [u[0], u[1], 0], color: '#C2410C' }];
    if (st.showGrad && st.grad > 0) { const k = Math.min(1, 1.5 / st.grad); arr.push({ origin: [st.px, st.py, BOX.z[0]], vector: [st.gx * k, st.gy * k, 0], color: '#12305A' }); }
    view.set('arrows', arrows(arr, { shaft: 0.03, head: 0.09, headLength: 0.22, colorOf: (i) => hex(arr[i].color) }));
    view.labels([{ position: P, text: '●', dx: -4.5, dy: 5 }, { position: P, text: 'P' }]);
    view.describe();
  }
  function drawMap(st) {
    const X = (x) => ((x + 2.5) / 5) * 400, Y = (y) => 400 - ((y + 2.5) / 5) * 400, g = sampleGraph(uphillF, BOX, 96);
    const levels = []; for (let k = -4; k <= 5; k++) levels.push(k);
    const all = contours(uphillF, g, [...levels, st.z]), path = (segs) => segs.map(([a, b]) => `M${X(a[0]).toFixed(1)} ${Y(a[1]).toFixed(1)}L${X(b[0]).toFixed(1)} ${Y(b[1]).toFixed(1)}`).join('');
    let s = `<path class="c3-axis" d="M0 ${Y(0)}H400M${X(0)} 0V400"/>`;
    levels.forEach((L, i) => { s += `<path class="c3-level" d="${path(all[i])}"/>`; });
    s += `<path class="c3-level-hi" d="${path(all[all.length - 1])}"/>`;
    const t = (st.theta * Math.PI) / 180, arrow = (v, cls) => { const x0 = X(st.px), y0 = Y(st.py), x1 = X(st.px + v[0]), y1 = Y(st.py + v[1]), L = Math.hypot(x1 - x0, y1 - y0); if (L < 3) return ''; const ux = (x1 - x0) / L, uy = (y1 - y0) / L, bx = x1 - ux * 12, by = y1 - uy * 12; return `<g class="${cls}"><path d="M${x0} ${y0}L${bx} ${by}"/><path class="c3-head" d="M${x1} ${y1}L${bx - uy * 5} ${by + ux * 5}L${bx + uy * 5} ${by - ux * 5}Z"/></g>`; };
    s += arrow([Math.cos(t), Math.sin(t)], 'c3-dir');
    if (st.showGrad && st.grad > 0) { const k = Math.min(1, 1.5 / st.grad); s += arrow([st.gx * k, st.gy * k], 'c3-grad'); }
    s += `<circle class="c3-probe" cx="${X(st.px)}" cy="${Y(st.py)}" r="6"/>`;
    map.innerHTML = s;
    mapDesc.textContent = `Seen from above, x and y from −2.5 to 2.5. Grey curves every 1 in height; the orange curve is the level through P. Orange arrow: the direction you face${st.showGrad ? '; navy arrow: ∇f' : ''}.`;
  }
  const describe = (st) => `At P = (${fmt(st.px, 2)}, ${fmt(st.py, 2)}), facing ${fmt(st.theta, 0)}°: slope ${fmt(st.du, 3)}${st.showGrad ? `; ∇f = (${fmt(st.gx, 2)}, ${fmt(st.gy, 2)}), steepness ${fmt(st.grad, 3)}` : ''}.`;
  const F = {
    z: (st) => fmt(st.z, 3),
    du: (st) => `${fmt(st.du, 3)} (height gained per unit walked)`,
    grad: (st) => (st.showGrad ? `(${fmt(st.gx, 2)}, ${fmt(st.gy, 2)})` : 'hidden: tick “Show the gradient”'),
    len: (st) => (st.showGrad ? fmt(st.grad, 3) : 'hidden'),
  };
  const ad = adapter({ root, controls: c, values, ro, compute: (v) => uphillState(v), draw, describe, readout: (st) => ro.update(st, F) });
  ad.update(false);
  return ad;
}

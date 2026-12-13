// "Ride the helix" (Milestone 3A, Calculo 3D): a point on the helix with radius a and rise b per radian,
//   steady:   r(t) = (a cos t, a sin t, b t)                 speed √(a² + b²), a_T = 0
//   speeding: r(t) = (a cos(t²/2), a sin(t²/2), b t²/2)     the same helix, speed t·√(a² + b²), a_T = √(a² + b²)
// with its velocity and acceleration. Every value is from closed forms (checked in tests against the general
// formulas): κ = a/(a² + b²) and τ = b/(a² + b²) for both, a_N = κ·speed², arc length from t = 0.
import { SIMS } from './manifest.js';
import { h, fmt, numberControl, choiceControl, flagControl, readouts, adapter } from './common.js';
import { createView3d } from '../../view3d/view3d.js';
import { tubes, polylines, arrows, arrowLines, hex } from '../../view3d/meshes.js';

const M = SIMS.helix, BOX = { x: [-3.5, 3.5], y: [-3.5, 3.5], z: [-3.5, 3.5] };
export function helixState(v) {
  const s = Math.hypot(v.a, v.b), u = v.kind === 'speeding' ? v.t * v.t / 2 : v.t, du = v.kind === 'speeding' ? v.t : 1;
  const speed = s * du, aT = v.kind === 'speeding' ? s : 0, kappa = v.a / (v.a * v.a + v.b * v.b), aN = kappa * speed * speed;
  return { a: v.a, b: v.b, t: v.t, kind: v.kind, speed, aT, aN, accel: Math.hypot(aT, aN), kappa, tau: v.b / (v.a * v.a + v.b * v.b), arc: s * u, u, du };
}
export const helixPoint = (a, b, u) => [a * Math.cos(u), a * Math.sin(u), b * u];

export function mount(slotParent, init = {}) {
  const values = { a: 1, b: 0.25, t: 1, kind: 'steady', vectors: true, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--helix' }), viewEl = h('div', { class: 'kl-sim-view' });
  const c = {};
  for (const k of ['a', 'b', 't']) c[k] = numberControl(k, M.controls[k], values[k], (val) => c[k].onInput(val));
  c.kind = choiceControl('kind', M.controls.kind, values.kind, (val) => c.kind.onInput(val), { steady: 'Steadily: r(t) = (a cos t, a sin t, bt)', speeding: 'Speeding up: t replaced by t²/2' });
  c.vectors = flagControl('vectors', M.controls.vectors, values.vectors, (val) => c.vectors.onInput(val));
  const ro = readouts([['speed', 'Speed |v|'], ['aT', 'a_T, along the path'], ['aN', 'a_N, toward the axis'], ['accel', '|a|'], ['kappa', 'Curvature κ'], ['tau', 'Torsion τ'], ['arc', 'Distance travelled since t = 0']], 'The motion');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, viewEl, h('p', { class: 'kl-sim-caption', text: 'Green arrow: velocity v. Brown arrow: acceleration a. Turn the view by dragging it or with the arrow keys.' })), h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((x) => x.el)), ro.el), live);
  slotParent.append(root);

  let view = null, st0 = null, curveKey = '';
  createView3d(viewEl, { bounds: BOX, label: 'A point moving along a helix, with its velocity and acceleration', describe: () => (st0 ? describe(st0) : ''), axesOptions: { step: 1 } }).then((v) => { view = v; view.on('backend', () => { curveKey = ''; if (st0) draw(st0); }); if (st0) draw(st0); }).catch(() => { viewEl.textContent = 'The 3D view could not start in this browser; the numbers below describe the motion in full.'; });

  function draw(st) {
    st0 = st;
    if (!view) return;
    const key = `${st.a},${st.b},${view.backend}`;
    if (key !== curveKey) {
      const pts = []; for (let i = 0; i <= 480; i++) { const u = (12 * i) / 480, p = helixPoint(st.a, st.b, u); if (p.every((x) => Math.abs(x) <= 3.5)) pts.push(p); }
      view.set('helix', view.detail.lines ? Object.assign(polylines([pts], { color: hex('#5B6473') }), { width: 2, halo: true }) : tubes([pts], { radius: 0.03, sides: view.detail.tubeSides, color: hex('#5B6473') }));
      curveKey = key;
    }
    const p = helixPoint(st.a, st.b, st.u), du = st.du, s2 = st.kind === 'speeding' ? 1 : 0;
    // v = r′(u)·du/dt, a = r″(u)·(du/dt)² + r′(u)·d²u/dt²
    const r1 = [-st.a * Math.sin(st.u), st.a * Math.cos(st.u), st.b], r2 = [-st.a * Math.cos(st.u), -st.a * Math.sin(st.u), 0];
    const v = r1.map((x) => x * du), a = r2.map((x, i) => x * du * du + r1[i] * s2);
    if (values.vectors && p.every((x) => Math.abs(x) <= 3.5)) {
      const list = [{ origin: p, vector: v, color: '#0A6E52' }, { origin: p, vector: a, color: '#B45309' }].filter((x) => Math.hypot(...x.vector) > 1e-9);
      view.set('vectors', view.detail.lines ? Object.assign(arrowLines(list, { colorOf: (i) => hex(list[i].color) }), { width: 2.5 }) : arrows(list, { colorOf: (i) => hex(list[i].color) }));
    } else view.remove('vectors');
    view.labels(p.every((x) => Math.abs(x) <= 3.5) ? [{ position: p, text: '●', dx: -4.5, dy: 5 }] : []);
    view.describe();
  }
  const describe = (st) => `At t = ${fmt(st.t, 2)} the point moves at speed ${fmt(st.speed, 3)}. Its acceleration has a part ${fmt(st.aT, 3)} along the path and a part ${fmt(st.aN, 3)} toward the helix's axis; curvature ${fmt(st.kappa, 4)}.`;
  const F = {
    speed: (st) => fmt(st.speed, 4), aT: (st) => fmt(st.aT, 4), aN: (st) => fmt(st.aN, 4), accel: (st) => fmt(st.accel, 4),
    kappa: (st) => `${fmt(st.kappa, 4)} = a/(a² + b²)`, tau: (st) => `${fmt(st.tau, 4)} = b/(a² + b²)`, arc: (st) => fmt(st.arc, 3),
  };
  const ad = adapter({ root, controls: c, values, ro, compute: (vv) => helixState(vv), draw, describe, readout: (st) => ro.update(st, F) });
  ad.update(false);
  return ad;
}

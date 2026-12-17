// "Read the mountain" (Milestone 3A, Calculo 3D): a mountain with two equal peaks,
//   f(x, y) = h·e^(−((x − d)² + y²)) + h·e^(−((x + d)² + y²)),
// drawn as a surface (the 3D view) with a horizontal slice at height c, and as a contour map with the level f = c
// highlighted. For d > 1/√2 there is a saddle at the origin, at the exact height 2h·e^(−d²); for d ≤ 1/√2 the peaks
// merge into one. The state reports that height, how far the slice is from it, the pieces of the level curve, the
// horizontal spacing of equally spaced levels near the top and lower down, and whether the learner picked the
// steeper of two marked paths (decided by their average slopes).
import { SIMS } from './manifest.js';
import { h, fmt, numberControl, choiceControl, readouts, adapter } from './common.js';
import { createView3d } from '../../view3d/view3d.js';
import { gridSurface, segments, patch, ramp, hex } from '../../view3d/meshes.js';
import { sampleGraph, contours, pieces as countPieces } from '../../calc/sample.js';

const M = SIMS.mountain, BOX = { x: [-3, 3], y: [-3, 3], z: [0, 4] };
export const mountainF = (hh, d) => (p) => hh * Math.exp(-((p[0] - d) ** 2 + p[1] ** 2)) + hh * Math.exp(-((p[0] + d) ** 2 + p[1] ** 2));
// the right-hand peak along y = 0: g(x) = h(e^(−(x−d)²) + e^(−(x+d)²)) is largest where g′ = 0; found by bisection on
// g′ between x = 0 (or the merged peak at 0) and x = d + 1
export function peakOf(hh, d) {
  const g1 = (x) => -2 * (x - d) * Math.exp(-((x - d) ** 2)) - 2 * (x + d) * Math.exp(-((x + d) ** 2));
  if (d <= Math.SQRT1_2) return { x: 0, value: 2 * hh * Math.exp(-d * d) };
  let a = 1e-9, b = d + 1;   // g′ > 0 just right of the saddle, < 0 beyond the peak
  for (let i = 0; i < 200; i++) { const m = (a + b) / 2; if (g1(m) > 0) a = m; else b = m; }
  const x = (a + b) / 2; return { x, value: mountainF(hh, d)([x, 0]) };
}
export function mountainState(v) {
  const f = mountainF(v.h, v.d), pk = peakOf(v.h, v.d), has = v.d > Math.SQRT1_2, saddle = has ? 2 * v.h * Math.exp(-v.d * v.d) : NaN;
  // where g falls to a height H east of the peak (g decreases there): bisection
  const east = (H) => { let a = pk.x, b = pk.x + 4; if (f([b, 0]) > H) return NaN; for (let i = 0; i < 100; i++) { const m = (a + b) / 2; if (f([m, 0]) > H) a = m; else b = m; } return (a + b) / 2; };
  const P = pk.value, near = east(0.6 * P) - east(0.8 * P), far = east(0.2 * P) - east(0.4 * P);
  const slope = (q0, q1) => Math.abs(f(q1) - f(q0)) / Math.hypot(q1[0] - q0[0], q1[1] - q0[1]);
  const sA = slope([pk.x, 0], [pk.x + 1.2, 0]), sB = slope([pk.x, 0], [pk.x, 1.2]), steeper = sA > sB ? 'A' : 'B';
  const grid = sampleGraph(f, BOX, 72), segs = contours(f, grid, [v.c])[0];
  return {
    h: v.h, d: v.d, c: v.c, px: v.px, py: v.py, z: f([v.px, v.py]), peak: P, saddle, hasSaddle: has ? 1 : 0, gapSaddle: has ? Math.abs(v.c - saddle) : 99,
    pieces: segs.length ? countPieces(segs) : 0, near, far, pick: v.pick, pickRight: v.pick === steeper ? 1 : 0, steeper, sA, sB, peakX: pk.x,
  };
}

export function mount(slotParent, init = {}) {
  const values = { h: 2, d: 1, c: 1, px: 0.5, py: 0.5, pick: 'none', ...init };
  const root = h('div', { class: 'kl-sim kl-sim--mountain' });
  const viewEl = h('div', { class: 'kl-sim-view' }), mapId = `kl-mt-${Math.random().toString(36).slice(2, 7)}`;
  const map = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  for (const [k, val] of Object.entries({ class: 'kl-sim-svg c3-map', viewBox: '0 0 400 400', role: 'img', 'aria-labelledby': `${mapId}-t`, 'aria-describedby': `${mapId}-d` })) map.setAttribute(k, val);
  const mapDesc = h('p', { class: 'kl-sim-caption', id: `${mapId}-d` }), mapTitle = h('p', { class: 'kl-vh', id: `${mapId}-t`, text: 'Contour map of the mountain' });
  const c = {};
  for (const k of ['h', 'd', 'c', 'px', 'py']) c[k] = numberControl(k, M.controls[k], values[k], (val) => c[k].onInput(val));
  c.pick = choiceControl('pick', M.controls.pick, values.pick, (val) => c.pick.onInput(val), { none: 'Not chosen yet', A: 'Path A (east)', B: 'Path B (north)' });
  const ro = readouts([['z', 'Elevation at the point'], ['peak', 'Highest point'], ['saddle', 'Saddle'], ['pieces', 'The level f = c'], ['spacing', 'Spacing of equally spaced levels, east of the peak']], 'The mountain');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, viewEl, h('figure', { class: 'kl-sim-fig' }, map, mapTitle, mapDesc)), h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((x) => x.el)), ro.el), live);
  slotParent.append(root);

  let view = null, st0 = null, surfaceKey = '';
  createView3d(viewEl, { bounds: BOX, label: 'The mountain as a surface, with a horizontal slice', describe: () => (st0 ? describe(st0) : ''), axesOptions: { step: 1 } }).then((v) => { view = v; view.on('backend', () => { surfaceKey = ''; if (st0) draw(st0); }); if (st0) draw(st0); }).catch(() => { viewEl.textContent = 'The 3D view could not start in this browser; the contour map and the numbers below show the same mountain.'; });

  function draw(st) {
    st0 = st;
    const f = mountainF(st.h, st.d);
    drawMap(st, f);
    if (!view) return;
    const key = `${st.h},${st.d},${view.backend}`;
    if (key !== surfaceKey) { const g = sampleGraph(f, BOX, view.detail.surface, { zWindow: BOX.z }); view.set('surface', gridSurface(g, { color: (p) => ramp(p[2] / 3), clipZ: BOX.z }), { pickable: false }); surfaceKey = key; }
    view.set('slice', patch([0, 0, st.c], [6, 0, 0], [0, 6, 0], { color: hex('#6B8FD6'), opacity: 0.3, n: 2 }));
    const g = sampleGraph(f, BOX, 72), segs = contours(f, g, [st.c])[0];
    view.set('level', Object.assign(segments(segs.map(([a, b]) => Object.assign([[a[0], a[1], st.c + 0.01], [b[0], b[1], st.c + 0.01]], { color: hex('#C2410C') }))), { overlay: view.detail.lines, width: 3 }));
    const pz = f([st.px, st.py]);
    view.labels([{ position: [st.px, st.py, pz], text: '●', dx: -4.5, dy: 5 }, { position: [st.px, st.py, pz], text: `${fmt(pz, 2)}` }]);
    view.describe();
  }
  function drawMap(st, f) {
    const X = (x) => ((x + 3) / 6) * 400, Y = (y) => 400 - ((y + 3) / 6) * 400, g = sampleGraph(f, BOX, 96);
    const levels = []; for (let k = 1; k * 0.25 < st.peak; k++) levels.push(k * 0.25);
    const all = contours(f, g, [...levels, st.c]), path = (segs) => segs.map(([a, b]) => `M${X(a[0]).toFixed(1)} ${Y(a[1]).toFixed(1)}L${X(b[0]).toFixed(1)} ${Y(b[1]).toFixed(1)}`).join('');
    let s = `<path class="c3-axis" d="M0 ${Y(0)}H400M${X(0)} 0V400"/>`;
    levels.forEach((L, i) => { s += `<path class="c3-level" d="${path(all[i])}"/>`; });
    s += `<path class="c3-level-hi" d="${path(all[all.length - 1])}"/>`;
    const px = st.peakX;
    s += `<path class="kl-mt-path" d="M${X(px)} ${Y(0)}H${X(px + 1.2)}"/><text class="c3-tick" x="${X(px + 1.2) + 4}" y="${Y(0) + 4}">A</text>`;
    s += `<path class="kl-mt-path" d="M${X(px)} ${Y(0)}V${Y(1.2)}"/><text class="c3-tick" x="${X(px) + 4}" y="${Y(1.2) - 4}">B</text>`;
    s += `<circle class="c3-probe" cx="${X(st.px)}" cy="${Y(st.py)}" r="6"/>`;
    map.innerHTML = s;
    mapDesc.textContent = `Seen from above, x and y from −3 to 3. Grey curves every 0.25 in height; the orange curve is the level f = ${fmt(st.c, 2)}. Paths A (east) and B (north) start at the right-hand peak and are 1.2 long.`;
  }
  const describe = (st) => `Slice at height ${fmt(st.c, 2)}: ${st.pieces === 0 ? 'it misses the mountain' : `${st.pieces} piece${st.pieces === 1 ? '' : 's'} of level curve`}. ${st.hasSaddle ? `The saddle is at height ${fmt(st.saddle, 4)}` : 'There is no saddle: the two peaks have merged into one'}. Elevation at the point (${fmt(st.px, 2)}, ${fmt(st.py, 2)}): ${fmt(st.z, 3)}.`;
  const F = {
    z: (st) => `${fmt(st.z, 3)} at (${fmt(st.px, 2)}, ${fmt(st.py, 2)})`,
    peak: (st) => `${fmt(st.peak, 3)} at (±${fmt(st.peakX, 3)}, 0)`,
    saddle: (st) => (st.hasSaddle ? `at the origin, height 2h·e^(−d²) ≈ ${fmt(st.saddle, 4)}; the slice is ${fmt(st.gapSaddle, 3)} away` : 'none: with d ≤ 1/√2 ≈ 0.707 the peaks merge into one'),
    pieces: (st) => (st.pieces === 0 ? 'misses the mountain (or touches it only at a point)' : `${st.pieces} piece${st.pieces === 1 ? '' : 's'}${st.hasSaddle && st.gapSaddle < 0.005 ? ': at the saddle the two loops touch' : ''}`),
    spacing: (st) => `between 80% and 60% of the peak's height: ${fmt(st.near, 3)}; between 40% and 20%: ${fmt(st.far, 3)} (the same drop in height)`,
  };
  const ad = adapter({ root, controls: c, values, ro, compute: (v) => mountainState(v), draw, describe, readout: (st) => ro.update(st, F) });
  ad.update(false);
  return ad;
}

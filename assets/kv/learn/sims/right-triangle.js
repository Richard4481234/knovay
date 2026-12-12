// Triangle with squares on its sides. Sides a and b meet at angle C (90° gives a right triangle).
// Drag the two corner handles, or use the sliders and number boxes. The squares' areas are a², b² and c².
import { SIMS } from './manifest.js';
import { triangle, triangleVertices } from '../models.js';
import { h, s, fmt, numberControl, flagControl, readouts, adapter, svgPoint } from './common.js';

const M = SIMS['right-triangle'];

export function mount(slotParent, init = {}) {
  const values = { a: 3, b: 4, C: 90, squares: true, snap: false, ...init };
  const root = h('div', { class: 'kl-sim kl-sim--triangle' });
  const svg = s('svg', { class: 'kl-sim-svg', viewBox: '0 0 400 320', role: 'img', 'aria-labelledby': 'kl-tri-title kl-tri-desc' });
  s('title', { id: 'kl-tri-title' }, svg).textContent = 'Triangle with squares on its sides';
  const desc = s('desc', { id: 'kl-tri-desc' }, svg);
  const gSq = s('g', {}, svg), gTri = s('g', {}, svg), gLab = s('g', {}, svg), gHandles = s('g', {}, svg);
  const c = {};
  for (const k of ['a', 'b', 'C']) c[k] = numberControl(k, M.controls[k], values[k], (v) => c[k].onInput(v));
  for (const k of ['squares', 'snap']) c[k] = flagControl(k, M.controls[k], values[k], (v) => c[k].onInput(v));
  const ro = readouts([['a', 'a'], ['b', 'b'], ['C', 'Angle C'], ['c', 'c (third side)'], ['a2', 'a²'], ['b2', 'b²'], ['sum', 'a² + b²'], ['c2', 'c²'], ['gap', 'c² − (a² + b²)']], 'Measurements');
  const live = h('p', { class: 'kl-sim-live kl-vh', 'aria-live': 'polite' });
  root.append(h('div', { class: 'kl-sim-stage' }, svg), h('div', { class: 'kl-sim-panel' }, h('div', { class: 'kl-ctls' }, ...Object.values(c).map((x) => x.el)), ro.el), live);
  slotParent.append(root);

  const F = { a: (st) => fmt(st.a), b: (st) => fmt(st.b), C: (st) => fmt(st.C, 1) + '°', c: (st) => fmt(st.c, 3), a2: (st) => fmt(st.a2), b2: (st) => fmt(st.b2), sum: (st) => fmt(st.sum), c2: (st) => fmt(st.c2), gap: (st) => fmt(st.gap) };
  let view = { k: 20, ox: 0, oy: 0 };

  function draw(st) {
    const V = triangleVertices(st);
    // squares built outward on each side (outward = away from the third vertex)
    const sq = (P, Q, R) => {
      const dx = Q[0] - P[0], dy = Q[1] - P[1];
      let nx = -dy, ny = dx;
      const mx = (P[0] + Q[0]) / 2 - R[0], my = (P[1] + Q[1]) / 2 - R[1];
      if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
      return [P, Q, [Q[0] + nx, Q[1] + ny], [P[0] + nx, P[1] + ny]];
    };
    const sqA = sq(V.C, V.B, V.A), sqB = sq(V.A, V.C, V.B), sqC = sq(V.B, V.A, V.C);
    const all = [V.A, V.B, V.C, ...(values.squares ? [...sqA, ...sqB, ...sqC] : [])];
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    const minX = Math.min(...xs), maxX = Math.max(...xs), minY = Math.min(...ys), maxY = Math.max(...ys);
    const k = Math.min(360 / (maxX - minX || 1), 280 / (maxY - minY || 1));
    view = { k, ox: 20 - minX * k + (360 - (maxX - minX) * k) / 2, oy: 300 + minY * k - (280 - (maxY - minY) * k) / 2 };
    const P = (p) => `${(view.ox + p[0] * k).toFixed(1)},${(view.oy - p[1] * k).toFixed(1)}`;
    gSq.replaceChildren(); gTri.replaceChildren(); gLab.replaceChildren(); gHandles.replaceChildren();
    if (values.squares) {
      for (const [pts, cls, side] of [[sqA, 'kl-sq-a', st.a], [sqB, 'kl-sq-b', st.b], [sqC, 'kl-sq-c', st.c]]) {
        s('polygon', { points: pts.map(P).join(' '), class: cls }, gSq);
        // unit grid inside a square whose side is a whole number, so its area can be counted
        if (Math.abs(side - Math.round(side)) < 1e-9 && side <= 15) {
          const n = Math.round(side), [p0, p1, , p3] = pts;
          for (let i = 1; i < n; i++) {
            const t = i / n;
            const a1 = [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t], a2 = [p3[0] + (p1[0] - p0[0]) * t, p3[1] + (p1[1] - p0[1]) * t];
            const b1 = [p0[0] + (p3[0] - p0[0]) * t, p0[1] + (p3[1] - p0[1]) * t], b2 = [p1[0] + (p3[0] - p0[0]) * t, p1[1] + (p3[1] - p0[1]) * t];
            s('line', { x1: P(a1).split(',')[0], y1: P(a1).split(',')[1], x2: P(a2).split(',')[0], y2: P(a2).split(',')[1], class: 'kl-sq-grid' }, gSq);
            s('line', { x1: P(b1).split(',')[0], y1: P(b1).split(',')[1], x2: P(b2).split(',')[0], y2: P(b2).split(',')[1], class: 'kl-sq-grid' }, gSq);
          }
        }
        const cx = pts.reduce((m, p) => m + p[0], 0) / 4, cy = pts.reduce((m, p) => m + p[1], 0) / 4;
        const t = s('text', { x: P([cx, cy]).split(',')[0], y: P([cx, cy]).split(',')[1], class: 'kl-sq-label', 'text-anchor': 'middle', 'dominant-baseline': 'middle' }, gLab);
        t.textContent = `${cls === 'kl-sq-a' ? 'a²' : cls === 'kl-sq-b' ? 'b²' : 'c²'} = ${fmt(side * side, side * side >= 100 ? 1 : 2)}`;
      }
    }
    s('polygon', { points: [V.A, V.B, V.C].map(P).join(' '), class: 'kl-tri' }, gTri);
    if (Math.abs(st.C - 90) < 1e-9) {   // right-angle mark
      const r = 0.6 / Math.max(1, Math.max(st.a, st.b) / 6);
      s('polyline', { points: [[r, 0], [r, r], [0, r]].map(P).join(' '), class: 'kl-right-mark' }, gTri);
    }
    const mid = (p, q) => [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    for (const [pt, label] of [[mid(V.C, V.B), 'a'], [mid(V.C, V.A), 'b'], [mid(V.A, V.B), 'c']]) {
      const t = s('text', { x: P(pt).split(',')[0], y: P(pt).split(',')[1], class: 'kl-side-label', 'text-anchor': 'middle', dy: '-4' }, gLab); t.textContent = label;
    }
    for (const [pt, name] of [[V.B, 'B'], [V.A, 'A']]) {
      const [x, y] = P(pt).split(',');
      s('circle', { cx: x, cy: y, r: 11, class: 'kl-handle', 'data-handle': name }, gHandles);
    }
    desc.textContent = `Sides a ${fmt(st.a)} and b ${fmt(st.b)} meet at an angle of ${fmt(st.C, 1)} degrees. The third side c is ${fmt(st.c, 3)}. a squared plus b squared is ${fmt(st.sum)}; c squared is ${fmt(st.c2)}.`;
  }

  const ad = adapter({ root, controls: c, values, ro, compute: (v) => triangle(v), draw, readout: (st) => ro.update(st, F),
    describe: (st) => `c is ${fmt(st.c, 2)}. a² + b² = ${fmt(st.sum)}, c² = ${fmt(st.c2)}.` });

  // dragging: B changes a (along the x-axis); A changes b and, unless the angle is locked, C
  let drag = null;
  svg.addEventListener('pointerdown', (e) => { const hd = e.target.getAttribute && e.target.getAttribute('data-handle'); if (!hd) return; drag = hd; svg.setPointerCapture(e.pointerId); e.preventDefault(); });
  svg.addEventListener('pointermove', (e) => {
    if (!drag) return;
    const p = svgPoint(svg, e), x = (p.x - view.ox) / view.k, y = (view.oy - p.y) / view.k;
    const snap = (v) => (values.snap ? Math.round(v) : Math.round(v * 10) / 10);
    const lim = (v, ctl) => Math.min(ctl.max, Math.max(ctl.min, v));
    if (drag === 'B') ad.set({ a: lim(snap(x), M.controls.a) }, true);
    else {
      const len = Math.hypot(x, y), ang = (Math.atan2(y, x) * 180) / Math.PI;
      const upd = { b: lim(snap(len), M.controls.b) };
      if (!c.C.el.classList.contains('is-locked')) upd.C = lim(Math.round(ang), M.controls.C);
      ad.set(upd, true);
    }
  });
  const end = () => { drag = null; };
  svg.addEventListener('pointerup', end); svg.addEventListener('pointercancel', end);
  // whole-number mode rounds the current sides
  const prevFlag = c.snap.onInput;
  c.snap.onInput = (v) => { values.snap = v; if (v) { values.a = Math.round(values.a); values.b = Math.round(values.b); } prevFlag(v); };
  ad.update(false);
  return ad;
}

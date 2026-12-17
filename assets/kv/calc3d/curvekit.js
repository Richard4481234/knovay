// Shared parts of the curve explorers A5–A7 (Milestone 3A): reading r(t) and its interval, the window that fits the
// curve, drawing it (a tube with WebGL, a line with an edge without), the direction arrows, the shadows on the walls,
// and reparametrization by substitution (t → 2t, t → −t).
import { curve } from '../calc/curves.js';
import { sampleCurve } from '../calc/sample.js';
import { tubes, polylines, arrows, arrowLines, segments, hex } from '../view3d/meshes.js';
import { $, readNumber } from './explorer.js';

export const CURVE_COLOR = '#0A6E52';
// Read the three components and the interval from the page's inputs (#c3-x, #c3-y, #c3-z, #c3-a, #c3-b).
export function readCurve() {
  const srcs = ['#c3-x', '#c3-y', '#c3-z'].map((id) => $(id).value);
  let C;
  try { C = curve(srcs); } catch (e) { return { error: e.message }; }
  const a = readNumber($('#c3-a').value, { name: 'The start of the interval' }), b = readNumber($('#c3-b').value, { name: 'The end of the interval' });
  if (a.error || b.error) return { error: a.error || b.error };
  if (!(b.value > a.value)) return { error: 'The interval needs its start smaller than its end.' };
  if (b.value - a.value > 200) return { error: 'Keep the interval shorter than 200.' };
  return { C, srcs, a, b, range: [a.value, b.value] };
}
// The window: the smallest of a few sizes that holds the sampled curve (so a small curve is not lost in a big box).
export function windowFor(C, [a, b]) {
  let m = 0;
  for (let i = 0; i <= 400; i++) { const p = C.r(a + (b - a) * i / 400); if (p.every(Number.isFinite)) m = Math.max(m, ...p.map(Math.abs)); }
  return [2, 3.5, 5, 8, 12].find((w) => m <= 0.92 * w) || 12;
}
export function sample(view, C, range, W) {
  const box = { x: [-W, W], y: [-W, W], z: [-W, W] };
  return sampleCurve(C.r, range, { scale: W, box, maxChord: view.detail.curveChord * W / 3, conditions: C.conditions, param: C.param });
}
export function drawTube(view, id, pieces, { color = CURVE_COLOR, radius = 0.035, W = 3 } = {}) {
  const ps = pieces.filter((p) => p.length > 1);
  if (!ps.length) { view.remove(id); return; }
  view.set(id, view.detail.lines ? Object.assign(polylines(ps, { color: hex(color) }), { width: 3, halo: true }) : tubes(ps, { radius: radius * W / 3, sides: view.detail.tubeSides, color: hex(color) }));
}
export function drawArrows(view, id, list, W = 3) {
  const ok = list.filter((x) => x.origin.every(Number.isFinite) && x.vector.every(Number.isFinite) && Math.hypot(...x.vector) > 1e-9);
  if (!ok.length) { view.remove(id); return; }
  const k = W / 3;
  view.set(id, view.detail.lines ? Object.assign(arrowLines(ok, { colorOf: (i) => hex(ok[i].color), headLength: 0.16 * k }), { width: 2.5 }) : arrows(ok, { colorOf: (i) => hex(ok[i].color), shaft: 0.018 * k, head: 0.06 * k, headLength: 0.16 * k }));
}
// Arrows along the curve at a quarter, a half and three quarters of the interval, pointing the way t increases.
export function directionArrows(C, [a, b], W) {
  const out = [];
  for (const s of [0.25, 0.5, 0.75]) {
    const t = a + (b - a) * s, p = C.r(t), v = C.rp(t), L = Math.hypot(...v);
    if (p.every(Number.isFinite) && L > 1e-9) out.push({ origin: p, vector: v.map((x) => (x / L) * 0.45 * W / 3), color: '#12305A' });
  }
  return out;
}
// The curve's shadows: on the floor (z at the bottom of the box), the back wall (y at the top) and the side wall
// (x at the bottom), as thin grey lines.
export function shadows(view, pieces, W) {
  const pairs = [], grey = [0.62, 0.66, 0.72];
  for (const p of pieces) for (let k = 0; k + 1 < p.length; k++) {
    const [u, v] = [p[k], p[k + 1]];
    pairs.push(Object.assign([[u[0], u[1], -W], [v[0], v[1], -W]], { color: grey }), Object.assign([[u[0], W, u[2]], [v[0], W, v[2]]], { color: grey }), Object.assign([[-W, u[1], u[2]], [-W, v[1], v[2]]], { color: grey }));
  }
  if (pairs.length) view.set('shadows', segments(pairs)); else view.remove('shadows');
}
// Reparametrize by substituting t → 2t ("twice as fast", on [a/2, b/2]) or t → −t (reversed, on [−b, −a]), in the
// typed text itself, so the inputs stay readable: every t that is not part of a name (tan, sqrt) is replaced.
export function substituted(srcs, kind) {
  const by = kind === 'double' ? '(2t)' : '(-t)';
  return srcs.map((s) => s.replace(/(?<![A-Za-z])t(?![A-Za-z])/g, by));
}
// Several triangle meshes as one object.
export function mergeMeshes(ms) {
  if (ms.length === 1) return ms[0];
  const n = ms.reduce((t, m) => t + m.positions.length, 0), pos = new Float32Array(n), nrm = new Float32Array(n), col = new Float32Array(n), idx = [];
  let off = 0;
  for (const m of ms) { pos.set(m.positions, off); nrm.set(m.normals, off); col.set(m.colors, off); for (const k of m.indices) idx.push(k + off / 3); off += m.positions.length; }
  return { kind: 'triangles', positions: pos, normals: nrm, colors: col, indices: new Uint32Array(idx), opacity: 1 };
}

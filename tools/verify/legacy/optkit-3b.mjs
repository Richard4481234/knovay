// Optimization on regions and under constraints (Milestone 3B): the computations of the explorers "Extreme values on
// a region" (B6) and "Lagrange multipliers" (B7), without any page code, so that the independent verification
// (tools/verify/calc3b-export.mjs) runs exactly what the pages run. Moved here from the two page modules, with the
// page's state passed in as arguments.
import * as S from '../../../assets/kv/calc/sym.js';
import { valueAt } from '../../../assets/kv/calc/evaluate.js';
import { criticalPoints } from '../../../assets/kv/calc/critical.js';
import { sampleGraph, contours } from '../../../assets/kv/calc/sample.js';
import { num, node } from '../../../assets/kv/calc3d/diffkit.js';

const K = (e) => valueAt({ expr: e, conditions: S.domain(e), variables: [] }, {});
const B0 = { x: [-3, 3], y: [-3, 3] };

// ---------------------------------------------------------------- B6: regions
export function regionOf(R) {
  const p = R.p.map(num);
  if (R.type === 'rect') { const [x0, x1, y0, y1] = p; if (!(x1 > x0 && y1 > y0)) return { error: 'Give x from < to and y from < to.' };
    const c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]], ce = [[R.p[0], R.p[2]], [R.p[1], R.p[2]], [R.p[1], R.p[3]], [R.p[0], R.p[3]]];
    return { inside: (x, y) => x >= x0 && x <= x1 && y >= y0 && y <= y1, strict: (x, y) => x > x0 && x < x1 && y > y0 && y < y1, pieces: [0, 1, 2, 3].map((i) => ({ a: c[i], b: c[(i + 1) % 4], at: (t) => [c[i][0] + t * (c[(i + 1) % 4][0] - c[i][0]), c[i][1] + t * (c[(i + 1) % 4][1] - c[i][1])], len: Math.hypot(c[(i + 1) % 4][0] - c[i][0], c[(i + 1) % 4][1] - c[i][1]) })), corners: c, cornersExact: ce, outline: c, text: `the rectangle ${R.p[0]} ≤ x ≤ ${R.p[1]}, ${R.p[2]} ≤ y ≤ ${R.p[3]}` }; }
  if (R.type === 'disc') { const [cx, cy, r] = p; if (!(r > 0)) return { error: 'The radius must be positive.' };
    const at = (t) => [cx + r * Math.cos(2 * Math.PI * t), cy + r * Math.sin(2 * Math.PI * t)];
    return { inside: (x, y) => (x - cx) ** 2 + (y - cy) ** 2 <= r * r, strict: (x, y) => (x - cx) ** 2 + (y - cy) ** 2 < r * r, pieces: [{ at, len: 2 * Math.PI * r, closed: true }], corners: [], cornersExact: [], outline: Array.from({ length: 97 }, (_, i) => at(i / 96)), circle: [[cx, cy], r], text: `the disc ${cx === 0 ? 'x²' : `(x ${cx < 0 ? '+' : '−'} ${R.p[0].replace(/^-/, '')})²`} + ${cy === 0 ? 'y²' : `(y ${cy < 0 ? '+' : '−'} ${R.p[1].replace(/^-/, '')})²`} ≤ ${/^[\d.]+$/.test(R.p[2]) ? `${R.p[2]}²` : `(${R.p[2]})²`}` }; }
  const [ax, ay, bx, by, cx, cy] = p, area = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
  if (Math.abs(area) < 1e-12) return { error: 'The three corners must not lie on one line.' };
  const c = [[ax, ay], [bx, by], [cx, cy]], s = Math.sign(area), side = (P, Q, x, y) => s * ((Q[0] - P[0]) * (y - P[1]) - (Q[1] - P[1]) * (x - P[0]));
  return { inside: (x, y) => [0, 1, 2].every((i) => side(c[i], c[(i + 1) % 3], x, y) >= -1e-12), strict: (x, y) => [0, 1, 2].every((i) => side(c[i], c[(i + 1) % 3], x, y) > 1e-12), pieces: [0, 1, 2].map((i) => ({ a: c[i], b: c[(i + 1) % 3], at: (t) => [c[i][0] + t * (c[(i + 1) % 3][0] - c[i][0]), c[i][1] + t * (c[(i + 1) % 3][1] - c[i][1])], len: Math.hypot(c[(i + 1) % 3][0] - c[i][0], c[(i + 1) % 3][1] - c[i][1]) })), corners: c, cornersExact: [[R.p[0], R.p[1]], [R.p[2], R.p[3]], [R.p[4], R.p[5]]], outline: c, text: `the triangle with corners (${R.p[0]}, ${R.p[1]}), (${R.p[2]}, ${R.p[3]}), (${R.p[4]}, ${R.p[5]})` };
}
// ---------------------------------------------------------------- the search (for typed functions or changed regions)
export function golden(g, a, b, sign) {   // maximise sign·g on [a, b]
  const r = (Math.sqrt(5) - 1) / 2; let c = b - r * (b - a), d = a + r * (b - a), fc = sign * g(c), fd = sign * g(d);
  for (let i = 0; i < 80 && b - a > 1e-13; i++) { if (fc > fd) { b = d; d = c; fd = fc; c = b - r * (b - a); fc = sign * g(c); } else { a = c; c = d; fc = fd; d = a + r * (b - a); fd = sign * g(d); } }
  return (a + b) / 2;
}
export function searchRegion(fn, Rg) {
  const out = [], f = fn.f;
  const box = { x: [Math.min(...Rg.outline.map((p) => p[0])), Math.max(...Rg.outline.map((p) => p[0]))], y: [Math.min(...Rg.outline.map((p) => p[1])), Math.max(...Rg.outline.map((p) => p[1]))] };
  const cps = criticalPoints(fn.F, box);
  for (const q of cps) if (Rg.strict(...q.p)) out.push({ p: q.p, kind: 'interior', how: `Newton (${q.kind === 'inconclusive' || q.kind === 'curve' ? 'second-derivative test inconclusive' : q.kind})` });
  // points where ∇f is undefined but f is defined: from a 121 × 121 grid, the extreme ones (approximate)
  const gx = S.compileFloat(fn.d('x'), ['x', 'y']), gy = S.compileFloat(fn.d('y'), ['x', 'y']), nd = [];
  for (let j = 0; j <= 120; j++) for (let i = 0; i <= 120; i++) { const x = box.x[0] + (box.x[1] - box.x[0]) * i / 120, y = box.y[0] + (box.y[1] - box.y[0]) * j / 120; if (!Rg.strict(x, y)) continue; const v = f([x, y]); if (Number.isFinite(v) && !(Number.isFinite(gx([x, y])) && Number.isFinite(gy([x, y])))) nd.push([x, y, v]); }
  if (nd.length) { nd.sort((u, v) => u[2] - v[2]); for (const q of [nd[0], nd[nd.length - 1]]) out.push({ p: [q[0], q[1]], kind: 'nondiff', how: 'grid: ∇f is undefined here (approximate location)' }); }
  for (const piece of Rg.pieces) {
    const n = 400, g = (t) => f(piece.at(t)), vals = Array.from({ length: n + 1 }, (_, i) => g(i / n));
    for (let i = 1; i < n; i++) { const a = vals[i - 1], b = vals[i], c = vals[i + 1]; if (![a, b, c].every(Number.isFinite)) continue; if ((b >= a && b >= c && (b > a || b > c)) || (b <= a && b <= c && (b < a || b < c))) { const sign = b >= a ? 1 : -1, t = golden(g, (i - 1) / n, (i + 1) / n, sign); if (t > 1e-9 && t < 1 - 1e-9) out.push({ p: piece.at(t), kind: 'boundary', how: 'sampling, then golden-section search along the boundary' }); } }
    if (piece.closed) { const t = [0, 1].map((k) => vals[k === 0 ? 0 : n]); if (Number.isFinite(t[0]) && Number.isFinite(vals[1]) && Number.isFinite(vals[n - 1])) { const b = vals[0], a = vals[n - 1], c = vals[1]; if ((b >= a && b >= c) || (b <= a && b <= c)) out.push({ p: piece.at(0), kind: 'boundary', how: 'sampling along the boundary' }); } }
  }
  Rg.corners.forEach((c) => out.push({ p: c, kind: 'corner', how: 'a corner' }));
  const uniq = []; for (const q of out) if (!uniq.some((u) => Math.hypot(u.p[0] - q.p[0], u.p[1] - q.p[1]) < 1e-7)) uniq.push(q);
  return { cands: uniq, stats: cps.search };
}
// a dense grid of the region: an independent, inexact check
export function gridCheck(fn, Rg) {
  let lo = Infinity, hi = -Infinity, n = 0, pl = null, ph = null;
  const xs = Rg.outline.map((p) => p[0]), ys = Rg.outline.map((p) => p[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  for (let j = 0; j <= 200; j++) for (let i = 0; i <= 200; i++) { const x = x0 + (x1 - x0) * i / 200, y = y0 + (y1 - y0) * j / 200; if (!Rg.inside(x, y)) continue; const v = fn.f([x, y]); if (!Number.isFinite(v)) continue; n++; if (v < lo) { lo = v; pl = [x, y]; } if (v > hi) { hi = v; ph = [x, y]; } }
  return { lo, hi, n, pl, ph };
}
// ---------------------------------------------------------------- B7: the constraint as a curve to move along
export function joinSegments(segs) {   // contour segments → polylines
  const key = (p) => `${Math.round(p[0] * 1e7)},${Math.round(p[1] * 1e7)}`, adj = new Map(), used = new Set();
  segs.forEach(([a, b], i) => { for (const p of [a, b]) { const k = key(p); if (!adj.has(k)) adj.set(k, []); adj.get(k).push(i); } });
  const lines = [];
  segs.forEach((sg, i) => {
    if (used.has(i)) return; used.add(i); const line = [sg[0], sg[1]];
    for (const end of [1, 0]) { let p = end ? line[line.length - 1] : line[0]; for (;;) { const nx = (adj.get(key(p)) || []).find((j) => !used.has(j)); if (nx == null) break; used.add(nx); const [a, b] = segs[nx], q = key(a) === key(p) ? b : a; if (end) line.push(q); else line.unshift(q); p = q; } }
    lines.push(line);
  });
  return lines.sort((u, v) => v.length - u.length);
}
// pr: the preset when its own parametrization applies, else null; g: the constraint function (fn2); cText: c as typed
export function constraintCurve(g, cText, pr) {
  const c = num(cText);
  if (pr) {
    const X = S.compileFloat(S.fromText(pr.param[0], ['t'])), Y = S.compileFloat(S.fromText(pr.param[1], ['t'])), [a, b] = pr.tr;
    const at = (s) => { const t = a + (b - a) * s; return [X([t]), Y([t])]; };
    return { at, n: 1, closed: !!pr.closed, how: `the parametrization (${pr.param.join(', ')})${pr.branchNote ? `, ${pr.branchNote}` : ''}` };
  }
  const grid = sampleGraph(g.f, B0, 160, { domain: g.F }), segs = contours(g.f, grid, [c])[0], lines = joinSegments(segs);
  if (!lines.length) return { error: `g does not take the value ${cText} in the window, so the constraint is empty here.` };
  const L = lines[0], cum = [0]; for (let i = 1; i < L.length; i++) cum.push(cum[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const tot = cum[cum.length - 1], closed = Math.hypot(L[0][0] - L[L.length - 1][0], L[0][1] - L[L.length - 1][1]) < 1e-6;
  const at = (s) => { const d = s * tot; let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const u = (d - cum[i - 1]) / Math.max(1e-300, cum[i] - cum[i - 1]); return [L[i - 1][0] + u * (L[i][0] - L[i - 1][0]), L[i - 1][1] + u * (L[i][1] - L[i - 1][1])]; };
  return { at, n: lines.length, closed, how: `the sampled curve g = ${cText} (the longest of ${lines.length} piece${lines.length === 1 ? '' : 's'} in the window)`, lines };
}
// ---------------------------------------------------------------- solving
export const grad = (fn) => [S.compileFloat(fn.d('x'), ['x', 'y']), S.compileFloat(fn.d('y'), ['x', 'y'])];
export const hess = (fn) => [['x', 'x'], ['x', 'y'], ['y', 'y']].map(([a, b]) => S.compileFloat(fn.d(a, b), ['x', 'y']));
export function newtonLagrange(f, gFn, c) {
  const [fx, fy] = grad(f), [gx, gy] = grad(gFn), [fxx, fxy, fyy] = hess(f), [gxx, gxy, gyy] = hess(gFn), g = gFn.f, out = [];
  let scale = 0; for (let j = 0; j <= 12; j++) for (let i = 0; i <= 12; i++) { const p = [-3 + i / 2, -3 + j / 2]; for (const v of [fx(p), fy(p), gx(p), gy(p), g(p) - c]) if (Number.isFinite(v)) scale = Math.max(scale, Math.abs(v)); }
  for (let j = 0; j <= 12; j++) for (let i = 0; i <= 12; i++) {
    let x = -3 + (i + 0.37) / 2.1, y = -3 + (j + 0.41) / 2.1, p0 = [x, y], G0 = [gx(p0), gy(p0)], n0 = G0[0] ** 2 + G0[1] ** 2, l = n0 > 0 ? (fx(p0) * G0[0] + fy(p0) * G0[1]) / n0 : 0, ok = false;
    for (let it = 0; it < 60; it++) {
      const p = [x, y], F = [fx(p) - l * gx(p), fy(p) - l * gy(p), g(p) - c];
      if (!F.every(Number.isFinite)) break;
      if (Math.hypot(...F) <= 1e-12 * Math.max(1, scale)) { ok = true; break; }
      const a11 = fxx(p) - l * gxx(p), a12 = fxy(p) - l * gxy(p), a22 = fyy(p) - l * gyy(p), b1 = -gx(p), b2 = -gy(p);
      // the 3 × 3 Jacobian [[a11, a12, b1], [a12, a22, b2], [−b1, −b2, 0]] solved by Cramer's rule
      const M = [[a11, a12, b1], [a12, a22, b2], [-b1, -b2, 0]], det3 = (A) => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
      const D = det3(M); if (!(Math.abs(D) > 1e-300)) break;
      const d = [0, 1, 2].map((k) => det3(M.map((row, r) => row.map((v, cI) => (cI === k ? -F[r] : v)))) / D);
      x += d[0]; y += d[1]; l += d[2];
      if (Math.abs(x) > 6 || Math.abs(y) > 6) break;
    }
    if (ok && Math.abs(x) <= 3 && Math.abs(y) <= 3 && !out.some((q) => Math.hypot(q[0] - x, q[1] - y) < 1e-7)) out.push([x, y, l]);
  }
  return out;
}
export function singularNumeric(g, c) {   // points of g = c where ∇g = 0, by Newton on ∇g = 0 then the check g = c
  const [gx, gy] = grad(g), [gxx, gxy, gyy] = hess(g), out = [];
  for (let j = 0; j <= 10; j++) for (let i = 0; i <= 10; i++) {
    let p = [-3 + (i + 0.37) * 0.6, -3 + (j + 0.41) * 0.6], ok = false;
    for (let it = 0; it < 80; it++) { const G = [gx(p), gy(p)], a = gxx(p), b = gxy(p), d = gyy(p), det = a * d - b * b; if (![...G, a, b, d].every(Number.isFinite)) break; if (Math.hypot(...G) < 1e-13) { ok = true; break; } const sc = Math.max(Math.abs(a), Math.abs(d), Math.abs(b)); if (!(Math.abs(det) > 1e-14 * sc * sc)) { p = [p[0] - G[0] / (sc || 1), p[1] - G[1] / (sc || 1)]; continue; } p = [p[0] - (d * G[0] - b * G[1]) / det, p[1] - (a * G[1] - b * G[0]) / det]; }
    if (ok && Math.abs(g.f(p) - c) < 1e-9 * Math.max(1, Math.abs(c)) && !out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6)) out.push(p);
  }
  return out;
}
export function alongSearch(f, gFn, cText, curve) {   // independent: f along the constraint, local extremes by sampling then golden-section
  const g = (s) => f.f(curve.at(s)), n = 600, v = Array.from({ length: n + 1 }, (_, i) => g(i / n)), out = [];
  const golden = (a, b, sg) => { const r = 0.6180339887498949; let c = b - r * (b - a), d = a + r * (b - a), fc = sg * g(c), fd = sg * g(d); for (let i = 0; i < 90 && b - a > 1e-14; i++) { if (fc > fd) { b = d; d = c; fd = fc; c = b - r * (b - a); fc = sg * g(c); } else { a = c; c = d; fc = fd; d = a + r * (b - a); fd = sg * g(d); } } return (a + b) / 2; };
  for (let i = 0; i <= n; i++) {
    const l = curve.closed ? v[(i - 1 + n) % n] : v[i - 1], r = curve.closed ? v[(i + 1) % n] : v[i + 1], m = v[i];
    if (l === undefined || r === undefined || ![l, m, r].every(Number.isFinite)) continue;
    if ((m > l && m >= r) || (m < l && m <= r)) {
      const sg = m > l ? 1 : -1, s = golden(Math.max(0, (i - 1) / n), Math.min(1, (i + 1) / n), sg);
      const p = curve.lines ? refineOnCurve(f, gFn, cText, curve.at(s), sg) : curve.at(s);
      out.push({ s, p, v: f.f(p), kind: sg > 0 ? 'local maximum' : 'local minimum' });
    }
  }
  return out;
}
// A point of the sampled curve moved onto the true curve g = c (Newton along ∇g), then a golden-section search for the
// extreme of f along the curve near it (steps along the tangent, each projected back onto g = c). Uses g only, never
// ∇f, so this method stays independent of the Lagrange equations.
export function refineOnCurve(f, g, cText, p0, sg) {
  const [gx, gy] = grad(g), c = num(cText);
  const project = (p) => { for (let i = 0; i < 40; i++) { const G = [gx(p), gy(p)], n2 = G[0] * G[0] + G[1] * G[1], v = g.f(p) - c; if (!(n2 > 0) || !Number.isFinite(v)) return null; p = [p[0] - v * G[0] / n2, p[1] - v * G[1] / n2]; if (Math.abs(v) <= 1e-15 * Math.max(1, Math.abs(c))) break; } return p; };
  const q = project(p0); if (!q) return p0;
  const G = [gx(q), gy(q)], L = Math.hypot(...G); if (!(L > 0)) return q;
  const T = [-G[1] / L, G[0] / L], at = (t) => project([q[0] + t * T[0], q[1] + t * T[1]]), val = (t) => { const r = at(t); return r ? sg * f.f(r) : -Infinity; };
  const R = 0.6180339887498949; let a = -0.03, b = 0.03, c1 = b - R * (b - a), d1 = a + R * (b - a), f1 = val(c1), f2 = val(d1);
  for (let i = 0; i < 100 && b - a > 1e-15; i++) { if (f1 > f2) { b = d1; d1 = c1; f2 = f1; c1 = b - R * (b - a); f1 = val(c1); } else { a = c1; c1 = d1; f1 = f2; d1 = a + R * (b - a); f2 = val(d1); } }
  return at((a + b) / 2) || q;
}
// The Lagrange solutions (exact for a preset, checked here exactly; otherwise Newton's), the constraint's singular
// points, the independent search along the curve, and how the two agree.
export function lagrangeSolve(f, g, cText, pr, curve) {
  const c = num(cText);
  let sols, exact = false, sing;
  if (pr) {
    sols = pr.sols.map(([x, y, l]) => ({ x, y, l, p: [num(x), num(y)], lam: num(l) }));
    // checked here exactly: g = c and ∇f = λ∇g at each, and ∇g = 0 at each singular point
    exact = sols.every(({ x, y, l }) => { const pt = { x, y }, z = (r) => r.kind === 'exact' && r.value === 0; const gc = valueAt(g.F, pt); return gc.kind === 'exact' && K(S.sub(gc.node, node(cText))).value === 0 && ['x', 'y'].every((v) => { const a = valueAt(f.d(v), pt), b = valueAt(g.d(v), pt); return a.kind === 'exact' && b.kind === 'exact' && z(K(S.sub(a.node, S.mul(node(l), b.node)))); }); });
    sing = pr.sing.map(([x, y]) => ({ x, y, p: [num(x), num(y)] }));
  } else {
    sols = newtonLagrange(f, g, c).map(([x, y, l]) => ({ p: [x, y], lam: l }));
    sing = singularNumeric(g, c).map((p) => ({ p }));
  }
  const along = alongSearch(f, g, cText, curve);
  // local character of each Lagrange solution along the constraint: f at nearby constraint points
  const nearS = (p) => { let best = null; for (let i = 0; i <= 2000; i++) { const s = i / 2000, q = curve.at(s), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!best || d < best.d) best = { s, d }; } return best; };
  for (const q of sols) {
    const b = nearS(q.p); q.onCurve = b && b.d < 0.02; q.v = f.f(q.p);
    if (q.onCurve) { const h = 2e-3, vs = [b.s - h, b.s + h].filter((s) => s >= 0 && s <= 1).map((s) => f.f(curve.at(s))); q.kind = vs.every((v) => v < q.v) ? 'local maximum' : vs.every((v) => v > q.v) ? 'local minimum' : 'neither'; }
    else q.kind = 'on another piece of the constraint';
  }
  for (const q of sing) q.v = f.f(q.p);
  // agreement of the two methods (Lagrange solutions against the search's extremes, by position)
  const matched = along.map((a) => ({ ...a, lagrange: sols.some((q) => Math.hypot(q.p[0] - a.p[0], q.p[1] - a.p[1]) < 1e-5 * Math.max(1, Math.hypot(...q.p))), singular: sing.some((q) => Math.hypot(q.p[0] - a.p[0], q.p[1] - a.p[1]) < 1e-3) }));
  return { sols, sing, along: matched, exact, pr };
}
// Newton on the Lagrange system from the solution q, for the constraint level c (used to compare λ with the rate of change
// of the optimal value)
export function followSolution(f, g, q, c) {
  const [fx, fy] = grad(f), [gx, gy] = grad(g), [fxx, fxy, fyy] = hess(f), [gxx, gxy, gyy] = hess(g);
  return ((c) => { let [x, y] = q.p, l = q.lam; for (let it = 0; it < 50; it++) { const p = [x, y], F = [fx(p) - l * gx(p), fy(p) - l * gy(p), g.f(p) - c]; if (Math.hypot(...F) < 1e-14) break; const M = [[fxx(p) - l * gxx(p), fxy(p) - l * gxy(p), -gx(p)], [fxy(p) - l * gxy(p), fyy(p) - l * gyy(p), -gy(p)], [gx(p), gy(p), 0]], det3 = (A) => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]), D = det3(M); if (!(Math.abs(D) > 1e-300)) return NaN; const dd = [0, 1, 2].map((k) => det3(M.map((row, r) => row.map((v, ci) => (ci === k ? -F[r] : v)))) / D); x += dd[0]; y += dd[1]; l += dd[2]; } return f.f([x, y]); })(c);
}

// Optimization on regions and under constraints (Milestone 3B): the computations of the explorers "Extreme values on
// a region" (B6) and "Lagrange multipliers" (B7), without any page code, so that the independent verification
// (tools/verify/calc3b-export.mjs) runs exactly what the pages run. Moved here from the two page modules, with the
// page's state passed in as arguments.
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { criticalPoints, symEig2 } from '../calc/critical.js';
import { compileEnclosure } from '../calc/enclose.js';
import { sampleGraph, contours } from '../calc/sample.js';
import { num, numAny, node, fn2 } from './diffkit.js';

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
// f's largest and smallest values sampled on the boundary pieces (400 points each): for an open region, whether f
// approaches a value there that no interior point reaches
export function boundaryRange(fn, Rg) {
  let hi = -Infinity, lo = Infinity;
  for (const piece of Rg.pieces) for (let i = 0; i <= 400; i++) { const v = fn.f(piece.at(i / 400)); if (Number.isFinite(v)) { hi = Math.max(hi, v); lo = Math.min(lo, v); } }
  return { hi, lo };
}
// The largest and smallest candidates, their ties, and how they compare with the grid and (open region) the boundary.
// Every comparison is relative to V, the size of f's values on the region (the largest |value| among the grid, the
// boundary samples and the candidates), so multiplying f by a ≠ 0 decides each the same way (3B.1: they were relative to
// max(1, |value|), an absolute floor that made every candidate of a small f tie).
export function extremeSummary(cands, G, { open = false, boundary = null } = {}) {
  const vals = [G.lo, G.hi, ...(boundary ? [boundary.lo, boundary.hi] : []), ...cands.map((q) => q.v.value)].filter(Number.isFinite);
  const V = vals.length ? Math.max(...vals.map(Math.abs)) : 0, tieTol = 1e-12 * V;
  const best = (sgn) => cands.reduce((m, q) => (m == null || sgn * (q.v.value - m.v.value) > tieTol ? q : m), null);
  const mx = best(1), mn = best(-1), tie = (q) => (q ? cands.filter((c) => Math.abs(c.v.value - q.v.value) <= tieTol) : []);
  const out = { mx, mn, V, maxTies: tie(mx), minTies: tie(mn) };
  if (open && boundary) {
    out.noMax = !mx || boundary.hi > mx.v.value + 1e-9 * V;
    out.noMin = !mn || boundary.lo < mn.v.value - 1e-9 * V;
  } else {
    out.gridAbove = !!mx && G.n > 0 && G.hi > mx.v.value + 1e-6 * V;
    out.gridBelow = !!mn && G.n > 0 && G.lo < mn.v.value - 1e-6 * V;
  }
  return out;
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
// pr: the preset when its own parametrization applies, else null; g: the constraint function (fn2); cText: c as typed.
// The curve is returned as plain data (so a worker can send it) with `at`, the point at a fraction s of it, rebuilt by
// curveFromData.
export function constraintCurve(g, cText, pr) {
  const c = numAny(cText);
  if (pr) return curveFromData({ param: pr.param, tr: pr.tr, n: 1, closed: !!pr.closed, how: `the parametrization (${pr.param.join(', ')})${pr.branchNote ? `, ${pr.branchNote}` : ''}` });
  const grid = sampleGraph(g.f, B0, 160, { domain: g.F }), segs = contours(g.f, grid, [c])[0], lines = joinSegments(segs);
  if (!lines.length) return { error: `g does not take the value ${cText} in the window, so the constraint is empty here.` };
  const L = lines[0], closed = Math.hypot(L[0][0] - L[L.length - 1][0], L[0][1] - L[L.length - 1][1]) < 1e-6;
  return curveFromData({ lines, n: lines.length, closed, how: `the sampled curve g = ${cText} (the longest of ${lines.length} piece${lines.length === 1 ? '' : 's'} in the window)` });
}
export function curveFromData(d) {
  if (d.error) return d;
  if (d.param) {
    const X = S.compileFloat(S.fromText(d.param[0], ['t'])), Y = S.compileFloat(S.fromText(d.param[1], ['t'])), [a, b] = d.tr;
    return { ...d, at: (s) => { const t = a + (b - a) * s; return [X([t]), Y([t])]; } };
  }
  const L = d.lines[0], cum = [0]; for (let i = 1; i < L.length; i++) cum.push(cum[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const tot = cum[cum.length - 1];
  const at = (s) => { const dd = s * tot; let i = 1; while (i < cum.length - 1 && cum[i] < dd) i++; const u = (dd - cum[i - 1]) / Math.max(1e-300, cum[i] - cum[i - 1]); return [L[i - 1][0] + u * (L[i][0] - L[i - 1][0]), L[i - 1][1] + u * (L[i][1] - L[i - 1][1])]; };
  return { ...d, at };
}
export const curveData = (cu) => { if (cu.error) return { error: cu.error }; const { at, ...d } = cu; return d; };
// ---------------------------------------------------------------- solving
// Correction (3B.1, the scaling defect). The 3B solver accepted a Newton iterate as soon as the combined residual
// |(f_x − λg_x, f_y − λg_y, g − c)| was at most 10⁻¹²·max(1, s), s the largest of |∇f|, |∇g| and |g − c| on a grid: an
// absolute floor of 10⁻¹², and one norm that mixed quantities in f's units with one in g's. For f = 10⁻¹⁴x on
// g = 10⁻¹⁴(x² + y²) = 10⁻¹⁴ (x on the unit circle) every start already met it, so all 169 starts were reported as
// solutions; singularNumeric tested |∇g| < 10⁻¹³ and |g − c| < 10⁻⁹·max(1, |c|), absolute again, and reported 121
// singular points. Now:
//   • Newton's method runs until its step is negligible, never stopping because a residual is small. The iteration is
//     invariant under scaling the equations (f by a, g and c by b, λ by a/b), so a scaled problem takes the same steps.
//   • Each candidate is validated by the final Newton correction, in x and y as a fraction of W and in λ relative to
//     |λ| + Λ (Λ = F/G, λ's own scale on the window), and by two residuals normalised independently, by the sizes of the
//     terms that have to cancel:
//       stationarity  ρs = |∇f − λ∇g| / (|∇f| + |λ|·|∇g| + 10⁻³·F)     F  = the largest |∇f| on the window's grid
//       feasibility   ρf = |g − c| / (|∇g|·W + 10⁻³·Gv)                 Gv = the largest |g − c| there, W = the window's width
//     Where ∇f or ∇g is not small, these are pointwise (ρf is about the distance to the curve as a fraction of the
//     window); where it is (λ = 0 at a critical point of f on the constraint, say) the window's scale takes over, so
//     that rounding in a value that should be 0 is measured against f's or g's size on the window, not against itself.
//   • 'valid': ρs ≤ 10⁻⁹, ρf ≤ 10⁻¹⁰ and both corrections ≤ 10⁻⁹. 'uncertain': ρs ≤ 10⁻⁵ and ρf ≤ 10⁻⁶ without all of
//     those (a page shows it as unconfirmed, never as a solution). Anything else is not a solution, and is counted.
// Multiplying f by a ≠ 0, or g and c together by b ≠ 0, changes none of these decisions and multiplies λ by a/b
// (tools/verify checks scale factors from ±10⁻¹⁴ to ±10¹⁴, separately and together).
export const grad = (fn) => [S.compileFloat(fn.d('x'), ['x', 'y']), S.compileFloat(fn.d('y'), ['x', 'y'])];
export const hess = (fn) => [['x', 'x'], ['x', 'y'], ['y', 'y']].map(([a, b]) => S.compileFloat(fn.d(a, b), ['x', 'y']));
const EPS = Number.EPSILON;
export const LAGRANGE = Object.freeze({ starts: 13, valid: Object.freeze({ rs: 1e-9, rf: 1e-10, corr: 1e-9 }), uncertain: Object.freeze({ rs: 1e-5, rf: 1e-6 }), singularNear: 1e-8 });
// The window's scales of f, g and c, from a 25 × 25 grid. F, G: the largest |∇f|, |∇g|; Gv, Grms: the largest and the
// root-mean-square |g − c|; L = F/G, the scale of λ; W: the window's width.
export function lagrangeScales(f, gFn, c, B = B0, n = 24) {
  const [fx, fy] = grad(f), [gx, gy] = grad(gFn), g = gFn.f, W = Math.max(B.x[1] - B.x[0], B.y[1] - B.y[0]);
  let F = 0, G = 0, Gv = 0, s2 = 0, k = 0;
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const p = [B.x[0] + (B.x[1] - B.x[0]) * i / n, B.y[0] + (B.y[1] - B.y[0]) * j / n];
    const a = Math.hypot(fx(p), fy(p)), b = Math.hypot(gx(p), gy(p)), v = g(p) - c;
    if (Number.isFinite(a)) F = Math.max(F, a);
    if (Number.isFinite(b)) G = Math.max(G, b);
    if (Number.isFinite(v)) { Gv = Math.max(Gv, Math.abs(v)); s2 += v * v; k++; }
  }
  return { F, G, Gv, Grms: k ? Math.sqrt(s2 / k) : 0, L: G > 0 ? F / G : 0, W, B };
}
function lagrangeSystem(f, gFn, c) {
  const [fx, fy] = grad(f), [gx, gy] = grad(gFn), [fxx, fxy, fyy] = hess(f), [gxx, gxy, gyy] = hess(gFn);
  return { fx, fy, gx, gy, fxx, fxy, fyy, gxx, gxy, gyy, g: gFn.f, c };
}
const det3 = (A) => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
// One Newton correction (dx, dy, dλ) = −J⁻¹F at (x, y, λ), by Cramer's rule (unchanged by scaling the rows); null where
// a value is undefined or the Jacobian is singular.
function lagrangeStep(L, x, y, l) {
  const p = [x, y], Gx = L.gx(p), Gy = L.gy(p), F = [L.fx(p) - l * Gx, L.fy(p) - l * Gy, L.g(p) - L.c];
  const a11 = L.fxx(p) - l * L.gxx(p), a12 = L.fxy(p) - l * L.gxy(p), a22 = L.fyy(p) - l * L.gyy(p);
  const M = [[a11, a12, -Gx], [a12, a22, -Gy], [Gx, Gy, 0]];
  if (![...F, ...M[0], ...M[1], Gx, Gy].every(Number.isFinite)) return null;
  const D = det3(M); if (!(D !== 0 && Number.isFinite(D))) return null;
  const d = [0, 1, 2].map((k) => det3(M.map((row, r) => row.map((v, ci) => (ci === k ? -F[r] : v)))) / D);
  return d.every(Number.isFinite) ? d : null;
}
// Newton's method from (x, y, λ) until the step is negligible (or 60 steps); 'left' when it leaves the window widened
// by its width on every side.
function lagrangeNewton(L, Sc, x, y, l, maxIt = 60) {
  const { W, B } = Sc;
  for (let it = 0; it < maxIt; it++) {
    const d = lagrangeStep(L, x, y, l);
    if (!d) return { status: 'stopped', x, y, l };
    x += d[0]; y += d[1]; l += d[2];
    if (![x, y, l].every(Number.isFinite) || x < B.x[0] - W || x > B.x[1] + W || y < B.y[0] - W || y > B.y[1] + W) return { status: 'left' };
    if (Math.hypot(d[0], d[1]) <= 1e-15 * W && Math.abs(d[2]) <= 1e-15 * (Math.abs(l) + Sc.L)) break;
  }
  return { status: 'done', x, y, l };
}
// The validation of one candidate (x, y, λ): the two normalised residuals, the final correction, and the status.
export function lagrangeCheck(L, Sc, x, y, l) {
  const p = [x, y], Fx = L.fx(p), Fy = L.fy(p), Gx = L.gx(p), Gy = L.gy(p), v = L.g(p) - L.c;
  const nf = Math.hypot(Fx, Fy), ng = Math.hypot(Gx, Gy);
  const rs = Math.hypot(Fx - l * Gx, Fy - l * Gy) / (nf + Math.abs(l) * ng + 1e-3 * Sc.F);
  const rf = Math.abs(v) / (ng * Sc.W + 1e-3 * Sc.Gv);
  const d = lagrangeStep(L, x, y, l), corr = d ? Math.max(Math.hypot(d[0], d[1]) / Sc.W, Math.abs(d[2]) / (Math.abs(l) + Sc.L)) : Infinity;
  const V = LAGRANGE.valid, U = LAGRANGE.uncertain;
  let status = 'rejected';
  if (Number.isFinite(rs) && Number.isFinite(rf)) {
    if (rs <= V.rs && rf <= V.rf && (corr <= V.corr || (rs === 0 && rf === 0))) status = 'valid';
    else if (rs <= U.rs && rf <= U.rf) status = 'uncertain';
  }
  return { status, rs, rf, corr };
}
const inBox = (B, p) => p[0] >= B.x[0] && p[0] <= B.x[1] && p[1] >= B.y[0] && p[1] <= B.y[1];
// Solutions of ∇f = λ∇g, g = c in the window: Newton from a 13 × 13 grid of starts, each end validated. Returns the
// valid and uncertain candidates (no duplicates; a valid one wins over an uncertain one at the same place), with
// .stats: how the starts ended.
export function newtonLagrange(f, gFn, c, Sc = lagrangeScales(f, gFn, c)) {
  const L = lagrangeSystem(f, gFn, c), { B, W } = Sc, n = LAGRANGE.starts, ends = [];
  const stats = { starts: n * n, valid: 0, uncertain: 0, rejected: 0, left: 0, outside: 0, duplicates: 0 };
  if (!(Sc.F > 0) || !(Sc.G > 0)) { stats.flat = !(Sc.F > 0) ? 'f' : 'g'; const out = []; out.stats = stats; return out; }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const x0 = B.x[0] + (B.x[1] - B.x[0]) * (i + 0.37) / (n - 0.4), y0 = B.y[0] + (B.y[1] - B.y[0]) * (j + 0.41) / (n - 0.4), p0 = [x0, y0];
    const G0 = [L.gx(p0), L.gy(p0)], n0 = G0[0] ** 2 + G0[1] ** 2, F0 = [L.fx(p0), L.fy(p0)];
    const l0 = n0 > 0 && Number.isFinite(n0) ? (F0[0] * G0[0] + F0[1] * G0[1]) / n0 : 0;
    const r = lagrangeNewton(L, Sc, x0, y0, Number.isFinite(l0) ? l0 : 0);
    if (r.status === 'left') { stats.left++; continue; }
    if (!inBox(B, [r.x, r.y])) { stats.outside++; continue; }
    const chk = lagrangeCheck(L, Sc, r.x, r.y, r.l);
    if (chk.status === 'rejected') { stats.rejected++; continue; }
    ends.push({ p: [r.x, r.y], lam: r.l, ...chk });
  }
  const rank = (q) => (q.status === 'valid' ? 0 : 1) + Math.min(0.5, q.rs + q.rf);
  ends.sort((u, v) => rank(u) - rank(v));
  const uniq = [];
  // the same solution: within 10⁻⁹ of the window, or within 10⁻⁶ of it with λ equal to 10⁻⁶ (two solutions of a
  // constraint far smaller than the window can lie closer than 10⁻⁶·W, but their λ's differ)
  const same = (u, q) => { const d = Math.hypot(u.p[0] - q.p[0], u.p[1] - q.p[1]); return d <= 1e-9 * W || (d <= 1e-6 * W && Math.abs(u.lam - q.lam) <= 1e-6 * (Math.abs(u.lam) + Math.abs(q.lam)) + 1e-12 * Sc.L); };
  for (const q of ends) { if (uniq.some((u) => same(u, q))) { stats.duplicates++; continue; } uniq.push(q); }
  // A curve of solutions (f constant along a piece of the constraint, as for f = x on xy = 0): the Jacobian is singular
  // at each of its points, and the starts land all along it. Three or more such points chained within 2.5 start
  // cells of each other are reported once, as a curve, and never as confirmed: no single point of it can be.
  const cell = W / n, deg = uniq.filter((q) => jacobianDegenerate(L, q.p[0], q.p[1], q.lam)), groups = [];
  for (const q of deg) {
    const near = groups.filter((gr) => gr.some((r) => Math.hypot(r.p[0] - q.p[0], r.p[1] - q.p[1]) <= 2.5 * cell));
    if (!near.length) groups.push([q]); else { near[0].push(q); for (const o of near.slice(1)) { near[0].push(...o); groups.splice(groups.indexOf(o), 1); } }
  }
  const out = [], inCurve = new Set();
  for (const gr of groups) if (gr.length >= 3) {
    gr.forEach((q) => inCurve.add(q));
    const mid = [(B.x[0] + B.x[1]) / 2, (B.y[0] + B.y[1]) / 2], rep = gr.reduce((u, v) => (Math.hypot(v.p[0] - mid[0], v.p[1] - mid[1]) < Math.hypot(u.p[0] - mid[0], u.p[1] - mid[1]) ? v : u));
    out.push({ ...rep, status: 'uncertain', curve: { count: gr.length, points: gr.map((q) => q.p) } }); stats.uncertain++; stats.curves = (stats.curves || 0) + 1;
  }
  for (const q of uniq) if (!inCurve.has(q)) { out.push(q); stats[q.status]++; }
  out.stats = stats;
  return out;
}
// Is the Lagrange system's Jacobian singular at (x, y, λ), relative to the sizes of its rows?
function jacobianDegenerate(L, x, y, l) {
  const p = [x, y], Gx = L.gx(p), Gy = L.gy(p), a11 = L.fxx(p) - l * L.gxx(p), a12 = L.fxy(p) - l * L.gxy(p), a22 = L.fyy(p) - l * L.gyy(p);
  const M = [[a11, a12, -Gx], [a12, a22, -Gy], [Gx, Gy, 0]], rows = M.map((r) => Math.hypot(...r));
  if (![...M.flat()].every(Number.isFinite)) return true;
  return !(Math.abs(det3(M)) > 1e-8 * rows[0] * rows[1] * rows[2]);
}
// Singular points of the constraint (∇g = 0 on g = c). The critical points of g in the window come from the shared,
// scale-relative search (critical.js: Newton from a grid, accepted where |∇g| ≤ 10⁻¹⁰ of g's own largest gradient). Each
// is then tested against g = c with an outward-rounded interval enclosure of g over a small box around it, the box's
// half-width δ = 4·|Newton correction| + 4ε·max(W, |p|) covering the remaining error in position: 'valid' when c lies in
// that enclosure (g − c is zero to within what rounding and δ allow); 'uncertain' when it does not but
// |g − c| ≤ 10⁻⁸·Gv (too close to decide in floating point whether the point lies on the constraint); otherwise the
// point is not on the constraint. (3B tested |g − c| < 10⁻⁹·max(1, |c|), absolute for small g.) A curve of critical
// points of g that lies on the constraint is reported once, as such.
export function singularPoints(gFn, c, Sc = null) {
  const B = Sc ? Sc.B : B0, W = Sc ? Sc.W : 6, Gv = Sc ? Sc.Gv : lagrangeScales(gFn, gFn, c).Gv;
  const cps = criticalPoints(gFn.F, B), [gx, gy] = grad(gFn), [gxx, gxy, gyy] = hess(gFn), box = compileEnclosure(gFn.F.expr, ['x', 'y']);
  const out = [], stats = { critical: cps.length, valid: 0, uncertain: 0, off: 0, search: cps.search };
  for (const q of cps) {
    const p = q.p, G = [gx(p), gy(p)], H = [gxx(p), gxy(p), gyy(p)], v = gFn.f(p) - c;
    if (![...G, ...H, v].every(Number.isFinite)) { stats.off++; continue; }
    const { values: E, vectors: V } = symEig2(...H), top = Math.max(Math.abs(E[0]), Math.abs(E[1]));
    let c2 = 0; for (let k = 0; k < 2; k++) if (Math.abs(E[k]) > 1e-14 * top) c2 += ((V[k][0] * G[0] + V[k][1] * G[1]) / E[k]) ** 2;
    const delta = 4 * Math.sqrt(c2) + 4 * EPS * Math.max(W, Math.hypot(...p));
    let enc = null; try { enc = box([[p[0] - delta, p[0] + delta], [p[1] - delta, p[1] + delta]]); } catch (e) { enc = null; }
    const status = enc && enc[0] <= c && c <= enc[1] ? 'valid' : Math.abs(v) <= LAGRANGE.singularNear * Gv ? 'uncertain' : 'off';
    if (status === 'off') { stats.off++; continue; }
    stats[status]++;
    out.push({ p, status, residual: Math.abs(v), delta, curve: q.kind === 'curve' ? { count: q.count, points: q.curvePoints } : null });
  }
  out.stats = stats;
  return out;
}
// The 3B names, kept for callers: the candidates only.
export const singularNumeric = (g, c) => singularPoints(g, c).map((q) => q.p);
export function alongSearch(f, gFn, cText, curve) {   // independent: f along the constraint, local extremes by sampling then golden-section
  const g = (s) => f.f(curve.at(s)), n = 600, v = Array.from({ length: n + 1 }, (_, i) => g(i / n)), out = [];
  const golden = (a, b, sg) => { const r = 0.6180339887498949; let c = b - r * (b - a), d = a + r * (b - a), fc = sg * g(c), fd = sg * g(d); for (let i = 0; i < 90 && b - a > 1e-14; i++) { if (fc > fd) { b = d; d = c; fd = fc; c = b - r * (b - a); fc = sg * g(c); } else { a = c; c = d; fc = fd; d = a + r * (b - a); fd = sg * g(d); } } return (a + b) / 2; };
  for (let i = 0; i <= n; i++) {
    const l = curve.closed ? v[(i - 1 + n) % n] : v[i - 1], r = curve.closed ? v[(i + 1) % n] : v[i + 1], m = v[i];
    if (l === undefined || r === undefined || ![l, m, r].every(Number.isFinite)) continue;
    if ((m > l && m >= r) || (m < l && m <= r)) {
      const sg = m > l ? 1 : -1, s = golden(Math.max(0, (i - 1) / n), Math.min(1, (i + 1) / n), sg);
      const R = curve.lines ? refineOnCurve(f, gFn, cText, curve.at(s), sg) : { p: curve.at(s), refined: null };
      out.push({ s, p: R.p, refined: R.refined, v: f.f(R.p), kind: sg > 0 ? 'local maximum' : 'local minimum' });
    }
  }
  return out;
}
// A point of the sampled curve moved onto the true curve g = c (Newton along ∇g), then a golden-section search for the
// extreme of f along the curve near it (steps along the tangent, each projected back onto g = c). Uses g only, never
// ∇f, so this method stays independent of the Lagrange equations. The projection stops when its step is below 10⁻¹⁵ of
// the window (a length, so scaling g and c changes nothing; 3B stopped when |g − c| ≤ 10⁻¹⁵·max(1, |c|), which for a
// small g stopped at once). refined: true when the end point was projected onto the curve to that precision.
export function refineOnCurve(f, g, cText, p0, sg, W = 6) {
  const [gx, gy] = grad(g), c = numAny(cText);
  const project = (p) => { for (let i = 0; i < 40; i++) { const G = [gx(p), gy(p)], n2 = G[0] * G[0] + G[1] * G[1], v = g.f(p) - c; if (!(n2 > 0) || !Number.isFinite(v)) return null; const st = [v * G[0] / n2, v * G[1] / n2]; p = [p[0] - st[0], p[1] - st[1]]; if (Math.hypot(...st) <= 1e-15 * W) return p; } return null; };
  const q = project(p0); if (!q) return { p: p0, refined: false };
  const G = [gx(q), gy(q)], L = Math.hypot(...G); if (!(L > 0)) return { p: q, refined: true };
  const T = [-G[1] / L, G[0] / L], at = (t) => project([q[0] + t * T[0], q[1] + t * T[1]]), val = (t) => { const r = at(t); return r ? sg * f.f(r) : -Infinity; };
  const R = 0.6180339887498949; let a = -0.03, b = 0.03, c1 = b - R * (b - a), d1 = a + R * (b - a), f1 = val(c1), f2 = val(d1);
  for (let i = 0; i < 100 && b - a > 1e-15; i++) { if (f1 > f2) { b = d1; d1 = c1; f2 = f1; c1 = b - R * (b - a); f1 = val(c1); } else { a = c1; c1 = d1; f1 = f2; d1 = a + R * (b - a); f2 = val(d1); } }
  const e = at((a + b) / 2);
  return e ? { p: e, refined: true } : { p: q, refined: true };
}
// The Lagrange solutions (exact for a preset, checked here exactly; otherwise Newton's, each validated), the
// constraint's singular points, the independent search along the curve, and how the two agree. Only 'valid'
// solutions take part in the comparison and in any claim; 'uncertain' ones are reported as such.
export function lagrangeSolve(f, g, cText, pr, curve) {
  const c = numAny(cText), Sc = lagrangeScales(f, g, c);
  let sols, exact = false, sing, stats = null, singStats = null;
  if (pr) {
    sols = pr.sols.map(([x, y, l]) => ({ x, y, l, p: [num(x), num(y)], lam: num(l) }));
    // checked here exactly: g = c and ∇f = λ∇g at each, and ∇g = 0 at each singular point
    exact = sols.every(({ x, y, l }) => { const pt = { x, y }, z = (r) => r.kind === 'exact' && r.value === 0; const gc = valueAt(g.F, pt); return gc.kind === 'exact' && K(S.sub(gc.node, node(cText))).value === 0 && ['x', 'y'].every((v) => { const a = valueAt(f.d(v), pt), b = valueAt(g.d(v), pt); return a.kind === 'exact' && b.kind === 'exact' && z(K(S.sub(a.node, S.mul(node(l), b.node)))); }); });
    for (const q of sols) q.status = exact ? 'valid' : 'uncertain';
    sing = pr.sing.map(([x, y]) => ({ x, y, p: [num(x), num(y)], status: 'valid' }));
  } else {
    sols = newtonLagrange(f, g, c, Sc); stats = sols.stats;
    sing = singularPoints(g, c, Sc); singStats = sing.stats;
  }
  const along = alongSearch(f, g, cText, curve);
  // local character of each valid solution along the constraint: f at nearby constraint points
  const nearS = (p) => { let best = null; for (let i = 0; i <= 2000; i++) { const s = i / 2000, q = curve.at(s), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!best || d < best.d) best = { s, d }; } return best; };
  for (const q of sols) {
    const b = nearS(q.p); q.onCurve = !!b && b.d < Sc.W / 300; q.v = f.f(q.p);
    if (q.status !== 'valid') q.kind = 'unconfirmed: the residuals are too large to confirm a solution';
    else if (q.onCurve) { const h = 2e-3, vs = [b.s - h, b.s + h].filter((s) => s >= 0 && s <= 1).map((s) => f.f(curve.at(s))); q.kind = vs.every((v) => v < q.v) ? 'local maximum' : vs.every((v) => v > q.v) ? 'local minimum' : 'neither'; }
    else q.kind = 'on another piece of the constraint';
  }
  for (const q of sing) q.v = f.f(q.p);
  // agreement of the two methods (valid Lagrange solutions against the search's extremes, by position)
  // an extreme found along the curve is at a solution when the nearest one is within 10⁻⁵ of the window (10⁻³ for a
  // singular point, which the search approaches only linearly) and within a quarter of the distance to the next nearest
  // point of either list, so that close solutions of a small constraint are not confused
  const pts = [...sols.map((q) => ({ q, k: q.status === 'valid' ? 'lagrange' : 'unconfirmed' })), ...sing.filter((q) => q.status === 'valid').map((q) => ({ q, k: 'singular' }))];
  const matched = along.map((a) => {
    const ds = pts.map((e) => ({ ...e, d: Math.hypot(e.q.p[0] - a.p[0], e.q.p[1] - a.p[1]) })).sort((u, v) => u.d - v.d), m = { ...a, lagrange: false, unconfirmed: false, singular: false };
    if (ds.length && ds[0].d <= (ds[0].k === 'singular' ? 1e-3 : 1e-5) * Math.max(Sc.W / 6, Math.hypot(...ds[0].q.p)) && (ds.length < 2 || ds[0].d <= 0.25 * ds[1].d)) m[ds[0].k] = true;
    return m;
  });
  return { sols, sing, along: matched, exact, pr, scales: Sc, stats, singStats, flat: stats && stats.flat ? stats.flat : null };
}
// Newton on the Lagrange system from the solution q, for the constraint level c (to compare λ with the rate of change
// of the optimal value); NaN unless the end is a valid solution (3B stopped when the combined residual was below an
// absolute 10⁻¹⁴, so for small f and g it did not move at all).
export function followSolution(f, g, q, c, Sc = null) {
  const L = lagrangeSystem(f, g, c), base = Sc || lagrangeScales(f, g, c), r = lagrangeNewton(L, base, q.p[0], q.p[1], q.lam, 50);
  if (r.status === 'left') return NaN;
  return lagrangeCheck(L, base, r.x, r.y, r.l).status === 'valid' ? f.f([r.x, r.y]) : NaN;
}
// The change in c used to measure that rate: 10⁻⁴ of |c|, or of a hundredth of g's typical size on the window when c
// is 0 or small (3B used 10⁻⁴·max(1, |c|), an absolute step of 10⁻⁴ for small g).
export const rateStep = (c, Sc) => 1e-4 * Math.max(Math.abs(c), 1e-2 * Sc.Grms);
export function lagrangeRate(f, g, R, cText) {
  const q = R.sols.find((s) => s.onCurve && s.status === 'valid'); if (!q) return null;
  const c0 = numAny(cText), d = rateStep(c0, R.scales);
  const rate = (followSolution(f, g, q, c0 + d, R.scales) - followSolution(f, g, q, c0 - d, R.scales)) / (2 * d);
  return { q, d, rate, lam: q.lam };
}

// ---------------------------------------------------------------- jobs (run in opt-worker.js, or on the page without workers)
// B6: the region search (unless the preset's candidates are exact), the grid and the boundary's range; B7: the
// constraint curve, the Lagrange solutions and λ's rate. Inputs and results are plain data.
export function runOptJob(job) {
  const t0 = typeof performance !== 'undefined' ? performance.now() : 0, ms = () => (typeof performance !== 'undefined' ? performance.now() - t0 : 0);
  if (job.kind === 'region') {
    const fn = fn2(job.f), Rg = regionOf(job.region); if (Rg.error) return { error: Rg.error };
    const search = job.search ? searchRegion(fn, Rg) : null;
    return { search: search && { cands: search.cands, stats: search.stats }, grid: gridCheck(fn, Rg), boundary: boundaryRange(fn, Rg), ms: ms() };
  }
  if (job.kind === 'lagrange') {
    const f = fn2(job.f), g = fn2(job.g), cu = constraintCurve(g, job.c, job.preset);
    if (cu.error) return { curve: { error: cu.error }, ms: ms() };
    const R = lagrangeSolve(f, g, job.c, job.preset, cu), rate = lagrangeRate(f, g, R, job.c);
    const { pr, ...plain } = R;
    return { curve: curveData(cu), R: plain, rate: rate && { d: rate.d, rate: rate.rate, lam: rate.lam, p: rate.q.p, x: rate.q.x ?? null, y: rate.q.y ?? null, l: rate.q.l ?? null }, ms: ms() };
  }
  return { error: `unknown job ${job.kind}` };
}

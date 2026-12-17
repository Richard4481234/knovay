// The mathematics behind the three pilot lessons, as pure functions with no drawing and no page access.
// Each model states its assumptions; tests/unit/learn-models.test.mjs checks them against independent methods
// (coordinates, numerical integration of the equations of motion, exact antiderivatives).

import { Q } from '../la/rational.js';
import { EXACT, describe2x2 } from '../la/linalg.js';
import { fourSubspaces, coordinates, inBasis } from '../la/spaces.js';
import { eig2 } from '../la/eig2.js';
import { cgs, mgs, householder, qrErrors } from '../la/ortho.js';
import { svd2 as svd2x2, svd as svdN } from '../la/numeric.js';
import { rank as rankOf } from '../la/linalg.js';

const DEG = Math.PI / 180;

/* ---------------------------------------------------------------- triangle: sides a, b and the angle C between them */
// Law of cosines: c² = a² + b² − 2ab·cos C. When C = 90° the last term is 0: that is the Pythagorean theorem.
export function triangle({ a, b, C }) {
  const c = Math.sqrt(Math.max(0, a * a + b * b - 2 * a * b * Math.cos(C * DEG)));
  const A = Math.acos(clamp((b * b + c * c - a * a) / (2 * b * c), -1, 1)) / DEG;
  const B = 180 - A - C;
  return { a, b, C, c, A, B, a2: a * a, b2: b * b, c2: c * c, sum: a * a + b * b, gap: c * c - (a * a + b * b), area: 0.5 * a * b * Math.sin(C * DEG), right: Math.abs(C - 90) < 1e-9 };
}
// Vertex positions for drawing: C at the origin, side a along the x-axis, side b at angle C.
export function triangleVertices({ a, b, C }) {
  return { C: [0, 0], B: [a, 0], A: [b * Math.cos(C * DEG), b * Math.sin(C * DEG)] };
}

/* ---------------------------------------------------------------- projectile: ideal model */
// Assumptions: uniform gravity g, no air resistance, flat ground at height 0, launch from height h ≥ 0.
// x(t) = v cosθ t,  y(t) = h + v sinθ t − ½ g t²
export function projectile({ v, theta, g, h = 0 }) {
  const s = Math.sin(theta * DEG), c = Math.cos(theta * DEG);
  const vy = v * s, vx = v * c;
  const T = (vy + Math.sqrt(vy * vy + 2 * g * h)) / g;          // positive root of y(T) = 0
  const H = h + (vy * vy) / (2 * g);                            // highest point (reached at t = vy/g)
  const tTop = vy / g;
  const R = vx * T;
  return { v, theta, g, h, T, H, R, tTop, vx, vy };
}
export function projectilePoint({ v, theta, g, h = 0 }, t) {
  return [v * Math.cos(theta * DEG) * t, h + v * Math.sin(theta * DEG) * t - 0.5 * g * t * t];
}
export function projectilePath(p, steps = 64) {
  const { T } = projectile(p), pts = [];
  for (let i = 0; i <= steps; i++) pts.push(projectilePoint(p, (T * i) / steps));
  return pts;
}
// The angle that gives the longest range. On level ground (h = 0) it is exactly 45°; from a height h > 0 it is
// smaller: tan θ* = v / √(v² + 2gh).
export function bestAngle({ v, g, h = 0 }) {
  return Math.atan(v / Math.sqrt(v * v + 2 * g * h)) / DEG;
}

/* ---------------------------------------------------------------- Riemann sums */
// Functions with exact antiderivatives, so every error shown is exact (to floating-point rounding), not estimated.
// Shape notes are true on the stated interval and drive the lesson's explanations.
export const FUNCTIONS = {
  square: { label: 'x²', f: (x) => x * x, F: (x) => (x * x * x) / 3, a: 0, b: 2, exact: '8/3', shape: 'increasing, concave up' },
  sqrt: { label: '√x', f: (x) => Math.sqrt(x), F: (x) => (2 / 3) * Math.pow(x, 1.5), a: 0, b: 4, exact: '16/3', shape: 'increasing, concave down' },
  sine: { label: 'sin x', f: Math.sin, F: (x) => -Math.cos(x), a: 0, b: Math.PI, exact: '2', shape: 'rises then falls, concave down', bText: 'π' },
  exp: { label: 'eˣ', f: Math.exp, F: Math.exp, a: 0, b: 1, exact: 'e − 1', shape: 'increasing, concave up' },
  recip: { label: '1/x', f: (x) => 1 / x, F: Math.log, a: 1, b: 3, exact: 'ln 3', shape: 'decreasing, concave up' },
  cubic: { label: 'x³ − 3x + 3', f: (x) => x * x * x - 3 * x + 3, F: (x) => x ** 4 / 4 - 1.5 * x * x + 3 * x, a: -1, b: 2, exact: '33/4', shape: 'falls then rises; concave down for x < 0, up for x > 0' },
};
export const METHODS = { left: 'Left endpoints', right: 'Right endpoints', mid: 'Midpoints', trap: 'Trapezoids' };

export function riemann(fid, n, method, a, b) {
  const F = FUNCTIONS[fid]; if (!F) throw new Error('unknown function ' + fid);
  if (a == null) a = F.a; if (b == null) b = F.b;
  n = Math.max(1, Math.floor(n));
  const dx = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const x0 = a + i * dx, x1 = x0 + dx;
    if (method === 'left') s += F.f(x0);
    else if (method === 'right') s += F.f(x1);
    else if (method === 'mid') s += F.f(x0 + dx / 2);
    else if (method === 'trap') s += (F.f(x0) + F.f(x1)) / 2;
    else throw new Error('unknown method ' + method);
  }
  const approx = s * dx, exact = F.F(b) - F.F(a);
  return { fid, n, method, a, b, dx, approx, exact, error: approx - exact, absError: Math.abs(approx - exact) };
}
// The shapes to draw: one per subinterval (a rectangle of the sampled height, or a trapezoid).
export function riemannShapes(fid, n, method, a, b) {
  const F = FUNCTIONS[fid]; if (a == null) a = F.a; if (b == null) b = F.b;
  const dx = (b - a) / n, out = [];
  for (let i = 0; i < n; i++) {
    const x0 = a + i * dx, x1 = x0 + dx;
    if (method === 'trap') out.push({ x0, x1, y0: F.f(x0), y1: F.f(x1) });
    else { const y = F.f(method === 'left' ? x0 : method === 'right' ? x1 : x0 + dx / 2); out.push({ x0, x1, y0: y, y1: y }); }
  }
  return out;
}
// How the error shrinks when n doubles: about 2 for left/right (error ∝ 1/n), about 4 for midpoint and trapezoid (∝ 1/n²).
export function errorRatio(fid, n, method) {
  const e1 = riemann(fid, n, method).absError, e2 = riemann(fid, 2 * n, method).absError;
  return e2 === 0 ? Infinity : e1 / e2;
}

function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }

// ---- 2×2 matrices (the linear algebra lesson): exact, through the linear algebra lab's engine ----
// Entries are read to the nearest tenth (the controls' step) and computed as exact fractions; the state reports
// plain numbers, as every lesson condition expects.
export function matrix2({ a, b, c, d }) {
  const t = (x) => Q.of(Math.round(x * 10), 10);
  const f = describe2x2(EXACT, [[t(a), t(b)], [t(c), t(d)]]);
  const det = f.det.toNumber();
  return { a: t(a).toNumber(), b: t(b).toNumber(), c: t(c).toNumber(), d: t(d).toNumber(), det, area: Math.abs(det), rank: f.rank, orient: f.orientation };
}

// ---- Milestone 2C: the four Linearia guided activities -------------------------------------------------------------
// Each reads its controls to the controls' step, computes exactly with the Linearia engine, and reports plain numbers.
const halves = (x) => Q.of(Math.round(x * 2), 2);
const whole = (x) => Q.of(Math.round(x));

// "Where does the dimension go?": a 2 × 3 matrix [[a, b, c], [d, e, f]] with whole-number entries.
export function subspaces23({ a, b, c, d, e, f }) {
  const A = [[a, b, c], [d, e, f]].map((r) => r.map(whole));
  const S = fourSubspaces(EXACT, A);
  const n = (x) => x.toNumber();
  return {
    a: n(A[0][0]), b: n(A[0][1]), c: n(A[0][2]), d: n(A[1][0]), e: n(A[1][1]), f: n(A[1][2]),
    rank: S.rank, nullity: S.nullity, rowDim: S.rank, colDim: S.rank, leftNullity: S.leftNullity, total: S.rank + S.nullity,
    bases: { row: S.row.map((v) => v.map(n)), null: S.null.map((v) => v.map(n)), col: S.col.map((v) => v.map(n)), leftNull: S.leftNull.map((v) => v.map(n)) },
  };
}

// "Discover an eigenvector": a 2 × 2 matrix with entries in halves and a unit vector v at angle theta (whole degrees).
// ratio = (A·v)·v is how far A·v reaches along v (negative: reversed); off = |v × A·v| is how far A·v is from the line
// of v. Both are exactly 0 or the eigenvalue at an eigen-direction, up to floating-point rounding of cos and sin.
export function eigen2({ a, b, c, d, theta }) {
  const A = [[a, b], [c, d]].map((r) => r.map(halves));
  const [[pa, pb], [pc, pd]] = A.map((r) => r.map((x) => x.toNumber()));
  const th = Math.round(theta), rad = (th * Math.PI) / 180, v = [Math.cos(rad), Math.sin(rad)];
  const Av = [pa * v[0] + pb * v[1], pc * v[0] + pd * v[1]];
  const E = eig2(EXACT, A);
  const realCount = E.kind === 'distinct' ? 2 : E.kind === 'repeated' ? 1 : 0;
  const vals = E.values.map((x) => x.num).sort((p, q) => q - p);
  const re = E.t.toNumber() / 2;
  return {
    a: pa, b: pb, c: pc, d: pd, theta: th, ratio: Av[0] * v[0] + Av[1] * v[1], off: Math.abs(v[0] * Av[1] - v[1] * Av[0]),
    lenAv: Math.hypot(...Av), trace: E.t.toNumber(), det: E.D.toNumber(), disc: E.disc.toNumber(), realCount,
    l1: realCount ? vals[0] : re, l2: realCount ? vals[vals.length - 1] : re,
  };
}

// "Does order matter?": two named matrices; A·B means "first B, then A".
export const COMPOSE_MAPS = {
  rot90: { name: 'rotation by 90°', M: [[0, -1], [1, 0]] },
  shear: { name: 'horizontal shear', M: [[1, 1], [0, 1]] },
  scale: { name: 'scaling by 2', M: [[2, 0], [0, 2]] },
  stretch: { name: 'stretch x by 2', M: [[2, 0], [0, 1]] },
  reflect: { name: 'reflection in the x-axis', M: [[1, 0], [0, -1]] },
  proj: { name: 'projection onto the x-axis', M: [[1, 0], [0, 0]] },
};
export function compose2({ A, B }) {
  const q = (M) => M.map((r) => r.map((x) => Q.of(x)));
  const MA = q(COMPOSE_MAPS[A].M), MB = q(COMPOSE_MAPS[B].M);
  const mul = (X, Y) => [0, 1].map((i) => [0, 1].map((j) => X[i][0].mul(Y[0][j]).add(X[i][1].mul(Y[1][j]))));
  const AB = mul(MA, MB), BA = mul(MB, MA);
  const det = (M) => M[0][0].mul(M[1][1]).sub(M[0][1].mul(M[1][0])).toNumber();
  const same = AB.every((r, i) => r.every((x, j) => x.sub(BA[i][j]).isZero()));
  const rank = (M) => describe2x2(EXACT, M).rank;
  return { A, B, same: same ? 1 : 0, distinct: A === B ? 0 : 1, detA: det(MA), detB: det(MB), detAB: det(AB), detBA: det(BA), rankAB: rank(AB), rankBA: rank(BA),
    AB: AB.map((r) => r.map((x) => x.toNumber())), BA: BA.map((r) => r.map((x) => x.toNumber())), MA: COMPOSE_MAPS[A].M, MB: COMPOSE_MAPS[B].M };
}

// "A new coordinate system": basis b1 = (p, q), b2 = (r, s) in halves, a fixed vector v = (3, 1) and a chosen map.
export const BASIS_MAPS = {
  sym: { name: '[[2, 1], [1, 2]]', M: [[2, 1], [1, 2]] },
  upper: { name: '[[3, 1], [0, 2]]', M: [[3, 1], [0, 2]] },
  shear: { name: '[[1, 1], [0, 1]], a shear', M: [[1, 1], [0, 1]] },
};
export const BASIS_V = [3, 1];
export function basis2({ p, q, r, s, map }) {
  const P = [[halves(p), halves(r)], [halves(q), halves(s)]];
  const A = BASIS_MAPS[map].M.map((row) => row.map((x) => Q.of(x)));
  const detP = P[0][0].mul(P[1][1]).sub(P[0][1].mul(P[1][0]));
  const base = { p: P[0][0].toNumber(), q: P[1][0].toNumber(), r: P[0][1].toNumber(), s: P[1][1].toNumber(), map, detP: detP.toNumber() };
  if (detP.isZero()) return { ...base, indep: 0, c1: 0, c2: 0, m11: 0, m12: 0, m21: 0, m22: 0, off: 0, diag: 0 };
  const co = coordinates(EXACT, P, BASIS_V.map((x) => Q.of(x))).coords;
  const M = inBasis(EXACT, A, P).AB;
  const n = (x) => x.toNumber();
  const off = Math.abs(n(M[0][1])) + Math.abs(n(M[1][0]));
  return { ...base, indep: 1, c1: n(co[0]), c2: n(co[1]), m11: n(M[0][0]), m12: n(M[0][1]), m21: n(M[1][0]), m22: n(M[1][1]), off, diag: M[0][1].isZero() && M[1][0].isZero() ? 1 : 0 };
}

// ---- Milestone 2D: Linearia guided activities ------------------------------------------------------------------------
const quarters = (x) => Q.of(Math.round(x * 4), 4);
const twentieths = (x) => Q.of(Math.round(x * 20), 20);
const qdot = (u, v) => u.reduce((s, x, i) => s.add(x.mul(v[i])), Q.ZERO);

// "How close can you get?": (1) the point w = t·u of the line through u = (2, 1) closest to b = (1, 3); (2) a line
// y = c₀ + c₁x through one of three data sets, its residuals and SSR, and the exact least-squares line. Everything is
// exact: t, c₀ and c₁ are read to quarters, the data are whole numbers.
export const FIT_LINE = { u: [2, 1], b: [1, 3] };
export const FIT_DATA = {
  A: { name: 'four points', pts: [[0, 0], [1, 3], [2, 5], [3, 6]] },
  B: { name: 'one far-off point', pts: [[0, 1], [1, 2], [2, 3], [3, 9]] },
  C: { name: 'points on a line', pts: [[0, 3], [1, 2], [2, 1], [3, 0]] },
};
export function fit2({ t, c0, c1, data }) {
  const u = FIT_LINE.u.map((x) => Q.of(x)), b = FIT_LINE.b.map((x) => Q.of(x)), tq = quarters(t);
  const w = u.map((x) => x.mul(tq)), d = b.map((x, i) => x.sub(w[i]));
  const tBest = qdot(b, u).div(qdot(u, u));
  const pts = FIT_DATA[data].pts.map((p) => p.map((x) => Q.of(x))), a0 = quarters(c0), a1 = quarters(c1);
  const res = pts.map(([x, y]) => y.sub(a0).sub(a1.mul(x)));
  const n = Q.of(pts.length), mx = pts.reduce((s, p) => s.add(p[0]), Q.ZERO).div(n), my = pts.reduce((s, p) => s.add(p[1]), Q.ZERO).div(n);
  const sxx = pts.reduce((s, p) => s.add(p[0].sub(mx).mul(p[0].sub(mx))), Q.ZERO), sxy = pts.reduce((s, p) => s.add(p[0].sub(mx).mul(p[1].sub(my))), Q.ZERO);
  const b1 = sxy.div(sxx), b0 = my.sub(b1.mul(mx));
  const ssr = res.reduce((s, r) => s.add(r.mul(r)), Q.ZERO), best = pts.reduce((s, [x, y]) => { const r = y.sub(b0).sub(b1.mul(x)); return s.add(r.mul(r)); }, Q.ZERO);
  const N = (x) => x.toNumber();
  return {
    t: N(tq), dist2: N(qdot(d, d)), dot: N(qdot(d, u)), tBest: N(tBest), near: tq.eq(tBest) ? 1 : 0,
    data, c0: N(a0), c1: N(a1), ssr: N(ssr), ssrBest: N(best), gap: N(ssr.sub(best)), best: a0.eq(b0) && a1.eq(b1) ? 1 : 0,
    b0: N(b0), b1: N(b1), sumRes: N(res.reduce((s, r) => s.add(r), Q.ZERO)), sumXRes: N(res.reduce((s, r, i) => s.add(r.mul(pts[i][0])), Q.ZERO)),
    onLine: res.filter((r) => r.isZero()).length, n: pts.length, mx: N(mx), my: N(my),
  };
}

// "Undo the tilt": two vectors a₁, a₂ (halves). The learner subtracts c·a₁ from a₂ (c in quarters) to get w₂, and
// scales w₁ = a₁ by s (in twentieths) towards length 1. With `swap`, the order is reversed (a₂ first). The rounding
// part compares classical and modified Gram–Schmidt and Householder QR in floating point on the Läuchli columns.
export const LAUCHLI_EPS = { e2: 1e-2, e4: 1e-4, e6: 1e-6, e8: 1e-8, e10: 1e-10 };
export function gs2({ a1x, a1y, a2x, a2y, c, s, swap, eps }) {
  const A1 = [halves(a1x), halves(a1y)], A2 = [halves(a2x), halves(a2y)];
  const [first, second] = swap ? [A2, A1] : [A1, A2];
  const cq = quarters(c), sq = twentieths(s);
  const w2 = second.map((x, i) => x.sub(cq.mul(first[i])));
  const ff = qdot(first, first), cBest = ff.isZero() ? Q.ZERO : qdot(second, first).div(ff);
  const sv = first.map((x) => x.mul(sq)), N = (x) => x.toNumber();
  const out = {
    a1x: N(A1[0]), a1y: N(A1[1]), a2x: N(A2[0]), a2y: N(A2[1]), swap: swap ? 1 : 0, c: N(cq), s: N(sq),
    w2x: N(w2[0]), w2y: N(w2[1]), dot: N(qdot(w2, first)), perp: qdot(w2, first).isZero() ? 1 : 0, cBest: N(cBest),
    len2: N(qdot(w2, w2)), w2zero: w2.every((x) => x.isZero()) ? 1 : 0, firstLen2: N(ff), slen2: N(qdot(sv, sv)), unit: qdot(sv, sv).eq(Q.ONE) ? 1 : 0,
    dep: N(A1[0].mul(A2[1]).sub(A1[1].mul(A2[0]))) === 0 ? 1 : 0,
  };
  if (eps && LAUCHLI_EPS[eps]) {
    const e = LAUCHLI_EPS[eps], cols = [[1, e, 0, 0], [1, 0, e, 0], [1, 0, 0, e]];
    const err = (f) => qrErrors(cols, f).orth;
    Object.assign(out, { eps, epsv: e, cgs: err(cgs(cols)), mgs: err(mgs(cols)), hh: err(householder(cols)) });
  }
  return out;
}

// "Which directions matter most?": (1) a 2 × 2 matrix (halves) and a unit vector v at a whole-degree angle; the learner
// looks for the directions stretched most and least (the right singular vectors) and compares them with the
// eigen-directions. (2) a small 0/1 picture and its rank k approximation (errors from the singular values; the rank
// is exact). Singular values in floating point, compared with a tolerance far below the drawing's resolution.
export const SVD_PICS = {
  cross: { name: 'a plus sign', rows: ['001100', '001100', '111111', '111111', '001100', '001100'] },
  stripes: { name: 'stripes', rows: ['101101', '101101', '101101', '101101', '101101', '101101'] },
  face: { name: 'a face', rows: ['011110', '100001', '101101', '100001', '101101', '010010'] },
};
export function svd2({ a, b, c, d, theta, pic, k }) {
  const A = [[a, b], [c, d]].map((r) => r.map(halves)), [[pa, pb], [pc, pd]] = A.map((r) => r.map((x) => x.toNumber()));
  const det = A[0][0].mul(A[1][1]).sub(A[0][1].mul(A[1][0])).toNumber();
  const sv = svd2x2(pa, pb, pc, pd, { det });
  const th = Math.round(theta), rad = (th * Math.PI) / 180, v = [Math.cos(rad), Math.sin(rad)];
  const Av = [pa * v[0] + pb * v[1], pc * v[0] + pd * v[1]], stretch = Math.hypot(...Av), off = Math.abs(v[0] * Av[1] - v[1] * Av[0]);
  const E = eig2(EXACT, A), real = E.kind !== 'complex';
  const tol = 1e-9 * Math.max(1, sv.s[0]);
  const out = { a: pa, b: pb, c: pc, d: pd, theta: th, stretch, off, s1: sv.s[0], s2: sv.s[1], isMax: stretch >= sv.s[0] - tol ? 1 : 0, isMin: stretch <= sv.s[1] + tol ? 1 : 0, eigdir: off <= 1e-9 * Math.max(1, stretch) ? 1 : 0, realEig: real ? 1 : 0, ratio: Av[0] * v[0] + Av[1] * v[1] };
  const P = SVD_PICS[pic] || SVD_PICS.cross, M = P.rows.map((r) => [...r].map(Number));
  const m = M.length, n = M[0].length, r = rankOf(EXACT, M.map((row) => row.map((x) => Q.of(x))));
  const S = svdN(M).S.slice(0, Math.min(m, n)).map((s, i) => (i >= r ? 0 : s));
  const kk = Math.max(0, Math.min(Math.round(k), Math.min(m, n))), tot = S.reduce((s, x) => s + x * x, 0), left = S.slice(kk).reduce((s, x) => s + x * x, 0);
  return { ...out, pic, k: kk, rank: r, relErr: tot ? Math.sqrt(left / tot) : 0, energy: tot ? 1 - left / tot : 1, exactK: kk >= r ? 1 : 0, store: kk * (m + n + 1), full: m * n, sk1: S[kk] || 0 };
}

// "When volume disappears": a₁ and a₂ fixed by the lesson (box A: a floor in the xy-plane; B: a tilted floor; C: two
// columns on one line), a₃ = (x, y, z) moved by the learner in halves, and a₁ scaled by s. Exact: det A by the
// triple product, rank by elimination.
export const VOL_BOXES = {
  A: { name: 'a floor in the xy-plane', a1: [2, 0, 0], a2: [1, 2, 0] },
  B: { name: 'a tilted floor', a1: [1, 0, 1], a2: [0, 1, 1] },
  C: { name: 'two columns on one line', a1: [1, 1, 0], a2: [2, 2, 0] },
};
export function vol3({ box, x, y, z, s }) {
  const B = VOL_BOXES[box] || VOL_BOXES.A, sq = halves(s);
  const a1 = B.a1.map((v) => Q.of(v).mul(sq)), a1u = B.a1.map((v) => Q.of(v)), a2 = B.a2.map((v) => Q.of(v)), a3 = [x, y, z].map(halves);
  const cr = (u, v) => [u[1].mul(v[2]).sub(u[2].mul(v[1])), u[2].mul(v[0]).sub(u[0].mul(v[2])), u[0].mul(v[1]).sub(u[1].mul(v[0]))];
  const dt = (u, v) => u.reduce((acc, w, i) => acc.add(w.mul(v[i])), Q.ZERO);
  const det = dt(a1, cr(a2, a3)), det1 = dt(a1u, cr(a2, a3));
  const A = [0, 1, 2].map((i) => [a1[i], a2[i], a3[i]]), r = rankOf(EXACT, A);
  const par = (u, v) => cr(u, v).every((w) => w.isZero());
  const N = (v) => v.toNumber();
  // rank 2: the flat image is a hexagon when the nonzero columns have three different directions, else a parallelogram
  const nz = [a1, a2, a3].filter((v) => v.some((w) => !w.isZero())), dirs = [];
  for (const v of nz) if (!dirs.some((d) => par(d, v))) dirs.push(v);
  return { box, x: N(a3[0]), y: N(a3[1]), z: N(a3[2]), s: N(sq), det: N(det), det1: N(det1), vol: Math.abs(N(det)), sign: det.sign(), rank: r,
    a3zero: a3.every((w) => w.isZero()) ? 1 : 0, par: a3.some((w) => !w.isZero()) && (par(a3, a1u) || par(a3, a2)) ? 1 : 0, hex: r === 2 && dirs.length >= 3 ? 1 : 0 };
}

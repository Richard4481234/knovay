// Critical points of f(x, y) in a window, found numerically (Milestone 3A; corrected in 3B, review issue A).
//
// Newton's method on ∇f = 0 with the symbolic gradient and Hessian, started from a grid of points. A start that leaves
// the window, meets an undefined value or does not settle is dropped and counted. This is a search, not a proof: a
// critical point between starting points, or one that Newton's method reaches from none of them, can be missed, and
// the result says how the starts ended so a page can say so.
//
// Correction (3B review, issue A). The 3A version stopped wherever |det H| < 10⁻¹⁴ and accepted a point where
// |∇f| < 10⁻⁸, two absolute thresholds. So it missed the minimum of 10⁻⁸(x² + y²) (det H = 4·10⁻¹⁶ everywhere: a
// well-conditioned Hessian, uniformly small) and of x⁴ + y⁴ (Newton converges only linearly to a point where H = 0,
// and the iteration stopped before arriving). Now every threshold is relative to a scale of f on the window:
//   • Gscale and Hscale, the largest |∇f| and the largest |eigenvalue of H| over the starting grid;
//   • the Newton step solves H s = ∇f through H's eigen-decomposition, dropping only directions whose eigenvalue is
//     below 10⁻¹⁴ of H's own largest (so a uniformly scaled Hessian is solved exactly as the unscaled one), which lets
//     Newton continue, linearly, towards degenerate critical points;
//   • a point is accepted when |∇f| ≤ 10⁻¹⁰·Gscale (the residual check), and it lies in the window;
//   • it is classified by the signs of H's eigenvalues, an eigenvalue counting as 0 when it is at most 10⁻⁹·Hscale.
// Multiplying f by any c > 0, or rescaling x and y together with the window, changes none of these decisions (tests
// check both). Where an eigenvalue is 0 the second-derivative test is INCONCLUSIVE: the point is still a critical
// point (the residual says so); the test just does not say what kind. That is kept apart from "no critical point
// found". A critical point whose Hessian has a 0 eigenvalue along which ∇f stays 0 is part of a curve of critical
// points (f = (x − y)²); such points are grouped into one entry per curve.
import * as S from './sym.js';

const REL_SOLVE = 1e-14, REL_RESIDUAL = 1e-10, REL_ZERO_EIG = 1e-9;

// Eigenvalues (λ₁ ≤ λ₂) and unit eigenvectors of the symmetric matrix [[a, b], [b, d]], computed stably.
export function symEig2(a, b, d) {
  const m = (a + d) / 2, r = Math.hypot((a - d) / 2, b);
  const big = m >= 0 ? m + r : m - r, det = a * d - b * b, small = big !== 0 ? det / big : 0;
  const [l1, l2] = big >= small ? [small, big] : [big, small];
  // eigenvector for l2: (l2 − d, b) or (b, l2 − a), whichever is longer; e1 ⟂ e2
  let e2 = Math.abs(l2 - d) + Math.abs(b) >= Math.abs(l2 - a) + Math.abs(b) ? [l2 - d, b] : [b, l2 - a];
  const n = Math.hypot(...e2);
  e2 = n > 0 ? [e2[0] / n, e2[1] / n] : (a >= d ? [1, 0] : [0, 1]);
  return { values: [l1, l2], vectors: [[-e2[1], e2[0]], e2] };
}

export function criticalPoints(F, { x: [x0, x1], y: [y0, y1] }, { seeds = 14, maxIter = 160 } = {}) {
  const g = S.gradient(F), h = S.hessian(F);
  const f = S.compileFloat(F), gx = S.compileFloat(g[0], ['x', 'y']), gy = S.compileFloat(g[1], ['x', 'y']);
  const hxx = S.compileFloat(h[0][0], ['x', 'y']), hxy = S.compileFloat(h[0][1], ['x', 'y']), hyy = S.compileFloat(h[1][1], ['x', 'y']);
  const W = Math.max(x1 - x0, y1 - y0), grad = (p) => [gx(p), gy(p)], hess = (p) => [hxx(p), hxy(p), hyy(p)];
  const starts = [];
  for (let j = 0; j <= seeds; j++) for (let i = 0; i <= seeds; i++) starts.push([x0 + (x1 - x0) * (i + 0.37) / (seeds + 1), y0 + (y1 - y0) * (j + 0.41) / (seeds + 1)]);
  // scales of f on the window, from the starting grid
  let Gscale = 0, Hscale = 0;
  for (const p of starts) {
    const G = grad(p), H = hess(p);
    if (G.every(Number.isFinite)) Gscale = Math.max(Gscale, Math.hypot(...G));
    if (H.every(Number.isFinite)) { const e = symEig2(...H).values; Hscale = Math.max(Hscale, Math.abs(e[0]), Math.abs(e[1])); }
  }
  const search = { starts: starts.length, converged: 0, left: 0, undefined: 0, notConverged: 0, flat: 0, Gscale, Hscale, method: 'Newton from a grid of starts' };
  const out = [];
  if (Gscale === 0 && Hscale === 0) { search.constant = true; out.search = search; return out; }   // f constant on the samples
  const inWindow = (p) => p[0] >= x0 && p[0] <= x1 && p[1] >= y0 && p[1] <= y1;
  // Newton from p0, until the step is negligible (not merely until |∇f| is small: near a degenerate critical point
  // |∇f| is tiny long before the iterate is close), then accepted only if the residual |∇f| is small relative to f's.
  const newton = (p0) => {
    let p = p0;
    for (let it = 0; it < maxIter; it++) {
      const G = grad(p), H = hess(p);
      if (![...G, ...H].every(Number.isFinite)) return { status: 'undefined' };
      if (G[0] === 0 && G[1] === 0) return { status: 'ok', p };
      const { values: L, vectors: E } = symEig2(...H), top = Math.max(Math.abs(L[0]), Math.abs(L[1]));
      if (!(top > 0)) return { status: 'flat' };
      let s = [0, 0];
      for (let k = 0; k < 2; k++) {
        if (Math.abs(L[k]) <= REL_SOLVE * top) continue;
        const c = (E[k][0] * G[0] + E[k][1] * G[1]) / L[k];
        s = [s[0] + c * E[k][0], s[1] + c * E[k][1]];
      }
      const q = [p[0] - s[0], p[1] - s[1]];
      if (!q.every(Number.isFinite) || !inWindow(q)) return { status: 'left' };
      p = q;
      if (Math.hypot(...s) <= 1e-15 * W) break;
    }
    const r = Math.hypot(...grad(p));
    return Number.isFinite(r) && r <= REL_RESIDUAL * Gscale ? { status: 'ok', p } : { status: 'notConverged' };
  };
  const found = [];
  for (const p0 of starts) {
    const res = newton(p0);
    if (res.status !== 'ok') { search[res.status]++; continue; }
    search.converged++;
    const p = res.p;
    if (found.some((q) => Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) <= 1e-6 * W)) continue;
    found.push({ p, residual: Math.hypot(...grad(p)) / (Gscale || 1) });
  }
  // classification, and curves of critical points
  const cell = W / (seeds + 1);
  for (const q of found) {
    const H = hess(q.p), { values: L, vectors: E } = symEig2(...H), zero = (l) => Math.abs(l) <= REL_ZERO_EIG * Hscale;
    let kind, test;
    if (!zero(L[0]) && !zero(L[1])) { test = 'decided'; kind = L[0] > 0 ? 'minimum' : L[1] < 0 ? 'maximum' : 'saddle'; }
    else {
      test = 'inconclusive'; kind = 'inconclusive';
      // part of a curve of critical points: Newton started a little way along a 0-eigenvalue direction settles at a
      // DIFFERENT critical point nearby (on an isolated degenerate point such as x⁴ + y⁴'s it comes back)
      const d = 0.2 * cell;
      for (const k of [0, 1]) {
        if (!zero(L[k]) || kind === 'curve') continue;
        for (const sg of [1, -1]) {
          const r = newton([q.p[0] + sg * d * E[k][0], q.p[1] + sg * d * E[k][1]]);
          if (r.status === 'ok' && Math.hypot(r.p[0] - q.p[0], r.p[1] - q.p[1]) >= 0.5 * d) { kind = 'curve'; break; }
        }
      }
    }
    Object.assign(q, { value: f(q.p), kind, test, eig: L, eigvec: E, det: H[0] * H[2] - H[1] * H[1], hessian: [[H[0], H[1]], [H[1], H[2]]] });
  }
  // group the points on curves of critical points (one entry per connected group)
  const curvePts = found.filter((q) => q.kind === 'curve'), groups = [];
  for (const q of curvePts) {
    const near = groups.filter((gr) => gr.points.some((r) => Math.hypot(r.p[0] - q.p[0], r.p[1] - q.p[1]) <= 2.5 * cell));
    if (!near.length) groups.push({ points: [q] });
    else { near[0].points.push(q); for (const o of near.slice(1)) { near[0].points.push(...o.points); groups.splice(groups.indexOf(o), 1); } }
  }
  for (const q of found) if (q.kind !== 'curve') out.push(q);
  for (const gr of groups) {
    const c = [(x0 + x1) / 2, (y0 + y1) / 2], rep = gr.points.reduce((u, v) => (Math.hypot(v.p[0] - c[0], v.p[1] - c[1]) < Math.hypot(u.p[0] - c[0], u.p[1] - c[1]) ? v : u));
    out.push({ ...rep, kind: 'curve', test: 'inconclusive', curvePoints: gr.points.map((r) => r.p), count: gr.points.length });
  }
  // by x, then y, with coordinates within 10⁻⁹ of the window of each other counted as equal (so ±10⁻³³ does not decide)
  const cmp = (a, b) => (Math.abs(a - b) <= 1e-9 * W ? 0 : a - b);
  out.sort((u, v) => cmp(u.p[0], v.p[0]) || cmp(u.p[1], v.p[1]));
  out.search = search;
  return out;
}

// How a page describes one critical point's kind.
export function kindText(q) {
  switch (q.kind) {
    case 'minimum': return 'a local minimum';
    case 'maximum': return 'a local maximum';
    case 'saddle': return 'a saddle point';
    case 'curve': return 'on a curve of critical points (the second-derivative test is inconclusive there)';
    default: return 'a critical point where the second-derivative test is inconclusive (a Hessian eigenvalue is 0)';
  }
}

// Where segments of one contour level meet in more than two ends: the curves cross there (a saddle's level, sampled
// so that the saddle point is a grid vertex). Returns the crossing points.
export function crossings(segments, tol = 1e-9) {
  const key = (p) => `${Math.round(p[0] / tol)},${Math.round(p[1] / tol)}`, deg = new Map();
  for (const [a, b] of segments) for (const p of [a, b]) { const k = key(p); const e = deg.get(k) || { p, n: 0 }; e.n++; deg.set(k, e); }
  return [...deg.values()].filter((e) => e.n >= 3).map((e) => e.p);
}

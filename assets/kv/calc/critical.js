// Critical points of f(x, y) in a window, found numerically (Milestone 3A: saddle levels for contour maps and the
// "Read the mountain" activity). Newton's method on ∇f = 0 with the symbolic gradient and Hessian, started from a
// grid of points; a start that leaves the window, meets an undefined value or does not settle is dropped. Each point
// found is classified by the Hessian's determinant (second-derivative test), or called degenerate where it is too
// close to 0 to decide.
//
// This is a search, not a proof: a critical point between starting points, or one that Newton's method does not
// reach from any of them, can be missed, and the page says so. The points are approximations (floating point), and
// the values are f at those approximations.
import * as S from './sym.js';

export function criticalPoints(F, { x: [x0, x1], y: [y0, y1] }, { seeds = 14, maxIter = 40 } = {}) {
  const g = S.gradient(F), h = S.hessian(F);
  const f = S.compileFloat(F), gx = S.compileFloat(g[0], ['x', 'y']), gy = S.compileFloat(g[1], ['x', 'y']);
  const hxx = S.compileFloat(h[0][0], ['x', 'y']), hxy = S.compileFloat(h[0][1], ['x', 'y']), hyy = S.compileFloat(h[1][1], ['x', 'y']);
  const W = Math.max(x1 - x0, y1 - y0), found = [];
  for (let j = 0; j <= seeds; j++) for (let i = 0; i <= seeds; i++) {
    let p = [x0 + (x1 - x0) * (i + 0.37) / (seeds + 1), y0 + (y1 - y0) * (j + 0.41) / (seeds + 1)], ok = false;
    for (let it = 0; it < maxIter; it++) {
      const G = [gx(p), gy(p)], a = hxx(p), b = hxy(p), d = hyy(p), det = a * d - b * b;
      if (![...G, a, b, d].every(Number.isFinite) || Math.abs(det) < 1e-14) break;
      const step = [(d * G[0] - b * G[1]) / det, (a * G[1] - b * G[0]) / det];
      p = [p[0] - step[0], p[1] - step[1]];
      if (p[0] < x0 || p[0] > x1 || p[1] < y0 || p[1] > y1 || !p.every(Number.isFinite)) break;
      if (Math.hypot(...step) < 1e-12 * Math.max(1, W)) { ok = Math.hypot(gx(p), gy(p)) < 1e-8; break; }
    }
    if (!ok || found.some((q) => Math.hypot(q.p[0] - p[0], q.p[1] - p[1]) < 1e-6 * Math.max(1, W))) continue;
    const a = hxx(p), b = hxy(p), d = hyy(p), det = a * d - b * b, scale = Math.max(1, a * a, d * d, b * b);
    const kind = Math.abs(det) < 1e-9 * scale ? 'degenerate' : det < 0 ? 'saddle' : a > 0 ? 'minimum' : 'maximum';
    found.push({ p, value: f(p), kind, det });
  }
  return found.sort((u, v) => u.p[0] - v.p[0] || u.p[1] - v.p[1]);
}

// Where segments of one contour level meet in more than two ends: the curves cross there (a saddle's level, sampled
// so that the saddle point is a grid vertex). Returns the crossing points.
export function crossings(segments, tol = 1e-9) {
  const key = (p) => `${Math.round(p[0] / tol)},${Math.round(p[1] / tol)}`, deg = new Map();
  for (const [a, b] of segments) for (const p of [a, b]) { const k = key(p); const e = deg.get(k) || { p, n: 0 }; e.n++; deg.set(k, e); }
  return [...deg.values()].filter((e) => e.n >= 3).map((e) => e.p);
}

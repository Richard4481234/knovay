// Computations of the 3C explorers that are not integrals over regions (Milestone 3C), kept out of the pages so that
// the independent check (tools/verify/calc3c-export.mjs) runs the same code the pages run: C1's Riemann sums, and
// C6's sign of det J on a rectangle, its search for points covered twice, and its measured areas.
import * as S from '../calc/sym.js';
import { Q } from '../la/rational.js';
import * as P from '../calc/poly.js';
import { decide } from '../calc/regions.js';

// ---------------------------------------------------------------- C1: Riemann sums over a rectangle
// rect: { a, b, c, d } as readNumber results ({ node, value }); rule: 'll' | 'mid' | 'ur'. Exact (a KP) when fPoly is a
// polynomial (poly.js) and the corners are rational; otherwise in floating point. heights: f at the sample points,
// row by row from the bottom (y), each row from the left (x).
export const OFF = { ll: 0, mid: 0.5, ur: 1 };
export function riemann({ fPoly, f, rect, m, n, rule }) {
  const { a, b, c, d } = rect, s = OFF[rule], rational = (r) => r.node && r.node.t === 'n';
  if (fPoly && [a, b, c, d].every(rational)) {
    const A = a.node.q, B = b.node.q, C = c.node.q, D = d.node.q, dx = B.sub(A).div(m), dy = D.sub(C).div(n), off = rule === 'mid' ? Q.of(1, 2) : Q.of(s);
    let tot = P.ZERO; const hs = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) {
      const v = fPoly.evalAt([A.add(dx.mul(off.add(i))), C.add(dy.mul(off.add(j)))]);
      tot = tot.add(v); hs.push(v.toNumber());
    }
    const val = tot.scale(dx.mul(dy));
    return { exact: true, kp: val, value: val.toNumber(), heights: hs };
  }
  const dx = (b.value - a.value) / m, dy = (d.value - c.value) / n, hs = [];
  let tot = 0;
  for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) {
    const x = a.value + (i + s) * dx, y = c.value + (j + s) * dy, v = f([x, y]);
    if (!Number.isFinite(v)) return { exact: false, bad: [x, y], heights: hs };
    tot += v; hs.push(v);
  }
  return { exact: false, value: tot * dx * dy, heights: hs };
}

// ---------------------------------------------------------------- C6: the sign of det J on a rectangle
// D: { u: [lo, hi], v: [lo, hi] } as readNumber results. The rectangle is mapped from the unit square, and decide()
// (interval arithmetic with the centred form) answers whether det J > 0, < 0, ≥ 0 or ≤ 0 holds on it.
export function onUnit(expr, D) {
  const env = { u: S.add(D.u[0].node, S.mul(S.sub(D.u[1].node, D.u[0].node), S.variable('u0'))), v: S.add(D.v[0].node, S.mul(S.sub(D.v[1].node, D.v[0].node), S.variable('u1'))) };
  return S.subst(expr, env);
}
export const inD = (D, s, t) => [D.u[0].value + (D.u[1].value - D.u[0].value) * s, D.v[0].value + (D.v[1].value - D.v[0].value) * t];
// kind: 'positive' | 'negative' | 'fold' | 'singular+' | 'singular-' | 'unresolved', with witness points (u, v) where the
// decisions found them: neg/pos (where det J < 0 or > 0, for a fold), zero (where det J = 0 is not ruled out), and
// edge (true when ≥ 0 or ≤ 0 holds except in small cells checked at sample points)
export function jacobianSign(detExpr, D) {
  const g = onUnit(detExpr, D), ng = S.neg(g);
  const pos = decide([{ rel: '>0', expr: g, why: 'det J > 0' }], 2), neg = decide([{ rel: '>0', expr: ng, why: 'det J < 0' }], 2);
  const nn = decide([{ rel: '>=0', expr: g, why: 'det J ≥ 0' }], 2), np = decide([{ rel: '>=0', expr: ng, why: 'det J ≤ 0' }], 2);
  const at = (w) => inD(D, ...w.u);
  if (pos.verdict === 'inside') return { kind: 'positive' };
  if (neg.verdict === 'inside') return { kind: 'negative' };
  if (nn.verdict === 'meets' && np.verdict === 'meets') return { kind: 'fold', neg: at(nn.witness), pos: at(np.witness) };
  if (nn.verdict === 'inside' || nn.verdict === 'edge') return { kind: 'singular+', edge: nn.verdict === 'edge', zero: pos.verdict === 'meets' ? at(pos.witness) : null };
  if (np.verdict === 'inside' || np.verdict === 'edge') return { kind: 'singular-', edge: np.verdict === 'edge', zero: neg.verdict === 'meets' ? at(neg.witness) : null };
  return { kind: 'unresolved' };
}
// ---------------------------------------------------------------- C6: points covered twice
// On an N × N grid of cells: is the image of one cell's centre inside the image quadrilateral of a cell that is not
// its neighbour? If so, Newton's method from that cell's centre solves T(p) = T(centre) again, and a solution far
// from the first point confirms the overlap. tx, ty: T's components (floats of [u, v]); dJ: J's four entries.
export function overlapSearch({ tx, ty, dJ, D, N = 32 }) {
  const Pt = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const [u, v] = inD(D, i / N, j / N); Pt.push([tx([u, v]), ty([u, v])]); }
  const quad = (i, j) => [Pt[j * (N + 1) + i], Pt[j * (N + 1) + i + 1], Pt[(j + 1) * (N + 1) + i + 1], Pt[(j + 1) * (N + 1) + i]];
  const bb = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = quad(i, j); bb.push([Math.min(...q.map((p) => p[0])), Math.max(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[1]))]); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const [u, v] = inD(D, (i + 0.5) / N, (j + 0.5) / N), c = [tx([u, v]), ty([u, v])];
    if (!c.every(Number.isFinite)) continue;
    for (let l = 0; l < N; l++) for (let k = 0; k < N; k++) {
      if (Math.abs(k - i) <= 1 && Math.abs(l - j) <= 1) continue;
      const b = bb[l * N + k]; if (c[0] < b[0] || c[0] > b[1] || c[1] < b[2] || c[1] > b[3]) continue;
      if (!insideQuad(c, quad(k, l))) continue;
      const p = newton({ tx, ty, dJ, D }, c, inD(D, (k + 0.5) / N, (l + 0.5) / N));
      if (p && Math.hypot((p[0] - u) / (D.u[1].value - D.u[0].value), (p[1] - v) / (D.v[1].value - D.v[0].value)) > 1 / N) return { a: [u, v], b: p, x: c, N };
    }
  }
  return null;
}
const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (p[0] - a[0]) * (b[1] - a[1]);
export function insideQuad(p, q) { let w = 0; for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; if (a[1] <= p[1]) { if (b[1] > p[1] && cross(a, b, p) > 0) w++; } else if (b[1] <= p[1] && cross(a, b, p) < 0) w--; } return w !== 0; }
export function newton({ tx, ty, dJ, D }, c, p0) {
  let [u, v] = p0;
  for (let it = 0; it < 40; it++) {
    const fx = tx([u, v]) - c[0], fy = ty([u, v]) - c[1];
    if (Math.hypot(fx, fy) < 1e-13 * (1 + Math.hypot(...c))) return u >= D.u[0].value - 1e-12 && u <= D.u[1].value + 1e-12 && v >= D.v[0].value - 1e-12 && v <= D.v[1].value + 1e-12 ? [u, v] : null;
    const a = dJ[0][0]([u, v]), b = dJ[0][1]([u, v]), cc = dJ[1][0]([u, v]), dd = dJ[1][1]([u, v]), det = a * dd - b * cc;
    if (!(Math.abs(det) > 1e-14)) return null;
    u -= (dd * fx - b * fy) / det; v -= (-cc * fx + a * fy) / det;
    if (!Number.isFinite(u) || !Number.isFinite(v)) return null;
  }
  return null;
}
// ---------------------------------------------------------------- C6: measured areas
// the area of T(D) counted once: the images of N × N cells (straight-sided) drawn into a W × W picture, covered pixels
export function areaOnce({ tx, ty, D, N = 128, W = 400 }) {
  const Pt = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const [u, v] = inD(D, i / N, j / N); Pt.push([tx([u, v]), ty([u, v])]); }
  const all = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) all.push([Pt[j * (N + 1) + i], Pt[j * (N + 1) + i + 1], Pt[(j + 1) * (N + 1) + i + 1], Pt[(j + 1) * (N + 1) + i]]);
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const q of all) for (const [x, y] of q) if (Number.isFinite(x) && Number.isFinite(y)) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const sx = (x1 - x0) / W || 1e-9, sy = (y1 - y0) / W || 1e-9, bits = new Uint8Array(W * W);
  for (const q of all) {
    if (!q.every((p) => p.every(Number.isFinite))) continue;
    const i0 = Math.max(0, Math.floor((Math.min(...q.map((p) => p[0])) - x0) / sx)), i1 = Math.min(W - 1, Math.ceil((Math.max(...q.map((p) => p[0])) - x0) / sx));
    const j0 = Math.max(0, Math.floor((Math.min(...q.map((p) => p[1])) - y0) / sy)), j1 = Math.min(W - 1, Math.ceil((Math.max(...q.map((p) => p[1])) - y0) / sy));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (!bits[j * W + i] && insideQuad([x0 + (i + 0.5) * sx, y0 + (j + 0.5) * sy], q)) bits[j * W + i] = 1;
  }
  let n = 0; for (const b of bits) n += b;
  return n * sx * sy;
}
// the image of the square of side h centred at (u0, v0): its outline (4 × 64 points) and its signed area (shoelace)
export function squareImage({ tx, ty }, [u0, v0], h) {
  const c = [[u0 - h / 2, v0 - h / 2], [u0 + h / 2, v0 - h / 2], [u0 + h / 2, v0 + h / 2], [u0 - h / 2, v0 + h / 2]], pts = [];
  for (let k = 0; k < 4; k++) for (let m = 0; m < 64; m++) { const a = c[k], b = c[(k + 1) % 4], t = m / 64, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t; pts.push([tx([u, v]), ty([u, v])]); }
  let A = 0; for (let k = 0; k < pts.length; k++) { const p = pts[k], q = pts[(k + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; }
  return { pts, signed: A / 2 };
}

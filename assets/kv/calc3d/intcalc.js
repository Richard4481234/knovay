// Computations of the 3C explorers that are not integrals over regions (Milestone 3C), kept out of the pages so that
// the independent check (tools/verify/calc3c-export.mjs) runs the same code the pages run: C1's Riemann sums, and
// C6's sign of det J on a rectangle, its search for points covered twice, and its measured areas.
import * as S from '../calc/sym.js';
import { Q } from '../la/rational.js';
import * as P from '../calc/poly.js';
import { decide, mapper as mapperOf, pythagoras } from '../calc/regions.js';
import { coordinate } from '../calc/evaluate.js';
import { quad } from '../calc/quad.js';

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
// 3C.1: the map T and the rectangle D read from text, the same way on the page and in the worker. mapOf throws on a
// typo; domainOf gives D as { u: [lo, hi], v: [lo, hi] } with { node, value } ends, as the page's readNumber does.
const UVS = ['u', 'v'];
export function mapOf(xText, yText) {
  const X = S.fromText(String(xText), UVS), Y = S.fromText(String(yText), UVS);
  const d = [[S.derivative(X, 'u'), S.derivative(X, 'v')], [S.derivative(Y, 'u'), S.derivative(Y, 'v')]];
  // cos² + sin² = 1 is used, as in regions.js: for polar coordinates det J = u, not u cos²v + u sin²v
  const det = pythagoras(S.sub(S.mul(d[0][0].expr, d[1][1].expr), S.mul(d[0][1].expr, d[1][0].expr)));
  const conds = S.mergeConditions(X.conditions, Y.conditions, ...d.flat().map((e) => e.conditions));
  return { X, Y, d, det: { expr: det, conditions: conds, variables: UVS } };
}
export function domainOf(texts) {
  const end = (t) => { const c = coordinate(String(t)); if (c.error || !c.node) throw new Error(`${t}: not an exact number`); return { node: c.node, value: S.toFloat(c.node, {}), text: String(t) }; };
  return { u: [end(texts[0]), end(texts[1])], v: [end(texts[2]), end(texts[3])], texts: texts.map(String) };
}
// The sign of det J on D and the search for points covered twice, together: the worker's 'jacobian' job (3C.1 moved
// them off the page; the page draws first and shows these when they arrive)
export function jacobianFacts({ x, y, d, N = 32 }) {
  const T = mapOf(x, y), D = domainOf(d);
  const tx = S.compileFloat(T.X), ty = S.compileFloat(T.Y), dJ = T.d.map((row) => row.map((e) => S.compileFloat({ expr: e.expr, conditions: [], variables: UVS }, UVS)));
  return { sign: jacobianSign(T.det.expr, D), overlap: overlapSearch({ tx, ty, dJ, D, N }), N };
}
export const inD = (D, s, t) => [D.u[0].value + (D.u[1].value - D.u[0].value) * s, D.v[0].value + (D.v[1].value - D.v[0].value) * t];
// What is established about the sign of det J on D (3C.1: each kind says how it was shown):
//   'positive' | 'negative'  det J > 0 (< 0) on all of D, proved: how is 'exact' (Bernstein coefficients) or
//                            'interval' (interval arithmetic, under enclose.js's numerical assumption)
//   'changes'                det J takes both signs: negative at neg, positive at pos. exact: true when det J was
//                            evaluated exactly at rational points next to the witnesses and had those signs there;
//                            otherwise negVal and posVal are floating-point values, far from 0. By continuity det J is 0
//                            between them, and T reverses orientation there. Whether T folds there in the classical
//                            sense is NOT established here for a typed map; the page says "orientation changes".
//   'singular+' | 'singular-' det J ≥ 0 (≤ 0) and 0 somewhere (zero: a point where it is 0 to rounding). proved: false
//                            when cells where det J is near 0 were checked at sample points only (edge: true)
//   'zero'                   det J is identically 0, as an expression
//   'unresolved'
export function jacobianSign(detExpr, D) {
  if (detExpr.t === 'n' && detExpr.q.isZero()) return { kind: 'zero' };
  const g = onUnit(detExpr, D), ng = S.neg(g);
  const pos = decide([{ rel: '>0', expr: g, why: 'det J > 0' }], 2), neg = decide([{ rel: '>0', expr: ng, why: 'det J < 0' }], 2);
  const nn = decide([{ rel: '>=0', expr: g, why: 'det J ≥ 0' }], 2), np = decide([{ rel: '>=0', expr: ng, why: 'det J ≤ 0' }], 2);
  const at = (w) => inD(D, ...w.u);
  if (pos.verdict === 'inside') return { kind: 'positive', how: pos.how || 'interval' };
  if (neg.verdict === 'inside') return { kind: 'negative', how: neg.how || 'interval' };
  if (nn.verdict === 'meets' && np.verdict === 'meets') {
    const a = at(nn.witness), b = at(np.witness), sa = signAt(detExpr, D, a), sb = signAt(detExpr, D, b);
    return { kind: 'changes', neg: a, pos: b, negVal: sa.value, posVal: sb.value, exact: sa.exact && sb.exact && sa.sign < 0 && sb.sign > 0 };
  }
  if (nn.verdict === 'inside' || nn.verdict === 'edge') return { kind: 'singular+', edge: nn.verdict === 'edge', proved: nn.verdict === 'inside', how: nn.how || 'interval', zero: pos.verdict === 'meets' ? at(pos.witness) : null };
  if (np.verdict === 'inside' || np.verdict === 'edge') return { kind: 'singular-', edge: np.verdict === 'edge', proved: np.verdict === 'inside', how: np.how || 'interval', zero: neg.verdict === 'meets' ? at(neg.witness) : null };
  return { kind: 'unresolved' };
}
// det J at a rational point next to p (within 2⁻²⁰ of D's size), exactly when the expression allows: { sign, value,
// exact }. Exact signs make an orientation change a fact at those two points, not a floating-point reading.
export function signAt(detExpr, D, p) {
  const ru = rationalNear(p[0], D.u), rv = rationalNear(p[1], D.v);
  const fallback = () => { const f = S.toFloat(detExpr, { u: p[0], v: p[1] }); return { sign: Math.sign(f), value: f, exact: false }; };
  if (!ru || !rv) return fallback();
  try {
    const e = S.subst(detExpr, { u: S.num(ru), v: S.num(rv) });   // sym folds rational arithmetic exactly
    if (e.t === 'n') return { sign: e.q.sign(), value: e.q.toNumber(), exact: true, at: [ru.toNumber(), rv.toNumber()] };
  } catch (err) { /* not exact */ }
  return fallback();
}
function rationalNear(x, [lo, hi]) {
  const w = hi.value - lo.value; if (!(w > 0) || !Number.isFinite(x)) return null;
  const den = 2 ** 20, q = Q.of(Math.round(x * den), den);
  const t = q.toNumber(); return t >= lo.value && t <= hi.value ? q : null;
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

// ---------------------------------------------------------------- C7: symmetry of a body and its density
// membership of a Cartesian point in a region of any system: the point in the region's own coordinates (θ also with
// ±2π and +4π), then each variable between its bounds, outermost first; null within a hair of an edge
export function memberAny(region) {
  const fs = region.order.map((v, i) => { const outer = region.order.slice(i + 1); return { v, lo: S.compileFloat({ expr: region.lo[v].expr, conditions: [], variables: outer }, outer), hi: S.compileFloat({ expr: region.hi[v].expr, conditions: [], variables: outer }, outer), outer }; });
  const toSys = (p) => {
    const [x, y, z = 0] = p, r = Math.hypot(x, y), th = Math.atan2(y, x), rho = Math.hypot(x, y, z);
    return [th, th + 2 * Math.PI, th - 2 * Math.PI, th + 4 * Math.PI].map((t) => ({ x, y, z, r, theta: t, rho, phi: rho > 0 ? Math.acos(Math.max(-1, Math.min(1, z / rho))) : 0 }));
  };
  return (p) => {
    let best = 0;
    for (const c of toSys(p)) {
      let ok = 1;
      for (let i = fs.length - 1; i >= 0; i--) {
        const { v, lo, hi, outer } = fs[i], a = lo(outer.map((w) => c[w])), b = hi(outer.map((w) => c[w])), x = c[v];
        const tol = 1e-7 * (1 + Math.abs(a) + Math.abs(b));
        if (!Number.isFinite(a) || !Number.isFinite(b)) { ok = 0; break; }
        if (Math.abs(x - a) <= tol || Math.abs(x - b) <= tol) { ok = null; break; }
        if (x < a || x > b) { ok = 0; break; }
      }
      if (ok === 1) return 1;
      if (ok === null) best = null;
    }
    return best;
  };
}
// For each coordinate axis a: is the density's formula unchanged by the reflection (exactly: the same sym key), and is
// the body unchanged on a grid of test points (with their mirror images; points within a hair of an edge skipped)?
// Densities using θ or φ are not tested (a reflection changes them); r and ρ are unchanged by every reflection.
export function symmetryFindings(region, F) {
  const d = region.dims, m = mapperOf(region), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity], K = d === 2 ? 24 : 10;
  for (let k = 0; k < (K + 1) ** d; k++) { const u = []; let t = k; for (let i = 0; i < d; i++) { u.push((t % (K + 1)) / K); t = Math.floor(t / (K + 1)); } const p = m(u).p; p.forEach((v, i) => { if (Number.isFinite(v)) { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); } }); }
  const inR = memberAny(region), N = d === 2 ? 97 : 23, axes = ['x', 'y', 'z'].slice(0, d), out = [];
  if (!S.freeOf(F.expr, 'theta') || !S.freeOf(F.expr, 'phi')) return out;
  for (let a = 0; a < d; a++) {
    const flip = { x: a === 0 ? S.neg(S.variable('x')) : S.variable('x'), y: a === 1 ? S.neg(S.variable('y')) : S.variable('y'), z: a === 2 ? S.neg(S.variable('z')) : S.variable('z') };
    if (S.key(S.subst(F.expr, flip)) !== S.key(F.expr)) continue;
    let tested = 0, bad = false;
    const idx = new Array(d).fill(0);
    for (let k = 0; k < N ** d && !bad; k++) {
      let t = k; for (let i = 0; i < d; i++) { idx[i] = t % N; t = Math.floor(t / N); }
      const p = idx.map((j, i) => { const L = Math.min(lo[i], -hi[i]), U = Math.max(hi[i], -lo[i]); return L + (U - L) * (j + 0.5 + 0.013 * (i + 1)) / N; });
      const q = p.slice(); q[a] = -q[a];
      const A = inR(p), B = inR(q); if (A === null || B === null) continue;
      tested++; if (A !== B) bad = true;
    }
    if (!bad && tested > 50) out.push({ axis: axes[a], tested });
  }
  return out;
}

// ---------------------------------------------------------------- C2: Fubini's counterexample, one order at a time
// The iterated integrals of f over [0, 1]², numerically, to illustrate the exact values on the page (π/4 and −π/4): for
// each slice the inner integral is proper (x > 0, or y > 0), computed adaptively; the outer integral, improper at 0, by
// two-point Gauss on 400 equal pieces. An illustration, not a computation of the (non-existent) double integral.
export function fubiniSlices(fText) {
  const fx = S.compileFloat(S.fromText(fText, ['x', 'y']));
  const inner = (o, t) => { const r = quad(o === 'yx' ? (y) => fx([t, y]) : (x) => fx([x, t]), 0, 1, { tol: 1e-11, maxEval: 60000 }); return r.kind === 'approx' || r.kind === 'exact' ? r.value : NaN; };
  const g1 = 0.5 - 0.5 / Math.sqrt(3), g2 = 0.5 + 0.5 / Math.sqrt(3), n = 400;
  const outer = (o) => { let s = 0; for (let k = 0; k < n; k++) { const a = k / n, h = 1 / n; s += (inner(o, a + h * g1) + inner(o, a + h * g2)) * h / 2; } return s; };
  return { yx: outer('yx'), xy: outer('xy') };
}

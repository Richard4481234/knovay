// Orthogonality for Linearia (Milestone 2D): projections, Gram–Schmidt, QR, least squares and the pseudoinverse.
//
// Two kinds of computation, never mixed:
//  • EXACT (entries are Q): projections by the Gram system on an independent basis, Gram–Schmidt with exact
//    unnormalized vectors w and exact squared lengths w·w, and a QR factorization written with square roots: every
//    entry of Q and R is a rational times √f for one square-free f per column (a "radical", {r, f}). No general
//    symbolic algebra: a sum of different square roots never has to be formed. Exact least squares and the exact
//    minimum-norm solution use the full-rank factorization A = C·F (pivot columns times the nonzero RREF rows).
//  • APPROXIMATE (doubles, shown with ≈): projections and least squares through the SVD or Householder QR, never
//    through the normal equations alone; three Gram–Schmidt variants side by side for the stability comparison.

import { Q } from './rational.js';
import * as L from './linalg.js';
import { sqrtQ } from './eig2.js';
import { EPS, svd, rankTol } from './numeric.js';

const E = L.EXACT;
export const dotQ = (u, v) => u.reduce((s, x, i) => s.add(x.mul(v[i])), Q.ZERO);
const scaleQ = (c, v) => v.map((x) => c.mul(x));
const subQ = (u, v) => u.map((x, i) => x.sub(v[i]));
const isZeroVecQ = (v) => v.every((x) => x.isZero());

// ------------------------------------------------------------------ radicals r·√f

// √k for a rational k ≥ 0 as {r, f}: √k = r·√f with f square-free (as far as squareSplit can tell: `complete`).
export function rootOf(k) {
  const s = sqrtQ(k);
  return s.rational ? { r: s.rational, f: 1n, complete: s.complete !== false } : { r: s.coef, f: s.f, complete: s.complete !== false };
}
// 1/√k = √f / (r·f)
export function invRootOf(k) { const t = rootOf(k); return { r: Q.ONE.div(t.r.mul(Q.of(t.f))), f: t.f, complete: t.complete }; }
export const radTimes = (c, t) => ({ r: c.mul(t.r), f: t.f, complete: t.complete });
export const radNum = (t) => t.r.toNumber() * Math.sqrt(Number(t.f));
// "√6/3", "−2√5", "3/4", "(3/2)√2" in text; and the same in words
export function radText(t) {
  if (t.r.isZero()) return '0';
  if (t.f === 1n) return t.r.toString();
  const neg = t.r.sign() < 0, n = t.r.abs().n, d = t.r.d;
  const body = `${n === 1n ? '' : n}√${t.f}`;
  return `${neg ? '−' : ''}${d === 1n ? body : `${body}/${d}`}`;
}
export function radSpeech(t) {
  if (t.r.isZero()) return '0';
  const neg = t.r.sign() < 0, n = t.r.abs().n, d = t.r.d;
  if (t.f === 1n) return `${neg ? 'minus ' : ''}${n}${d === 1n ? '' : ` over ${d}`}`;
  const body = `${n === 1n ? '' : `${n} times `}the square root of ${t.f}`;
  return `${neg ? 'minus ' : ''}${body}${d === 1n ? '' : `, over ${d}`}`;
}
export const radHTML = (t) => (t.f === 1n || t.r.isZero() ? radText(t) : `<span aria-hidden="true">${radText(t)}</span><span class="kv-visually-hidden">${radSpeech(t)}</span>`);

// ------------------------------------------------------------------ exact projections

// The orthogonal projection of x onto span(vectors), exactly. Dependent spanning vectors are allowed: an independent
// basis is chosen from them first (the pivot vectors), which gives the same span and the same projection.
export function projectExact(vectors, x) {
  const n = x.length;
  const nz = vectors.filter((v) => !isZeroVecQ(v));
  const bf = nz.length ? L.basisFrom(E, nz) : { basis: [], indices: [] };
  const B = bf.basis, k = B.length;
  if (!k) {
    const zero = x.map(() => Q.ZERO);
    return { basis: [], dim: 0, coeffs: [], p: zero, r: x.slice(), P: Array.from({ length: n }, () => Array(n).fill(Q.ZERO)), dependent: vectors.length > 0, given: vectors.length };
  }
  const G = B.map((u) => B.map((v) => dotQ(u, v)));
  const Gi = L.inverse(E, G);
  const c = Gi.map((row) => row.reduce((s, g, j) => s.add(g.mul(dotQ(B[j], x))), Q.ZERO));
  const p = x.map((_, i) => B.reduce((s, u, j) => s.add(c[j].mul(u[i])), Q.ZERO));
  const r = subQ(x, p);
  // P = B (BᵀB)⁻¹ Bᵀ
  const Bm = L.fromColumns(B), BGi = L.mmul(E, Bm, Gi), P = L.mmul(E, BGi, L.transpose(Bm));
  return { basis: B, basisIndices: bf.indices, dim: k, coeffs: c, p, r, P, G, Gi, dependent: k < vectors.length, given: vectors.length };
}
// Facts about a projection matrix: idempotent (P² = P) and symmetric (Pᵀ = P), exactly.
export function projectionChecks(P) {
  const P2 = L.mmul(E, P, P), Pt = L.transpose(P);
  return { idempotent: L.meq(E, P2, P), symmetric: L.meq(E, Pt, P), P2 };
}

// ------------------------------------------------------------------ exact Gram–Schmidt and QR

// Gram–Schmidt on the columns a_1…a_n (exact). Each step records the projections subtracted, the new w_j and w_j·w_j.
// A column that depends on the earlier ones gives w_j = 0: no new direction; it is skipped, never divided by.
export function gramSchmidtExact(cols) {
  const W = [], steps = [];
  for (let j = 0; j < cols.length; j++) {
    const a = cols[j];
    const terms = W.map(({ w, k, index }) => { const c = dotQ(a, w).div(k); return { i: index, c, proj: scaleQ(c, w) }; });
    let w = a.slice();
    for (const t of terms) w = subQ(w, t.proj);
    const k = dotQ(w, w), zero = k.isZero();
    steps.push({ j, a, terms, w, k, zero });
    if (!zero) W.push({ w, k, index: j });
  }
  return { steps, W, rank: W.length, n: cols.length, m: cols[0] ? cols[0].length : 0 };
}
// A = Q·R from the exact Gram–Schmidt: q_i = w_i/√k_i, R_ij = (a_j·w_i)/√k_i = c_ij·√k_i, R_ii = √k_i (radicals). With
// rank r < n, Q is m × r and R is r × n (upper trapezoidal: the factorization exists but is not the unique
// full-column-rank QR). Also the radical-free form A = W·R̃ with R̃_ij = c_ij (unit upper triangular when full rank).
export function qrExact(cols) {
  const g = gramSchmidtExact(cols);
  const roots = g.W.map(({ k }) => rootOf(k));
  const inv = g.W.map(({ k }) => invRootOf(k));
  const Qcols = g.W.map(({ w }, i) => w.map((x) => radTimes(x, inv[i])));
  const R = g.W.map(({ w, k, index }, i) => cols.map((a, j) => {
    if (j < index) return { r: Q.ZERO, f: 1n, complete: true };
    if (j === index) return roots[i];
    return radTimes(dotQ(a, w).div(k), roots[i]);
  }));
  const Rt = g.W.map(({ w, k, index }) => cols.map((a, j) => (j < index ? Q.ZERO : j === index ? Q.ONE : dotQ(a, w).div(k))));
  return { ...g, roots, Qcols, R, Rtilde: Rt, complete: roots.every((t) => t.complete) };
}

// ------------------------------------------------------------------ floating point: three QR methods

const fdot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0);
const fnorm = (u) => Math.hypot(...u);
const fro = (A) => Math.sqrt(A.flat().reduce((s, x) => s + x * x, 0));

// Classical Gram–Schmidt (projections of the ORIGINAL column), modified Gram–Schmidt (of the running vector) and
// Householder QR. cols: arrays of doubles. Columns whose remainder is below tol (relative to the largest column) are
// reported as dependent and skipped. Returns Q (columns), R (r × n), and the dependent column indices.
function gs(cols, modified) {
  const big = Math.max(0, ...cols.map(fnorm)), tol = Math.max(cols.length, cols[0].length) * EPS * big * 4;
  const Qc = [], R = [], dep = [];
  cols.forEach((a, j) => {
    let w = a.slice(); const rcol = [];
    for (let i = 0; i < Qc.length; i++) {
      const c = fdot(modified ? w : a, Qc[i]); rcol.push(c);
      for (let k = 0; k < w.length; k++) w[k] -= c * Qc[i][k];
    }
    const nw = fnorm(w);
    if (nw <= tol) { dep.push(j); R.forEach((row, i) => { row[j] = rcol[i]; }); return; }
    Qc.push(w.map((x) => x / nw));
    R.forEach((row, i) => { row[j] = rcol[i]; });
    R.push(cols.map((_, jj) => (jj < j ? 0 : jj === j ? nw : 0)));
  });
  for (const row of R) for (let j = 0; j < cols.length; j++) if (row[j] === undefined) row[j] = 0;
  return { Q: Qc, R, dependent: dep };
}
export const cgs = (cols) => gs(cols, false);
export const mgs = (cols) => gs(cols, true);
// Householder QR of the m × n matrix with these columns: thin Q (n columns, m ≥ n assumed; otherwise m columns) and R.
export function householder(cols) {
  const m = cols[0].length, n = cols.length, A = Array.from({ length: m }, (_, i) => cols.map((c) => c[i]));
  const Vs = [];
  for (let k = 0; k < Math.min(m - 1, n); k++) {
    const x = A.slice(k).map((r) => r[k]), nx = fnorm(x);
    if (nx === 0) { Vs.push(null); continue; }
    const v = x.slice(); v[0] += (x[0] >= 0 ? 1 : -1) * nx;
    const nv = fnorm(v); for (let i = 0; i < v.length; i++) v[i] /= nv;
    for (let j = k; j < n; j++) { let s = 0; for (let i = k; i < m; i++) s += v[i - k] * A[i][j]; for (let i = k; i < m; i++) A[i][j] -= 2 * v[i - k] * s; }
    Vs.push(v);
  }
  const p = Math.min(m, n);
  const Qm = Array.from({ length: m }, (_, i) => Array.from({ length: p }, (_, j) => (i === j ? 1 : 0)));
  for (let k = Vs.length - 1; k >= 0; k--) {
    const v = Vs[k]; if (!v) continue;
    for (let j = 0; j < p; j++) { let s = 0; for (let i = k; i < m; i++) s += v[i - k] * Qm[i][j]; for (let i = k; i < m; i++) Qm[i][j] -= 2 * v[i - k] * s; }
  }
  const R = Array.from({ length: p }, (_, i) => A[i].map((x, j) => (j < i ? 0 : x)));
  return { Q: Array.from({ length: p }, (_, j) => Qm.map((r) => r[j])), R, dependent: [] };
}
// How good a factorization is: ‖QᵀQ − I‖_max and ‖A − QR‖_F / ‖A‖_F (entries divided by the largest |a_ij| before
// squaring, so very small or very large matrices give an honest relative error, not an underflowed 0 or NaN).
export function qrErrors(cols, f) {
  const r = f.Q.length;
  let oe = 0;
  for (let a = 0; a < r; a++) for (let b = 0; b < r; b++) oe = Math.max(oe, Math.abs(fdot(f.Q[a], f.Q[b]) - (a === b ? 1 : 0)));
  const m = cols[0].length;
  let w = 0; for (const c of cols) for (const x of c) w = Math.max(w, Math.abs(x));
  if (!(w > 0)) w = 1;
  let num = 0, den = 0;
  cols.forEach((col, j) => { for (let i = 0; i < m; i++) { let s = 0; for (let t = 0; t < r; t++) s += f.Q[t][i] * (f.R[t][j] / w); num += (col[i] / w - s) ** 2; den += (col[i] / w) ** 2; } });
  return { orth: oe, recon: den > 0 ? Math.sqrt(num / den) : Math.sqrt(num) };
}

// ------------------------------------------------------------------ floating point: projections, least squares, pseudoinverse

// Orthogonal projection of x onto span(vectors) through the SVD of the basis matrix: p = U_r U_rᵀ x. Reports the
// numerical rank and the conditioning of the spanning vectors, so dependent or nearly dependent vectors are named.
export function projectApprox(vectors, x) {
  const n = x.length;
  if (!vectors.length) return { dim: 0, p: x.map(() => 0), r: x.slice(), rank: 0, given: 0, cond: 1, dependent: false, P: Array.from({ length: n }, () => Array(n).fill(0)) };
  const B = Array.from({ length: n }, (_, i) => vectors.map((v) => Number(v[i])));
  const d = svd(B), rnk = d.rank;
  const Ur = Array.from({ length: n }, (_, i) => d.U[i].slice(0, rnk));
  const ux = Array.from({ length: rnk }, (_, k) => Ur.reduce((s, row, i) => s + row[k] * Number(x[i]), 0));
  const p = Ur.map((row) => row.reduce((s, u, k) => s + u * ux[k], 0));
  const P = Ur.map((ri) => Ur.map((rj) => ri.reduce((s, u, k) => s + u * rj[k], 0)));
  // coefficients: the minimum-norm c with B·c = p
  const c = pinvApply(d, ux.concat(Array(Math.max(0, n - rnk)).fill(0)), { fromU: true });
  const cond = rnk === vectors.length && d.S[rnk - 1] > 0 ? d.S[0] / d.S[rnk - 1] : Infinity;
  return { dim: rnk, p, r: x.map((xi, i) => Number(xi) - p[i]), P, coeffs: c, rank: rnk, given: vectors.length, S: d.S, cond, dependent: rnk < vectors.length, nearlyDependent: rnk === vectors.length && cond > 1e8, tol: d.tol, converged: d.converged };
}
// x = V Σ⁺ (Uᵀ y), with σ below the rank tolerance treated as 0 (the minimum-norm least-squares solution).
function pinvApply(d, y, { fromU = false } = {}) {
  const n = d.V.length, m = d.U.length, r = d.rank;
  const uy = fromU ? y.slice(0, r) : Array.from({ length: r }, (_, k) => d.U.reduce((s, row, i) => s + row[k] * y[i], 0));
  return Array.from({ length: n }, (_, j) => { let s = 0; for (let k = 0; k < r; k++) s += d.V[j][k] * uy[k] / d.S[k]; return s; });
}
// Least squares min ‖A·x − b‖ in floating point: Householder QR when A has full numerical column rank (never the
// normal equations), the minimum-norm solution from the SVD otherwise. A: rows of doubles.
export function lstsqApprox(A, b) {
  const m = A.length, n = A[0].length;
  const d = svd(A);
  const full = d.rank === n && m >= n;
  let x;
  if (full) {
    const cols = A[0].map((_, j) => A.map((r) => Number(r[j])));
    const f = householder(cols);
    const qtb = f.Q.map((q) => fdot(q, b.map(Number)));
    x = Array(n).fill(0);
    for (let i = n - 1; i >= 0; i--) { let s = qtb[i]; for (let j = i + 1; j < n; j++) s -= f.R[i][j] * x[j]; x[i] = s / f.R[i][i]; }
  } else x = pinvApply(d, b.map(Number));
  const fit = A.map((r) => r.reduce((s, a, j) => s + Number(a) * x[j], 0));
  const res = b.map((bi, i) => Number(bi) - fit[i]);
  return { x, fit, res, rss: res.reduce((s, e) => s + e * e, 0), rank: d.rank, full, cond: d.cond, S: d.S, method: full ? 'Householder QR' : 'SVD (minimum norm)', unique: full, converged: d.converged };
}
// The pseudoinverse A⁺ = V Σ⁺ Uᵀ (doubles).
export function pinvApprox(A) {
  const d = svd(A), m = A.length, n = A[0].length;
  return Array.from({ length: n }, (_, j) => Array.from({ length: m }, (_, i) => { let s = 0; for (let k = 0; k < d.rank; k++) s += d.V[j][k] * d.U[i][k] / d.S[k]; return s; }));
}

// ------------------------------------------------------------------ exact least squares and the exact pseudoinverse

// For rational A and b. Full column rank: the unique x̂ from AᵀA·x̂ = Aᵀb (AᵀA is invertible exactly then; it is
// never inverted when singular). Rank-deficient: every solution of the normal equations minimizes the error; the
// minimum-norm one is A⁺b, with A⁺ = Fᵀ(FFᵀ)⁻¹(CᵀC)⁻¹Cᵀ from the full-rank factorization A = C·F.
// Everything structural is read from the n × n matrix G = AᵀA, not from A itself, so A may have many rows (data
// fits with up to 12 points): in exact arithmetic A·x = 0 exactly when G·x = 0, so G has the same rank, the same
// pivot columns and the same null space as A. F is then the r × n matrix of coefficients (CᵀC)⁻¹CᵀA.
export function lstsqExact(A, b) {
  const m = A.length, n = A[0].length;
  const At = L.transpose(A);
  const G = L.mmul(E, At, A), Atb = L.mvec(E, At, b);
  const { pivots, rank } = L.rowReduce(E, G, { mode: 'rref' });
  let x, unique = rank === n, general = null;
  if (unique) x = L.mvec(E, L.inverse(E, G), Atb);
  else if (rank === 0) { x = Array(n).fill(Q.ZERO); general = L.nullspace(E, G).basis; }   // A = 0: every x fits equally badly
  else {
    const C = A.map((row) => pivots.map((p) => row[p])), Ct = L.transpose(C);
    const CtCi = L.inverse(E, L.mmul(E, Ct, C)), Fm = L.mmul(E, CtCi, L.mmul(E, Ct, A)), Ft = L.transpose(Fm);
    const Ap = L.mmul(E, L.mmul(E, Ft, L.inverse(E, L.mmul(E, Fm, Ft))), L.mmul(E, CtCi, Ct));
    x = L.mvec(E, Ap, b);
    general = L.nullspace(E, G).basis;   // x̂ + any combination of these is also a least-squares solution
  }
  const fit = L.mvec(E, A, x), res = subQ(b, fit);
  return { x, fit, res, rss: dotQ(res, res), rank, unique, G, Atb, general, normalResidual: L.mvec(E, At, res) };
}

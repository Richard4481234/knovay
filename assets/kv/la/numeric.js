// Floating-point facts about a matrix, for Linearia's approximate mode and for the conditioning readouts.
//
// Exact arithmetic (rational.js, linalg.js) answers "is this matrix singular?" with a proof. Floating point cannot:
// a computed zero may be a rounding artefact, and a tiny nonzero may be one too. So in approximate mode the lab
// reports an *estimated numerical rank*, the singular values it is based on, and the condition number, and never
// calls a matrix mathematically singular because a number fell below a tolerance.
//
// Everything here is scale-aware: multiplying a matrix by any nonzero number changes no rank, no condition number and
// no classification (tested).

export const EPS = 2 ** -52;   // spacing of doubles near 1 (unit roundoff is EPS / 2)

const finite = (x) => Number.isFinite(x);

// ------------------------------------------------------------------ 2 × 2: closed form

// Singular values and directions of [[a, b], [c, d]].
// σ_max = Q + R with Q = |((a + d)/2, (c − b)/2)|, R = |((a − d)/2, (c + b)/2)| (no cancellation: both terms ≥ 0).
// σ_min = |det| / σ_max, which is accurate whenever det is: pass `det` computed exactly (as a number) when the entries
// are rational, and σ_min is then correct to full relative precision even for a nearly singular matrix.
// v1, v2: unit input directions that are stretched most and least (right singular vectors);
// u1, u2: where they point after A (left singular vectors).
export function svd2(a, b, c, d, { det } = {}) {
  const D = det === undefined ? a * d - b * c : det;
  const Qh = Math.hypot((a + d) / 2, (c - b) / 2), Rh = Math.hypot((a - d) / 2, (c + b) / 2);
  const s1 = Qh + Rh;
  const s2 = s1 > 0 ? Math.min(s1, Math.abs(D) / s1) : 0;
  // Right singular vectors: eigenvectors of AᵀA = [[a²+c², ab+cd], [ab+cd, b²+d²]].
  const p = a * a + c * c, r = b * b + d * d, m = a * b + c * d;
  const psi = 0.5 * Math.atan2(2 * m, p - r);
  const v1 = [Math.cos(psi), Math.sin(psi)], v2 = [-Math.sin(psi), Math.cos(psi)];
  const img = (v) => [a * v[0] + b * v[1], c * v[0] + d * v[1]];
  const unit = (w, s, fallback) => (s > 0 ? [w[0] / s, w[1] / s] : fallback);
  const u1 = unit(img(v1), s1, [1, 0]);
  const u2 = s2 > 0 ? unit(img(v2), s2, [-u1[1], u1[0]]) : [-u1[1], u1[0]];
  return { s: [s1, s2], v1, v2, u1, u2, det: D };
}

// ------------------------------------------------------------------ m × n: one-sided Jacobi

// Singular values of a small real matrix (the lab's matrices are at most 8 × 9), largest first. One-sided Jacobi
// (Hestenes): rotate pairs of columns until all are orthogonal; the column lengths are then the singular values.
// It is accurate in the relative sense for each singular value on well-scaled problems and needs no library.
export function singularValues(M) {
  let A = M.map((r) => r.map(Number));
  if (!A.length || !A[0].length) return [];
  if (A[0].length > A.length) A = A[0].map((_, j) => A.map((r) => r[j]));   // work on the taller orientation
  const m = A.length, n = A[0].length;
  const col = (j) => A.map((r) => r[j]);
  // Scale to avoid overflow and underflow in the sums of squares; undo at the end.
  let big = 0; for (const r of A) for (const x of r) if (finite(x)) big = Math.max(big, Math.abs(x));
  if (!(big > 0)) return Array(n).fill(0);
  const sc = 2 ** Math.round(Math.log2(big));
  A = A.map((r) => r.map((x) => x / sc));
  for (let sweep = 0; sweep < 60; sweep++) {
    let rotated = false;
    for (let i = 0; i < n - 1; i++) for (let j = i + 1; j < n; j++) {
      let alpha = 0, beta = 0, gamma = 0;
      for (let k = 0; k < m; k++) { const x = A[k][i], y = A[k][j]; alpha += x * x; beta += y * y; gamma += x * y; }
      if (gamma === 0 || Math.abs(gamma) <= EPS * Math.sqrt(alpha * beta)) continue;
      rotated = true;
      const zeta = (beta - alpha) / (2 * gamma);
      const t = Math.sign(zeta || 1) / (Math.abs(zeta) + Math.sqrt(1 + zeta * zeta));
      const cs = 1 / Math.sqrt(1 + t * t), sn = cs * t;
      for (let k = 0; k < m; k++) { const x = A[k][i], y = A[k][j]; A[k][i] = cs * x - sn * y; A[k][j] = sn * x + cs * y; }
    }
    if (!rotated) break;
  }
  const s = Array.from({ length: n }, (_, j) => Math.hypot(...col(j)) * sc);
  return s.sort((x, y) => y - x);
}

// ------------------------------------------------------------------ rank and conditioning

// The standard numerical-rank tolerance: max(m, n) · EPS · σ_max (as in MATLAB's rank and NumPy's matrix_rank).
// A singular value below it is indistinguishable from 0 at double precision, relative to the size of the matrix.
export const rankTol = (m, n, smax) => Math.max(m, n) * EPS * smax;

// Everything the pages say about a floating-point matrix. `s` may be passed when already known (e.g. from svd2).
export function numericFacts(M, { s } = {}) {
  const m = M.length, n = M[0].length;
  const sv = s || singularValues(M);
  const smax = sv[0] || 0, smin = sv.length === Math.min(m, n) ? sv[sv.length - 1] : 0;
  const tol = rankTol(m, n, smax);
  const rank = smax === 0 ? 0 : sv.filter((x) => x > tol).length;
  const square = m === n;
  const cond = !square ? null : smin === 0 ? Infinity : smax / smin;
  return { s: sv, smax, smin, tol, rank, cond, conditioning: square ? conditioning(cond, smax, Math.max(m, n)) : null };
}

// How sensitive solving A·x = b (or computing A⁻¹) is to small errors in the data, from κ = σ_max / σ_min.
// The relative error in x can be up to about κ times the relative error in A or b, so roughly log10 κ significant
// digits can be lost. The levels are teaching thresholds, stated on the pages: well conditioned (κ < 10), moderately
// sensitive (10 ≤ κ < 1000), ill-conditioned (1000 ≤ κ < 10^8), severely ill-conditioned (κ ≥ 10^8: half of double
// precision's 16 digits gone), and numerically singular (σ_min at or below the rank tolerance: no digit can be trusted).
export const COND_LEVELS = { moderate: 10, ill: 1000, severe: 1e8 };
export function conditioning(cond, smax = 1, n = 2) {
  if (smax === 0) return { level: 'zero', digitsLost: null };
  if (!finite(cond) || cond >= 1 / (n * EPS)) return { level: 'singular', digitsLost: 16 };
  const digitsLost = Math.max(0, Math.log10(cond));
  return { level: cond < COND_LEVELS.moderate ? 'well' : cond < COND_LEVELS.ill ? 'moderate' : cond < COND_LEVELS.severe ? 'ill' : 'severe', digitsLost };
}

// ------------------------------------------------------------------ display

// A float for reading: plain decimals in a middle range, scientific notation (with × 10^) outside it.
export function sci(x, digits = 3) {
  if (x === 0) return '0';
  if (!finite(x)) return x > 0 ? '∞' : '−∞';
  const ax = Math.abs(x);
  const minus = x < 0 ? '−' : '';
  if (ax >= 1e-3 && ax < 1e6) {
    const s = ax.toPrecision(digits);
    return minus + (s.includes('e') ? Number(s).toString() : s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, ''));
  }
  const [mant, ex] = ax.toExponential(digits - 1).split('e');
  const e = Number(ex);
  const sup = String(e).replace('-', '⁻').replace(/\d/g, (k) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[k]);
  return `${minus}${mant.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '')} × 10${sup}`;
}

// ------------------------------------------------------------------ the SVD with singular vectors (Milestone 2D)

// A = U·Σ·Vᵀ for a real m × n matrix of doubles, by one-sided Jacobi (Hestenes): plane rotations make the columns of
// A·V mutually orthogonal; their lengths are the singular values. This never forms AᵀA, so small singular values keep
// their relative accuracy. U is completed to a full orthogonal m × m matrix and V is n × n (the full SVD); the first
// r columns give the reduced SVD. Signs are fixed by a convention (the largest entry of each v is positive), which
// the pages state, because singular vectors are never unique in sign, nor in direction for repeated σ.
// Reliability (Milestone 2D release review): at most MAX_SWEEPS sweeps; `converged` is false when the last sweep still
// had to rotate, and the pages then say the result is unconfirmed. Each pair of columns is compared after dividing
// each by its own largest entry, so squares of very small or very different entries do not underflow to 0 (which
// made rotations vanish and the loop spin to its limit, and could leave a tiny σ wrong by orders of magnitude).
// `finite` is false when an entry is not a finite number or a singular value exceeds the largest double (about
// 1.8 × 10³⁰⁸); then no decomposition is claimed.
export const MAX_SWEEPS = 80;
// svdSteps: the same computation as a generator that yields after every sweep, so a page without Web Workers can run
// it in slices (a few milliseconds each) and stay responsive. svd() runs it to the end in one go.
export function svd(M, { onSweep, maxSweeps = MAX_SWEEPS } = {}) {   // onSweep(k): called after each sweep (progress)
  const g = svdSteps(M, { maxSweeps });
  for (;;) { const r = g.next(); if (r.done) return r.value; if (onSweep) onSweep(r.value); }
}
export function* svdSteps(M, { maxSweeps = MAX_SWEEPS } = {}) {
  const A0 = M.map((r) => r.map(Number)), m0 = A0.length, n0 = A0[0].length;
  const wide = n0 > m0;
  const A = wide ? A0[0].map((_, j) => A0.map((r) => r[j])) : A0.map((r) => r.slice());
  const m = A.length, n = A[0].length;
  const inputFinite = A.every((r) => r.every((x) => Number.isFinite(x)));
  let big = 0; if (inputFinite) for (const r of A) for (const x of r) big = Math.max(big, Math.abs(x));
  const V = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0)));
  // a power of two near the largest entry, kept inside the range of doubles (2^1024 would overflow to ∞)
  const sc = big > 0 ? 2 ** Math.max(-1074, Math.min(1023, Math.floor(Math.log2(big)))) : 1;
  for (const r of A) for (let j = 0; j < n; j++) r[j] /= sc;
  let sweeps = 0, converged = inputFinite && big === 0;
  for (; sweeps < maxSweeps && big > 0 && inputFinite; sweeps++) {
    let rotated = false;
    for (let i = 0; i < n - 1; i++) for (let j = i + 1; j < n; j++) {
      let si = 0, sj = 0;
      for (let k = 0; k < m; k++) { si = Math.max(si, Math.abs(A[k][i])); sj = Math.max(sj, Math.abs(A[k][j])); }
      if (si === 0 || sj === 0) continue;
      let a = 0, b = 0, g = 0;   // α/si², β/sj², γ/(si·sj): each column at unit scale
      for (let k = 0; k < m; k++) { const x = A[k][i] / si, y = A[k][j] / sj; a += x * x; b += y * y; g += x * y; }
      if (g === 0 || Math.abs(g) <= EPS * Math.sqrt(a * b)) continue;
      const r = sj / si, zeta = (r * b - a / r) / (2 * g);   // (β − α)/(2γ) without forming α, β, γ themselves
      const t = Number.isFinite(zeta) ? Math.sign(zeta || 1) / (Math.abs(zeta) + Math.hypot(1, zeta)) : 0;
      if (t === 0) continue;   // the rotation is the identity in floating point: nothing left to improve for this pair
      const cs = 1 / Math.sqrt(1 + t * t), sn = cs * t;
      let changed = false;
      for (let k = 0; k < m; k++) {
        const x = A[k][i], y = A[k][j], x2 = cs * x - sn * y, y2 = sn * x + cs * y;
        if (x2 !== x || y2 !== y) changed = true;
        A[k][i] = x2; A[k][j] = y2;
      }
      for (let k = 0; k < n; k++) { const x = V[k][i], y = V[k][j]; V[k][i] = cs * x - sn * y; V[k][j] = sn * x + cs * y; }
      if (changed) rotated = true;
    }
    if (!rotated) { converged = true; sweeps++; break; }
    yield sweeps + 1;
  }
  const norms = Array.from({ length: n }, (_, j) => Math.hypot(...A.map((r) => r[j])));
  const order = norms.map((s, j) => [s, j]).sort((x, y) => y[0] - x[0]).map(([, j]) => j);
  const S = order.map((j) => norms[j] * sc);
  const Vs = V.map((r) => order.map((j) => r[j]));
  // U: normalized columns of A·V for σ above a tiny floor, re-orthogonalized; then completed to an orthonormal basis
  const U = [], dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
  const smaxs = norms[order[0]] || 0;
  const orth = (w) => { for (let pass = 0; pass < 2; pass++) for (const u of U) { const c = dot(w, u); for (let k = 0; k < m; k++) w[k] -= c * u[k]; } return w; };
  for (const j of order) {
    if (U.length >= m) break;
    const s = norms[j];
    if (!(s > smaxs * EPS * 16) || s === 0) continue;
    const w = orth(A.map((r) => r[j] / s)), nw = Math.hypot(...w);
    if (nw > 0.5) U.push(w.map((x) => x / nw));
  }
  const thin = U.length;
  for (let e = 0; e < m && U.length < m; e++) {   // complete with standard basis vectors
    const w = orth(Array.from({ length: m }, (_, k) => (k === e ? 1 : 0))), nw = Math.hypot(...w);
    if (nw > 1e-8) U.push(w.map((x) => x / nw));
  }
  // columns of U as rows here; turn into a matrix whose columns are the u's
  let Um = Array.from({ length: m }, (_, i) => U.map((u) => u[i]));
  let Vm = Vs;
  // sign convention: the entry of largest size in each right singular vector is positive (u flips with it)
  for (let k = 0; k < Math.min(n, m); k++) {
    const col = Vm.map((r) => r[k]); let at = 0; col.forEach((x, i) => { if (Math.abs(x) > Math.abs(col[at])) at = i; });
    if (col[at] < 0) { for (const r of Vm) r[k] = -r[k]; if (k < thin) for (const r of Um) r[k] = -r[k]; }
  }
  const smax = S[0] || 0, tol = rankTol(m0, n0, smax), rank = S.filter((s) => s > tol).length;
  const out = wide ? { U: Vm, S, V: Um } : { U: Um, S, V: Vm };
  const finiteOut = inputFinite && S.every((s) => Number.isFinite(s));
  // cond: σ₁/σ_min(m,n) when A has full rank min(m, n) (square: the condition number for inversion; tall: for least
  // squares; wide: for minimum-norm solutions), ∞ otherwise. condEff: σ₁/σ_r on the r nonzero singular values. See
  // conditionFacts() for which one a page may call what.
  return { ...out, m: m0, n: n0, rank, tol, cond: rank === Math.min(m0, n0) && smax > 0 ? smax / S[Math.min(m0, n0) - 1] : Infinity, condEff: rank > 0 ? smax / S[rank - 1] : null,
    sweeps, converged, maxSweeps, finite: finiteOut, transposed: wide };
}
// Which "condition number" a page may state, from the singular values and the (exact or numerical) rank. They are
// different quantities and are never used interchangeably (Milestone 2D release review):
//   invertible  square, rank n: κ₂ = σ₁/σₙ, the condition number for solving A·x = b and for inverting A;
//   singular    square, rank r < n: κ₂ = ∞ for inversion (there is no inverse); σ₁/σᵣ on the nonzero singular values
//               is the *effective* conditioning of A between its row space and column space (the pseudoinverse,
//               minimum-norm solutions), e.g. diag(2, 0): κ₂ = ∞ but σ₁/σᵣ = 1;
//   tall-full   m > n, rank n: σ₁/σₙ is the condition number of least-squares problems with A (A has no inverse);
//   wide-full   m < n, rank m: σ₁/σₘ conditions the minimum-norm solutions of A·x = b;
//   deficient   rectangular, rank r < min(m, n): no unique least-squares solution (∞), effective σ₁/σᵣ as above;
//   zero        every σ is 0: no conditioning to speak of.
// The numerical rank threshold (rankTol) is a separate thing: it decides which σ count as 0 at double precision.
export function conditionFacts({ S, rank, m, n }) {
  const k = Math.min(m, n), s1 = S[0] || 0;
  if (!rank || !(s1 > 0)) return { kind: 'zero', kappa: Infinity, effective: null };
  const effective = s1 / S[rank - 1];
  if (m === n) return rank === n ? { kind: 'invertible', kappa: effective, effective } : { kind: 'singular', kappa: Infinity, effective };
  if (rank === k) return { kind: m > n ? 'tall-full' : 'wide-full', kappa: effective, effective };
  return { kind: 'deficient', kappa: Infinity, effective };
}
// Checks for an SVD: ‖A − UΣVᵀ‖_F / ‖A‖_F, ‖UᵀU − I‖_max, ‖VᵀV − I‖_max. Everything is divided by the largest entry of A
// before squaring, so a matrix of size 10⁻²⁰⁰ or 10²⁰⁰ does not underflow to a misleading 0 or overflow to NaN; for
// the zero matrix the reconstruction error is the size of UΣVᵀ itself (0 when every σ is 0).
export function svdChecks(M, d) {
  const A = M.map((r) => r.map(Number)), m = A.length, n = A[0].length, k = Math.min(m, n);
  let sc = 0; for (const r of A) for (const x of r) sc = Math.max(sc, Math.abs(x));
  const w = sc > 0 ? sc : 1;
  let num = 0, den = 0;
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { let s = 0; for (let t = 0; t < k; t++) s += d.U[i][t] * (d.S[t] / w) * d.V[j][t]; num += (A[i][j] / w - s) ** 2; den += (A[i][j] / w) ** 2; }
  const oerr = (X) => { const c = X[0].length; let e = 0; for (let a = 0; a < c; a++) for (let b = 0; b < c; b++) { let s = 0; for (let i = 0; i < X.length; i++) s += X[i][a] * X[i][b]; e = Math.max(e, Math.abs(s - (a === b ? 1 : 0))); } return e; };
  return { recon: den > 0 ? Math.sqrt(num / den) : Math.sqrt(num), orthU: oerr(d.U), orthV: oerr(d.V) };
}
// A basis of the numerical null space (the right singular vectors whose σ is at or below the rank tolerance), and
// the numerical rank: one source of truth for rank, nullity and the kernel shown for approximate matrices.
export function nullspaceApprox(M) {
  const d = svd(M), n = d.V.length;
  return { basis: Array.from({ length: n - d.rank }, (_, k) => d.V.map((row) => row[d.rank + k])), rank: d.rank, tol: d.tol };
}
// The four subspaces of a floating-point matrix from its SVD (orthonormal bases, all from the same numerical rank):
// row space V_r, null space V_{r+1..n}, column space U_r, left null space U_{r+1..m}.
export function subspacesApprox(M) {
  const d = svd(M), m = d.U.length, n = d.V.length, r = d.rank;
  const colsOf = (X, from, to) => Array.from({ length: to - from }, (_, k) => X.map((row) => row[from + k]));
  return { m, n, rank: r, nullity: n - r, leftNullity: m - r, row: colsOf(d.V, 0, r), null: colsOf(d.V, r, n), col: colsOf(d.U, 0, r), leftNull: colsOf(d.U, r, m), S: d.S, tol: d.tol, cond: d.cond };
}

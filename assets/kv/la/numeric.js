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

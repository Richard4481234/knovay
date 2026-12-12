// The linear algebra engine behind the Knovay linear algebra lab.
//
// Every routine is written once against a "field": the operations on its numbers. EXACT works on rationals (Q) and
// gives exact answers; approx(tol) works on ordinary floating-point numbers and treats anything within tol of zero as
// zero. Results carry `exact: true|false`, and the pages print approximate values with "≈", so a learner can always
// tell a proved-by-arithmetic answer from a rounded one.
//
// Matrices are arrays of rows; vectors are arrays. Nothing here touches the page.

import { Q, LimitError } from './rational.js';
import { singularValues, numericFacts, rankTol, svd2 } from './numeric.js';
export { Q, LimitError };

export const SIZE = { rows: 8, cols: 9 };   // the largest matrix any routine accepts (an 8×8 system with its right-hand side)

export const EXACT = Object.freeze({
  exact: true, name: 'exact',
  zero: Q.ZERO, one: Q.ONE,
  of: (x) => (x instanceof Q ? x : Q.of(x)),
  add: (a, b) => a.add(b), sub: (a, b) => a.sub(b), mul: (a, b) => a.mul(b), div: (a, b) => a.div(b), neg: (a) => a.neg(),
  isZero: (a) => a.isZero(), eq: (a, b) => a.eq(b), abs: (a) => a.abs(), cmp: (a, b) => a.cmp(b),
  num: (a) => a.toNumber(),
  // Which row to use as a pivot: the first with a nonzero entry, as by hand.
  pick: (vals) => vals.findIndex((v) => !v.isZero()),
});

export function approx(tol = 1e-10) {
  return Object.freeze({
    exact: false, name: 'approximate', tol,
    zero: 0, one: 1,
    of: (x) => (x instanceof Q ? x.toNumber() : Number(x)),
    add: (a, b) => a + b, sub: (a, b) => a - b, mul: (a, b) => a * b, div: (a, b) => a / b, neg: (a) => -a,
    isZero: (a) => Math.abs(a) <= tol, eq: (a, b) => Math.abs(a - b) <= tol, abs: Math.abs, cmp: (a, b) => (Math.abs(a - b) <= tol ? 0 : a < b ? -1 : 1),
    num: (a) => a,
    // Partial pivoting: the largest entry, which keeps rounding errors small.
    pick: (vals) => { let best = -1, m = tol; vals.forEach((v, i) => { if (Math.abs(v) > m) { m = Math.abs(v); best = i; } }); return best; },
  });
}
// A field for floats whose zero tolerance follows the matrix's own scale: the standard numerical-rank tolerance
// max(m, n) · EPS · σ_max (numeric.js), so multiplying the matrix by 10^12 or 10^−12 changes nothing, and a matrix
// such as [[10^12, 0], [0, 1]] keeps both pivots. (Before Milestone 2C the tolerance was 10^−10 · max(1, largest
// entry), which called [[10^12, 0], [0, 1]] rank 1 and [[10^−12, 0], [0, 10^−12]] the zero matrix.)
// The field also carries `numeric`: singular values, estimated numerical rank, condition number. Pages use that
// rank, and say "estimated numerical rank", because a pivot below a tolerance is not a proof of singularity.
export function approxFor(M) {
  const A = M.map((r) => r.map(Number));
  const nf = numericFacts(A, { s: singularValues(A) });
  const tol = nf.smax > 0 ? rankTol(A.length, A[0].length, nf.smax) : 0;
  return Object.freeze({ ...approx(tol), numeric: nf });
}

// ------------------------------------------------------------------ construction and checks

export function check(M, { maxRows = SIZE.rows, maxCols = SIZE.cols } = {}) {
  if (!Array.isArray(M) || !M.length || !Array.isArray(M[0]) || !M[0].length) throw new RangeError('A matrix needs at least one row and one column');
  const c = M[0].length;
  if (M.some((r) => !Array.isArray(r) || r.length !== c)) throw new RangeError('Every row must have the same number of entries');
  if (M.length > maxRows || c > maxCols) throw new LimitError(`Matrices are limited to ${maxRows} rows and ${maxCols} columns`);
  return M;
}
export const shape = (M) => [M.length, M[0].length];
export const toField = (F, M) => check(M).map((r) => r.map((v) => F.of(v)));
export const copy = (M) => M.map((r) => r.slice());
export const identity = (F, n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? F.one : F.zero)));
export const zeros = (F, r, c) => Array.from({ length: r }, () => Array.from({ length: c }, () => F.zero));
export const transpose = (M) => M[0].map((_, j) => M.map((r) => r[j]));
export const col = (M, j) => M.map((r) => r[j]);
export const fromColumns = (cols) => cols[0].map((_, i) => cols.map((c) => c[i]));

// ------------------------------------------------------------------ vectors

export const vadd = (F, u, v) => { if (u.length !== v.length) throw new RangeError('Vectors of different sizes'); return u.map((x, i) => F.add(x, v[i])); };
export const vsub = (F, u, v) => { if (u.length !== v.length) throw new RangeError('Vectors of different sizes'); return u.map((x, i) => F.sub(x, v[i])); };
export const vscale = (F, c, v) => v.map((x) => F.mul(c, x));
export const dot = (F, u, v) => { if (u.length !== v.length) throw new RangeError('Vectors of different sizes'); return u.reduce((s, x, i) => F.add(s, F.mul(x, v[i])), F.zero); };
export const isZeroVector = (F, v) => v.every((x) => F.isZero(x));
// c1·v1 + c2·v2 + … (vectors as a list, coefficients as a list)
export function combination(F, coeffs, vectors) {
  if (coeffs.length !== vectors.length || !vectors.length) throw new RangeError('One coefficient for each vector');
  return vectors.reduce((s, v, i) => vadd(F, s, vscale(F, coeffs[i], v)), vectors[0].map(() => F.zero));
}
// 3D cross product (used to describe the plane spanned by two vectors in space)
export const cross = (F, u, v) => [F.sub(F.mul(u[1], v[2]), F.mul(u[2], v[1])), F.sub(F.mul(u[2], v[0]), F.mul(u[0], v[2])), F.sub(F.mul(u[0], v[1]), F.mul(u[1], v[0]))];

// ------------------------------------------------------------------ matrices

export function madd(F, A, B) {
  if (A.length !== B.length || A[0].length !== B[0].length) throw new RangeError('Matrices of different shapes');
  return A.map((r, i) => r.map((x, j) => F.add(x, B[i][j])));
}
export const mscale = (F, c, A) => A.map((r) => r.map((x) => F.mul(c, x)));
export function mmul(F, A, B) {
  if (A[0].length !== B.length) throw new RangeError(`Cannot multiply a ${A.length}×${A[0].length} matrix by a ${B.length}×${B[0].length} matrix`);
  return A.map((r) => B[0].map((_, j) => r.reduce((s, x, k) => F.add(s, F.mul(x, B[k][j])), F.zero)));
}
export function mvec(F, A, v) {
  if (A[0].length !== v.length) throw new RangeError('The vector must have one entry for each column');
  return A.map((r) => dot(F, r, v));
}
export const meq = (F, A, B) => A.length === B.length && A[0].length === B[0].length && A.every((r, i) => r.every((x, j) => F.eq(x, B[i][j])));

// ------------------------------------------------------------------ elementary row operations

// { op: 'swap', i, j }      R_i ↔ R_j
// { op: 'scale', i, c }     R_i → c·R_i, c ≠ 0
// { op: 'add', i, j, c }    R_i → R_i + c·R_j, i ≠ j
// A multiplier is a pure number, not an entry of the matrix: with floats only an exact 0 is "zero" here. (Milestone 2C
// fix: the entry tolerance, which grows with the matrix, was applied to multipliers too, so eliminating in a matrix
// with entries near 10¹² threw "Adding 0 times a row changes nothing" for a multiplier of 3.)
const zeroFactor = (F, c) => (F.exact ? F.isZero(c) : c === 0);
export function validOp(F, M, op) {
  const n = M.length, ok = (k) => Number.isInteger(k) && k >= 0 && k < n;
  if (!op || typeof op !== 'object') return 'Not a row operation';
  if (op.op === 'swap') return ok(op.i) && ok(op.j) ? (op.i === op.j ? 'Swapping a row with itself changes nothing' : null) : 'No such row';
  if (op.op === 'scale') return !ok(op.i) ? 'No such row' : zeroFactor(F, op.c) ? 'Multiplying a row by 0 is not allowed: it would erase the row and could not be undone' : null;
  if (op.op === 'add') return !ok(op.i) || !ok(op.j) ? 'No such row' : op.i === op.j ? 'Add a multiple of a different row (adding a row to itself is scaling)' : zeroFactor(F, op.c) ? 'Adding 0 times a row changes nothing' : null;
  return 'Unknown row operation';
}
export function applyOp(F, M, op) {
  const bad = validOp(F, M, op);
  if (bad) throw new RangeError(bad);
  const R = copy(M);
  if (op.op === 'swap') [R[op.i], R[op.j]] = [R[op.j], R[op.i]];
  else if (op.op === 'scale') R[op.i] = R[op.i].map((x) => F.mul(op.c, x));
  else R[op.i] = R[op.i].map((x, k) => F.add(x, F.mul(op.c, M[op.j][k])));
  return R;
}
// The operation that undoes op.
export function inverseOp(F, op) {
  if (op.op === 'swap') return { ...op };
  if (op.op === 'scale') return { op: 'scale', i: op.i, c: F.div(F.one, op.c) };
  return { op: 'add', i: op.i, j: op.j, c: F.neg(op.c) };
}
// The n×n elementary matrix E with E·M = applyOp(M, op).
export const elementary = (F, n, op) => applyOp(F, identity(F, n), op);

// ------------------------------------------------------------------ echelon forms

// Leading entry (first nonzero) of a row, among the first `upto` columns: its column index, or -1.
export function lead(F, row, upto = row.length) { for (let j = 0; j < upto; j++) if (!F.isZero(row[j])) return j; return -1; }

// Row reduction with a record of every step. `cols` limits pivots to the first `cols` columns (callers that want
// only the coefficient part of an augmented matrix; the textbook RREF of [A | b] uses every column). `colName`
// names a column in the step reasons (default "column j"). mode 'ref' stops at row echelon form (zeros below pivots only);
// 'rref' continues to reduced row echelon form (pivots 1, zeros above and below).
export function rowReduce(F, M, opts = {}) {
  if (F.exact) return rowReduceCore(F, M, opts);
  return rowReduceFloat(F, M, opts);
}
// With floats, an RREF mixes two scales: pivot rows are divided by their pivots (pure numbers), the other rows keep the
// matrix's own units, while the zero tolerance is in the matrix's units. For a matrix with entries near 10¹⁵ the
// tolerance is about 1, and a normalized row's entries of size 1 were then taken for zeros (Milestone 2C fix). So the
// matrix is first scaled by a power of two to largest entry about 1 (exact, and the tolerance scales with it), reduced,
// and the rows that are still in the matrix's units are scaled back. The recorded steps act on that scaled copy
// (`scaledBy`); no page shows the steps of an approximate reduction.
function rowReduceFloat(F, M, opts) {
  check(M, { maxCols: opts.maxCols || SIZE.cols });
  const big = Math.max(...M.flat().map((x) => Math.abs(Number(x))));
  if (!(big > 0) || !Number.isFinite(big)) return rowReduceCore(F, M, opts);
  const s = 2 ** -Math.ceil(Math.log2(big));
  const out = rowReduceCore(approx((F.tol || 0) * s), M.map((r) => r.map((x) => Number(x) * s)), opts);
  const normalized = (i) => (opts.mode || 'rref') === 'rref' && i < out.rank;
  out.R = out.R.map((row, i) => (normalized(i) ? row : row.map((x) => x / s)));
  out.scaledBy = s;
  return out;
}
function rowReduceCore(F, M, { mode = 'rref', cols, maxCols = SIZE.cols, colName = (j) => `column ${j + 1}` } = {}) {
  check(M, { maxCols });
  const n = M.length, m = M[0].length, pc = cols == null ? m : cols;
  let R = copy(M);
  const steps = [], pivots = [];
  let r = 0;
  const run = (op, why) => { R = applyOp(F, R, op); steps.push({ ...op, why, after: copy(R) }); };
  for (let j = 0; j < pc && r < n; j++) {
    const k = F.pick(R.slice(r).map((row) => row[j]));
    if (k < 0) continue;                                   // no pivot in this column: a free column
    const p = r + k;
    if (p !== r) run({ op: 'swap', i: r, j: p }, `bring a nonzero entry into the pivot position of ${colName(j)}`);
    // (with floats, scale unless the pivot is exactly 1: "close to 1" in the matrix's own tolerance is not 1)
    if (mode === 'rref' && (F.exact ? !F.eq(R[r][j], F.one) : R[r][j] !== 1)) run({ op: 'scale', i: r, c: F.div(F.one, R[r][j]) }, `make the pivot in ${colName(j)} equal to 1`);
    for (let i = (mode === 'rref' ? 0 : r + 1); i < n; i++) {
      if (i === r || F.isZero(R[i][j])) continue;
      run({ op: 'add', i, j: r, c: F.neg(F.div(R[i][j], R[r][j])) }, `clear the entry ${i < r ? 'above' : 'below'} the pivot in ${colName(j)}`);
    }
    // Exact arithmetic gives exact zeros; with floats, set the cleared entries to exactly 0 so rounding dust
    // cannot pose as a nonzero entry later.
    if (!F.exact) for (let i = (mode === 'rref' ? 0 : r + 1); i < n; i++) if (i !== r) R[i][j] = 0;
    pivots.push(j); r++;
  }
  return { R, pivots, steps, rank: pivots.length, exact: F.exact };
}
export const rref = (F, M, cols) => rowReduce(F, M, { mode: 'rref', cols });
export const ref = (F, M, cols) => rowReduce(F, M, { mode: 'ref', cols });

// Is M in row echelon form? Returns { ok, problems: [ … plain-language reasons … ] }.
export function echelonCheck(F, M, { cols, reduced = false, colName = (j) => `column ${j + 1}` } = {}) {
  const n = M.length, pc = cols == null ? M[0].length : cols;
  const problems = [];
  let last = -1, seenZero = false;
  for (let i = 0; i < n; i++) {
    const L = lead(F, M[i], pc);
    if (L < 0) { seenZero = true; continue; }
    if (seenZero) problems.push(`Row ${i + 1} is not all zeros but comes after a row of zeros (zero rows go to the bottom)`);
    if (L <= last) problems.push(`The leading entry of row ${i + 1} is not to the right of the leading entry of the row above`);
    last = Math.max(last, L);
    if (reduced) {
      if (!F.eq(M[i][L], F.one)) problems.push(`The leading entry of row ${i + 1} is not 1`);
      for (let k = 0; k < n; k++) if (k !== i && !F.isZero(M[k][L])) { problems.push(`${cap(colName(L))} has a pivot in row ${i + 1} but another nonzero entry in row ${k + 1}`); break; }
    }
  }
  return { ok: problems.length === 0, problems };
}
const cap = (s) => s.charAt(0).toUpperCase() + s.slice(1);
export const isREF = (F, M, cols) => echelonCheck(F, M, { cols }).ok;
export const isRREF = (F, M, cols) => echelonCheck(F, M, { cols, reduced: true }).ok;

// ------------------------------------------------------------------ numbers from a matrix

export function rank(F, A) { return rowReduce(F, A, { mode: 'ref' }).rank; }

// Determinant by elimination: a swap flips the sign, scaling a row by c scales it by c, adding a multiple of a row
// leaves it unchanged; the echelon form is triangular, so its determinant is the product of the diagonal.
export function det(F, A) {
  check(A);
  if (A.length !== A[0].length) throw new RangeError('Only a square matrix has a determinant');
  const { R, steps } = rowReduce(F, A, { mode: 'ref' });
  let d = F.one;
  for (const s of steps) if (s.op === 'swap') d = F.neg(d);
  for (let i = 0; i < R.length; i++) d = F.mul(d, R[i][i]);
  return F.isZero(d) ? F.zero : d;
}

// The inverse by row reducing [A | I], or null when A is singular.
export function inverse(F, A) {
  check(A);
  const n = A.length;
  if (n !== A[0].length) throw new RangeError('Only a square matrix can have an inverse');
  const I = identity(F, n);
  const aug = A.map((r, i) => [...r, ...I[i]]);
  const { R, rank: rk } = rowReduce(F, aug, { mode: 'rref', cols: n, maxCols: 2 * SIZE.rows });
  if (rk < n) return null;
  return R.map((r) => r.slice(n));
}

// ------------------------------------------------------------------ the four subspaces

// A basis of the null space {x : A·x = 0}: one vector per free column, read off the RREF.
export function nullspace(F, A) {
  const { R, pivots } = rowReduce(F, A, { mode: 'rref' });
  const m = A[0].length, free = [];
  for (let j = 0; j < m; j++) if (!pivots.includes(j)) free.push(j);
  const basis = free.map((f) => {
    const v = Array.from({ length: m }, () => F.zero);
    v[f] = F.one;
    pivots.forEach((pc, i) => { v[pc] = F.neg(R[i][f]); });
    return v;
  });
  return { basis, free, pivots, exact: F.exact };
}
// The pivot columns of A itself (not of its RREF: row operations change the column space).
export function colspace(F, A) { const { pivots } = rowReduce(F, A, { mode: 'ref' }); return { basis: pivots.map((j) => col(A, j)), pivots, exact: F.exact }; }
// The nonzero rows of the RREF (row operations do not change the row space).
export function rowspace(F, A) { const { R, rank: rk } = rowReduce(F, A, { mode: 'rref' }); return { basis: R.slice(0, rk), exact: F.exact }; }

// ------------------------------------------------------------------ independence, bases, systems

// Are the vectors linearly independent? If not, a nontrivial dependency c with Σ c_k v_k = 0.
export function independence(F, vectors) {
  if (!vectors.length) return { independent: true, rank: 0, dependency: null, exact: F.exact };
  const A = fromColumns(vectors);
  const ns = nullspace(F, A);
  return { independent: ns.basis.length === 0, rank: vectors.length - ns.basis.length, dependency: ns.basis[0] || null, pivots: ns.pivots, exact: F.exact };
}
// A basis of span(vectors) chosen from the vectors themselves: the ones at pivot positions.
export function basisFrom(F, vectors) {
  if (!vectors.length) return { indices: [], basis: [], dimension: 0, exact: F.exact };
  const { pivots } = colspace(F, fromColumns(vectors));
  return { indices: pivots, basis: pivots.map((k) => vectors[k]), dimension: pivots.length, exact: F.exact };
}

// Solve A·x = b. status: 'none' (inconsistent), 'unique', or 'infinite' (a particular solution plus any combination
// of the null-space basis). Rouché–Capelli: consistent exactly when rank A = rank [A | b].
export function solve(F, A, b) {
  const m = A[0].length;
  if (b.length !== A.length) throw new RangeError('b needs one entry per row of A');
  const aug = A.map((r, i) => [...r, b[i]]);
  const { R, pivots } = rowReduce(F, aug, { mode: 'rref', cols: m });
  const bad = R.findIndex((r) => lead(F, r, m) < 0 && !F.isZero(r[m]));
  if (bad >= 0) return { status: 'none', row: bad, R, pivots, exact: F.exact };
  const x = Array.from({ length: m }, () => F.zero);
  pivots.forEach((pc, i) => { x[pc] = R[i][m]; });
  const ns = nullspace(F, A);
  return { status: ns.basis.length ? 'infinite' : 'unique', particular: x, nullBasis: ns.basis, free: ns.free, pivots, R, exact: F.exact };
}

// ------------------------------------------------------------------ 2×2 facts for the transformation lab

// Everything the lab shows about x ↦ A·x on the plane, from one exact (or approximate) computation.
export function describe2x2(F, A) {
  const [[a, b], [c, d]] = A;
  const D = F.sub(F.mul(a, d), F.mul(b, c));
  const rk = F.exact ? rank(F, A) : (F.numeric ? F.numeric.rank : rank(F, A));   // approximate: the SVD-based estimate
  const out = { det: D, rank: rk, exact: F.exact, invertible: rk === 2, orientation: rk < 2 ? 0 : (F.num(D) > 0 ? 1 : -1) };
  out.inverse = rk === 2 ? [[F.div(d, D), F.div(F.neg(b), D)], [F.div(F.neg(c), D), F.div(a, D)]] : null;
  if (F.exact || !F.numeric) {
    out.kernel = nullspace(F, A).basis;                     // [] when invertible; one direction for rank 1; two for the zero matrix
    out.image = colspace(F, A).basis;                       // two columns, one, or none
  } else {
    // Approximate: kernel and image from the same SVD as the estimated rank, so the readouts cannot disagree.
    const sv = svd2(a, b, c, d), big = (w) => { const m = Math.max(Math.abs(w[0]), Math.abs(w[1])); return w.map((x) => x / m); };
    const cols = [[a, c], [b, d]], longest = Math.hypot(...cols[0]) >= Math.hypot(...cols[1]) ? cols[0] : cols[1];
    out.kernel = rk === 2 ? [] : rk === 1 ? [big(sv.v2)] : [[1, 0], [0, 1]];
    out.image = rk === 2 ? cols : rk === 1 ? [longest] : [];
  }
  return out;
}

// Rank with one rule for each kind of number (Milestone 2D): exact elimination for exact entries, the SVD-based
// numerical rank for doubles. Pages use this everywhere they show or draw a rank, so the rank, the nullity, the
// kernel and "invertible" never disagree.
export const rankAny = (exact, M) => (exact ? rank(EXACT, M) : approxFor(M).numeric.rank);

// The four fundamental subspaces of a matrix, orthogonal projections onto a subspace, and change of basis, all in
// exact rational arithmetic (Linearia, Milestone 2C). Built on linalg.js; no page code here.
//
// For an m × n matrix A (a map from R^n, the domain, to R^m, the codomain):
//   row space  C(Aᵀ) ⊂ R^n: the nonzero rows of rref(A)            dim r
//   null space N(A)  ⊂ R^n: one vector per free column of rref(A)   dim n − r
//   column space C(A) ⊂ R^m: the pivot columns of A itself            dim r
//   left null space N(Aᵀ) ⊂ R^m: the null space of Aᵀ                dim m − r
// with N(A) = C(Aᵀ)⊥ and N(Aᵀ) = C(A)⊥.

import * as L from './linalg.js';

const dot = (F, u, v) => u.reduce((s, x, i) => F.add(s, F.mul(x, v[i])), F.zero);

export function fourSubspaces(F, A) {
  L.check(A);
  const m = A.length, n = A[0].length;
  const { R, pivots, rank: r } = L.rowReduce(F, A, { mode: 'rref' });
  const rowBasis = R.slice(0, r).map((row) => row.slice());
  const nullBasis = L.nullspace(F, A).basis;
  const colBasis = pivots.map((j) => L.col(A, j));
  const At = L.transpose(A);
  const leftNullBasis = L.nullspace(F, At).basis;
  // Why the pivot columns of A span C(A): every column j of A is Σ_k R[k][j] · (pivot column k of A), because the
  // columns of A and of R satisfy the same linear relations (row operations keep the null space).
  const columnRelations = [];
  for (let j = 0; j < n; j++) if (!pivots.includes(j)) columnRelations.push({ col: j, coeffs: pivots.map((_, k) => R[k][j]) });
  // Why the rows of R span the row space of A: row i of A is Σ_k A[i][p_k] · (row k of R).
  const rowRelations = A.map((row) => pivots.map((p) => row[p]));
  return {
    m, n, rank: r, nullity: n - r, leftNullity: m - r, R, pivots, exact: F.exact,
    row: rowBasis, null: nullBasis, col: colBasis, leftNull: leftNullBasis,
    columnRelations, rowRelations,
  };
}

// The orthogonal projection of x onto the span of `basis` (vectors of the same length), exactly:
// solve (B·Bᵀ) c = B·x for the coefficients c, then x_parallel = Bᵀ c. Returns { parallel, perp, coeffs }.
export function project(F, basis, x) {
  if (!basis.length) return { parallel: x.map(() => F.zero), perp: x.slice(), coeffs: [] };
  const G = basis.map((u) => basis.map((v) => dot(F, u, v)));        // Gram matrix, invertible for a basis
  const rhs = basis.map((u) => dot(F, u, x));
  const s = L.solve(F, G, rhs);
  if (s.status !== 'unique') throw new RangeError('The vectors given are not a basis');
  const c = s.particular;
  const parallel = x.map((_, i) => basis.reduce((acc, u, k) => F.add(acc, F.mul(c[k], u[i])), F.zero));
  return { parallel, perp: x.map((xi, i) => F.sub(xi, parallel[i])), coeffs: c };
}

export { dot };

// ------------------------------------------------------------------ change of basis (2 × 2 and in general)

// P has the basis vectors as columns. Throws a RangeError naming the problem when they are dependent.
export function basisMatrix(F, vectors) {
  const P = L.fromColumns(vectors);
  if (L.rank(F, P) < vectors.length || P.length !== vectors.length) throw new RangeError('These vectors are linearly dependent, so they are not a basis');
  return P;
}
// [v]_B = P⁻¹ v, and the check P [v]_B = v.
export function coordinates(F, P, v) {
  const Pi = L.inverse(F, P);
  if (!Pi) throw new RangeError('The basis matrix is not invertible');
  const c = L.mvec(F, Pi, v);
  return { coords: c, Pinv: Pi, check: L.mvec(F, P, c) };
}
// [A]_B = P⁻¹ A P: the same linear map, written in B-coordinates.
export function inBasis(F, A, P) {
  const Pi = L.inverse(F, P);
  if (!Pi) throw new RangeError('The basis matrix is not invertible');
  return { AB: L.mmul(F, L.mmul(F, Pi, A), P), Pinv: Pi };
}
// A^k by repeated multiplication (k ≥ 0), for checking powers computed through a diagonalization.
export function power(F, A, k) {
  let M = L.identity(F, A.length);
  for (let i = 0; i < k; i++) M = L.mmul(F, M, A);
  return M;
}

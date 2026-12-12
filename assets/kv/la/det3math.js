// Determinants of 3 × 3 matrices, exactly (fractions), three ways: the scalar triple product a₁·(a₂ × a₃), cofactor
// expansion along the first row, and elimination to upper triangular form (with the steps in words). Pure functions,
// used by the determinants explorer and by the independent verification (tools/verify/la2d-export.mjs).
import { Q } from './rational.js';
import * as L from './linalg.js';

const E = L.EXACT;
export const cross = (u, v) => [u[1].mul(v[2]).sub(u[2].mul(v[1])), u[2].mul(v[0]).sub(u[0].mul(v[2])), u[0].mul(v[1]).sub(u[1].mul(v[0]))];
export const dot = (u, v) => u.reduce((s, x, i) => s.add(x.mul(v[i])), Q.ZERO);
export const det2 = (a, b, c, d) => a.mul(d).sub(b.mul(c));
// What a rank-2 matrix makes of the unit cube: the set {x₁a₁ + x₂a₂ + x₃a₃ : 0 ≤ xᵢ ≤ 1} in a plane, a zonogon. Its
// outline has two sides for each different direction among the nonzero columns: three different directions give a
// hexagon (for example a₁ = e₁, a₂ = e₂, a₃ = e₁ + e₂), two give a parallelogram. Decided exactly.
export function flatShape(cols) {
  const dirs = [];
  for (const c of cols) {
    if (c.every((x) => x.isZero())) continue;
    if (!dirs.some((d) => cross(d, c).every((x) => x.isZero()))) dirs.push(c);
  }
  return dirs.length >= 3 ? 'hexagon' : dirs.length === 2 ? 'parallelogram' : dirs.length === 1 ? 'segment' : 'point';
}
export function eliminate(A) {   // upper triangular form, row by row, with the steps in words
  const U = A.map((r) => r.slice()), steps = [];
  let swaps = 0;
  for (let c = 0; c < 3; c++) {
    let p = c; while (p < 3 && U[p][c].isZero()) p++;
    if (p === 3) { steps.push(`column ${c + 1} has no nonzero entry from row ${c + 1} down: a zero lands on the diagonal`); continue; }
    if (p !== c) { [U[p], U[c]] = [U[c], U[p]]; swaps++; steps.push(`swap rows ${c + 1} and ${p + 1} (the sign flips)`); }
    for (let i = c + 1; i < 3; i++) {
      if (U[i][c].isZero()) continue;
      const f = U[i][c].div(U[c][c]);
      U[i] = U[i].map((x, j) => x.sub(f.mul(U[c][j])));
      steps.push(`row ${i + 1} − (${f.toString()})·row ${c + 1} (no change)`);
    }
  }
  const diag = [0, 1, 2].map((i) => U[i][i]);
  return { U, steps, swaps, diag, det: diag.reduce((s, x) => s.mul(x), swaps % 2 ? Q.ONE.neg() : Q.ONE) };
}
export function det3All(A) {
  const cols = [0, 1, 2].map((j) => A.map((r) => r[j]));
  const c23 = cross(cols[1], cols[2]), triple = dot(cols[0], c23);
  const minors = [det2(A[1][1], A[1][2], A[2][1], A[2][2]), det2(A[1][0], A[1][2], A[2][0], A[2][2]), det2(A[1][0], A[1][1], A[2][0], A[2][1])];
  const cof = A[0][0].mul(minors[0]).sub(A[0][1].mul(minors[1])).add(A[0][2].mul(minors[2]));
  const el = eliminate(A), det = L.det(E, A), rank = L.rank(E, A);
  const agree = det.eq(triple) && det.eq(cof) && det.eq(el.det);
  const nonzero = cols.map((c) => c.some((x) => !x.isZero()));
  const parallel = (u, v) => cross(u, v).every((x) => x.isZero());
  return { ok: true, A, cols, c23, triple, minors, cof, el, det, rank, agree, nonzero, noTwoParallel: [[0, 1], [0, 2], [1, 2]].every(([i, j]) => !parallel(cols[i], cols[j])), orthogonal: [[0, 1], [0, 2], [1, 2]].every(([i, j]) => dot(cols[i], cols[j]).isZero()) };
}


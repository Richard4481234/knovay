// Usage: node tools/perf/la-engine-bench.mjs
// Timing of the Linear Algebra Lab engine at its size limits (no browser, no CPU slowdown). Seeded, so the same
// matrices every run. Prints the time per call and a value to show the result is real.
import { Q } from '../../assets/kv/la/rational.js';
import * as L from '../../assets/kv/la/linalg.js';
const F = L.EXACT; let seed = 20261211; const rnd = () => (seed = (seed * 1103515245 + 12345) % 2147483648) / 2147483648;
const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const randQ = () => Q.of(BigInt(ri(-9, 9)), BigInt(ri(1, 9)));
const mat = (r, c, f) => Array.from({ length: r }, (_, i) => Array.from({ length: c }, (_, j) => f(i, j)));
function time(name, fn, reps = 20) { fn(); const t0 = performance.now(); let out; for (let i = 0; i < reps; i++) out = fn(); const ms = (performance.now() - t0) / reps; console.log(name.padEnd(52), ms.toFixed(2).padStart(8), 'ms', out !== undefined ? String(out).slice(0, 60) : ''); }
const A8 = mat(8, 9, () => randQ());
time('rref of a random 8 x 9 matrix of fractions', () => L.rref(F, A8).rank);
const H8 = mat(8, 8, (i, j) => Q.of(1n, BigInt(i + j + 1)));
time('det of the 8 x 8 Hilbert matrix (exact)', () => L.det(F, H8).toString());
time('inverse of the 8 x 8 Hilbert matrix (exact)', () => L.inverse(F, H8)[0][0].toString());
const S = mat(8, 8, () => Q.of(BigInt(ri(-9, 9))));
time('solve an 8 x 8 integer system (exact)', () => L.solve(F, S, Array.from({ length: 8 }, () => Q.of(BigInt(ri(-9, 9))))).status);
time('null space of a rank-4 8 x 9 matrix', () => { const B = mat(4, 9, () => randQ()); const C = mat(8, 4, () => randQ()); const N = L.nullspace(F, L.mmul(F, C, B)); return 'dimension ' + (N.basis || N).length; }, 10);
time('describe2x2 (everything the flagship shows)', () => L.describe2x2(F, [[Q.of(1n), Q.of(2n)], [Q.of(3n), Q.of(4n)]]).det.toString(), 2000);

// Milestone 2C: the new routines, exact and approximate, at the sizes the explorers accept
import('../../assets/kv/la/spaces.js').then(async (SP) => {
  const E = await import('../../assets/kv/la/eig2.js');
  const N = await import('../../assets/kv/la/numeric.js');
  const A45 = mat(4, 5, () => randQ());
  time('four subspaces of a random 4 x 5 matrix (exact)', () => SP.fourSubspaces(F, A45).rank, 200);
  const LR = L.mmul(F, mat(4, 2, () => randQ()), mat(2, 5, () => randQ()));
  time('four subspaces of a rank-2 4 x 5 matrix (exact)', () => SP.fourSubspaces(F, LR).nullity, 200);
  const Ap = L.approxFor(A45.map((r) => r.map((x) => x.toNumber())));
  time('four subspaces, approximate (cos-type entries)', () => SP.fourSubspaces(Ap, A45.map((r) => r.map((x) => x.toNumber() * Math.cos(0.3)))).rank, 200);
  time('eig2, rational eigenvalues (exact)', () => E.eig2(F, [[Q.of(2n), Q.of(1n)], [Q.of(1n), Q.of(2n)]]).kind, 5000);
  time('eig2, irrational eigenvalues in Q(√f) (exact)', () => E.eig2(F, [[Q.of(2n), Q.of(1n)], [Q.of(1n), Q.of(1n)]]).values[0].num.toFixed(6), 5000);
  time('eig2 with 30-digit fractions (exact)', () => E.eig2(F, mat(2, 2, () => Q.of(BigInt(ri(1, 9)) * 10n ** 25n + BigInt(ri(1, 99)), BigInt(ri(1, 9)) * 10n ** 4n + 7n))).kind, 500);
  time('eig2, approximate', () => E.eig2(L.approx(1e-12), [[Math.cos(0.5), 2], [1, Math.sqrt(2)]]).kind, 5000);
  time('diagonalize + P·D⁵·P⁻¹ (exact)', () => { const d = E.diagonalize(F, [[Q.of(4n), Q.of(1n)], [Q.of(2n), Q.of(3n)]]); return SP.power(F, [[Q.of(4n), Q.of(1n)], [Q.of(2n), Q.of(3n)]], 5)[0][0].toString() + (d.ok ? ' ok' : ''); }, 2000);
  const P = [[Q.of(1n), Q.of(-1n)], [Q.of(1n), Q.of(1n)]];
  time('coordinates and P⁻¹AP (exact)', () => SP.inBasis(F, [[Q.of(2n), Q.of(1n)], [Q.of(1n), Q.of(2n)]], P).AB[0][0].toString() + ' ' + SP.coordinates(F, P, [Q.of(3n), Q.of(1n)]).coords.join(','), 5000);
  time('singular values of an 8 x 8 Hilbert matrix (numeric)', () => N.singularValues(H8.map((r) => r.map((x) => x.toNumber())))[0].toFixed(4), 200);
  time('svd2 (the flagship conditioning readout)', () => N.svd2(1, 2, 3, 4).s[1].toFixed(6), 20000);
});

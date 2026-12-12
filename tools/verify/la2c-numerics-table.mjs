// Milestone 2C numerical review: the test matrices of the brief (section 3), with the old tolerance (1e-10 · max(1, largest
// entry)) and the new scale-aware numerical rank, singular values and condition number. Usage: node tools/verify/la2c-numerics-table.mjs
import { Q } from '../../assets/kv/la/rational.js';
import * as L from '../../assets/kv/la/linalg.js';
import { numericFacts, singularValues, sci } from '../../assets/kv/la/numeric.js';
const old = (M) => { const big = Math.max(1, ...M.flat().map(Math.abs)); try { return L.rank(L.approx(1e-10 * big), M); } catch (e) { return 'error: ' + e.message; } };
const cases = [
  ['[[1e12, 0], [0, 1]]', [[1e12, 0], [0, 1]], 'rank 2, κ = 1e12'],
  ['[[1, 0], [0, 1e-8]]', [[1, 0], [0, 1e-8]], 'rank 2, κ = 1e8'],
  ['[[1e-12, 0], [0, 1e-12]]', [[1e-12, 0], [0, 1e-12]], 'rank 2, κ = 1 (a scaled identity)'],
  ['10^-12 × [[1, 2], [3, 4]]', [[1e-12, 2e-12], [3e-12, 4e-12]], 'rank 2, κ ≈ 14.9 (same as unscaled)'],
  ['10^12 × [[1, 2], [3, 4]]', [[1e12, 2e12], [3e12, 4e12]], 'rank 2, κ ≈ 14.9'],
  ['mixed: [[1e8, 1], [1, 1e-8]]', [[1e8, 1], [1, 1e-8]], 'singular: det = 1 − 1 = 0 (as decimals the product 1e8 · 1e-8 rounds to 1)'],
  ['mixed: [[1e6, 2], [3, 1e-6]]', [[1e6, 2], [3, 1e-6]], 'det = 1 − 6 = −5, κ ≈ 2e11'],
  ['nearly dependent rows [[1, 2], [1, 2 + 1e-9]]', [[1, 2], [1, 2 + 1e-9]], 'rank 2 (det = 1e-9 as typed), κ ≈ 2.5e10'],
  ['nearly dependent rows [[1, 2], [1, 2 + 1e-15]]', [[1, 2], [1, 2 + 1e-15]], 'stored as 2 + 8.88e-16 (rounded, not lost); det of the stored matrix 8.88e-16; σ_min below the rank tolerance'],
  ['exactly singular [[1, 2], [2, 4]]', [[1, 2], [2, 4]], 'rank 1'],
  ['approximately singular [[cos 30°, 1/2], [√3, 1]]', [[Math.cos(Math.PI / 6), 0.5], [Math.sqrt(3), 1]], 'rank 1 in exact arithmetic (row 2 = 2 × row 1)'],
  ['Hilbert 5 × 5 (as decimals)', Array.from({ length: 5 }, (_, i) => Array.from({ length: 5 }, (_, j) => 1 / (i + j + 1))), 'rank 5, κ ≈ 4.8e5'],
  ['Hilbert 8 × 8 (as decimals)', Array.from({ length: 8 }, (_, i) => Array.from({ length: 8 }, (_, j) => 1 / (i + j + 1))), 'rank 8, κ ≈ 1.5e10'],
];
console.log('| Matrix | Truth | Old tolerance rank | New numerical rank | σ_max | σ_min | κ | Level |');
console.log('|---|---|---|---|---|---|---|---|');
for (const [name, M, truth] of cases) {
  const nf = numericFacts(M, { s: singularValues(M) });
  console.log(`| ${name} | ${truth} | ${old(M)} | ${nf.rank} | ${sci(nf.smax, 3)} | ${sci(nf.smin, 3)} | ${sci(nf.cond, 3)} | ${nf.conditioning.level} |`);
}
// exact path for the rational ones
for (const t of [['1e12', '0', '0', '1'], ['1', '0', '0', '1/100000000'], ['1/1000000000000', '0', '0', '1/1000000000000'], ['1', '2', '1', '2000000001/1000000000']]) {
  const M = [[t[0], t[1]], [t[2], t[3]]].map((r) => r.map((x) => Q.parse ? Q.parse(x) : Q.of(x)));
  const f = L.describe2x2(L.EXACT, M);
  console.log(`exact ${JSON.stringify(t)}: rank ${f.rank}, det ${f.det.toString()}`);
}
// RREF of scaled copies agrees with the unscaled RREF (the 2C fix to floating-point row reduction)
const A = [[Math.cos(0.3), 2, -1], [0.5, Math.sqrt(2), 3]];
const ref = L.rref(L.approxFor(A), A).R;
for (const e of [-12, 12, 15]) {
  const B = A.map((r) => r.map((x) => x * 10 ** e)), R = L.rref(L.approxFor(B), B).R;
  const err = Math.max(...R.flatMap((r, i) => r.map((x, j) => Math.abs(x - ref[i][j]))));
  console.log(`rref of 10^${e} × A matches rref of A: largest difference ${err.toExponential(1)}`);
}

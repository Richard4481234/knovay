// Milestone 2D, package 2D.1: square-free radicals, spoken forms, the SVD with vectors, one rank rule, exact and
// approximate projections, exact Gram–Schmidt and QR with radicals, three floating-point QR methods, least squares.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Q } from '../../assets/kv/la/rational.js';
import * as L from '../../assets/kv/la/linalg.js';
import { squareSplit, sqrtQ, symSpeech, symText, SQUARE_LIMIT } from '../../assets/kv/la/eig2.js';
import { svd, svdChecks, singularValues, subspacesApprox, nullspaceApprox, EPS } from '../../assets/kv/la/numeric.js';
import * as O from '../../assets/kv/la/ortho.js';

let seed = 20261214;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const fr = () => (rnd() < 0.7 ? Q.of(int(-5, 5)) : Q.of(int(-7, 7), int(1, 5)));
const qv = (...a) => a.map((x) => Q.of(x));
const isSquareFreeSmall = (f) => { for (let p = 2n; p * p <= f; p++) if (f % (p * p) === 0n) return false; return true; };

test('squareSplit: s²·f = N always; complete and square-free in the supported range, including large prime squares', () => {
  for (let N = 1n; N < 20000n; N++) { const { s, f, complete } = squareSplit(N); assert.equal(s * s * f, N); assert.ok(complete); assert.ok(isSquareFreeSmall(f), `${N}`); }
  const p = 1000003n, p2 = 1000000007n, p3 = 999983n;   // primes; p and p2 above the 2C trial-division bound of 2000
  for (const [N, s, f] of [[p * p * 5n, p, 5n], [p * p, p, 1n], [p2 * p2 * 3n, p2, 3n], [p3 * p * 7n, 1n, p3 * p * 7n], [p * p * p3, p, p3], [4n * p2 * p2 * 11n, 2n * p2, 11n], [(p * p3) ** 2n, p * p3, 1n]]) {
    const r = squareSplit(N);
    assert.equal(r.s * r.s * r.f, N); assert.equal(r.s, s, `${N}`); assert.equal(r.f, f, `${N}`); assert.ok(r.complete, `${N} should be complete`);
  }
  // beyond the range: still correct (s²·f = N), flagged partial when a large square cannot be ruled out
  const big = (10n ** 12n + 39n) * (10n ** 12n + 61n) * 3n;
  const rb = squareSplit(big); assert.equal(rb.s * rb.s * rb.f, big); assert.equal(typeof rb.complete, 'boolean');
  const t0 = performance.now(); squareSplit(2n ** 127n - 1n); squareSplit((2n ** 89n - 1n) * (2n ** 61n - 1n)); assert.ok(performance.now() - t0 < 2000, 'bounded work');
  assert.equal(SQUARE_LIMIT, 1000000);
  // the 2C split left p² inside f for N = p²·5 with p above 2000: the 2D split does not
  const r5 = sqrtQ(Q.of(p * p * 5n, 4n)); assert.equal(r5.f, 5n); assert.equal(r5.coef.toString(), `${p}/2`);
});

test('sqrtQ: (coef·√f)² = x exactly for random rationals; spoken forms of symbolic values', () => {
  for (let k = 0; k < 500; k++) {
    const x = Q.of(BigInt(int(1, 5000)) * BigInt(int(1, 300)) ** 2n, BigInt(int(1, 900)));
    const r = sqrtQ(x);
    if (r.rational) assert.ok(r.rational.mul(r.rational).sub(x).isZero());
    else { assert.ok(r.coef.mul(r.coef).mul(Q.of(r.f)).sub(x).isZero()); assert.ok(isSquareFreeSmall(r.f)); }
  }
  assert.equal(symSpeech(Q.of(3, 2), Q.of(1, 2), 5n), 'the quantity 3 plus or minus the square root of 5, all over 2');
  assert.equal(symSpeech(Q.of(1), Q.of(1), 1n, { complex: true }), '1 plus or minus i');
  assert.equal(symText(Q.of(0), Q.of(2), 7n), '±2√7');
  assert.equal(O.radText({ r: Q.of(1, 3), f: 6n }), '√6/3');
  assert.equal(O.radSpeech({ r: Q.of(-2, 3), f: 6n }), 'minus 2 times the square root of 6, over 3');
});

test('SVD with vectors: A = UΣVᵀ, orthogonal U and V, ordered nonnegative σ, for square, tall, wide, deficient, repeated and extreme matrices', () => {
  const cases = [];
  for (let k = 0; k < 300; k++) {
    const m = int(1, 6), n = int(1, 6);
    let A = Array.from({ length: m }, () => Array.from({ length: n }, () => rnd() * 10 - 5));
    if (k % 4 === 0) { const r = int(0, Math.min(m, n) - 1); const B = Array.from({ length: m }, () => Array.from({ length: r }, () => rnd() - 0.5)), C = Array.from({ length: r }, () => Array.from({ length: n }, () => rnd() - 0.5)); A = A.map((row, i) => row.map((_, j) => B[i].reduce((s, b, t) => s + b * C[t][j], 0))); }
    if (k % 7 === 0) { const e = [-150, -20, 20, 150][k % 4]; A = A.map((row) => row.map((x) => x * 2 ** e)); }
    cases.push(A);
  }
  cases.push([[0, 0], [0, 0]], [[2, 0], [0, 2]], [[0, -3], [3, 0]], [[1, 0, 0], [0, 1, 0]], [[1e-300, 0], [0, 1e-300]]);
  for (const A of cases) {
    const d = svd(A), c = svdChecks(A, d);
    assert.equal(d.U.length, A.length); assert.equal(d.U[0].length, A.length); assert.equal(d.V.length, A[0].length); assert.equal(d.S.length, Math.min(A.length, A[0].length));
    assert.ok(c.recon < 1e-13, `recon ${c.recon}`); assert.ok(c.orthU < 1e-12 && c.orthV < 1e-12, `orth ${c.orthU} ${c.orthV}`);
    for (let i = 0; i < d.S.length; i++) { assert.ok(d.S[i] >= 0); if (i) assert.ok(d.S[i] <= d.S[i - 1]); }
    const sv = singularValues(A); sv.forEach((s, i) => assert.ok(Math.abs(s - d.S[i]) <= 1e-12 * (d.S[0] || 1)));
  }
});

test('one rank rule for approximate matrices: SVD rank = describe2x2 rank = subspaces = nullity, near the threshold and at every scale', () => {
  for (let k = 0; k < 400; k++) {
    const a = rnd() * 4 - 2, b = rnd() * 4 - 2, t = rnd() * 4 - 2, eps = [0, 1e-17, 1e-15, 1e-13, 1e-9][k % 5], sc = 2 ** [-60, 0, 60][k % 3];
    const M = [[a * sc, b * sc], [t * a * sc, (t * b + eps) * sc]];   // row 2 ≈ t·row 1
    const r = L.rankAny(false, M), d2 = L.describe2x2(L.approxFor(M), M).rank, sa = subspacesApprox(M);
    assert.equal(d2, r); assert.equal(sa.rank, r); assert.equal(sa.rank + sa.nullity, 2); assert.equal(sa.rank + sa.leftNullity, 2);
    assert.equal(nullspaceApprox(M).basis.length, 2 - r);
    for (const x of sa.null) { const Ax = M.map((row) => row[0] * x[0] + row[1] * x[1]); assert.ok(Math.hypot(...Ax) <= 8 * EPS * Math.hypot(...M.flat()) + 1e-300); }
  }
  for (let k = 0; k < 150; k++) {
    const m = int(2, 5), n = int(2, 5), r = int(0, Math.min(m, n));
    const B = Array.from({ length: m }, () => Array.from({ length: r }, () => rnd() - 0.5)), C = Array.from({ length: r }, () => Array.from({ length: n }, () => rnd() - 0.5));
    const M = B.map((row) => C[0] ? C[0].map((_, j) => row.reduce((s, x, t) => s + x * C[t][j], 0) * 1e6) : Array(n).fill(0));
    const sa = subspacesApprox(M.length ? M : [[0]]);
    assert.equal(sa.rank, r, `planted rank ${r}`); assert.equal(sa.rank + sa.nullity, n); assert.equal(sa.rank + sa.leftNullity, m);
  }
});

test('exact projections: p in the span, r ⟂ every spanning vector, P² = P = Pᵀ; zero, full and dependent spans', () => {
  for (let k = 0; k < 300; k++) {
    const n = int(2, 4), cnt = int(0, n + 1);
    const vs = Array.from({ length: cnt }, () => Array.from({ length: n }, fr));
    if (cnt > 1 && k % 3 === 0) vs[cnt - 1] = vs[0].map((x, i) => x.mul(Q.of(2)).add(vs[1][i]));   // a dependent one
    const x = Array.from({ length: n }, fr);
    const pr = O.projectExact(vs, x);
    for (const v of vs) assert.ok(O.dotQ(pr.r, v).isZero(), 'residual orthogonal');
    assert.equal(L.rank(L.EXACT, L.fromColumns([...pr.basis, pr.p].length ? [...pr.basis, pr.p] : [x.map(() => Q.ZERO)])), pr.dim, 'p in the span');
    const c = O.projectionChecks(pr.P); assert.ok(c.idempotent && c.symmetric);
    assert.ok(L.mvec(L.EXACT, pr.P, x).every((y, i) => y.sub(pr.p[i]).isZero()), 'P·x = p');
    const fl = O.projectApprox(vs.map((v) => v.map((q) => q.toNumber())), x.map((q) => q.toNumber()));
    assert.equal(fl.rank, pr.dim);
    fl.p.forEach((y, i) => assert.ok(Math.abs(y - pr.p[i].toNumber()) < 1e-9 * (1 + Math.abs(pr.p[i].toNumber()))));
  }
  const x = qv(1, 2, 3);
  const z = O.projectExact([], x); assert.equal(z.dim, 0); assert.ok(z.p.every((q) => q.isZero()));
  const full = O.projectExact([qv(1, 0, 0), qv(1, 1, 0), qv(1, 1, 1)], x); assert.ok(full.r.every((q) => q.isZero()));
  const dep = O.projectExact([qv(1, 2, 0), qv(-2, -4, 0)], x); assert.equal(dep.dim, 1); assert.ok(dep.dependent);
  // an oblique (idempotent, not symmetric) projection is told apart
  const obl = [[Q.ONE, Q.ONE], [Q.ZERO, Q.ZERO]].map((r) => r.slice());
  const oc = O.projectionChecks(obl); assert.ok(oc.idempotent && !oc.symmetric);
});

test('exact Gram–Schmidt and QR: orthogonal W, A = W·R̃ exactly, Q orthonormal and A = QR numerically; rank deficiency', () => {
  for (let k = 0; k < 200; k++) {
    const m = int(2, 4), n = int(1, m);
    const cols = Array.from({ length: n }, () => Array.from({ length: m }, fr));
    if (n > 2 && k % 4 === 0) cols[2] = cols[0].map((x, i) => x.sub(cols[1][i]));
    const g = O.qrExact(cols);
    for (let a = 0; a < g.W.length; a++) for (let b = 0; b < g.W.length; b++) if (a !== b) assert.ok(O.dotQ(g.W[a].w, g.W[b].w).isZero());
    assert.equal(g.rank, L.rank(L.EXACT, L.fromColumns(cols)));
    cols.forEach((a, j) => { const rec = a.map((_, i) => g.W.reduce((s, { w }, t) => s.add(w[i].mul(g.Rtilde[t][j])), Q.ZERO)); assert.ok(rec.every((y, i) => y.sub(a[i]).isZero()), 'A = W R̃'); });
    const Qn = g.Qcols.map((c) => c.map(O.radNum));
    for (let a = 0; a < Qn.length; a++) for (let b = 0; b < Qn.length; b++) assert.ok(Math.abs(Qn[a].reduce((s, x, i) => s + x * Qn[b][i], 0) - (a === b ? 1 : 0)) < 1e-12);
    cols.forEach((a, j) => a.forEach((x, i) => assert.ok(Math.abs(Qn.reduce((s, q, t) => s + q[i] * O.radNum(g.R[t][j]), 0) - x.toNumber()) < 1e-10)));
    g.R.forEach((row, t) => row.forEach((r, j) => { if (j < g.W[t].index) assert.ok(r.r.isZero(), 'upper trapezoidal'); }));
  }
});

test('floating-point QR: on nearly dependent columns classical Gram–Schmidt loses orthogonality, modified less, Householder not', () => {
  for (const eps of [1e-3, 1e-5, 1e-7]) {
    const cols = [[1, eps, 0, 0], [1, 0, eps, 0], [1, 0, 0, eps]];
    const [c, m, h] = [O.cgs, O.mgs, O.householder].map((f) => O.qrErrors(cols, f(cols)));
    assert.ok(h.orth < 1e-14 && h.recon < 1e-14);
    assert.ok(m.orth < 1e-6 && c.orth > m.orth, `eps ${eps}: cgs ${c.orth} mgs ${m.orth}`);
    assert.ok(c.recon < 1e-12 && m.recon < 1e-12, 'all three reproduce A');
  }
  const dep = O.mgs([[1, 2, 3], [2, 4, 6], [0, 1, 0]]); assert.deepEqual(dep.dependent, [1]); assert.equal(dep.Q.length, 2);
});

test('least squares: exact and approximate agree; Aᵀr = 0 exactly; rank-deficient gives the minimum-norm solution, never a singular inverse', () => {
  for (let k = 0; k < 200; k++) {
    const m = int(2, 6), n = int(1, Math.min(3, m));
    const A = Array.from({ length: m }, () => Array.from({ length: n }, fr)), b = Array.from({ length: m }, fr);
    if (k % 4 === 0 && n > 1) A.forEach((row) => { row[n - 1] = row[0].mul(Q.of(3)); });
    const ex = O.lstsqExact(A, b);
    assert.ok(ex.normalResidual.every((q) => q.isZero()), 'Aᵀ(b − Ax̂) = 0');
    const ap = O.lstsqApprox(A.map((r) => r.map((q) => q.toNumber())), b.map((q) => q.toNumber()));
    assert.equal(ap.rank, ex.rank); assert.equal(ap.unique, ex.unique);
    ex.x.forEach((q, j) => assert.ok(Math.abs(q.toNumber() - ap.x[j]) < 1e-7 * (1 + Math.abs(q.toNumber())), `x[${j}] ${q} vs ${ap.x[j]}`));
    if (!ex.unique && ex.general) for (const z of ex.general) assert.ok(O.dotQ(ex.x, z).isZero(), 'minimum norm: x̂ ⟂ null(A)');
  }
  const line = O.lstsqExact([[1, 0], [1, 1], [1, 2]].map((r) => r.map((x) => Q.of(x))), qv(6, 0, 0));
  assert.deepEqual(line.x.map(String), ['5', '−3']); assert.equal(line.rss.toString(), '6');
});

test('exact least squares with more rows than exact elimination allows (12 data points), full rank and rank-deficient', () => {
  const q = (a, b = 1) => Q.of(a, b);
  const ys = Array.from({ length: 12 }, (_, i) => q((i * 7) % 5, 2));
  // parabola through 12 points: AᵀA·x̂ = Aᵀb holds exactly and the residual is perpendicular to every column
  const A = Array.from({ length: 12 }, (_, i) => [q(1), q(i, 3), q(i * i, 9)]);
  const r = O.lstsqExact(A, ys);
  assert.equal(r.rank, 3); assert.ok(r.unique);
  const At = L.transpose(A), res = ys.map((y, i) => y.sub(A[i].reduce((s, a, j) => s.add(a.mul(r.x[j])), Q.ZERO)));
  for (const col of At) assert.ok(col.reduce((s, a, i) => s.add(a.mul(res[i])), Q.ZERO).isZero());
  // two equal columns: not unique; the minimum-norm x̂ is perpendicular to the free direction (−2, 1, 0)
  const D = Array.from({ length: 12 }, (_, i) => [q(1), q(2), q(i % 3)]);
  const d = O.lstsqExact(D, ys);
  assert.equal(d.rank, 2); assert.ok(!d.unique); assert.equal(d.general.length, 1);
  const g = d.general[0];
  assert.ok(g.reduce((s, a, j) => s.add(a.mul(d.x[j])), Q.ZERO).isZero());
  assert.ok(L.mvec(L.EXACT, D, g).every((v) => v.isZero()));
  // the zero matrix: x̂ = 0 and every direction is free
  const Z = Array.from({ length: 12 }, () => [q(0), q(0)]);
  const z = O.lstsqExact(Z, ys);
  assert.equal(z.rank, 0); assert.ok(z.x.every((v) => v.isZero())); assert.equal(z.general.length, 2);
});

test('SVD reliability (release review): bounded sweeps, convergence reported, no underflow stall, overflow reported', async () => {
  const { svd, svdChecks, MAX_SWEEPS } = await import('../../assets/kv/la/numeric.js');
  // σ₂ of [[1e200, 1], [1e-200, 1e-100]] is |det|/σ₁ ≈ 1e-100; before the fix the squares underflowed, no rotation
  // happened, the loop ran to its limit and σ₂ came out as 1
  const a = svd([[1e200, 1], [1e-200, 1e-100]]);
  assert.ok(a.converged && a.finite && a.sweeps < 10, `sweeps ${a.sweeps}`);
  assert.ok(Math.abs(a.S[1] / 1e-100 - 1) < 1e-12, `σ₂ = ${a.S[1]}`);
  const b = svd([[1, 1e-200], [0, 1e-200]]);
  assert.ok(b.converged && b.sweeps < 10 && Math.abs(b.S[1] / 1e-200 - 1) < 1e-12);
  // the largest entry near the top of the double range: the scale factor itself must not overflow
  const c = svd([[1.5e308, 0], [0, 1e300]]);
  assert.ok(c.finite && c.S[0] === 1.5e308 && c.S[1] === 1e300);
  // a singular value beyond the largest double is reported, not shown as a number
  const d = svd([[1e308, 1e308], [1e308, 1e308]]);
  assert.equal(d.finite, false);
  // non-finite input: no decomposition is claimed
  for (const M of [[[NaN, 1], [1, 1]], [[Infinity, 1], [1, 1]]]) { const e = svd(M); assert.equal(e.finite, false); assert.equal(e.converged, false); }
  // subnormal entries
  const f = svd([[1e-320, 0], [0, 5e-324]]);
  assert.ok(f.finite && f.converged && f.S[0] === 1e-320 && f.S[1] === 5e-324);
  // nonconvergence is detected when the sweep limit is too small to finish
  const R = [[4, 1, 2], [1, 3, 0.5], [2, 0.5, 5]];
  const g = svd(R, { maxSweeps: 1 });
  assert.equal(g.converged, false); assert.equal(g.maxSweeps, 1);
  const h = svd(R);
  assert.ok(h.converged && h.sweeps <= MAX_SWEEPS);
  const ch = svdChecks(R, h); assert.ok(ch.recon < 1e-14 && ch.orthU < 1e-14 && ch.orthV < 1e-14);
  // zero matrix and repeated singular values
  const z = svd([[0, 0, 0], [0, 0, 0]]);
  assert.ok(z.converged && z.finite && z.S.every((s) => s === 0) && z.rank === 0);
  const rep = svd([[2, 0], [0, 2], [0, 0]]);
  assert.ok(rep.converged && rep.S[0] === 2 && rep.S[1] === 2);
});

test('condition numbers are named for what they measure: diag(2, 0) has κ₂ = ∞ for inversion but σ₁/σᵣ = 1', async () => {
  const { svd, conditionFacts } = await import('../../assets/kv/la/numeric.js');
  const cf = (M) => { const d = svd(M); return conditionFacts({ S: d.S, rank: d.rank, m: M.length, n: M[0].length }); };
  const s = cf([[2, 0], [0, 0]]);
  assert.equal(s.kind, 'singular'); assert.equal(s.kappa, Infinity); assert.equal(s.effective, 1);
  const i = cf([[3, 0], [4, 5]]);
  assert.equal(i.kind, 'invertible'); assert.ok(Math.abs(i.kappa - 3) < 1e-12);
  const t = cf([[1, 0], [0, 2], [0, 0]]);
  assert.equal(t.kind, 'tall-full'); assert.ok(Math.abs(t.kappa - 2) < 1e-12);
  const w = cf([[1, 0, 0], [0, 4, 0]]);
  assert.equal(w.kind, 'wide-full'); assert.ok(Math.abs(w.kappa - 4) < 1e-12);
  const dfc = cf([[1, 2], [2, 4], [3, 6]]);
  assert.equal(dfc.kind, 'deficient'); assert.equal(dfc.kappa, Infinity); assert.ok(Math.abs(dfc.effective - 1) < 1e-12);
  const z = cf([[0, 0], [0, 0]]);
  assert.equal(z.kind, 'zero'); assert.equal(z.effective, null);
});

test('the image of the unit cube under a rank-2 map is a zonogon: a hexagon for three directions, else a parallelogram', async () => {
  const { flatShape } = await import('../../assets/kv/la/det3math.js');
  const { cubeImage } = await import('../../assets/kv/la/cubeimage.js');
  const q = (c) => c.map((x) => Q.of(x));
  const hex = [[1, 0, 0], [0, 1, 0], [1, 1, 0]];
  assert.equal(flatShape(hex.map(q)), 'hexagon');
  const img = cubeImage(hex, 2);
  assert.equal(img.kind, 'flat'); assert.equal(img.outline.length, 6);
  const key = (p) => p.map((x) => Math.round(x * 1e9) / 1e9).join(',');
  assert.deepEqual(img.outline.map(key).sort(), ['0,0,0', '0,1,0', '1,0,0', '1,2,0', '2,1,0', '2,2,0']);
  for (const cols of [[[1, 0, 0], [0, 1, 0], [2, 0, 0]], [[1, 0, 0], [0, 1, 0], [0, 0, 0]], [[1, 2, 3], [2, 4, 6], [0, 1, 0]]]) {
    assert.equal(flatShape(cols.map(q)), 'parallelogram'); assert.equal(cubeImage(cols, 2).outline.length, 4);
  }
  // tilted plane, three directions
  const tilt = [[1, 0, 1], [0, 1, 1], [1, 1, 2]];
  assert.equal(flatShape(tilt.map(q)), 'hexagon'); assert.equal(cubeImage(tilt, 2).outline.length, 6);
});

test('exact-to-double conversion rounds to nearest (ties to even), also below the smallest normal double', () => {
  const c = (n, d) => new Q(n, d).toNumber(), MIN = 2 ** -1074;
  assert.equal(c(1n, 2n ** 1022n), 2 ** -1022);                 // the smallest positive normal double
  assert.equal(c(1n, 10n ** 320n), 1e-320);                      // a subnormal
  assert.equal(c(3n, 2n ** 1076n), MIN);                         // 0.75 · 2⁻¹⁰⁷⁴ rounds UP to the smallest positive double
  assert.equal(c(2n ** 60n + 1n, 2n ** 1135n), MIN);             // just above half of it: also up
  assert.equal(c(1n, 2n ** 1075n), 0);                           // exactly half: a tie, to the even neighbour 0
  assert.equal(c(3n, 2n ** 1075n), 2 * MIN);                     // 1.5 · 2⁻¹⁰⁷⁴: a tie, to the even 2 · 2⁻¹⁰⁷⁴
  assert.equal(c(1n, 2n ** 1076n), 0);                           // a quarter: 0
  assert.equal(c(-3n, 2n ** 1076n), -MIN);
  assert.equal(c(10n ** 400n + 1n, 10n ** 399n), 10);            // huge parts, ordinary ratio
  assert.equal(c(2n ** 2000n, 1n), Infinity);
  // 2⁵³ + 1 over 1 is a tie between 2⁵³ and 2⁵³ + 2 (to even: 2⁵³); (2⁵³ + 1)·3 / 3 the same, through the BigInt path
  assert.equal(c(2n ** 53n + 1n, 1n), 2 ** 53);
  assert.equal(c((2n ** 53n + 1n) * 3n + 1n, 3n), 2 ** 53 + 2);   // just above the tie: up
});

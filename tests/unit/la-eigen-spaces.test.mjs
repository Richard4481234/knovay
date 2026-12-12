// Independent checks of Linearia's Milestone 2C engine: the four fundamental subspaces, projections, change of basis
// (assets/kv/la/spaces.js) and 2 × 2 eigenvalues (assets/kv/la/eig2.js). Each check compares with a method that does
// not share the code under test: the definition det(A − λI), matrices built with eigenvalues planted in them, exact
// arithmetic in Q(√f) written here, the orthogonality relations, and naive formulas whose failure the engine avoids.
// Random cases come from a seeded generator, so every run checks the same cases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Q } from '../../assets/kv/la/rational.js';
import * as L from '../../assets/kv/la/linalg.js';
import { fourSubspaces, project, dot, basisMatrix, coordinates, inBasis, power } from '../../assets/kv/la/spaces.js';
import { eig2, sqrtQ, isqrt, symText, realRoots, residual, diagonalize } from '../../assets/kv/la/eig2.js';

const F = L.EXACT;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = rng(20261212);
const int = (lo, hi) => lo + Math.floor(R() * (hi - lo + 1));
const qi = (lo = -5, hi = 5) => Q.of(int(lo, hi));
const rq = () => (R() < 0.7 ? Q.of(int(-6, 6)) : Q.of(int(-9, 9), int(1, 6)));
const rmat = (m, n, g = rq) => Array.from({ length: m }, () => Array.from({ length: n }, g));
const lowRank = (m, n, r) => (r === 0 ? L.zeros(F, m, n) : L.mmul(F, rmat(m, r, qi), rmat(r, n, qi)));
const S = (M) => M.map((r) => r.map(String).join(' ')).join(' | ');
const isZeroV = (v) => v.every((x) => x.isZero());
const M2 = (a, b, c, d) => [[a, b], [c, d]].map((r) => r.map((x) => (x instanceof Q ? x : Q.of(x))));

// ------------------------------------------------------------------ fundamental subspaces

test('four subspaces: dimensions, rank–nullity both ways, and orthogonal complements', () => {
  const seen = new Set();
  for (let k = 0; k < 300; k++) {
    const m = int(1, 4), n = int(1, 5), r = int(0, Math.min(m, n));
    const A = R() < 0.6 ? lowRank(m, n, r) : rmat(m, n);
    const s = fourSubspaces(F, A);
    seen.add(`${m}x${n}:${s.rank}`);
    assert.equal(s.rank + s.nullity, n, 'rank + nullity = dim of the domain');
    assert.equal(s.rank + s.leftNullity, m, 'rank + left nullity = dim of the codomain');
    assert.equal(s.row.length, s.rank); assert.equal(s.col.length, s.rank);
    assert.equal(s.null.length, s.nullity); assert.equal(s.leftNull.length, s.leftNullity);
    // each basis is independent and lies in its space
    for (const B of [s.row, s.null]) if (B.length) assert.equal(L.rank(F, B), B.length);
    for (const B of [s.col, s.leftNull]) if (B.length) assert.equal(L.rank(F, B), B.length);
    for (const v of s.null) assert.ok(isZeroV(L.mvec(F, A, v)), 'A·v = 0');
    for (const y of s.leftNull) assert.ok(isZeroV(L.mvec(F, L.transpose(A), y)), 'yᵀ·A = 0');
    if (s.rank) {
      assert.equal(L.rank(F, [...A, ...s.row]), s.rank, 'the rows of rref(A) span the row space of A');
      assert.equal(L.rank(F, L.transpose([...L.transpose(A), ...s.col])), s.rank, 'the pivot columns span the column space');
    }
    // orthogonality: every row-space vector ⟂ every null-space vector; column space ⟂ left null space
    for (const u of s.row) for (const v of s.null) assert.ok(dot(F, u, v).isZero());
    for (const u of s.col) for (const v of s.leftNull) assert.ok(dot(F, u, v).isZero());
    // the relations the page shows: column j of A from the pivot columns, row i of A from the rows of R
    for (const { col, coeffs } of s.columnRelations) {
      const comb = L.col(A, col).map((_, i) => coeffs.reduce((acc, cf, kk) => acc.add(cf.mul(s.col[kk][i])), Q.ZERO));
      assert.equal(S([comb]), S([L.col(A, col)]));
    }
    s.rowRelations.forEach((cf, i) => { const comb = A[0].map((_, j) => cf.reduce((acc, x, kk) => acc.add(x.mul(s.row[kk][j])), Q.ZERO)); assert.equal(S([comb]), S([A[i]])); });
    // complements: a random x splits as (row-space part) + (null-space part)
    const x = Array.from({ length: n }, rq), pr = project(F, s.row, x);
    assert.ok(isZeroV(L.mvec(F, A, pr.perp)), 'x − (its projection onto the row space) is in the null space');
    assert.ok(pr.parallel.every((p, i) => p.add(pr.perp[i]).eq(x[i])));
    for (const u of s.row) assert.ok(dot(F, u, pr.perp).isZero());
    const y = Array.from({ length: m }, rq), pc = project(F, s.col, y);
    assert.ok(isZeroV(L.mvec(F, L.transpose(A), pc.perp)), 'y − (its projection onto the column space) is in the left null space');
  }
  assert.ok(seen.size > 30, `many shapes and ranks covered (${seen.size})`);
});

test('four subspaces: known examples and degenerate cases', () => {
  const z = fourSubspaces(F, L.zeros(F, 2, 3));
  assert.deepEqual([z.rank, z.nullity, z.leftNullity, z.row.length, z.col.length], [0, 3, 2, 0, 0], 'zero matrix: nothing in the row or column space');
  const tall = fourSubspaces(F, [[1, 0], [0, 1], [1, 1]].map((r) => r.map((x) => Q.of(x))));   // full column rank
  assert.deepEqual([tall.rank, tall.nullity, tall.leftNullity], [2, 0, 1]);
  assert.equal(S(tall.leftNull), S([[-1, -1, 1].map((x) => Q.of(x))]));
  const wide = fourSubspaces(F, [[1, 2, 0], [0, 1, 1]].map((r) => r.map((x) => Q.of(x))));      // full row rank
  assert.deepEqual([wide.rank, wide.nullity, wide.leftNullity], [2, 1, 0]);
  assert.equal(S(wide.null), S([[2, -1, 1].map((x) => Q.of(x))]));
  const inv = fourSubspaces(F, [[2, 1, 0], [1, 3, 1], [0, 1, 2]].map((r) => r.map((x) => Q.of(x))));
  assert.deepEqual([inv.rank, inv.nullity, inv.leftNullity], [3, 0, 0]);
  // pivot columns of A, not of R: here R's columns span a different space from A's
  const A = [[1, 2], [2, 4]].map((r) => r.map((x) => Q.of(x))), s = fourSubspaces(F, A);
  assert.equal(S(s.col), S([[1, 2].map((x) => Q.of(x))]), 'column space spanned by (1, 2), a column of A');
  assert.equal(S(L.col(s.R, 0).map((x) => [x])), S([[Q.ONE], [Q.ZERO]]), 'R’s first column is (1, 0), which is not in C(A)');
  assert.equal(L.solve(F, L.fromColumns(s.col), [Q.ONE, Q.ZERO]).status, 'none');
});

// ------------------------------------------------------------------ change of basis

test('change of basis: coordinates reconstruct the vector, similarity keeps the map, dependent bases are refused', () => {
  for (let k = 0; k < 300; k++) {
    let b1 = [rq(), rq()], b2 = [rq(), rq()];
    if (L.rank(F, L.fromColumns([b1, b2])) < 2) { assert.throws(() => basisMatrix(F, [b1, b2]), /dependent/); continue; }
    const P = basisMatrix(F, [b1, b2]), v = [rq(), rq()], A = rmat(2, 2);
    const { coords, check, Pinv } = coordinates(F, P, v);
    assert.equal(S([check]), S([v]), 'P·[v]_B = v');
    assert.equal(S(L.mmul(F, P, Pinv)), S(L.identity(F, 2)));
    const { AB } = inBasis(F, A, P);
    assert.equal(S([L.mvec(F, P, L.mvec(F, AB, coords))]), S([L.mvec(F, A, v)]), 'P·[A]_B·[v]_B = A·v');
    assert.ok(AB[0][0].add(AB[1][1]).eq(A[0][0].add(A[1][1])), 'trace is similarity-invariant');
    assert.ok(L.det(F, AB).eq(L.det(F, A)), 'det is similarity-invariant');
  }
  assert.throws(() => basisMatrix(F, [[Q.ONE, Q.of(2)], [Q.of(2), Q.of(4)]]), /dependent/);
  assert.throws(() => basisMatrix(F, [[Q.ZERO, Q.ZERO], [Q.ONE, Q.ZERO]]), /dependent/);
});

// ------------------------------------------------------------------ eigenvalues

const charAt = (A, x) => L.det(F, [[A[0][0].sub(x), A[0][1]], [A[1][0], A[1][1].sub(x)]]);
// exact arithmetic in Q(√f): numbers u + w√f
const sq = { mul: (x, y, f) => ({ u: x.u.mul(y.u).add(x.w.mul(y.w).mul(Q.of(f))), w: x.u.mul(y.w).add(x.w.mul(y.u)) }), add: (x, y) => ({ u: x.u.add(y.u), w: x.w.add(y.w) }), eq: (x, y) => x.u.eq(y.u) && x.w.eq(y.w) };

test('characteristic polynomial, trace and determinant, exact roots', () => {
  for (let k = 0; k < 400; k++) {
    const A = rmat(2, 2), e = eig2(F, A);
    const [one, mt, D] = e.poly;
    for (let j = 0; j < 3; j++) { const x = rq(); assert.ok(charAt(A, x).eq(x.mul(x).add(mt.mul(x)).add(D)), 'p(λ) = det(A − λI)'); }
    assert.ok(one.eq(Q.ONE) && mt.neg().eq(A[0][0].add(A[1][1])) && D.eq(L.det(F, A)));
    if (e.kind === 'complex') {
      assert.ok(Math.abs(e.values[0].num * 2 - e.t.toNumber()) <= 1e-12 * (1 + Math.abs(e.t.toNumber())));
      assert.ok(Math.abs(e.values[0].num ** 2 + e.values[0].im ** 2 - e.D.toNumber()) <= 1e-9 * (1 + Math.abs(e.D.toNumber())), '|λ|² = det');
      assert.equal(e.spaces.length, 0, 'no real eigenvectors are invented');
      continue;
    }
    const vals = e.kind === 'repeated' ? [e.values[0], e.values[0]] : e.values;
    // trace and determinant from the roots (exactly when rational)
    if (vals.every((v) => v.q)) { assert.ok(vals[0].q.add(vals[1].q).eq(e.t)); assert.ok(vals[0].q.mul(vals[1].q).eq(e.D)); for (const v of vals) assert.ok(charAt(A, v.q).isZero(), 'p(λ) = 0 exactly'); }
    else { const s = vals[0].num + vals[1].num, p = vals[0].num * vals[1].num, sc = 1 + Math.abs(e.t.toNumber()) + Math.abs(e.D.toNumber()); assert.ok(Math.abs(s - e.t.toNumber()) <= 1e-12 * sc && Math.abs(p - e.D.toNumber()) <= 1e-11 * sc * sc); }
  }
});

test('eigenvalues planted in P·diag(λ1, λ2)·P⁻¹ are recovered exactly, with their eigenvectors', () => {
  let distinct = 0, repeatedScalar = 0;
  for (let k = 0; k < 300; k++) {
    const P = rmat(2, 2); if (L.det(F, P).isZero()) continue;
    const l1 = rq(), l2 = R() < 0.2 ? l1 : rq(), A = L.mmul(F, L.mmul(F, P, [[l1, Q.ZERO], [Q.ZERO, l2]]), L.inverse(F, P));
    const e = eig2(F, A);
    if (l1.eq(l2)) { assert.equal(e.kind, 'repeated'); assert.equal(e.geo[0], 2, 'A = λI: the eigenspace is the whole plane'); assert.ok(e.diagR); repeatedScalar++; continue; }
    distinct++;
    assert.equal(e.kind, 'distinct'); assert.ok(e.values.every((v) => v.q), 'rational eigenvalues are exact');
    assert.deepEqual(e.values.map((v) => v.q.toNumber()).sort(), [l1, l2].map((x) => x.toNumber()).sort());
    e.spaces.forEach((sp, i) => { const v = sp.basis[0]; assert.ok(!isZeroV(v), 'never the zero vector'); assert.equal(S([L.mvec(F, A, v)]), S([v.map((x) => x.mul(e.values[i].q))]), 'A·v = λ·v exactly'); });
    assert.ok(e.diagR && !e.defective);
  }
  assert.ok(distinct > 100 && repeatedScalar > 10);
});

test('repeated, defective, complex, zero, identity and symbolic cases', () => {
  // defective: Jordan blocks, conjugated
  for (let k = 0; k < 100; k++) {
    const P = rmat(2, 2); if (L.det(F, P).isZero()) continue;
    const lam = rq(), A = L.mmul(F, L.mmul(F, P, [[lam, Q.ONE], [Q.ZERO, lam]]), L.inverse(F, P)), e = eig2(F, A);
    assert.equal(e.kind, 'repeated'); assert.deepEqual([e.alg[0], e.geo[0]], [2, 1]); assert.ok(e.defective && !e.diagR && !e.diagC);
  }
  const id = eig2(F, M2(1, 0, 0, 1)); assert.deepEqual([id.kind, id.geo[0], id.diagR], ['repeated', 2, true]);
  const z = eig2(F, M2(0, 0, 0, 0)); assert.ok(z.values[0].q.isZero() && z.geo[0] === 2);
  const proj = eig2(F, M2(1, 0, 0, 0)); assert.deepEqual(proj.values.map((v) => String(v.q)), ['1', '0']);
  assert.equal(S([L.mvec(F, M2(1, 0, 0, 0), proj.spaces[1].basis[0])]), S([[Q.ZERO, Q.ZERO]]), 'a zero eigenvalue sends its eigenvector to 0');
  const refl = eig2(F, M2(0, 1, 1, 0)); assert.deepEqual(refl.values.map((v) => String(v.q)), ['1', '−1']);
  const rot = eig2(F, M2(0, -1, 1, 0)); assert.equal(rot.kind, 'complex'); assert.equal(symText(rot.values[0].sym.p, rot.values[0].sym.q, rot.values[0].sym.f, { complex: true }), '±i');
  assert.ok(!rot.diagR && rot.diagC, 'a rotation is diagonalizable over C, not over R');
  const r60 = eig2(F, M2(Q.of(1, 2), Q.of(-1), Q.of(3, 4), Q.of(1, 2))); assert.equal(r60.kind, 'complex');
  // symbolic: [[2, 1], [1, 1]] has eigenvalues (3 ± √5)/2, though every entry is an integer
  const g = eig2(F, M2(2, 1, 1, 1)); assert.equal(g.kind, 'distinct'); assert.ok(g.values.every((v) => v.sym && !v.q));
  assert.equal(symText(g.values[0].sym.p, g.values[0].sym.q, g.values[0].sym.f), '(3 ± √5)/2');
  assert.ok(Math.abs(g.values[0].num - (3 + Math.sqrt(5)) / 2) < 1e-15 && Math.abs(g.values[1].num - (3 - Math.sqrt(5)) / 2) < 1e-15);
  // the symbolic eigenvectors satisfy A·v = λ·v exactly, in Q(√5)
  for (let k = 0; k < 200; k++) {
    const A = rmat(2, 2), e = eig2(F, A);
    if (e.kind !== 'distinct' || e.values[0].q) continue;
    const f = e.spaces[0].f;
    e.spaces.forEach((sp, i) => {
      const s = e.values[i].sym, lam = { u: s.p, w: s.pm === '+' ? s.q : s.q.neg() }, [x, y] = sp.basis[0];
      const k0 = (z) => ({ u: z, w: Q.ZERO });
      const Av = [sq.add(sq.mul(k0(A[0][0]), x, f), sq.mul(k0(A[0][1]), y, f)), sq.add(sq.mul(k0(A[1][0]), x, f), sq.mul(k0(A[1][1]), y, f))];
      assert.ok(sq.eq(Av[0], sq.mul(lam, x, f)) && sq.eq(Av[1], sq.mul(lam, y, f)), 'A·v = λ·v in Q(√f)');
      assert.ok(sp.residual < 1e-14, `floating-point residual ${sp.residual}`);
    });
  }
  // exact square roots
  assert.equal(String(sqrtQ(Q.of(9, 4)).rational), '3/2'); const r = sqrtQ(Q.of(8, 3)); assert.equal(`${r.coef} ${r.f}`, '2/3 6');
  assert.equal(isqrt(10n ** 40n + 1n), 10n ** 20n);
});

test('nearly repeated and cancellation-sensitive eigenvalues, and approximate residuals', () => {
  // nearly repeated: exactly 2 ± 1/100
  const near = eig2(F, M2(2, 1, Q.of(1, 10000), 2)); assert.deepEqual(near.values.map((v) => String(v.q)), ['201/100', '199/100']);
  const nearA = eig2(L.approx(0), [[2, 1], [1e-4, 2]]); assert.equal(nearA.kind, 'distinct');
  assert.ok(Math.abs(nearA.values[0].num - 2.01) < 1e-14 && Math.abs(nearA.values[1].num - 1.99) < 1e-14);
  // cancellation: eigenvalues 10^8 and 10^−8. The naive formula (t − √Δ)/2 loses the small one entirely.
  const t = 1e8 + 1e-8, D = 1, disc = (1e8 - 1e-8) ** 2;
  const naive = (t - Math.sqrt(disc)) / 2, [big, small] = realRoots(t, D, disc);
  assert.ok(Math.abs(naive - 1e-8) / 1e-8 > 0.01, `the naive formula is badly wrong (${naive})`);
  assert.ok(Math.abs(small - 1e-8) / 1e-8 < 1e-12 && Math.abs(big - 1e8) / 1e8 < 1e-15, 'Vieta keeps full precision');
  const canc = eig2(L.approx(0), [[1e8, 1], [0, 1e-8]]);
  assert.ok(Math.abs(canc.values[1].num - 1e-8) / 1e-8 < 1e-12);
  const cancE = eig2(F, M2(Q.of(10 ** 8), 1, 0, Q.of(1, 10 ** 8))); assert.deepEqual(cancE.values.map((v) => String(v.q)), ['100000000', '1/100000000']);
  // approximate mode: residuals at rounding level, scale-aware
  for (let k = 0; k < 300; k++) {
    const sc = 10 ** int(-6, 6), A = [[R() - 0.5, R() - 0.5], [R() - 0.5, R() - 0.5]].map((rw) => rw.map((x) => x * sc));
    const e = eig2(L.approx(0), A);
    if (e.kind === 'complex') { assert.ok(Math.abs(e.values[0].num ** 2 + e.values[0].im ** 2 - (A[0][0] * A[1][1] - A[0][1] * A[1][0])) <= 1e-12 * sc * sc); continue; }
    for (const [i, sp] of e.spaces.entries()) for (const v of sp.basis) assert.ok(residual(A, e.values[Math.min(i, e.values.length - 1)].num, v) < 1e-13, 'scale-aware residual');
  }
  // a numerically repeated eigenvalue is reported with a caveat, never as a certainty
  const rep = eig2(L.approx(0), [[1, 1e-20], [0, 1]]); assert.equal(rep.kind, 'repeated'); assert.match(rep.note, /cannot be told/);
});

test('diagonalization: A = P·D·P⁻¹ exactly, matrix powers, and the refusals', () => {
  let n = 0;
  for (let k = 0; k < 200; k++) {
    const P0 = rmat(2, 2); if (L.det(F, P0).isZero()) continue;
    const l1 = rq(), l2 = rq(); if (l1.eq(l2)) continue;
    const A = L.mmul(F, L.mmul(F, P0, [[l1, Q.ZERO], [Q.ZERO, l2]]), L.inverse(F, P0)), d = diagonalize(F, A);
    assert.ok(d.ok && d.exact);
    assert.equal(S(L.mmul(F, L.mmul(F, d.P, d.D), d.Pinv)), S(A), 'P·D·P⁻¹ = A');
    const kk = int(0, 6), Dk = [[d.D[0][0], Q.ZERO], [Q.ZERO, d.D[1][1]]].map((r, i) => r.map((x, j) => (i === j ? power(F, [[x]], kk)[0][0] : x)));
    assert.equal(S(L.mmul(F, L.mmul(F, d.P, Dk), d.Pinv)), S(power(F, A, kk)), 'A^k = P·D^k·P⁻¹');
    n++;
  }
  assert.ok(n > 80);
  assert.equal(diagonalize(F, M2(1, 1, 0, 1)).why, 'defective');
  assert.equal(diagonalize(F, M2(0, -1, 1, 0)).why, 'complex');
  const irr = diagonalize(F, M2(2, 1, 1, 1)); assert.ok(irr.ok && !irr.exact);
  const back = L.mmul(L.approx(0), L.mmul(L.approx(0), irr.P, irr.D), irr.Pinv);
  assert.ok(Math.hypot(back[0][0] - 2, back[0][1] - 1, back[1][0] - 1, back[1][1] - 1) < 1e-14, 'approximately P·D·P⁻¹ = A');
});

test('isqrt is exact and fast for very large numbers (regression: a float start below the root froze the page)', async () => {
  let s = 777n;
  const next = () => (s = (s * 6364136223846793005n + 1442695040888963407n) % (1n << 64n));
  for (let k = 0; k < 400; k++) {
    const bits = 1 + (k % 1500);
    let n = 0n; while (n.toString(2).length < bits) n = (n << 64n) | next();
    n >>= BigInt(Math.max(0, n.toString(2).length - bits));
    const r = isqrt(n);
    assert.ok(r * r <= n && (r + 1n) * (r + 1n) > n, `isqrt wrong for a ${bits}-bit number`);
    const sq = (r + 3n) * (r + 3n); assert.equal(isqrt(sq), r + 3n);
  }
  // entries at the input limit (40 characters each): finishes in well under a second
  const big = (k) => Q.of(BigInt('9'.repeat(19) + String(k)), BigInt('7'.repeat(18) + '3'));
  const t0 = performance.now();
  const e = eig2(L.EXACT, [[big(1), big(2)], [big(3), big(5)]]);
  assert.ok(performance.now() - t0 < 1000, 'eig2 with 40-character entries took too long');
  assert.equal(e.kind, 'distinct');
  for (const v of e.values) assert.ok(Number.isFinite(v.num));
  for (const sp of e.spaces) for (const x of sp.approx[0]) assert.ok(Number.isFinite(x), 'eigenvector approximations stay finite');
  const { sqrtNum } = await import('../../assets/kv/la/eig2.js');
  for (const k of [10n, 1000n, 2n ** 1200n + 12345n, 3n ** 900n]) assert.ok(Math.abs(sqrtNum(k) / Math.sqrt(Number(k) || Infinity) - 1) < 1e-12 || !Number.isFinite(Number(k)));
  assert.ok(Math.abs(sqrtNum(4n ** 700n) / 2 ** 700 - 1) < 1e-12);
});

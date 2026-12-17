// Independent checks of the linear algebra lab's engine (assets/kv/la/). Each check compares the engine with a
// method that shares none of its code: a separate fraction implementation, determinants by the Leibniz formula
// (sum over permutations), rank as the size of the largest nonzero minor, Cramer's rule, the uniqueness of the
// reduced row echelon form, and floating-point arithmetic. Random cases come from a seeded generator, so every run
// checks the same cases and any failure can be replayed.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Q, LIMITS, LimitError, parseRational, parseExact } from '../../assets/kv/la/rational.js';
import * as L from '../../assets/kv/la/linalg.js';
import { svd2, singularValues, numericFacts, conditioning, EPS } from '../../assets/kv/la/numeric.js';

const F = L.EXACT;
const SEED = 20261211;
function rng(seed) { let a = seed >>> 0; return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
const R = rng(SEED);
const int = (lo, hi) => lo + Math.floor(R() * (hi - lo + 1));
const rq = () => (R() < 0.7 ? Q.of(int(-6, 6)) : Q.of(int(-9, 9), int(1, 6)));
const rmat = (n, m, gen = rq) => Array.from({ length: n }, () => Array.from({ length: m }, gen));
const ri = () => Q.of(int(-4, 4));
const S = (M) => M.map((r) => r.map(String).join(' ')).join(' | ');

// ---- an independent fraction implementation: [n, d] BigInt pairs, reduced by a different gcd ----
const bgcd = (a, b) => { a = a < 0n ? -a : a; b = b < 0n ? -b : b; if (!b) return a; return bgcd(b, a % b); };
const fr = (n, d) => { if (d < 0n) { n = -n; d = -d; } const g = bgcd(n, d) || 1n; return [n / g, d / g]; };
const fadd = (x, y) => fr(x[0] * y[1] + y[0] * x[1], x[1] * y[1]);
const fmul = (x, y) => fr(x[0] * y[0], x[1] * y[1]);
const same = (q, f) => q.n === f[0] && q.d === f[1];

// ---- reference determinant: Leibniz formula, sum over all permutations ----
function perms(n) { if (n === 1) return [[0]]; const out = []; for (const p of perms(n - 1)) for (let k = 0; k < n; k++) out.push([...p.slice(0, k), n - 1, ...p.slice(k)]); return out; }
function parity(p) { let s = 1; const seen = p.map(() => false); for (let i = 0; i < p.length; i++) { if (seen[i]) continue; let j = i, len = 0; while (!seen[j]) { seen[j] = true; j = p[j]; len++; } if (len % 2 === 0) s = -s; } return s; }
function leibniz(A) { const n = A.length; let d = Q.ZERO; for (const p of perms(n)) { let t = Q.of(parity(p)); for (let i = 0; i < n; i++) t = t.mul(A[i][p[i]]); d = d.add(t); } return d; }
// ---- reference rank: largest k with a nonzero k×k minor ----
function combos(n, k, start = 0) { if (k === 0) return [[]]; const out = []; for (let i = start; i <= n - k; i++) for (const c of combos(n, k - 1, i + 1)) out.push([i, ...c]); return out; }
function rankByMinors(A) {
  for (let k = Math.min(A.length, A[0].length); k > 0; k--)
    for (const rs of combos(A.length, k)) for (const cs of combos(A[0].length, k)) if (!leibniz(rs.map((i) => cs.map((j) => A[i][j]))).isZero()) return k;
  return 0;
}
// A random matrix of rank at most r (product of n×r and r×m integer matrices).
const lowRank = (n, m, r) => (r === 0 ? L.zeros(F, n, m) : L.mmul(F, rmat(n, r, ri), rmat(r, m, ri)));
// A random invertible matrix: a product of random elementary matrices.
function randomInvertible(n) { let E = L.identity(F, n); for (let k = 0; k < 3 * n; k++) { const i = int(0, n - 1); let j = int(0, n - 1); if (j === i) j = (i + 1) % n; const op = [{ op: 'swap', i, j }, { op: 'scale', i, c: Q.of([1, -1, 2, -2, 3][int(0, 4)], [1, 2, 3][int(0, 2)]) }, { op: 'add', i, j, c: rq().add(Q.of(1, 7)) }][int(0, 2)]; if (n === 1 && op.op !== 'scale') continue; E = L.mmul(F, L.elementary(F, n, op), E); } return E; }

test('exact rationals: field laws, agreement with a separate fraction implementation, and floats', () => {
  for (let k = 0; k < 3000; k++) {
    const a = rq(), b = rq(), c = rq();
    assert.ok(same(a.add(b), fadd([a.n, a.d], [b.n, b.d])), `${a}+${b}`);
    assert.ok(same(a.mul(b), fmul([a.n, a.d], [b.n, b.d])), `${a}·${b}`);
    assert.ok(a.add(b).eq(b.add(a)) && a.mul(b).eq(b.mul(a)));
    assert.ok(a.add(b).add(c).eq(a.add(b.add(c))) && a.mul(b).mul(c).eq(a.mul(b.mul(c))));
    assert.ok(a.mul(b.add(c)).eq(a.mul(b).add(a.mul(c))), 'distributive');
    assert.ok(a.sub(a).isZero() && a.add(a.neg()).isZero());
    if (!b.isZero()) assert.ok(a.div(b).mul(b).eq(a));
    assert.ok(Math.abs(a.add(b).toNumber() - (a.toNumber() + b.toNumber())) < 1e-12);
    assert.equal(a.cmp(b), Math.sign(a.toNumber() - b.toNumber()) || 0);
    assert.equal(bgcd(a.n, a.d), 1n, 'always in lowest terms'); assert.ok(a.d > 0n);
  }
  assert.ok(Q.parse('0.1').add(Q.parse('0.2')).eq(Q.parse('3/10')), '0.1 + 0.2 is exactly 3/10');
  assert.equal(String(Q.parse('-6/8')), '−3/4');
  assert.equal(Q.parse('3/8').toExactDecimal(), '0.375');
  assert.equal(Q.parse('1/3').toExactDecimal(), null, '1/3 has no terminating decimal');
  assert.equal(Q.of(10n ** 400n, 3n * 10n ** 399n).toNumber(), 10 / 3, 'huge parts still convert');
});

test('reading typed numbers and exact expressions; refusing what is not rational or is too big', () => {
  const ok = { '7': '7', '-7': '−7', '+7': '7', '−7': '−7', '3/4': '3/4', '-3/4': '−3/4', '3/-4': '−3/4', '6/8': '3/4', '0.125': '1/8', '.5': '1/2', '5.': '5', '-2.5e3': '−2500', '1e-3': '1/1000', ' 12 ': '12', '0/5': '0' };
  for (const [t, v] of Object.entries(ok)) { const r = parseRational(t); assert.ok(r.ok, t); assert.equal(String(r.value), v, t); }
  for (const t of ['', 'abc', '3/0', '1/2/3', '1..2', '--3', '0x10', 'NaN', 'Infinity', '1e999', '9'.repeat(40), '1,5', '.', 'e5']) assert.ok(!parseRational(t).ok, t);
  const ex = { '(1/3 + 1/6)*2': '1', '2^-3': '1/8', '-2^2': '−4', '(-2)^2': '4', '2(3+1)': '8', '3 ÷ 4 × 2': '3/2', '1/(1/2)': '2', '0.5 - 1/2': '0' };
  for (const [t, v] of Object.entries(ex)) { const r = parseExact(t); assert.ok(r.ok, t); assert.equal(String(r.value), v, t); }
  for (const t of ['sqrt(2)', 'cos(30)', 'pi', '2π', '√2']) assert.deepEqual(parseExact(t), { ok: false, inexact: true }, t);
  for (const t of ['1/0', '(1+2', '2^(1/2)', '2^99', '1+', ')(', '1 ; 2', '((((((((((((((1))))))))))))))']) { const r = parseExact(t); assert.ok(!r.ok && !r.inexact && r.error, `${t}: ${JSON.stringify(r)}`); }
  const saved = LIMITS.bits; LIMITS.bits = 64;
  try { assert.throws(() => Q.of(2n ** 70n), LimitError); assert.throws(() => Q.of(2n ** 40n).mul(Q.of(2n ** 40n)), LimitError); } finally { LIMITS.bits = saved; }
  assert.ok(Q.of(2n ** 70n), 'limit restored');
});

test('vectors and matrix products: identities, against a direct triple loop', () => {
  for (let k = 0; k < 300; k++) {
    const n = int(1, 4), m = int(1, 4), p = int(1, 4), q = int(1, 3);
    const A = rmat(n, m), B = rmat(m, p), C = rmat(p, q), B2 = rmat(m, p);
    const direct = Array.from({ length: n }, (_, i) => Array.from({ length: p }, (_, j) => { let s = Q.ZERO; for (let t = 0; t < m; t++) s = s.add(A[i][t].mul(B[t][j])); return s; }));
    assert.ok(L.meq(F, L.mmul(F, A, B), direct));
    assert.ok(L.meq(F, L.mmul(F, L.mmul(F, A, B), C), L.mmul(F, A, L.mmul(F, B, C))), 'associative');
    assert.ok(L.meq(F, L.mmul(F, A, L.madd(F, B, B2)), L.madd(F, L.mmul(F, A, B), L.mmul(F, A, B2))), 'distributive');
    assert.ok(L.meq(F, L.transpose(L.mmul(F, A, B)), L.mmul(F, L.transpose(B), L.transpose(A))), '(AB)ᵀ = BᵀAᵀ');
    assert.ok(L.meq(F, L.mmul(F, L.identity(F, n), A), A) && L.meq(F, L.mmul(F, A, L.identity(F, m)), A));
    const u = rmat(1, m)[0], v = rmat(1, m)[0], c = rq(), d = rq();
    assert.ok(L.vadd(F, u, v).every((x, i) => x.eq(L.vadd(F, v, u)[i])));
    const lhs = L.mvec(F, A, L.vadd(F, L.vscale(F, c, u), L.vscale(F, d, v))), rhs = L.vadd(F, L.vscale(F, c, L.mvec(F, A, u)), L.vscale(F, d, L.mvec(F, A, v)));
    assert.ok(lhs.every((x, i) => x.eq(rhs[i])), 'A(cu + dv) = cAu + dAv: linearity');
    assert.ok(L.mvec(F, A, u).every((x, i) => x.eq(L.combination(F, u, L.transpose(A))[i])), 'A·u is the combination of the columns of A with weights u');
  }
  assert.throws(() => L.mmul(F, rmat(2, 3), rmat(2, 3)), /Cannot multiply a 2×3 matrix by a 2×3/);
});

test('determinants: elimination agrees with the Leibniz formula, and the product and transpose rules hold', () => {
  for (let k = 0; k < 400; k++) {
    const n = int(1, 5), A = R() < 0.25 ? lowRank(n, n, int(0, n - 1)) : rmat(n, n), B = rmat(n, n);
    const d = L.det(F, A);
    assert.ok(d.eq(leibniz(A)), `${S(A)}: ${d} vs ${leibniz(A)}`);
    assert.ok(L.det(F, L.mmul(F, A, B)).eq(d.mul(L.det(F, B))), 'det(AB) = det A · det B');
    assert.ok(L.det(F, L.transpose(A)).eq(d), 'det Aᵀ = det A');
    if (n > 1) {
      const i = int(0, n - 1), j = (i + 1) % n, c = rq().abs().add(Q.ONE);
      assert.ok(L.det(F, L.applyOp(F, A, { op: 'swap', i, j })).eq(d.neg()), 'a swap flips the sign');
      assert.ok(L.det(F, L.applyOp(F, A, { op: 'scale', i, c })).eq(d.mul(c)), 'scaling a row scales det');
      assert.ok(L.det(F, L.applyOp(F, A, { op: 'add', i, j, c })).eq(d), 'adding a multiple of a row keeps det');
    }
  }
  assert.equal(String(L.det(F, [[Q.of(1), Q.of(2)], [Q.of(3), Q.of(4)]])), '−2');
  assert.throws(() => L.det(F, rmat(2, 3)), /square/);
});

test('rank: elimination agrees with the largest nonzero minor; rank A = rank Aᵀ; rank–nullity', () => {
  for (let k = 0; k < 250; k++) {
    const n = int(1, 4), m = int(1, 5), A = R() < 0.5 ? lowRank(n, m, int(0, Math.min(n, m))) : rmat(n, m);
    const r = L.rank(F, A);
    assert.equal(r, rankByMinors(A), S(A));
    assert.equal(L.rank(F, L.transpose(A)), r, 'row rank = column rank');
    assert.equal(r + L.nullspace(F, A).basis.length, m, 'rank + nullity = number of columns');
  }
});

test('reduced row echelon form: the right shape, reached by the recorded row operations, and unique', () => {
  for (let k = 0; k < 300; k++) {
    const n = int(1, 5), m = int(1, 6), A = R() < 0.5 ? lowRank(n, m, int(0, Math.min(n, m))) : rmat(n, m);
    const { R: Rr, pivots, steps } = L.rref(F, A);
    assert.ok(L.isRREF(F, Rr), `not RREF: ${S(Rr)}`);
    assert.ok(L.isREF(F, L.ref(F, A).R), 'REF has the echelon shape');
    // Replaying the recorded operations on A gives R, and so does E·A with E the product of the elementary matrices.
    let M = A, E = L.identity(F, n);
    for (const s of steps) { M = L.applyOp(F, M, s); E = L.mmul(F, L.elementary(F, n, s), E); }
    assert.ok(L.meq(F, M, Rr) && L.meq(F, L.mmul(F, E, A), Rr), 'R = E·A');
    assert.ok(!L.det(F, E).isZero(), 'E is invertible, so A and R are row equivalent');
    // Every operation can be undone.
    let back = Rr; for (const s of [...steps].reverse()) back = L.applyOp(F, back, L.inverseOp(F, s));
    assert.ok(L.meq(F, back, A), 'undoing every step returns A');
    // Uniqueness: any matrix row equivalent to A (P·A, P invertible) has the same RREF.
    const P = randomInvertible(n);
    assert.ok(L.meq(F, L.rref(F, L.mmul(F, P, A)).R, Rr), 'RREF(P·A) = RREF(A)');
    // The pivots are the columns where the rank grows, read independently from the columns of A.
    const grow = []; for (let j = 0; j < m; j++) if (L.rank(F, A.map((r) => r.slice(0, j + 1))) > grow.length) grow.push(j);
    assert.deepEqual(pivots, grow);
  }
  const bad = L.echelonCheck(F, [[0, 1], [1, 0]].map((r) => r.map((x) => Q.of(x))));
  assert.ok(!bad.ok && /not to the right/.test(bad.problems[0]));
  const notReduced = L.echelonCheck(F, [[2, 1], [0, 1]].map((r) => r.map((x) => Q.of(x))), { reduced: true });
  assert.ok(!notReduced.ok && notReduced.problems.some((p) => /not 1/.test(p)) && notReduced.problems.some((p) => /another nonzero/.test(p)));
  assert.throws(() => L.applyOp(F, [[Q.ONE]], { op: 'scale', i: 0, c: Q.ZERO }), /not allowed/);
  assert.throws(() => L.applyOp(F, [[Q.ONE], [Q.ONE]], { op: 'add', i: 0, j: 0, c: Q.ONE }), /different row/);
});

test('inverses and invertibility: A·A⁻¹ = I exactly, and A⁻¹ exists exactly when det A ≠ 0', () => {
  for (let k = 0; k < 300; k++) {
    const n = int(1, 5), A = R() < 0.3 ? lowRank(n, n, int(0, n - 1)) : rmat(n, n), inv = L.inverse(F, A), d = L.det(F, A);
    assert.equal(inv === null, d.isZero(), S(A));
    if (inv) {
      assert.ok(L.meq(F, L.mmul(F, A, inv), L.identity(F, n)) && L.meq(F, L.mmul(F, inv, A), L.identity(F, n)));
      assert.ok(L.det(F, inv).mul(d).isOne(), 'det A⁻¹ = 1/det A');
      assert.equal(L.rank(F, A), n);
    }
  }
});

test('null, column and row spaces; independence and bases', () => {
  for (let k = 0; k < 250; k++) {
    const n = int(1, 4), m = int(1, 5), A = R() < 0.6 ? lowRank(n, m, int(0, Math.min(n, m))) : rmat(n, m), r = L.rank(F, A);
    const ns = L.nullspace(F, A).basis;
    for (const v of ns) assert.ok(L.isZeroVector(F, L.mvec(F, A, v)), 'A·v = 0');
    if (ns.length) assert.equal(L.rank(F, L.fromColumns(ns)), ns.length, 'null-space basis is independent');
    const cs = L.colspace(F, A).basis;
    assert.equal(cs.length, r);
    if (r) {
      assert.equal(L.rank(F, L.fromColumns(cs)), r, 'pivot columns are independent');
      for (let j = 0; j < m; j++) assert.notEqual(L.solve(F, L.fromColumns(cs), L.col(A, j)).status, 'none', 'every column of A is in their span');
    }
    const rs = L.rowspace(F, A).basis;
    assert.equal(rs.length, r);
    for (const row of A) assert.notEqual(r ? L.solve(F, L.transpose(rs), row).status : 'unique', 'none', 'every row of A is in the row space');
    // Independence of a list of vectors
    const vecs = Array.from({ length: int(1, 4) }, () => rmat(1, int(2, 3))[0]); const len = vecs[0].length; vecs.forEach((v, i) => { vecs[i] = v.slice(0, len).concat(Array(Math.max(0, len - v.length)).fill(Q.ZERO)).slice(0, len); });
    if (R() < 0.4 && vecs.length > 1) vecs[vecs.length - 1] = L.vadd(F, L.vscale(F, rq(), vecs[0]), L.vscale(F, rq(), vecs[1 % vecs.length]));
    const ind = L.independence(F, vecs);
    assert.equal(ind.independent, L.rank(F, L.fromColumns(vecs)) === vecs.length);
    if (!ind.independent) { assert.ok(!L.isZeroVector(F, ind.dependency)); assert.ok(L.isZeroVector(F, L.combination(F, ind.dependency, vecs)), 'a nontrivial combination equal to 0'); }
    const bs = L.basisFrom(F, vecs);
    assert.equal(bs.dimension, L.rank(F, L.fromColumns(vecs)));
    if (bs.dimension) for (const v of vecs) assert.notEqual(L.solve(F, L.fromColumns(bs.basis), v).status, 'none', 'the chosen vectors span the rest');
  }
  // In the plane, three vectors are always dependent; two parallel vectors are dependent.
  assert.equal(L.independence(F, [[1, 0], [0, 1], [1, 1]].map((v) => v.map((x) => Q.of(x)))).independent, false);
  assert.equal(L.independence(F, [[1, 2], [-2, -4]].map((v) => v.map((x) => Q.of(x)))).independent, false);
  assert.equal(L.independence(F, [[0, 0]].map((v) => v.map((x) => Q.of(x)))).independent, false, 'the zero vector alone is dependent');
});

test('systems: the engine agrees with Cramer\'s rule and with rank tests for consistency', () => {
  let seen = { none: 0, unique: 0, infinite: 0 };
  for (let k = 0; k < 400; k++) {
    const n = int(1, 4), m = int(1, 4);
    const A = R() < 0.5 ? lowRank(n, m, int(0, Math.min(n, m))) : rmat(n, m);
    const b = R() < 0.5 ? L.mvec(F, A, rmat(1, m)[0]) : rmat(1, n)[0];
    const s = L.solve(F, A, b);
    seen[s.status]++;
    const rA = L.rank(F, A), rAb = L.rank(F, A.map((r, i) => [...r, b[i]]));
    assert.equal(s.status === 'none', rA < rAb, 'consistent exactly when rank A = rank [A|b]');
    if (s.status !== 'none') {
      assert.ok(L.mvec(F, A, s.particular).every((x, i) => x.eq(b[i])), 'A·x = b');
      assert.equal(s.status === 'unique', rA === m);
      for (const v of s.nullBasis) { const y = L.vadd(F, s.particular, L.vscale(F, rq(), v)); assert.ok(L.mvec(F, A, y).every((x, i) => x.eq(b[i])), 'x + t·v also solves it'); }
    }
    if (n === m && !L.det(F, A).isZero()) {
      const d = L.det(F, A);
      const cramer = Array.from({ length: m }, (_, j) => L.det(F, A.map((r, i) => r.map((x, c) => (c === j ? b[i] : x)))).div(d));
      assert.ok(cramer.every((x, i) => x.eq(s.particular[i])), 'Cramer\'s rule');
    }
  }
  assert.ok(seen.none > 20 && seen.unique > 20 && seen.infinite > 20, JSON.stringify(seen));
});

test('augmented matrices: the RREF of [A | b] has a pivot in the last column exactly when A·x = b has no solution', () => {
  // A fixed case, worked by hand: x + y + z = 2, x + 2y + 3z = 5, 2x + 3y + 4z = 9 (the lab's "No solution" example).
  const M = [[1, 1, 1, 2], [1, 2, 3, 5], [2, 3, 4, 9]].map((r) => r.map((x) => Q.of(x)));
  const full = L.rowReduce(F, M, { mode: 'rref' }), coefOnly = L.rowReduce(F, M, { mode: 'rref', cols: 3 });
  assert.equal(S(full.R), S([[1, 0, -1, 0], [0, 1, 2, 0], [0, 0, 0, 1]].map((r) => r.map((x) => Q.of(x)))), 'textbook RREF of [A | b]');
  assert.deepEqual(full.pivots, [0, 1, 3]);
  assert.equal(S(coefOnly.R), S([[1, 0, -1, -1], [0, 1, 2, 3], [0, 0, 0, 2]].map((r) => r.map((x) => Q.of(x)))));
  assert.ok(L.isRREF(F, full.R) && !L.isRREF(F, coefOnly.R), 'stopping at the coefficient part is not the RREF of [A | b]');
  assert.ok(L.isRREF(F, coefOnly.R, 3), '…although its coefficient part is in RREF');
  // Random systems: last column a pivot column ⇔ no solution; consistent systems reduce the same either way, and
  // the coefficient part of rref([A | b]) is rref(A).
  let seen = { none: 0, some: 0 };
  for (let k = 0; k < 300; k++) {
    const n = int(1, 5), m = int(1, 4);
    const A = R() < 0.5 ? lowRank(n, m, int(0, Math.min(n, m))) : rmat(n, m);
    const b = R() < 0.5 ? L.mvec(F, A, rmat(1, m)[0]) : rmat(1, n)[0];
    const Ab = A.map((r, i) => [...r, b[i]]);
    const f = L.rowReduce(F, Ab, { mode: 'rref' }), s = L.solve(F, A, b);
    assert.equal(f.pivots.includes(m), s.status === 'none', 'pivot in the last column exactly when inconsistent');
    assert.equal(S(f.R.map((r) => r.slice(0, m))), S(L.rref(F, A).R), 'the coefficient part of rref([A|b]) is rref(A)');
    if (s.status !== 'none') assert.equal(S(f.R), S(L.rowReduce(F, Ab, { mode: 'rref', cols: m }).R));
    seen[s.status === 'none' ? 'none' : 'some']++;
  }
  assert.ok(seen.none > 30 && seen.some > 30, JSON.stringify(seen));
});

test('2×2 transformations: area scaling and orientation by the shoelace formula; kernel and image', () => {
  const shoelace = (P) => P.reduce((s, p, i) => s.add(p[0].mul(P[(i + 1) % P.length][1]).sub(P[(i + 1) % P.length][0].mul(p[1]))), Q.ZERO).div(Q.of(2));
  const house = [[0, 0], [2, 0], [2, 1], [1, 2], [0, 1]].map((p) => p.map((x) => Q.of(x)));
  for (let k = 0; k < 500; k++) {
    const A = R() < 0.25 ? lowRank(2, 2, int(0, 1)) : rmat(2, 2), info = L.describe2x2(F, A), image = house.map((p) => L.mvec(F, A, p));
    assert.ok(shoelace(image).eq(info.det.mul(shoelace(house))), 'signed area scales by det A');
    const sq = [[0, 0], [1, 0], [1, 1], [0, 1]].map((p) => L.mvec(F, A, p.map((x) => Q.of(x))));
    assert.ok(shoelace(sq).eq(info.det), 'the unit square becomes a parallelogram of signed area det A');
    assert.equal(info.orientation, info.rank < 2 ? 0 : info.det.sign());
    assert.ok(L.meq(F, A.map((r) => [r[0]]), L.mvec(F, A, [Q.ONE, Q.ZERO]).map((x) => [x])), 'column 1 is where (1, 0) lands');
    assert.equal(info.kernel.length, 2 - info.rank);
    assert.equal(info.image.length, info.rank);
    for (const v of info.kernel) assert.ok(L.isZeroVector(F, L.mvec(F, A, v)));
    if (info.invertible) assert.ok(L.meq(F, L.mmul(F, A, info.inverse), L.identity(F, 2)));
    else assert.equal(info.inverse, null);
  }
});

test('approximate arithmetic agrees with exact arithmetic, and is labelled as approximate', () => {
  for (let k = 0; k < 200; k++) {
    const n = int(1, 4), m = int(1, 5), A = R() < 0.5 ? lowRank(n, m, int(0, Math.min(n, m))) : rmat(n, m);
    const An = A.map((r) => r.map((x) => x.toNumber())), G = L.approxFor(An);
    const ex = L.rref(F, A), ap = L.rref(G, An);
    assert.equal(ap.exact, false); assert.equal(ex.exact, true);
    assert.equal(ap.rank, ex.rank, S(A));
    assert.deepEqual(ap.pivots, ex.pivots);
    ap.R.forEach((r, i) => r.forEach((x, j) => assert.ok(Math.abs(x - ex.R[i][j].toNumber()) < 1e-8, `${x} vs ${ex.R[i][j]}`)));
    if (n === m) assert.ok(Math.abs(L.det(G, An) - L.det(F, A).toNumber()) < 1e-8 * Math.max(1, Math.abs(L.det(F, A).toNumber())));
  }
  const t = Math.PI / 6, rot = [[Math.cos(t), -Math.sin(t)], [Math.sin(t), Math.cos(t)]], G = L.approxFor(rot);
  assert.ok(Math.abs(L.det(G, rot) - 1) < 1e-12, 'a rotation keeps area: det = 1 within rounding');
  assert.equal(L.describe2x2(G, rot).exact, false);
});

test('degenerate and limit cases', () => {
  const z = (r, c) => L.zeros(F, r, c);
  assert.equal(L.rank(F, z(3, 4)), 0);
  assert.equal(L.nullspace(F, z(2, 3)).basis.length, 3);
  assert.ok(L.isRREF(F, z(2, 2)));
  assert.ok(L.det(F, z(3, 3)).isZero());
  assert.equal(String(L.det(F, [[Q.of(-5)]])), '−5');
  assert.equal(String(L.inverse(F, [[Q.of(4)]])[0][0]), '1/4');
  assert.equal(L.inverse(F, [[Q.ZERO]]), null);
  const zi = L.describe2x2(F, z(2, 2)); assert.equal(zi.rank, 0); assert.equal(zi.kernel.length, 2); assert.equal(zi.image.length, 0);
  assert.equal(L.solve(F, z(2, 2), [Q.ZERO, Q.ONE]).status, 'none');
  assert.equal(L.solve(F, z(2, 2), [Q.ZERO, Q.ZERO]).status, 'infinite');
  assert.throws(() => L.check([]), /at least one row/);
  assert.throws(() => L.check([[1, 2], [3]]), /same number/);
  assert.throws(() => L.rank(F, z(9, 3)), LimitError);
  assert.throws(() => L.rank(F, z(3, 10)), LimitError);
  assert.ok(L.rank(F, rmat(8, 9)) <= 8, 'the largest allowed size, 8×9, works');
  assert.ok(L.inverse(F, randomInvertible(8)), '8×8 inverse works');
  // Growth guard: a matrix whose exact entries grow huge stops with a LimitError instead of hanging.
  const saved = LIMITS.bits; LIMITS.bits = 40;
  try { assert.throws(() => L.det(F, Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => Q.of(1, i + j + 1)))), LimitError); } finally { LIMITS.bits = saved; }
  const hilbert = Array.from({ length: 6 }, (_, i) => Array.from({ length: 6 }, (_, j) => Q.of(1, i + j + 1)));
  assert.equal(String(L.det(F, hilbert)), '1/186313420339200000', 'the 6×6 Hilbert matrix, exactly');
});

// ------------------------------------------------------------------ Milestone 2C: numerical stability

test('exact to floating point: huge numerators and denominators, subnormals, overflow and underflow', () => {
  const B = (x) => BigInt(x), P10 = (k) => 10n ** BigInt(k), P2 = (k) => 2n ** BigInt(k);
  const close = (x, y) => Math.abs(x - y) <= 2 * EPS * Math.abs(y);
  assert.ok(close(Q.of(P10(400), 3n * P10(399)).toNumber(), 10 / 3), 'both parts beyond doubles, ratio finite: no Infinity/Infinity');
  assert.ok(close(Q.of(-(P2(1100) + 1n), P2(1100)).toNumber(), -1));
  assert.equal(Q.of(1n, P2(1070)).toNumber(), 2 ** -1070, 'a subnormal is kept (was 0 before 2C)');
  assert.ok(close(Q.of(1n, 3n * P2(1060)).toNumber(), 2 ** -1060 / 3) || Math.abs(Q.of(1n, 3n * P2(1060)).toNumber() - 2 ** -1060 / 3) <= 2 ** -1074);
  assert.equal(Q.of(1n, P10(400)).toNumber(), 0, 'below the smallest double: underflows to 0');
  assert.equal(Q.of(P10(310)).toNumber(), Infinity, 'above the largest double: Infinity, which callers must report');
  assert.equal(Q.of(-P10(310)).toNumber(), -Infinity);
  assert.ok(close(Q.of(3n * P2(1022)).toNumber(), 1.5 * 2 ** 1023), 'the top of the double range');
  for (let k = 0; k < 300; k++) {   // ordinary fractions: identical to the old direct division
    const n = B(int(-1e6, 1e6)), d = B(int(1, 1e6));
    assert.equal(Q.of(n, d).toNumber(), Number(n) / Number(d));
  }
  for (let k = 0; k < 200; k++) {   // random huge fractions against a reference computed through decimal strings
    const e1 = int(300, 700), e2 = int(300, 700), n = B(int(1, 9e6)) * P10(e1), d = B(int(1, 9e6)) * P10(e2);
    const ref = Number(String(n / P10(e1))) / Number(String(d / P10(e2))) * 10 ** (e1 - e2);
    const got = Q.of(n, d).toNumber();
    if (Math.abs(e1 - e2) < 280) assert.ok(Math.abs(got - ref) <= 1e-12 * Math.abs(ref), `${n}/${d}`);
  }
});

test('size limits: inverses use an internal [A | I], and the limits agree', () => {
  assert.ok(L.inverse(F, randomInvertible(8)), '8×8 inverse (internally 8×16) works');
  assert.throws(() => L.inverse(F, L.identity(F, 9)), LimitError, '9×9 is refused before any work');
  assert.throws(() => L.det(F, L.identity(F, 9)), LimitError);
  const A = randomInvertible(8), Ai = L.inverse(F, A);
  assert.ok(L.meq(F, L.mmul(F, A, Ai), L.identity(F, 8)), 'and the 8×8 inverse is right');
});

test('singular values: two independent methods agree, and match |det| and the Frobenius norm', () => {
  for (let k = 0; k < 400; k++) {
    const sc = 10 ** int(-6, 6), A = [[R() - 0.5, R() - 0.5], [R() - 0.5, R() - 0.5]].map((r) => r.map((x) => x * sc));
    const [[a, b], [c, d]] = A, s2 = svd2(a, b, c, d).s, sj = singularValues(A);
    // reference: eigenvalues of AᵀA from its trace and determinant
    const t = a * a + b * b + c * c + d * d, det = a * d - b * c, disc = Math.sqrt(Math.max(0, t * t - 4 * det * det));
    const ref1 = Math.sqrt((t + disc) / 2);
    assert.ok(Math.abs(s2[0] - ref1) <= 1e-12 * ref1 && Math.abs(sj[0] - ref1) <= 1e-12 * ref1, 'largest singular value');
    assert.ok(Math.abs(s2[0] * s2[1] - Math.abs(det)) <= 1e-12 * s2[0] * s2[0], 'σ1·σ2 = |det|');
    assert.ok(Math.abs(sj[1] - s2[1]) <= 1e-9 * s2[0], 'Jacobi and closed form agree');
  }
  for (let k = 0; k < 100; k++) {
    const m = int(1, 6), n = int(1, 6), A = Array.from({ length: m }, () => Array.from({ length: n }, () => R() * 2 - 1));
    const s = singularValues(A), fro2 = A.flat().reduce((x, y) => x + y * y, 0);
    assert.ok(Math.abs(s.reduce((x, y) => x + y * y, 0) - fro2) <= 1e-12 * fro2, 'Σσ² = ‖A‖F²');
    if (m === n) { const dt = Math.abs(L.det(L.approx(0), A)); assert.ok(Math.abs(s.reduce((x, y) => x * y, 1) - dt) <= 1e-10 * Math.max(1, dt), 'Πσ = |det A|'); }
  }
  // the exact determinant keeps σ_min accurate when it is tiny: [[1, 1], [1, 1 + 10^−12]]
  const tiny = svd2(1, 1, 1, 1 + 1e-12, { det: Q.of(1, 10 ** 12).toNumber() });
  assert.ok(Math.abs(tiny.s[1] - 5e-13) <= 1e-15 * 5e-13 * 1e3, `σ_min ${tiny.s[1]}`);
});

test('numerical rank and conditioning: the brief\'s examples, scale invariance, known condition numbers', () => {
  const rk = (A) => numericFacts(A).rank, fa = (A) => L.approxFor(A);
  // the brief's examples (as floating-point matrices; typed as numbers, the pages compute them exactly)
  assert.equal(rk([[1e12, 0], [0, 1]]), 2, '[[1e12, 0], [0, 1]] has numerical rank 2 (the old tolerance said 1)');
  assert.equal(L.describe2x2(fa([[1e12, 0], [0, 1]]), [[1e12, 0], [0, 1]]).rank, 2);
  assert.equal(rk([[1, 0], [0, 1e-8]]), 2);
  assert.equal(numericFacts([[1, 0], [0, 1e-8]]).conditioning.level, 'severe', 'perpendicular columns, κ = 10^8');
  assert.equal(rk([[1e-12, 0], [0, 1e-12]]), 2, 'a tiny multiple of I is not the zero matrix (the old tolerance said it was)');
  assert.equal(numericFacts([[1e-12, 0], [0, 1e-12]]).conditioning.level, 'well');
  assert.equal(L.describe2x2(fa([[1e-12, 0], [0, 1e-12]]), [[1e-12, 0], [0, 1e-12]]).rank, 2);
  // large and small together: exactly singular in exact arithmetic; numerically singular, never "proved" singular
  const mix = [[1e12, 1], [1, 1e-12]];
  assert.equal(L.rank(F, [[Q.of(10 ** 12), Q.ONE], [Q.ONE, Q.of(1, 10 ** 12)]]), 1, 'exact: det = 1 − 1 = 0');
  assert.equal(numericFacts(mix).rank, 1); assert.equal(numericFacts(mix).conditioning.level, 'singular');
  // nearly dependent rows: representable, so numerically rank 2 but severely ill-conditioned
  assert.equal(rk([[1, 1], [1, 1 + 1e-10]]), 2);
  assert.equal(numericFacts([[1, 1], [1, 1 + 1e-10]]).conditioning.level, 'severe');
  assert.equal(rk([[1, 1], [1, 1 + 1e-17]]), 1, '1 + 10^−17 is 1 in double precision');
  // exactly singular matrices, stored exactly as doubles (integer entries times one power of 2), stay rank-deficient:
  // the SVD's own rounding stays below the tolerance. (Scaling by powers of 10 would round each entry and make the
  // stored matrix genuinely nonsingular; that is the input error the brief's "finite precision" caveat is about.)
  for (let k = 0; k < 200; k++) {
    const r = int(1, 3), n = int(r + 1, 5), e = int(-30, 30), A = lowRank(n, n, r).map((row) => row.map((x) => x.toNumber() * 2 ** e));
    assert.ok(numericFacts(A).rank <= r, 'never more than the exact rank');
  }
  // uniform scaling changes no numerical rank, condition number or level
  for (let k = 0; k < 200; k++) {
    const n = int(2, 5), A = Array.from({ length: n }, () => Array.from({ length: n }, () => R() * 2 - 1));
    if (R() < 0.3) A[n - 1] = A[0].map((x, j) => x + 1e-9 * A[1][j]);   // nearly dependent rows
    const base = numericFacts(A);
    for (const e of [-15, -6, 6, 15]) {
      const B = A.map((r) => r.map((x) => x * 10 ** e)), f = numericFacts(B);
      assert.equal(f.rank, base.rank, 'rank'); assert.equal(f.conditioning.level, base.conditioning.level, 'level');
      // σ_min, and so κ, is known only to about EPS·κ relatively (rounding is relative to σ_max): the expected accuracy
      if (Number.isFinite(base.cond) && base.cond < 1e12) assert.ok(Math.abs(f.cond - base.cond) <= (1e-9 + 100 * EPS * base.cond) * base.cond, 'κ');
    }
  }
  // ill-conditioned classics: 2-norm condition numbers of Hilbert matrices (published values)
  const H = (n) => Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_, j) => 1 / (i + j + 1)));
  for (const [n, kappa] of [[3, 524.0567775860644], [4, 15513.73873892924], [6, 14951058.64], [8, 15257575566]]) {
    const c = numericFacts(H(n)).cond; assert.ok(Math.abs(c - kappa) <= 1e-3 * kappa, `Hilbert ${n}: ${c} vs ${kappa}`);
  }
  assert.equal(conditioning(1, 1).level, 'well'); assert.equal(conditioning(50).level, 'moderate');
  assert.equal(conditioning(5e3).level, 'ill'); assert.equal(conditioning(1e9).level, 'severe');
  assert.equal(conditioning(Infinity).level, 'singular'); assert.equal(conditioning(0, 0).level, 'zero');
  // approximate kernel and image come from the same SVD as the rank, so they agree with it
  for (let k = 0; k < 200; k++) {
    const u = [R() - 0.5, R() - 0.5], w = [R() - 0.5, R() - 0.5].map((x) => x * 10 ** int(-5, 5));
    const A = [[u[0] * w[0], u[0] * w[1]], [u[1] * w[0], u[1] * w[1]]];   // rank 1 up to rounding
    const dsc = L.describe2x2(fa(A), A);
    assert.equal(dsc.rank, 1); assert.equal(dsc.kernel.length, 1); assert.equal(dsc.image.length, 1);
    const kv = dsc.kernel[0], img = L.mvec(L.approx(0), A, kv), scale = Math.hypot(...A.flat());
    assert.ok(Math.hypot(...img) <= 1e-12 * scale * Math.hypot(...kv), 'A·kernel ≈ 0 relative to the size of A');
  }
});

test('approximate elimination is scale-invariant and never refuses its own steps (2C fix)', () => {
  let s = 4242; const r = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648) * 10 - 5;
  for (let k = 0; k < 300; k++) {
    const m = 2 + (k % 3), n = 2 + (k % 4);
    const A = Array.from({ length: m }, () => Array.from({ length: n }, r));
    const base = L.rowReduce(L.approxFor(A), A, { mode: 'rref' });
    for (const e of [-12, -6, 6, 12, 15]) {
      const B = A.map((row) => row.map((x) => x * 2 ** Math.round(e * 3.32)));   // powers of 2: the scaling itself is exact
      const R = L.rowReduce(L.approxFor(B), B, { mode: 'rref' });
      assert.deepEqual(R.pivots, base.pivots, `scale 10^${e}`);
      for (let i = 0; i < R.R.length; i++) for (let j = 0; j < n; j++) assert.ok(Math.abs(R.R[i][j] - base.R[i][j]) < 1e-9 * Math.max(1, Math.abs(base.R[i][j])), `scale 10^${e}: RREF entries`);
    }
  }
  // pivots are scaled to exactly 1, even when one is "close to 1" within a large matrix's tolerance
  const M = [[1e15, 1], [3, 0.7]];
  const R = L.rowReduce(L.approxFor(M), M, { mode: 'rref' });
  for (const [i, j] of R.pivots.map((j, i) => [i, j])) assert.equal(R.R[i][j], 1);
  // a learner's multiplier in approximate mode is refused only when it is exactly 0
  const F = L.approxFor([[1e12, 1], [1, 1]]);
  assert.equal(L.validOp(F, [[1, 2], [3, 4]], { op: 'scale', i: 0, c: 1e-12 }), null);
  assert.match(L.validOp(F, [[1, 2], [3, 4]], { op: 'add', i: 0, j: 1, c: 0 }), /0 times/);
});

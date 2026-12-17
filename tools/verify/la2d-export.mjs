// Milestone 2D independent verification, step 1 of 2: run Linearia's engine on seeded random and adversarial cases and
// write its answers to JSON. Exact answers are written as fractions ("p/q") and radicals ([r, f] for r·√f);
// floating-point answers as the doubles themselves (JSON keeps every bit of a double). Step 2 (la2d_check.py) checks
// them with separate code: Python's exact fractions for exact answers and exact residuals of floating-point answers,
// and NumPy/LAPACK (a development-only reference, never shipped) for floating-point reference values.
//   node tools/verify/la2d-export.mjs > /tmp/la2d.json && python3 tools/verify/la2d_check.py /tmp/la2d.json
import { Q } from '../../assets/kv/la/rational.js';
import * as L from '../../assets/kv/la/linalg.js';
import * as O from '../../assets/kv/la/ortho.js';
import { errorFacts } from '../../assets/kv/la/lowrankmath.js';
import { svd, svdChecks } from '../../assets/kv/la/numeric.js';
import { squareSplit, eig2 } from '../../assets/kv/la/eig2.js';
import { det3All } from '../../assets/kv/la/det3math.js';

const SEED = 20261211;
let seed = SEED;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const frac = () => (rnd() < 0.7 ? Q.of(int(-6, 6)) : Q.of(int(-9, 9), int(1, 7)));
const gauss = () => { let u = 0, v = 0; while (u === 0) u = rnd(); while (v === 0) v = rnd(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); };
const S = (x) => x.toString();
const SV = (v) => v.map(S);
const SM = (M) => M.map(SV);
const RAD = (t) => [S(t.r), String(t.f), t.complete !== false];
const E = L.EXACT;
const out = { seed: SEED, squares: [], proj: [], gs: [], qrFloat: [], svd: [], projApprox: [], lsq: [], lsqApprox: [], sigma2: [], lowRank: [], det3: [] };

// ------------------------------------------------------------------ square-free parts (bounded, partial results flagged)
const P = [2, 3, 5, 7, 11, 13, 999983, 1000003, 1000033, 2147483647];
for (let k = 0; k < 300; k++) {
  const a = BigInt(P[int(0, P.length - 1)]), b = BigInt(P[int(0, P.length - 1)]), c = BigInt(int(1, 50));
  const BIG = [999983n, 1000003n, 1000033n, 1000037n, 2147483647n], A = BIG[int(0, 4)], B = BIG[int(0, 4)], C = BIG[int(0, 4)];
  const N = [a * a * c, a * b * c, a * a * b * b * c, A * A * B * c, A * B * C][k % 5];   // the last two: large prime squares and residual composites
  const s = squareSplit(N);
  out.squares.push({ N: String(N), s: String(s.s), f: String(s.f), complete: s.complete });
}

// ------------------------------------------------------------------ exact projections
for (let k = 0; k < 400; k++) {
  const n = int(2, 4), kind = k % 5;
  const vecs = [];
  const cnt = kind === 4 ? 0 : int(1, Math.min(3, n));
  for (let j = 0; j < cnt; j++) vecs.push(Array.from({ length: n }, frac));
  if (kind === 1 && vecs.length >= 1) vecs.push(vecs[0].map((x, i) => x.mul(Q.of(int(-3, 3))).add(vecs.length > 1 ? vecs[1][i] : Q.ZERO)));   // dependent
  if (kind === 2) vecs.push(Array.from({ length: n }, () => Q.ZERO));                                                   // a zero vector
  const x = Array.from({ length: n }, frac);
  const pr = O.projectExact(vecs, x);
  out.proj.push({ vectors: vecs.map(SV), x: SV(x), n, dim: pr.dim, P: SM(pr.P), p: SV(pr.p), r: SV(pr.r), dependent: pr.dependent });
}

// ------------------------------------------------------------------ exact Gram–Schmidt and QR
for (let k = 0; k < 400; k++) {
  const m = int(2, 4), n = int(1, 4), kind = k % 4;
  const cols = Array.from({ length: n }, () => Array.from({ length: m }, frac));
  if (kind === 1 && n >= 2) { const j = int(1, n - 1); cols[j] = cols[0].map((x, i) => x.mul(frac()).add(cols[j - 1][i].mul(frac()))); }   // dependent column
  if (kind === 2) cols[int(0, n - 1)] = Array.from({ length: m }, () => Q.ZERO);
  if (kind === 3) { const s = int(1, 9); cols[0] = Array.from({ length: m }, (_, i) => Q.of(i === 0 ? s : 0)); }   // a rational length
  const g = O.qrExact(cols);
  out.gs.push({ cols: cols.map(SV), m, n, rank: g.rank, zero: g.steps.map((s) => s.zero), W: g.W.map(({ w, index }) => ({ w: SV(w), index })),
    Q: g.Qcols.map((c) => c.map(RAD)), R: g.R.map((r) => r.map(RAD)), Rtilde: SM(g.Rtilde), complete: g.complete });
}

// ------------------------------------------------------------------ floating-point QR: CGS, MGS, Householder
const lauchli = (eps) => [[1, eps, 0, 0], [1, 0, eps, 0], [1, 0, 0, eps]];
const qrCases = [];
for (const e of [1e-2, 1e-4, 1e-6, 1e-7, 1e-8, 1e-10]) qrCases.push({ kind: 'lauchli', eps: e, cols: lauchli(e) });
for (let k = 0; k < 120; k++) {
  const m = int(2, 6), n = int(1, m);
  const cols = Array.from({ length: n }, () => Array.from({ length: m }, gauss));
  if (k % 3 === 1 && n >= 2) { const d = 10 ** -int(3, 11); cols[n - 1] = cols[0].map((x, i) => x + (n > 2 ? cols[1][i] : 0) + d * gauss()); }   // nearly dependent
  if (k % 3 === 2) { const s = 10 ** int(-150, 150); for (const c of cols) for (let i = 0; i < m; i++) c[i] *= s; }       // uniformly scaled
  qrCases.push({ kind: k % 3 === 1 ? 'nearly-dependent' : k % 3 === 2 ? 'scaled' : 'random', cols });
}
for (const c of qrCases) {
  const res = {};
  for (const [name, fn] of [['cgs', O.cgs], ['mgs', O.mgs], ['householder', O.householder]]) { const f = fn(c.cols); res[name] = { Q: f.Q, R: f.R, dependent: f.dependent || [], errors: O.qrErrors(c.cols, f) }; }
  out.qrFloat.push({ ...c, ...res });
}

// ------------------------------------------------------------------ floating-point SVD
const svdCases = [];
const orthRand = (n) => { const A = Array.from({ length: n }, () => Array.from({ length: n }, gauss)); const d = svd(A); return d.U; };
for (let k = 0; k < 360; k++) {
  const kind = k % 9;
  let m = int(1, 6), n = int(1, 6), A;
  if (kind === 0) A = Array.from({ length: m }, () => Array.from({ length: n }, gauss));                                   // random
  else if (kind === 1) { const r = int(0, Math.min(m, n) - 1); const B = Array.from({ length: m }, () => Array.from({ length: Math.max(r, 1) }, gauss)), C = Array.from({ length: Math.max(r, 1) }, () => Array.from({ length: n }, gauss)); A = Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => (r ? B[i].reduce((s, b, t) => s + b * C[t][j], 0) : 0))); }   // planted rank (0 included)
  else if (kind === 2) { n = m; const U = orthRand(n), V = orthRand(n), s = int(1, 4); A = U.map((row) => V.map((vr) => row.reduce((acc, u, t) => acc + u * s * vr[t], 0))); }   // all σ equal (repeated)
  else if (kind === 3) { const d = 10 ** -int(4, 14); n = m = int(2, 5); const U = orthRand(n), V = orthRand(n), sig = Array.from({ length: n }, (_, i) => (i === n - 1 ? 1 + d : 1 + i)); A = U.map((row) => V.map((vr) => row.reduce((acc, u, t) => acc + u * sig[t] * vr[t], 0))); }   // nearly repeated
  else if (kind === 4) { n = m = int(2, 5); const U = orthRand(n), V = orthRand(n), sig = Array.from({ length: n }, (_, i) => 10 ** (-3 * i)); A = U.map((row) => V.map((vr) => row.reduce((acc, u, t) => acc + u * sig[t] * vr[t], 0))); }   // graded, tiny σ
  else if (kind === 5) { m = int(4, 6); n = int(1, 2); A = Array.from({ length: m }, () => Array.from({ length: n }, gauss)); }   // tall
  else if (kind === 6) { m = int(1, 2); n = int(4, 6); A = Array.from({ length: m }, () => Array.from({ length: n }, gauss)); }   // wide
  else if (kind === 7) { A = Array.from({ length: m }, () => Array.from({ length: n }, gauss)); const s = 10 ** int(-200, 200); A = A.map((r) => r.map((x) => x * s)); }   // uniformly scaled
  else { A = Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => gauss() * 10 ** (3 * ((i + j) % 4) - 6))); }   // mixed magnitudes
  svdCases.push({ kind: ['random', 'planted-rank', 'repeated', 'nearly-repeated', 'graded', 'tall', 'wide', 'scaled', 'mixed'][kind], A });
}
svdCases.push({ kind: 'zero', A: [[0, 0, 0], [0, 0, 0]] }, { kind: 'zero', A: [[0]] }, { kind: 'one', A: [[-3]] });
// ill-conditioned 2 × 2 and 2 × 3 by hand
svdCases.push({ kind: 'ill', A: [[1, 1], [1, 1 + 1e-10]] }, { kind: 'ill', A: [[1, 2, 3], [2, 4, 6 + 1e-9]] }, { kind: 'rank1-2x3', A: [[1, 2, 3], [2, 4, 6]] });
for (const c of svdCases) { const d = svd(c.A); out.svd.push({ ...c, U: d.U, S: d.S, V: d.V, rank: d.rank, tol: d.tol, cond: d.cond, checks: svdChecks(c.A, d) }); }

// ------------------------------------------------------------------ floating-point projections
for (let k = 0; k < 200; k++) {
  const n = int(2, 4), cnt = int(1, Math.min(3, n));
  const vecs = Array.from({ length: cnt }, () => Array.from({ length: n }, gauss));
  if (k % 4 === 1 && cnt >= 2) vecs[cnt - 1] = vecs[0].map((x) => 2 * x);                                // exactly dependent
  if (k % 4 === 2 && cnt >= 2) { const d = 10 ** -int(4, 10); vecs[cnt - 1] = vecs[0].map((x) => x + d * gauss()); }   // nearly dependent
  const x = Array.from({ length: n }, gauss);
  const pr = O.projectApprox(vecs, x);
  out.projApprox.push({ vectors: vecs, x, dim: pr.dim, p: pr.p, r: pr.r, P: pr.P, dependent: pr.dependent, nearly: pr.nearlyDependent, cond: pr.cond, tol: pr.tol });
}

// ------------------------------------------------------------------ least squares, exact (2D.2)
for (let k = 0; k < 400; k++) {
  const kind = k % 5;
  let A, b;
  if (kind <= 2) {   // general, planted rank deficiency, or a data fit with a line or parabola (repeated x allowed; up to 12 points, as the page allows)
    const m = int(1, kind === 2 ? 12 : 6), n = int(1, 3);
    A = Array.from({ length: m }, () => Array.from({ length: n }, frac));
    if (kind === 1 && n >= 2) { for (const row of A) row[n - 1] = row[0].mul(Q.of(int(-2, 2))).add(n > 2 ? row[1] : Q.ZERO); }
    if (kind === 2) { const p = int(2, 3), xs = Array.from({ length: m }, () => Q.of(int(-3, 3))); A = xs.map((x) => Array.from({ length: p }, (_, j) => x.pow(j))); }
    b = Array.from({ length: A.length }, frac);
  } else if (kind === 3) {   // b inside the column space: the error must be exactly 0
    const m = int(2, 5), n = int(1, 3); A = Array.from({ length: m }, () => Array.from({ length: n }, frac));
    const x = Array.from({ length: n }, frac); b = L.mvec(E, A, x);
  } else {   // data far from x = 0 (ill-conditioned line fits)
    const m = int(2, 6), x0 = int(100, 10000); A = Array.from({ length: m }, (_, i) => [Q.ONE, Q.of(x0 + i)]); b = Array.from({ length: m }, frac);
  }
  const r = O.lstsqExact(A, b);
  out.lsq.push({ A: SM(A), b: SV(b), x: SV(r.x), fit: SV(r.fit), res: SV(r.res), rss: S(r.rss), rank: r.rank, unique: r.unique, general: r.general ? r.general.map(SV) : null });
}
// ------------------------------------------------------------------ least squares, floating point (2D.2)
for (let k = 0; k < 200; k++) {
  const kind = k % 4, m = int(2, 7), n = int(1, Math.min(3, m));
  let A = Array.from({ length: m }, () => Array.from({ length: n }, gauss));
  if (kind === 1 && n >= 2) A = A.map((row) => { row[n - 1] = 2 * row[0]; return row; });                     // rank-deficient
  if (kind === 2) { const x0 = 10 ** int(2, 5); A = Array.from({ length: m }, (_, i) => [1, x0 + i + rnd()]); }   // ill-conditioned line fit
  if (kind === 3 && n >= 2) { const d = 10 ** -int(4, 9); A = A.map((row) => { row[n - 1] = row[0] + d * gauss(); return row; }); }   // nearly dependent
  const b = Array.from({ length: m }, gauss);
  const r = O.lstsqApprox(A, b);
  out.lsqApprox.push({ kind: ['random', 'rank-deficient', 'far-from-zero', 'nearly-dependent'][kind], A, b, x: r.x, res: r.res, rank: r.rank, method: r.method, unique: r.unique });
}
// ------------------------------------------------------------------ exact σ² for 2 × 2 Gram matrices (2D.3)
for (let k = 0; k < 300; k++) {
  const m = 2, n = k % 3 === 0 ? 3 : 2;
  const A = Array.from({ length: m }, () => Array.from({ length: n }, frac));
  if (k % 5 === 1) A[1] = A[0].map((x) => x.mul(Q.of(int(-3, 3))));   // rank ≤ 1
  const At = L.transpose(A), G = n <= m ? L.mmul(E, At, A) : L.mmul(E, A, At);
  const e = eig2(E, G);
  out.sigma2.push({ A: SM(A), G: SM(G), kind: e.kind, values: e.values.map((v) => (v.q ? { q: S(v.q) } : { p: S(v.sym.p), qq: S(v.sym.q), f: String(v.sym.f), pm: v.sym.pm })), floatS: svd(A.map((r) => r.map((x) => x.toNumber()))).S });
}
// ------------------------------------------------------------------ low-rank approximations (2D.3)
for (let k = 0; k < 120; k++) {
  const kind = k % 4, m = int(1, 8), n = int(1, 8);
  let A = Array.from({ length: m }, () => Array.from({ length: n }, gauss));
  if (kind === 1) { const r = int(1, Math.min(m, n)); const B = Array.from({ length: m }, () => Array.from({ length: r }, gauss)), C = Array.from({ length: r }, () => Array.from({ length: n }, gauss)); A = B.map((row) => C[0].map((_, j) => row.reduce((s, b, t) => s + b * C[t][j], 0))); }
  if (kind === 2) { const s = 10 ** int(-100, 100); A = A.map((r) => r.map((x) => x * s)); }
  if (kind === 3 && m >= 2 && n >= 2) { A = Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => (i === j ? 1 : 0))); }   // identity-like: σ all equal
  if (k % 10 === 9) A = A.map((r) => r.map(() => 0));   // all-zero input
  const d = svd(A), K = Math.min(m, n), approx = [];
  for (let kk = 0; kk <= K; kk++) {
    const Ak = A.map((_, i) => A[0].map((_, j) => { let s = 0; for (let t = 0; t < kk; t++) s += d.S[t] * d.U[i][t] * d.V[j][t]; return s; }));
    const left = d.S.slice(kk, K);
    const direct = Math.sqrt(A.reduce((s, row, i) => s + row.reduce((t, a, j) => t + (a - Ak[i][j]) ** 2, 0), 0));
    const pg = errorFacts(d.S.slice(0, K), kk, m, n, direct);   // what the page reports, from the page's own module
    approx.push({ k: kk, Ak, e2: left[0] || 0, eF: Math.sqrt(left.reduce((s, x) => s + x * x, 0)), page: pg });
  }
  out.lowRank.push({ kind: k % 10 === 9 ? 'zero' : ['random', 'planted-rank', 'scaled', 'equal-sigma'][kind], A, S: d.S.slice(0, K), approx });
}
// ------------------------------------------------------------------ 3 × 3 determinants, three ways (2D.4)
for (let k = 0; k < 500; k++) {
  const kind = k % 5;
  let A = Array.from({ length: 3 }, () => Array.from({ length: 3 }, frac));
  if (kind === 1) for (const r of A) r[2] = r[0].mul(frac()).add(r[1].mul(frac()));                    // rank ≤ 2
  if (kind === 2) for (const r of A) { r[1] = r[0].mul(frac()); r[2] = r[0].mul(frac()); }              // rank ≤ 1
  if (kind === 3) A = A.map((r, i) => r.map((x, j) => (j < i ? Q.ZERO : x)));                           // triangular
  if (kind === 4) { const p = [[0, 1, 2], [1, 0, 2], [2, 1, 0], [0, 2, 1], [1, 2, 0], [2, 0, 1]][int(0, 5)]; A = p.map((c) => [0, 1, 2].map((j) => Q.of(j === c ? int(1, 3) : 0))); }   // scaled permutation: sign from the permutation
  const r = det3All(A);
  out.det3.push({ A: SM(A), det: S(r.det), triple: S(r.triple), cof: S(r.cof), elim: S(r.el.det), swaps: r.el.swaps, U: SM(r.el.U), rank: r.rank, agree: r.agree });
}

process.stdout.write(JSON.stringify(out));

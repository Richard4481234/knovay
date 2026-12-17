// Milestone 2C independent verification, step 1 of 2: run Linearia's engine on seeded random cases and write its
// answers to JSON as exact fractions ("p/q" strings). Step 2 (la2c_check.py) checks every answer with separate code,
// in another language, using only Python's fractions module. Usage:
//   node tools/verify/la2c-export.mjs > /tmp/la2c.json && python3 tools/verify/la2c_check.py /tmp/la2c.json
import { Q } from '../../assets/kv/la/rational.js';
import * as L from '../../assets/kv/la/linalg.js';
import { fourSubspaces, coordinates, inBasis, power } from '../../assets/kv/la/spaces.js';
import { eig2, diagonalize } from '../../assets/kv/la/eig2.js';

let seed = 20261213;
const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
const int = (lo, hi) => lo + Math.floor(rnd() * (hi - lo + 1));
const frac = () => (rnd() < 0.7 ? Q.of(int(-6, 6)) : Q.of(int(-9, 9), int(1, 7)));
const S = (x) => x.toString();
const SM = (M) => M.map((r) => r.map(S));
const E = L.EXACT;
const out = { seed: 20261213, subspaces: [], eigen: [], compose: [], basis: [] };

// four subspaces: sizes up to 5 × 6, about a third built with low rank
for (let k = 0; k < 400; k++) {
  const m = int(1, 5), n = int(1, 6);
  let A = Array.from({ length: m }, () => Array.from({ length: n }, frac));
  if (k % 3 === 0 && m > 1) { const r = int(0, Math.min(m, n) - 1); const B = Array.from({ length: m }, () => Array.from({ length: Math.max(r, 1) }, frac)), C = Array.from({ length: Math.max(r, 1) }, () => Array.from({ length: n }, frac)); A = r ? L.mmul(E, B, C) : A.map((row) => row.map(() => Q.ZERO)); }
  const s = fourSubspaces(E, A);
  out.subspaces.push({ A: SM(A), rank: s.rank, nullity: s.nullity, leftNullity: s.leftNullity, row: s.row.map((v) => v.map(S)), null: s.null.map((v) => v.map(S)), col: s.col.map((v) => v.map(S)), leftNull: s.leftNull.map((v) => v.map(S)), pivots: s.pivots });
}
// eigenvalues: random, planted, repeated, defective, scalar, complex, near-cancellation
const eigCase = (A) => {
  const e = eig2(E, A);
  const vals = e.values.map((v) => (v.q ? { q: S(v.q) } : { p: S(v.sym.p), qq: S(v.sym.q), f: String(v.sym.f), pm: v.sym.pm, complex: !!v.sym.complex }));
  const spaces = (e.spaces || []).map((sp) => (sp.kind === 'exact' ? { kind: 'exact', basis: sp.basis.map((v) => v.map(S)) } : { kind: 'symbolic', f: String(sp.f), basis: sp.basis.map((v) => v.map((z) => [S(z.u), S(z.w)])) }));
  const d = diagonalize(E, A);
  const diag = d.ok && d.exact ? { P: SM(d.P), D: SM(d.D), k: 5, Ak: SM(power(E, A, 5)) } : { ok: d.ok, why: d.why || null };
  return { A: SM(A), t: S(e.t), D: S(e.D), disc: S(e.disc), kind: e.kind, values: vals, spaces, alg: e.alg, geo: e.geo, diagR: e.diagR, defective: e.defective, diag };
};
for (let k = 0; k < 600; k++) {
  let A;
  const kind = k % 6;
  if (kind === 0) A = [[frac(), frac()], [frac(), frac()]];
  else if (kind === 1) { const P = [[frac(), frac()], [frac(), frac()]]; if (L.det(E, P).isZero()) P[0][0] = P[0][0].add(Q.ONE); const Pi = L.inverse(E, P); if (!Pi) { k--; continue; } A = L.mmul(E, L.mmul(E, P, [[frac(), Q.ZERO], [Q.ZERO, frac()]]), Pi); }
  else if (kind === 2) { const l = frac(), b = frac(); A = [[l, b.isZero() ? Q.ONE : b], [Q.ZERO, l]]; }   // defective (Jordan-like)
  else if (kind === 3) { const l = frac(); A = [[l, Q.ZERO], [Q.ZERO, l]]; }                                   // scalar
  else if (kind === 4) { const a = frac(), b = Q.of(int(1, 6)); A = [[a, b.neg()], [b, a]]; }                // rotation-scaling: complex
  else { const big = Q.of(10 ** int(3, 8)); A = [[big, Q.ONE], [Q.of(1, int(2, 9)), big.add(Q.of(1, 10 ** int(3, 6)))]]; }   // near cancellation
  out.eigen.push(eigCase(A));
}
// composition and inverses
for (let k = 0; k < 400; k++) {
  const A = [[frac(), frac()], [frac(), frac()]], B = [[frac(), frac()], [frac(), frac()]];
  if (k % 5 === 0) B[1] = B[0].map((x) => x.mul(Q.of(2)));   // singular B
  const v = [frac(), frac()];
  const AB = L.mmul(E, A, B), BA = L.mmul(E, B, A), inv = L.inverse(E, AB);
  out.compose.push({ A: SM(A), B: SM(B), v: v.map(S), AB: SM(AB), BA: SM(BA), ABv: L.mvec(E, AB, v).map(S), dA: S(L.det(E, A)), dB: S(L.det(E, B)), dAB: S(L.det(E, AB)), inv: inv ? SM(inv) : null });
}
// change of basis
for (let k = 0; k < 400; k++) {
  const b1 = [frac(), frac()], b2 = k % 7 === 0 ? b1.map((x) => x.mul(Q.of(-3, 2))) : [frac(), frac()];
  const P = [[b1[0], b2[0]], [b1[1], b2[1]]], A = [[frac(), frac()], [frac(), frac()]], v = [frac(), frac()];
  let co = null, AB = null;
  try { co = coordinates(E, P, v).coords.map(S); AB = SM(inBasis(E, A, P).AB); } catch (e) { co = /depend|basis|invert/i.test(e.message) ? 'refused' : 'error: ' + e.message; }
  out.basis.push({ P: SM(P), A: SM(A), v: v.map(S), coords: co, AB });
}
process.stdout.write(JSON.stringify(out));

// Exact proofs that a polynomial is ≥ 0 (or > 0) on the unit square or cube, from its Bernstein coefficients, in
// rational arithmetic (Milestone 3C.1).
//
// On [0, 1]^d a polynomial is a weighted average of its Bernstein coefficients, with weights that are ≥ 0 and add up
// to 1. So if every coefficient is ≥ 0, the polynomial is ≥ 0 on the whole box, exactly: no rounding and no sampling.
// If some coefficient is negative, the box is halved (de Casteljau's algorithm, still exact) and each half tested.
// A coefficient at a corner is the polynomial's value there, so a negative corner coefficient settles the question
// the other way.
//
// The test is sufficient, not necessary: it can fail to prove a true statement, for instance where the polynomial
// touches 0 at an irrational point. Then the caller falls back to interval arithmetic, and to sample points in the
// last thin cells, and says so. A proof here is a proof: it uses exact rational numbers throughout.
//
// Typical use: the bounds y from x² to x describe a region because x − x² ≥ 0 for 0 ≤ x ≤ 1, which interval
// arithmetic cannot show near x = 0 and x = 1, where x − x² is 0. The Bernstein coefficients of x − x² are 0, ½, 0.
import { Q } from '../la/rational.js';
import { Poly } from './poly.js';

const MAX_ENTRIES = 4096;

// binomial coefficients as Q
const binom = (() => { const memo = new Map(); return (n, k) => { const key = `${n},${k}`; if (!memo.has(key)) { let r = 1n; for (let i = 1n; i <= BigInt(k); i++) r = (r * (BigInt(n) - i + 1n)) / i; memo.set(key, Q.of(r)); } return memo.get(key); }; })();

// A dense tensor of rationals with shape [n_0 + 1, …, n_{d−1} + 1]
function dims(shape) { const strides = []; let s = 1; for (let i = shape.length - 1; i >= 0; i--) { strides[i] = s; s *= shape[i]; } return { strides, size: s }; }

// Bernstein coefficients on [0, 1]^d of a Poly with rational coefficients, or null (not rational, or too large)
export function bernstein(p) {
  const d = p.vars.length, shape = p.vars.map((_, i) => p.degreeIn(i) + 1), { strides, size } = dims(shape);
  if (size > MAX_ENTRIES) return null;
  const a = new Array(size).fill(Q.ZERO);
  for (const [k, c] of p.terms) {
    if (!c.isRational()) return null;
    const e = k.split(',').map(Number);
    a[e.reduce((s, x, i) => s + x * strides[i], 0)] = c.rational();
  }
  // along each dimension: b_k = Σ_{j ≤ k} C(k, j) / C(n, j) · a_j
  for (let i = 0; i < d; i++) {
    const n = shape[i] - 1; if (n === 0) continue;
    forEachLine(shape, strides, i, (idx) => {
      const line = idx.map((t) => a[t]), out = [];
      for (let k = 0; k <= n; k++) { let s = Q.ZERO; for (let j = 0; j <= k; j++) if (!line[j].isZero()) s = s.add(line[j].mul(binom(k, j)).div(binom(n, j))); out.push(s); }
      idx.forEach((t, k) => { a[t] = out[k]; });
    });
  }
  return { shape, strides, b: a };
}
// calls fn with the flat indices of every line along dimension i
function forEachLine(shape, strides, i, fn) {
  const d = shape.length, others = [...Array(d).keys()].filter((j) => j !== i);
  const rec = (k, base) => {
    if (k === others.length) { const idx = []; for (let t = 0; t < shape[i]; t++) idx.push(base + t * strides[i]); fn(idx); return; }
    const j = others[k]; for (let t = 0; t < shape[j]; t++) rec(k + 1, base + t * strides[j]);
  };
  rec(0, 0);
}
// de Casteljau at ½ along dimension i: the coefficients of the two halves
function split(B, i) {
  const { shape, strides } = B, left = B.b.slice(), right = B.b.slice(), half = Q.of(1, 2);
  forEachLine(shape, strides, i, (idx) => {
    let row = idx.map((t) => B.b[t]); const n = row.length - 1, L = [row[0]], R = [row[n]];
    for (let r = 1; r <= n; r++) { row = row.slice(0, n - r + 1).map((x, k) => x.add(row[k + 1]).mul(half)); L.push(row[0]); R.push(row[n - r]); }
    R.reverse();
    idx.forEach((t, k) => { left[t] = L[k]; right[t] = R[k]; });
  });
  return [{ ...B, b: left }, { ...B, b: right }];
}
function corners(B) {
  let idx = [0];
  B.shape.forEach((n, i) => { idx = idx.flatMap((t) => (n > 1 ? [t, t + (n - 1) * B.strides[i]] : [t])); });
  return idx;
}

// provedSign(p, { strict }) → true when p ≥ 0 (strict: p > 0) on all of [0, 1]^d is proved exactly; false when a corner
// of some piece shows it fails; null when neither could be shown within the budget.
export function provedSign(p, { strict = false, depth = 6, budget = 300 } = {}) {
  let B;
  try { B = bernstein(p); } catch (e) { return null; }
  if (!B) return null;
  let used = 0;
  const good = (q) => (strict ? q.sign() > 0 : q.sign() >= 0);
  const visit = (X, level) => {
    if (++used > budget) return null;
    if (X.b.every(good)) return true;
    if (corners(X).some((t) => !good(X.b[t]))) return false;
    if (level === 0) return null;
    // halve along the dimension of highest degree, taking turns
    const i = X.shape.map((n, j) => [n, j]).sort((u, v) => v[0] - u[0] || ((level + u[1]) % X.shape.length) - ((level + v[1]) % X.shape.length))[0][1];
    if (X.shape[i] === 1) return null;
    let halves;
    try { halves = split(X, i); } catch (e) { return null; }
    let out = true;
    for (const H of halves) { const r = visit(H, level - 1); if (r === false) return false; if (r !== true) out = null; }
    return out;
  };
  return visit(B, depth);
}

// A sym expression in the variables us (on the unit cube) as a Poly with rational coefficients, or null
export function polyOf(expr, us, fromSym) {
  const map = Object.fromEntries(us.map((u) => [u, Poly.variable(us, u)]));
  const r = fromSym(expr, map, us);
  if (!r.poly) return null;
  for (const c of r.poly.terms.values()) if (!c.isRational()) return null;
  return r.poly;
}

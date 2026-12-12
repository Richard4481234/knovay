// Eigenvalues and eigenvectors of a real 2 × 2 matrix (Linearia, Milestone 2C).
//
// For A = [[a, b], [c, d]]: the characteristic polynomial is p(λ) = λ² − tλ + D with t = a + d and D = ad − bc,
// and the discriminant is Δ = t² − 4D = (a − d)² + 4bc (the second form is used: it has no cancellation when A is
// close to a multiple of I). With rational entries everything below is exact:
//   Δ > 0: two real eigenvalues (t ± √Δ)/2: rational exactly when Δ is the square of a rational, and otherwise
//          written exactly as (P ± Q√f)/E with integers and f free of small square factors;
//   Δ = 0: one repeated eigenvalue t/2, with a 2-dimensional eigenspace only when A = (t/2)·I;
//   Δ < 0: two complex conjugate eigenvalues (t ± i√−Δ)/2 and no real eigenvector.
// A rational matrix can have irrational eigenvalues (e.g. [[2, 1], [1, 1]]): the page never pretends otherwise.
// With approximate entries the same cases are decided in floating point, the roots are computed without
// cancellation, and every eigenvector comes with a scale-aware residual.

import { Q } from './rational.js';
import * as L from './linalg.js';
import { EPS } from './numeric.js';

// ------------------------------------------------------------------ exact square roots of rationals

// floor(√n) for a BigInt n ≥ 0 by Newton's method, started above the root (2^⌈bits/2⌉ ≥ √n), from where the iterates
// decrease to ⌊√n⌋ and stop. (Milestone 2C fix: the first version started from a floating-point estimate; for large n
// that estimate could fall below the root, and the final unit-step correction then ran for an astronomically long
// time, freezing the page. It also failed for n beyond the double range.)
export function isqrt(n) {
  if (n < 0n) throw new RangeError('negative');
  if (n < 2n) return n;
  let x = 1n << BigInt(Math.ceil(n.toString(2).length / 2));
  for (;;) { const y = (x + n / x) >> 1n; if (y >= x) return x; x = y; }
}
// ------------------------------------------------------------------ square-free parts (Milestone 2D: complete in a stated range)
// N = s²·f with f square-free. Trial division by every prime up to SQUARE_LIMIT (10⁶), in increasing order, stopping
// as soon as p³ exceeds what is left, m. At that point every prime factor of m is larger than p, so m has at most two
// prime factors (counting repeats): m is 1, a prime, a product of two different primes, or the square of a prime, and
// a perfect-square test settles it. So the split is **complete** whenever the trial division can run that far, which
// it always can for m below 10¹⁸ (and for many larger numbers). Otherwise the result is marked partial: f is free of
// square factors below 10⁶ but might still hold the square of a larger prime. No unbounded factorization is tried:
// the worst case is one pass over the 78 498 primes below 10⁶ (a few milliseconds), and results are cached.
export const SQUARE_LIMIT = 1000000;
let PRIMES = null;
function primes() {
  if (PRIMES) return PRIMES;
  const sieve = new Uint8Array(SQUARE_LIMIT + 1), out = [];
  for (let i = 2; i <= SQUARE_LIMIT; i++) { if (sieve[i]) continue; out.push(i); for (let k = i * i; k <= SQUARE_LIMIT; k += i) sieve[k] = 1; }
  return (PRIMES = Int32Array.from(out));
}
const SPLIT_CACHE = new Map();
export function squareSplit(N) {
  if (N < 0n) throw new RangeError('negative');
  if (N < 2n) return { s: 1n, f: N === 0n ? 0n : 1n, complete: true };
  const key = N.toString(36);
  if (SPLIT_CACHE.has(key)) return SPLIT_CACHE.get(key);
  let s = 1n, f = 1n, m = N, complete = false;
  const P = primes();
  for (let i = 0; i < P.length; i++) {
    const pn = P[i], p = BigInt(pn);
    if (p * p > m) { complete = true; break; }               // m is 1 or a prime
    if (p * p * p > m) {                                        // at most two prime factors left
      const r = isqrt(m);
      if (r * r === m) { s *= r; m = 1n; }
      complete = true; break;
    }
    if (m % p === 0n) {
      let e = 0; while (m % p === 0n) { m /= p; e++; }
      for (let k = 0; k < (e >> 1); k++) s *= p;
      if (e & 1) f *= p;
    }
  }
  if (!complete) { const r = isqrt(m); if (r * r === m) { s *= r; m = 1n; complete = true; } }   // a perfect-square cofactor leaves only trial-divided primes in f
  f *= m;
  const out = { s, f, complete };
  if (SPLIT_CACHE.size > 500) SPLIT_CACHE.clear();
  SPLIT_CACHE.set(key, out);
  return out;
}
// √x for a rational x ≥ 0, exactly: { rational } when x is a square, else { coef, f, complete } with √x = coef·√f.
// Numerator and denominator are split separately (they are coprime, so f_n·f_d is square-free when both parts are),
// which keeps the numbers to split small: √(n/d) = (s_n/(s_d·f_d))·√(f_n·f_d).
export function sqrtQ(x) {
  if (x.sign() < 0) throw new RangeError('negative');
  if (x.isZero()) return { rational: Q.ZERO };
  const a = squareSplit(x.n), b = squareSplit(x.d);
  const f = a.f * b.f, coef = Q.of(a.s, b.s * b.f), complete = a.complete && b.complete;
  return f === 1n ? { rational: coef, complete } : { coef, f, complete };
}

// √f as a double for a BigInt f of any size: beyond the double range, shift out an even number of bits first.
export function sqrtNum(f) {
  const bits = f.toString(2).length;
  if (bits < 1000) return Math.sqrt(Number(f));
  const sh = bits - 900 - ((bits - 900) % 2);
  return Math.sqrt(Number(f >> BigInt(sh))) * 2 ** (sh / 2);
}
// p + q·√f as a double, for drawing and for the ≈ values (f a BigInt).
const symNum = (p, q, f) => p.toNumber() + q.toNumber() * sqrtNum(f);

// "(5 ± √13)/2", "1 ± i", "−3/2 + (1/2)√5" … for p ± q√f (or p ± i·q√f when complex).
export function symText(p, q, f, { pm = '±', complex = false } = {}) {
  const lcm = (a, b) => { const g = (x, y) => (y ? g(y, x % y) : x); return (a / g(a, b)) * b; };
  const E = lcm(p.d, q.d), P = p.n * (E / p.d), Qn = q.abs().n * (E / q.d);
  const root = `${complex ? 'i' : ''}${f === 1n ? '' : `√${f}`}`;
  const rad = `${Qn === 1n ? (root || '1') : `${Qn}${root}`}`;
  const minus = (x) => (x < 0n ? `−${-x}` : `${x}`);
  const body = P === 0n ? (pm === '±' ? `±${rad}` : pm === '−' ? `−${rad}` : rad) : `${minus(P)} ${pm} ${rad}`;
  return E === 1n ? body : `(${body})/${E}`;
}

// The same value in words, for screen readers (Milestone 2D): "the quantity 3 plus or minus the square root of 5, all
// over 2", "1 plus or minus i", "minus 1 half plus the square root of 3 over 2". Written to be read once, plainly.
export function symSpeech(p, q, f, { pm = '±', complex = false } = {}) {
  const lcm = (a, b) => { const g = (x, y) => (y ? g(y, x % y) : x); return (a / g(a, b)) * b; };
  const E = lcm(p.d, q.d), P = p.n * (E / p.d), Qn = q.abs().n * (E / q.d);
  const root = f === 1n ? '' : `the square root of ${f}`;
  const rad = complex ? (Qn === 1n ? (root ? `i times ${root}` : 'i') : `${Qn} i${root ? ` times ${root}` : ''}`) : (Qn === 1n ? (root || '1') : `${Qn} times ${root}`);
  const sign = { '±': 'plus or minus', '+': 'plus', '−': 'minus' }[pm];
  const num = (x) => (x < 0n ? `minus ${-x}` : `${x}`);
  const body = P === 0n ? (pm === '+' ? rad : pm === '−' ? `minus ${rad}` : `plus or minus ${rad}`) : `${num(P)} ${sign} ${rad}`;
  return E === 1n ? body : `the quantity ${body}, all over ${E}`;
}
// Visible text for sighted readers, the words above for screen readers.
export const symHTML = (p, q, f, o = {}) => `<span aria-hidden="true">${symText(p, q, f, o)}</span><span class="kv-visually-hidden">${symSpeech(p, q, f, o)}</span>`;

// ------------------------------------------------------------------ the 2 × 2 eigenproblem

// Roots of λ² − tλ + D (doubles) without cancellation: the root of larger size from the quadratic formula, the
// other from Vieta's formula D = λ1·λ2. `disc` is Δ, computed by the caller as accurately as it can be.
export function realRoots(t, D, disc) {
  const s = Math.sqrt(Math.max(0, disc));
  const big = t >= 0 ? (t + s) / 2 : (t - s) / 2;
  const small = big !== 0 ? D / big : (t - big);
  return [big, small].sort((x, y) => y - x);
}

const fro = (A) => Math.hypot(...A.flat().map(Number));
// ‖A·v − λ·v‖ relative to the sizes involved: about 10⁻¹⁶ for a correct eigenpair in double precision.
export function residual(A, lam, v) {
  const [[a, b], [c, d]] = A.map((r) => r.map(Number)), [x, y] = v.map(Number);
  const r = Math.hypot(a * x + b * y - lam * x, c * x + d * y - lam * y);
  const scale = (fro(A) + Math.abs(lam)) * Math.hypot(x, y);
  return scale === 0 ? 0 : r / scale;
}

// The eigen-analysis of a 2 × 2 matrix. F: L.EXACT (entries Q) or an approximate field (entries numbers).
// Returns { exact, t, D, disc, kind: 'distinct' | 'repeated' | 'complex', values: [{ num, q?, sym? }], spaces,
//           alg, geo, diagR, diagC, defective, note }.
//   values[i].q: the exact rational eigenvalue; values[i].sym: { p, q, f, pm } for p ± q√f; values[i].num: a double.
//   spaces[i]: { basis: [vectors], kind: 'exact' | 'symbolic' | 'approx', residual? } for real eigenvalues.
export function eig2(F, A) {
  const [[a, b], [c, d]] = A;
  if (F.exact) return eigExact(A);
  return eigApprox([[a, b], [c, d]].map((r) => r.map(Number)));
}

function eigExact(A) {
  const F = L.EXACT, [[a, b], [c, d]] = A, two = Q.of(2);
  const t = a.add(d), D = a.mul(d).sub(b.mul(c)), amd = a.sub(d), disc = amd.mul(amd).add(Q.of(4).mul(b).mul(c));
  const out = { exact: true, t, D, disc, poly: [Q.ONE, t.neg(), D] };
  const space = (lam) => ({ basis: L.nullspace(F, [[a.sub(lam), b], [c, d.sub(lam)]]).basis, kind: 'exact', residual: 0 });
  if (disc.sign() > 0) {
    const r = sqrtQ(disc);
    out.radicalComplete = r.complete;   // false: √f is simplified only as far as checked (squareSplit)
    out.kind = 'distinct';
    if (r.rational) {
      const l1 = t.add(r.rational).div(two), l2 = t.sub(r.rational).div(two);
      out.values = [{ q: l1, num: l1.toNumber() }, { q: l2, num: l2.toNumber() }];
      out.spaces = [space(l1), space(l2)];
    } else {
      const p = t.div(two), qq = r.coef.div(two);
      const nums = realRoots(t.toNumber(), D.toNumber(), disc.toNumber());
      out.values = [{ sym: { p, q: qq, f: r.f, pm: '+' }, num: nums[0] }, { sym: { p, q: qq, f: r.f, pm: '−' }, num: nums[1] }];
      // eigenvector of p ± q√f, exactly in the form (x, y) with each part u + w√f: (b, λ − a) when b ≠ 0, else (λ − d, c)
      out.spaces = [1, -1].map((sg, i) => {
        const vec = !b.isZero() ? [{ u: b, w: Q.ZERO }, { u: p.sub(a), w: sg > 0 ? qq : qq.neg() }] : [{ u: p.sub(d), w: sg > 0 ? qq : qq.neg() }, { u: c, w: Q.ZERO }];
        const approx = vec.map((z) => z.u.toNumber() + z.w.toNumber() * sqrtNum(r.f));
        return { basis: [vec], kind: 'symbolic', f: r.f, approx: [approx], residual: residual(A.map((row) => row.map((x) => x.toNumber())), out.values[i].num, approx) };
      });
    }
    out.alg = [1, 1]; out.geo = [1, 1];
  } else if (disc.isZero()) {
    const lam = t.div(two), s = space(lam);
    out.kind = 'repeated'; out.values = [{ q: lam, num: lam.toNumber() }]; out.spaces = [s];
    out.alg = [2]; out.geo = [s.basis.length];
  } else {
    const r = sqrtQ(disc.neg()), p = t.div(two);
    out.radicalComplete = r.complete;
    out.kind = 'complex';
    const im = r.rational ? { q: r.rational.div(two), f: 1n } : { q: r.coef.div(two), f: r.f };
    out.values = [{ sym: { p, q: im.q, f: im.f, pm: '+', complex: true }, num: p.toNumber(), im: im.q.toNumber() * sqrtNum(im.f) },
      { sym: { p, q: im.q, f: im.f, pm: '−', complex: true }, num: p.toNumber(), im: -im.q.toNumber() * sqrtNum(im.f) }];
    out.spaces = []; out.alg = [1, 1]; out.geo = [0, 0];
  }
  return classify(out);
}

function eigApprox(A) {
  const [[a, b], [c, d]] = A, t = a + d, D = a * d - b * c, disc = (a - d) * (a - d) + 4 * b * c;
  const scale = (a - d) * (a - d) + 4 * Math.abs(b * c);
  const tol = 16 * EPS * Math.max(scale, Number.MIN_VALUE);   // the rounding error Δ can carry
  const out = { exact: false, t, D, disc, poly: [1, -t, D] };
  const norm = fro(A) || 1;
  const vecFor = (lam) => {   // the better-conditioned of the two candidate eigenvectors
    const v1 = [b, lam - a], v2 = [lam - d, c];
    const v = Math.hypot(...v1) >= Math.hypot(...v2) ? v1 : v2, n = Math.hypot(...v);
    return n > 0 ? v.map((x) => x / n) : [1, 0];
  };
  if (Math.abs(disc) <= tol) {
    const lam = t / 2;
    const isScalar = Math.hypot(a - lam, b, c, d - lam) <= 64 * EPS * norm;
    out.kind = 'repeated'; out.values = [{ num: lam }]; out.alg = [2];
    out.note = 'Δ is zero to within rounding error: at this precision a repeated eigenvalue cannot be told from two very close ones.';
    const basis = isScalar ? [[1, 0], [0, 1]] : [vecFor(lam)];
    out.spaces = [{ basis, kind: 'approx', residual: Math.max(...basis.map((v) => residual(A, lam, v))) }];
    out.geo = [basis.length];
  } else if (disc > 0) {
    const [l1, l2] = realRoots(t, D, disc);
    out.kind = 'distinct'; out.values = [{ num: l1 }, { num: l2 }];
    out.spaces = [l1, l2].map((lam) => { const v = vecFor(lam); return { basis: [v], kind: 'approx', residual: residual(A, lam, v) }; });
    out.alg = [1, 1]; out.geo = [1, 1];
  } else {
    const im = Math.sqrt(-disc) / 2;
    out.kind = 'complex'; out.values = [{ num: t / 2, im }, { num: t / 2, im: -im }];
    out.spaces = []; out.alg = [1, 1]; out.geo = [0, 0];
  }
  return classify(out);
}

function classify(out) {
  out.diagR = out.kind === 'distinct' || (out.kind === 'repeated' && out.geo[0] === 2);
  out.diagC = out.diagR || out.kind === 'complex';      // distinct complex eigenvalues: diagonalizable over C
  out.defective = out.kind === 'repeated' && out.geo[0] === 1;
  return out;
}

// A real diagonalization A = P D P⁻¹, when one exists: exact when the eigenvalues are rational, approximate
// otherwise. Returns null (with the reason in `why`) when A is not diagonalizable over R.
export function diagonalize(F, A) {
  const e = eig2(F, A);
  if (!e.diagR) return { ok: false, eig: e, why: e.kind === 'complex' ? 'complex' : 'defective' };
  if (e.exact && e.values.every((v) => v.q)) {
    const vecs = e.kind === 'repeated' ? e.spaces[0].basis : [e.spaces[0].basis[0], e.spaces[1].basis[0]];
    const lams = e.kind === 'repeated' ? [e.values[0].q, e.values[0].q] : [e.values[0].q, e.values[1].q];
    const P = L.fromColumns(vecs), Pinv = L.inverse(L.EXACT, P);
    return { ok: true, exact: true, eig: e, P, Pinv, D: [[lams[0], Q.ZERO], [Q.ZERO, lams[1]]], lams };
  }
  const An = A.map((r) => r.map(Number));
  const vecs = e.kind === 'repeated' ? e.spaces[0].basis : [e.spaces[0].approx ? e.spaces[0].approx[0] : e.spaces[0].basis[0], e.spaces[1].approx ? e.spaces[1].approx[0] : e.spaces[1].basis[0]];
  const lams = e.kind === 'repeated' ? [e.values[0].num, e.values[0].num] : [e.values[0].num, e.values[1].num];
  const P = L.fromColumns(vecs.map((v) => v.map(Number))), Fa = L.approx(0);
  const Pinv = L.inverse(Fa, P);
  if (!Pinv) return { ok: false, eig: e, why: 'defective' };
  return { ok: true, exact: false, eig: e, P, Pinv, D: [[lams[0], 0], [0, lams[1]]], lams, An };
}

export { symNum };

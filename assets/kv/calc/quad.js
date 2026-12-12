// Integration in one variable for Calculo 3D (Milestone 3A.0): adaptive Gauss–Kronrod quadrature with an error
// estimate, and exact integrals of powers that show when an improper integral converges or diverges.
//
// quad() returns an approx result whose error is an ESTIMATE (the difference between the 7-point Gauss and 15-point
// Kronrod rules, summed over the pieces): what the method believes, not a guarantee. It is unresolved, with no
// number, when the integrand is undefined at a sample point or the tolerance is not reached within the evaluation
// budget (near an unbounded integrand, for example). It never reports a number it does not trust.
import { Q } from '../la/rational.js';
import * as S from './sym.js';
import { approx, estimate, exact, divergent, unresolved, undef } from './result.js';

// Gauss–Kronrod 7–15 nodes and weights on [−1, 1] (standard values, to 15 significant digits or more).
const XK = [0.991455371120812639, 0.949107912342758525, 0.864864423359769073, 0.741531185599394440, 0.586087235467691130, 0.405845151377397167, 0.207784955007898468, 0];
const WK = [0.022935322010529225, 0.063092092629978553, 0.104790010322250184, 0.140653259715525919, 0.169004726639267903, 0.190350578064785410, 0.204432940075298892, 0.209482141084727828];
const WG = [0.129484966168869693, 0.279705391489276668, 0.381830050505118945, 0.417959183673469388];   // at XK[1], XK[3], XK[5], XK[7]

function gk15(f, a, b) {
  const c = (a + b) / 2, h = (b - a) / 2;
  const fc = f(c); let k = WK[7] * fc, g = WG[3] * fc;
  for (let i = 0; i < 7; i++) {
    const x = h * XK[i], f1 = f(c - x), f2 = f(c + x);
    k += WK[i] * (f1 + f2);
    if (i % 2 === 1) g += WG[(i - 1) / 2] * (f1 + f2);
  }
  return { value: k * h, err: Math.abs((k - g) * h) };
}

export function quad(f, a, b, { tol = 1e-10, maxEval = 20000 } = {}) {
  if (!(Number.isFinite(a) && Number.isFinite(b))) return unresolved('the interval must have finite ends');
  if (a === b) return approx(0, 'adaptive Gauss–Kronrod quadrature', estimate(0));
  let evals = 0, bad = null;
  const g = (x) => { evals++; const v = f(x); if (!Number.isFinite(v) && !bad) bad = x; return v; };
  const heap = [{ a, b, ...gk15(g, a, b) }];
  if (bad != null) return unresolved(`the integrand is undefined or infinite at t ≈ ${bad.toPrecision(6)}`);
  let total = heap[0].value, err = heap[0].err;
  while (err > tol * Math.max(1, Math.abs(total))) {
    if (evals + 30 > maxEval) return unresolved(`the quadrature did not reach its tolerance in ${maxEval} evaluations (estimated error ${err.toPrecision(2)}); the integrand may be unbounded or oscillate fast`);
    heap.sort((p, q) => q.err - p.err);
    const w = heap.shift(), m = (w.a + w.b) / 2;
    if (m <= w.a || m >= w.b) return unresolved('the interval could not be divided further in floating point');
    const L = { a: w.a, b: m, ...gk15(g, w.a, m) }, R = { a: m, b: w.b, ...gk15(g, m, w.b) };
    if (bad != null) return unresolved(`the integrand is undefined or infinite at t ≈ ${bad.toPrecision(6)}`);
    heap.push(L, R);
    total += L.value + R.value - w.value; err += L.err + R.err - w.err;
  }
  total = heap.reduce((s, p) => s + p.value, 0); err = heap.reduce((s, p) => s + p.err, 0);
  err = Math.max(err, 1e-15 * Math.max(1, Math.abs(total)) * heap.length);   // never below rounding: an estimate of 0 would overstate it
  return approx(total, 'adaptive Gauss–Kronrod quadrature (7–15 points)', estimate(err), { evaluations: evals });
}

// ∫_a^b x^p dx exactly, for rational p and rational a < b. The integral is improper when p < 0 and 0 is in [a, b]:
// it converges when p > −1 (∫₀¹ x^(−1/2) dx = 2) and diverges when p ≤ −1 (∫₀¹ dx/x). A negative base with a
// non-whole p is outside the real domain unless the denominator of p is odd.
export function integratePower(p, a, b) {
  p = Q.of(p); a = Q.of(a); b = Q.of(b);
  if (a.cmp(b) >= 0) return undef('the interval must have a < b');
  if (!p.isInteger() && p.d % 2n === 0n && a.sign() < 0) return undef(`x^(${p.toString()}) is not real for negative x`);
  const containsZero = a.sign() <= 0 && b.sign() >= 0;
  if (p.sign() < 0 && containsZero) {
    if (p.cmp(Q.MINUS_ONE) <= 0) return divergent(`x^(${p.toString()}) is unbounded at 0 and its integral near 0 grows without bound (p ≤ −1)`);
    if (a.sign() < 0 && b.sign() > 0) {   // both sides of 0: the sum of two convergent improper integrals
      const left = integratePower(p, a, Q.ZERO), right = integratePower(p, Q.ZERO, b);
      if (left.kind !== 'exact' || right.kind !== 'exact') return left.kind !== 'exact' ? left : right;
      const v = S.add(left.node, right.node); return exact(S.toFloat(v, {}), S.pretty(v), { node: v, improper: true });
    }
  }
  const X = (t) => S.num(t);
  let v;
  if (p.eq(Q.MINUS_ONE)) v = S.sub(S.fn('ln', S.fn('abs', X(b))), S.fn('ln', S.fn('abs', X(a))));
  else { const p1 = S.num(p.add(Q.ONE)); v = S.div(S.sub(S.pow(X(b), p1), S.pow(X(a), p1)), p1); }
  return exact(S.toFloat(v, {}), S.pretty(v), { node: v, improper: p.sign() < 0 && containsZero });
}

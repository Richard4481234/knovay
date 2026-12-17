// Rational functions over K = Q(√2, √3)[π], for Calculo 3D (Milestone 3D).
//
// poly.js reads an expression as a polynomial. Many of the expressions 3D has to decide about are not polynomials
// but quotients of them: the curl of the vortex (−y, x)/(x² + y²), the divergence of an inverse-square field, a
// potential's gradient beside its field. This module writes such an expression as one quotient num/den of
// polynomials, cancelling nothing, which is enough for the only question asked of it: **is this expression
// identically zero?** Where the denominator is not zero it is, exactly when the numerator is the zero polynomial,
// and that is decided exactly in K.
//
// What it cannot read — a root of an expression, a logarithm, an exponential, a trigonometric function of anything
// but an angle variable — it reports as unreadable, and the caller falls back to sampling, which is evidence and
// not a proof. No answer from here is a guess: either the numerator is exactly zero, or it is exactly not.
import * as P from './poly.js';
import { Q } from '../la/rational.js';

class NotRational extends Error {}
const numNode = (n) => ({ t: 'n', q: Q.of(n, 1) });

// rational(expr, vars) → { num, den } as polynomials in those variables, or { reason }
export function rational(expr, vars) {
  const map = Object.fromEntries(vars.map((v) => [v, P.Poly.variable(vars, v)]));
  try { return conv(expr, map, vars); } catch (e) {
    if (e instanceof NotRational || e instanceof P.PolyError) return { reason: e.message };
    throw e;
  }
}

// is this expression identically zero where its denominator is not? 'zero', 'nonzero' or 'unreadable'
export function isZero(expr, vars) {
  const r = rational(expr, vars);
  if (r.reason) return { kind: 'unreadable', reason: r.reason };
  if (r.den.isZero()) return { kind: 'unreadable', reason: 'its denominator is the zero polynomial' };
  return r.num.isZero()
    ? { kind: 'zero', reason: 'written as one quotient of polynomials, its numerator is exactly the zero polynomial' }
    : { kind: 'nonzero', reason: 'written as one quotient of polynomials, its numerator is not the zero polynomial' };
}

// are two expressions equal where both are defined? a/b = c/d exactly when ad − bc = 0
export function same(e1, e2, vars) {
  const a = rational(e1, vars), b = rational(e2, vars);
  if (a.reason || b.reason) return { kind: 'unreadable', reason: a.reason || b.reason };
  return a.num.mul(b.den).sub(b.num.mul(a.den)).isZero()
    ? { kind: 'same', reason: 'cross-multiplied, the two quotients agree exactly' }
    : { kind: 'different', reason: 'cross-multiplied, the difference is not the zero polynomial' };
}

const asPoly = (x, map, vars) => {
  const r = P.fromSym(x, map, vars);
  if (!r.poly) throw new NotRational(r.reason);
  return r.poly;
};

function conv(x, map, vars) {
  const ONE = asPoly(numNode(1), map, vars), ZERO = asPoly(numNode(0), map, vars);
  const lift = (p) => ({ num: p, den: ONE });
  switch (x.t) {
    case 'n': case 'c': case 'v': return lift(asPoly(x, map, vars));
    case 'add': {
      let out = { num: ZERO, den: ONE };
      for (const y of x.a) { const r = conv(y, map, vars); out = { num: out.num.mul(r.den).add(r.num.mul(out.den)), den: out.den.mul(r.den) }; }
      return out;
    }
    case 'mul': {
      let out = lift(ONE);
      for (const y of x.a) { const r = conv(y, map, vars); out = { num: out.num.mul(r.num), den: out.den.mul(r.den) }; }
      return out;
    }
    case 'pow': {
      const k = x.e.t === 'n' ? x.e.q.toNumber() : NaN;
      if (Number.isInteger(k) && Math.abs(k) <= 40) {
        const b = conv(x.b, map, vars), n = Math.abs(k);
        const up = { num: b.num.pow(n), den: b.den.pow(n) };
        return k >= 0 ? up : { num: up.den, den: up.num };
      }
      return lift(asPoly(x, map, vars));     // a root of a number, which poly.js reads itself
    }
    case 'fn': return lift(asPoly(x, map, vars));
  }
  throw new NotRational('it could not be read as a quotient of polynomials');
}

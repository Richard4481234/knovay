// Line integrals for Calculo 3D (Milestone 3D): ∫_C f ds (with respect to arc length) and ∫_C F · dr (the work of a
// field along an oriented curve).
//
// Both are turned into one integral in the parameter: with r(t) = (x(t), y(t), z(t)) on a ≤ t ≤ b,
//     ∫_C f ds = ∫_a^b f(r(t)) |r′(t)| dt        and        ∫_C F · dr = ∫_a^b F(r(t)) · r′(t) dt.
// The integrand is built symbolically by substituting the curve into the function, so it is the same object the
// rest of the engine works with: it is integrated exactly when it is a polynomial over K = Q(√2, √3)[π] (the work
// of a polynomial field along a polynomial curve usually is), and otherwise by the quadrature of quad.js, which
// reports its own error estimate. |r′(t)| carries a square root, so a scalar line integral is exact only rarely;
// that difference is reported, never hidden.
//
// Orientation. Reversing the direction of travel changes the sign of ∫ F · dr and leaves ∫ f ds alone, because ds is
// a length and is never negative. So the work integral is taken from a to b as given, while the arc-length integral
// is taken over the interval itself, from the smaller end to the larger, and says so.
import * as S from './sym.js';
import * as P from './poly.js';
import { integrate } from './quad.js';
import { invariants } from './curves.js';
import { exact, unresolved, isNumber } from './result.js';
import { Q } from '../la/rational.js';

const T = 't';

// f(r(t)): the expression f, with x, y and z replaced by the curve's components. The function's own conditions are
// written in x, y and z, so they are substituted too: a condition left in x would make the integrand uncompilable in
// t, which is a mistake worth saying out loud because it took a wrong answer on the vortex to find it.
export function along(C, E, variables = ['x', 'y', 'z']) {
  const values = {};
  variables.forEach((v, i) => { if (C.comps[i]) values[v] = C.comps[i].expr; });
  const expr = S.subst(E.expr, values);
  const moved = (E.conditions || []).map((c) => ({ ...c, expr: S.subst(c.expr, values) }));
  return { expr, conditions: S.mergeConditions(moved, ...C.comps.map((c) => c.conditions), S.domain(expr)), variables: [C.param || T], formulaOnly: true };
}

// ∫_a^b of a one-variable expression, exactly when it and its two ends are polynomials over K = Q(√2, √3)[π],
// otherwise by the quadrature of quad.js. Pass the ends as text ('2*pi', '1/2') for the exact path to see them as
// they were written; bare numbers are used exactly only when they are whole or simple fractions.
export function oneDim(E, a, b, { loText = null, hiText = null, ...opts } = {}) {
  const v = E.variables[0] || T, map = { [v]: P.Poly.variable([v], v) };
  const f = P.fromSym(E.expr, map, [v]);
  if (f.poly) {
    const end = (text, value) => {
      if (text != null) { try { return P.fromSym(S.fromText(String(text), [v]).expr, map, [v]).poly || null; } catch (e) { return null; } }
      if (!Number.isFinite(value) || !Number.isInteger(value * 2 ** 20)) return null;
      try { return P.fromSym(S.num(Q.of(Math.round(value * 2 ** 20), 2 ** 20)), map, [v]).poly || null; } catch (e) { return null; }
    };
    const lo = end(loText, a), hi = end(hiText, b);
    if (lo && hi) {
      try {
        const out = P.iterated(f.poly, [{ var: v, lo, hi }]);
        if (out && typeof out.toNumber === 'function') {
          return exact(out.toNumber(), out.text(), { kp: out.toJSON(), spoken: P.kpSpoken(out), note: 'exact: the integrand and both ends are polynomials over Q(√2, √3) with π' });
        }
      } catch (e) { /* fall through to quadrature */ }
    }
  }
  return integrate(E, a, b, opts);
}

// ∫_C f ds. C from curves.curve, f from sym.fromText in x, y, z.
export function scalar(C, f, a, b, opts = {}) {
  const lo = Math.min(a, b), hi = Math.max(a, b);
  const ends = a <= b ? { loText: opts.loText, hiText: opts.hiText } : { loText: opts.hiText, hiText: opts.loText };
  const speed = invariants(C).speed;
  const g = along(C, f);
  const expr = S.mul(g.expr, speed.expr);
  const E = { expr, conditions: S.mergeConditions(g.conditions, speed.conditions, S.domain(expr)), variables: [C.param || T], formulaOnly: true };
  const r = oneDim(E, lo, hi, { ...opts, ...ends });
  return { ...r, integrand: E, orientation: 'none', note: 'with respect to arc length: the direction of travel does not change it' };
}

// ∫_C F · dr, from a to b as given: swapping the ends changes the sign.
export function work(C, F, a, b, opts = {}) {
  const terms = F.comps.map((c, i) => {
    const gi = along(C, c, F.variables.length === 2 ? ['x', 'y'] : ['x', 'y', 'z']);
    return { expr: S.mul(gi.expr, C.d1[i].expr), conditions: S.mergeConditions(gi.conditions, C.d1[i].conditions) };
  });
  const expr = S.add(...terms.map((t) => t.expr));
  const E = { expr, conditions: S.mergeConditions(...terms.map((t) => t.conditions), S.domain(expr)), variables: [C.param || T], formulaOnly: true };
  const r = oneDim(E, a, b, opts);
  return { ...r, integrand: E, orientation: a <= b ? 'forward' : 'reversed', note: 'the sign changes when the curve is travelled the other way' };
}

// The contribution of each piece of the curve, for drawing: n samples of the integrand, and the running total.
export function contributions(E, a, b, n = 160) {
  const f1 = S.compileFloat(E, E.variables), f = (t) => f1([t]);
  const out = [], h = (b - a) / n;
  let total = 0;
  for (let k = 0; k <= n; k++) {
    const t = a + h * k, v = f(t);
    if (k > 0 && Number.isFinite(v)) { const prev = out[k - 1].value; if (Number.isFinite(prev)) total += ((prev + v) / 2) * h; }
    out.push({ t, value: v, running: total });
  }
  return { samples: out, trapezium: total };
}

// A curve travelled the other way: r(a + b − t) on the same interval, for comparing parameterizations.
export const reversedSources = (srcs, a, b, param = T) => srcs.map((s) => `(${s})`.replace(new RegExp(`\\b${param}\\b`, 'g'), `(${a}+${b}-${param})`));

export { isNumber, unresolved };

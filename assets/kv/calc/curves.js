// Space curves for Calculo 3D (Milestone 3A.0): derivatives, speed, the Frenet frame, curvature, torsion and length.
//
// A curve is three expressions in one parameter (from sym.fromText with variables ['t']). Derivatives are symbolic,
// so at an exact parameter value (t = 1/2, t = pi/4) speed, curvature and torsion come out exact where they are
// (the helix: κ = a/(a² + b²)); elsewhere they are floating-point approximations. Length is computed by quadrature,
// reported with its error estimate, and with a guaranteed lower bound: the inscribed polygon, which can never be
// longer than the curve.
import * as S from './sym.js';
import { Q } from '../la/rational.js';
import { valueAt } from './evaluate.js';
import { integrate } from './quad.js';
import { bound, exact, undef, unresolved, isNumber } from './result.js';

export function curve(srcs, param = 't') {
  const comps = srcs.map((s) => S.fromText(s, [param]));
  const d1 = comps.map((c) => S.derivative(c, param)), d2 = d1.map((c) => S.derivative(c, param)), d3 = d2.map((c) => S.derivative(c, param));
  const f = comps.map((c) => S.compileFloat(c)), g1 = d1.map((c) => S.compileFloat(c)), g2 = d2.map((c) => S.compileFloat(c)), g3 = d3.map((c) => S.compileFloat(c));
  const at = (fs, t) => fs.map((h) => h([t]));
  // conditions: where the curve itself is defined (from the components as typed), for drawing (sample.sampleCurve)
  return { param, comps, conditions: S.mergeConditions(...comps.map((c) => c.conditions)), d1, d2, d3, r: (t) => at(f, t), rp: (t) => at(g1, t), rpp: (t) => at(g2, t), rppp: (t) => at(g3, t) };
}

const cross = (a, b) => [S.sub(S.mul(a[1], b[2]), S.mul(a[2], b[1])), S.sub(S.mul(a[2], b[0]), S.mul(a[0], b[2])), S.sub(S.mul(a[0], b[1]), S.mul(a[1], b[0]))];
const dot = (a, b) => S.add(S.mul(a[0], b[0]), S.mul(a[1], b[1]), S.mul(a[2], b[2]));
const conds = (list) => S.mergeConditions(...list.map((c) => c.conditions));

// Speed |r′|, curvature κ = |r′ × r″| / |r′|³ and torsion τ = (r′ × r″)·r‴ / |r′ × r″|² as expressions in t, with
// the conditions under which each formula applies (κ needs r′ ≠ 0; τ needs r′ × r″ ≠ 0, where N and B exist).
export function invariants(C) {
  const v = C.d1.map((c) => c.expr), a = C.d2.map((c) => c.expr), j = C.d3.map((c) => c.expr);
  const vv = dot(v, v), cr = cross(v, a), cc = dot(cr, cr);
  const base = conds([...C.comps, ...C.d1, ...C.d2, ...C.d3]);
  const mk = (expr, extra = []) => ({ expr, conditions: S.mergeConditions(base, S.domain(expr), extra), variables: [C.param], formulaOnly: true });
  return {
    speed: mk(S.pow(vv, S.num(Q.of(1, 2)))),
    curvature: mk(S.mul(S.pow(cc, S.num(Q.of(1, 2))), S.pow(vv, S.num(Q.of(-3, 2)))), [{ rel: '>0', expr: vv, why: 'the curve must be moving (r′ ≠ 0)' }]),
    torsion: mk(S.mul(dot(cr, j), S.pow(cc, S.int(-1))), [{ rel: '>0', expr: cc, why: 'r′ and r″ must not be parallel' }]),
  };
}

// The tangential and normal components of acceleration, a = a_T T + a_N N, as expressions in t:
//   a_T = (r′ · r″)/|r′| (the rate of change of speed),  a_N = |r′ × r″|/|r′| = κ|r′|² = √(|r″|² − a_T²),
// each needing r′ ≠ 0. Also the velocity · acceleration and |r″|, for the page's readouts.
export function acceleration(C) {
  const v = C.d1.map((c) => c.expr), a = C.d2.map((c) => c.expr), vv = dot(v, v), cr = cross(v, a), cc = dot(cr, cr);
  const base = conds([...C.comps, ...C.d1, ...C.d2]), moving = [{ rel: '>0', expr: vv, why: 'the curve must be moving (r′ ≠ 0)' }];
  const mk = (expr, extra = []) => ({ expr, conditions: S.mergeConditions(base, S.domain(expr), extra), variables: [C.param], formulaOnly: true });
  return {
    aT: mk(S.mul(dot(v, a), S.pow(vv, S.num(Q.of(-1, 2)))), moving),
    // a_N² = |a|² − a_T² = a·a − (v·a)²/(v·v): written this way it simplifies where |v × a|/|v| does not (the helix)
    aN: mk(S.pow(S.sub(dot(a, a), S.mul(S.pow(dot(v, a), S.int(2)), S.pow(vv, S.int(-1)))), S.num(Q.of(1, 2))), moving),
    accel: mk(S.pow(dot(a, a), S.num(Q.of(1, 2)))),
  };
}

// Values at a parameter value: exact where t is exact and the values are, otherwise approximate.
export function at(C, t) {
  const I = invariants(C), p = { [C.param]: t };
  return { speed: valueAt(I.speed, p), curvature: valueAt(I.curvature, p), torsion: valueAt(I.torsion, p) };
}

// The Frenet frame in floating point (for drawing): T, N, B, or null for N and B where κ = 0 (a straight piece).
export function frame(C, t) {
  const v = C.rp(t), a = C.rpp(t), sv = Math.hypot(...v);
  if (!(sv > 0) || !v.every(Number.isFinite)) return null;
  const T = v.map((x) => x / sv), at = a[0] * T[0] + a[1] * T[1] + a[2] * T[2], an = a.map((x, i) => x - at * T[i]), na = Math.hypot(...an);
  if (!(na > 1e-12 * Math.max(1, Math.hypot(...a)))) return { T, N: null, B: null, aT: at, aN: 0 };
  const N = an.map((x) => x / na), B = [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]];
  return { T, N, B, aT: at, aN: na };
}

// Length on [a, b] (floats): quadrature of the speed, with its error estimate, and the inscribed polygon with n
// chords as a guaranteed lower bound (a chord is never longer than the arc it spans). If the two disagree
// (quadrature below the bound by more than its estimate) the result is unresolved, not a number.
// A length is not oriented: [b, a] has the same length as [a, b], and a single point has length 0. The speed is
// integrated by integrate(), which first checks that the speed formula is defined on the whole closed interval (a
// curve whose speed is unbounded at an end gives an improper integral, which is not computed as an ordinary one).
export function length(C, a, b, { chords = 256 } = {}) {
  if (!(Number.isFinite(a) && Number.isFinite(b))) return unresolved('the interval must have finite ends');
  if (a > b) [a, b] = [b, a];
  if (a === b) return C.r(a).every(Number.isFinite) ? exact(0, '0', { node: S.int(0), note: 'a single point has length 0' }) : undef('the curve is not defined at this parameter');
  const q = integrate(invariants(C).speed, a, b);
  let L = 0, prev = C.r(a);
  for (let i = 1; i <= chords; i++) {
    const p = C.r(a + (b - a) * i / chords);
    if (!p.every(Number.isFinite) || !prev.every(Number.isFinite)) return unresolved('the curve is undefined somewhere on this interval');
    L += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]); prev = p;
  }
  const lower = { value: L, chords, guarantee: bound(0, 'a lower bound: the inscribed polygon is never longer than the curve (up to floating-point rounding)') };
  if (!isNumber(q)) return { ...q, lowerBound: lower };
  if (q.value < L - Math.max(q.error.value * 10, 1e-9 * L)) return unresolved('the quadrature fell below the inscribed polygon, so it cannot be trusted here', { lowerBound: lower });
  return { ...q, lowerBound: lower };
}

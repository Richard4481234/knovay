// Space curves for Calculo 3D (Milestone 3A.0, corrected in 3B): derivatives, speed, the Frenet frame, curvature,
// torsion and length.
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
import { derivativeAt, identities } from './diffat.js';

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
// Each formula carries the conditions of the derivatives it uses and no others (3B review, issue C): the speed needs
// r and r′, the curvature r, r′ and r″, the torsion r′, r″ and r‴. (Before, all three carried r‴'s conditions, so
// (t, |t|³, 0) had no speed at t = 0, where r‴ does not exist but the speed is 1.)
export function invariants(C) {
  const v = C.d1.map((c) => c.expr), a = C.d2.map((c) => c.expr), j = C.d3.map((c) => c.expr);
  const vv = dot(v, v), cr = cross(v, a), cc = dot(cr, cr);
  const upTo = [conds([...C.comps, ...C.d1]), conds([...C.comps, ...C.d1, ...C.d2]), conds([...C.comps, ...C.d1, ...C.d2, ...C.d3])];
  const mk = (order, expr, extra = []) => ({ expr, conditions: S.mergeConditions(upTo[order - 1], S.domain(expr), extra), variables: [C.param], formulaOnly: true });
  return {
    speed: mk(1, S.pow(vv, S.num(Q.of(1, 2)))),
    curvature: mk(2, S.mul(S.pow(cc, S.num(Q.of(1, 2))), S.pow(vv, S.num(Q.of(-3, 2)))), [{ rel: '>0', expr: vv, why: 'the curve must be moving (r′ ≠ 0)' }]),
    torsion: mk(3, S.mul(dot(cr, j), S.pow(cc, S.int(-1))), [{ rel: '>0', expr: cc, why: 'r′ and r″ must not be parallel' }]),
  };
}

const ORD = ['first', 'second', 'third'];
// Whether a formula's conditions hold on a punctured neighbourhood of the point: each holds strictly there, or is
// "≠ 0" of an expression whose zero at the point is isolated (some derivative is an exact nonzero number there).
function holdsNearby(G, v, point) {
  for (const c of G.conditions || []) {
    const E = { expr: c.expr, conditions: S.domain(c.expr), variables: G.variables }, g0 = valueAt(E, point);
    if (g0.kind !== 'exact') return false;
    const x = g0.value, strict = c.rel === '>0' || c.rel === '>=0' ? x > 0 : c.rel === '!=0' ? x !== 0 : c.rel === '[-1,1]' ? Math.abs(x) < 1 : false;
    if (strict) continue;
    if (c.rel !== '!=0' || x !== 0) return false;
    let D = E, isolated = false;
    for (let k = 1; k <= 6 && !isolated; k++) {
      try { D = S.derivative(D, v); } catch (e) { return false; }
      const d = valueAt(D, point);
      if (d.kind !== 'exact') return false;
      isolated = d.value !== 0;
    }
    if (!isolated) return false;
  }
  return true;
}

// The derivatives r′(t₀), r″(t₀), r‴(t₀) of each component, each order from the one below it, so that a formula
// that does not apply at t₀ never decides (3B review, issue C). Order k is the derivative at t₀ (diffat.derivativeAt)
// of the (k−1)th derivative: of its formula where that applies at t₀; where it does not (3t²/|t| + 3|t| at 0) of a
// form that agrees with the formula near t₀ and with the proved value at t₀ (6|t|), if the conservative identities
// give one that is defined and continuous there; otherwise the order is unresolved, never "does not exist".
// Returns { orders: [[r′₁, r′₂, r′₃], [r″…], [r‴…]] (derivativeAt results), vectors: [{ node, value, exact } or
// { missing }] for each order }.
export function derivativesAt(C, t) {
  const v = C.param, point = { [v]: t }, forms = [C.comps, C.d1, C.d2], orders = [[], [], []];
  for (let i = 0; i < C.comps.length; i++) {
    for (let k = 0; k < 3; k++) {
      let G = forms[k][i];
      if (k > 0) {
        const prev = orders[k - 1][i];
        if (prev.existence === 'nonexistent' || prev.existence === 'function-undefined') { orders[k].push(undef(`the ${ORD[k]} derivative does not exist here, because the ${ORD[k - 1]} does not`, { existence: 'nonexistent', how: 'order' })); continue; }
        if (!isNumber(prev)) { orders[k].push(unresolved(`the ${ORD[k - 1]} derivative was not decided here, so neither is the ${ORD[k]}`, { existence: 'unresolved' })); continue; }
        if (!isNumber(valueAt(G, point))) {
          const H = identities(G.expr), own = { expr: H, conditions: S.domain(H), variables: G.variables }, h0 = valueAt(own, point);
          const agrees = isNumber(h0) && prev.kind === 'exact' && h0.kind === 'exact' && h0.value === prev.value && S.key(S.sub(h0.node, prev.node)) === S.key(S.int(0));
          if (!(agrees && holdsNearby(G, v, point) && holdsNearby(own, v, point))) {
            orders[k].push(unresolved(`the formula for the ${ORD[k - 1]} derivative does not apply here, and no form of it that applies here was found, so whether the ${ORD[k]} derivative exists was not decided`, { existence: 'unresolved' }));
            continue;
          }
          G = own;
        }
      }
      orders[k].push(derivativeAt(G, v, point));
    }
  }
  const vectors = orders.map((list, k) => {
    const bad = list.find((r) => !isNumber(r) || r.existence === 'one-sided');
    // r itself undefined at t (as (t, ln t, 0) at 0): no derivative of any order exists there (before, 'unresolved')
    if (bad) return { missing: bad.existence === 'nonexistent' || bad.existence === 'function-undefined' ? 'does-not-exist' : bad.existence === 'one-sided' ? 'one-sided' : 'unresolved', why: bad.reason || bad.note || `the ${ORD[k]} derivative is one-sided here`, rUndefined: bad.existence === 'function-undefined' || undefined };
    const ex = list.every((r) => r.kind === 'exact' && r.node);
    return { node: ex ? list.map((r) => r.node) : null, value: list.map((r) => r.value), exact: ex };
  });
  return { orders, vectors };
}

// A constant expression as a result (exact where it simplifies to a number or an exact expression).
const constant = (node) => valueAt({ expr: node, conditions: S.domain(node), variables: [] }, {});
const vnorm2 = (u) => dot(u, u);

// Speed, curvature and torsion at t from the derivative vectors at t (used where a formula does not apply).
function fromDerivatives(D, which) {
  const [V, A, J] = D.vectors, need = (k, name) => (D.vectors[k].missing ? (D.vectors.some((w) => w.rUndefined) ? undef(`${name} is not defined here: r(t) is not defined at this point`) : D.vectors[k].missing === 'does-not-exist' ? undef(`${name} is not defined here: the ${ORD[k]} derivative r${'′'.repeat(k + 1)} does not exist`) : unresolved(`${name} was not decided here: ${D.vectors[k].why}`)) : null);
  const exactAll = (...xs) => xs.every((x) => x.exact);
  if (which === 'speed') {
    return need(0, 'the speed') || (V.exact ? constant(S.pow(vnorm2(V.node), S.num(Q.of(1, 2)))) : approxResult(Math.hypot(...V.value)));
  }
  const n0 = need(0, which === 'curvature' ? 'the curvature' : 'the torsion') || need(1, which === 'curvature' ? 'the curvature' : 'the torsion');
  if (n0) return n0;
  if (exactAll(V, A)) {
    const vv = constant(vnorm2(V.node));
    if (vv.kind === 'exact' && vv.value === 0) return undef(`${which === 'curvature' ? 'the curvature' : 'the torsion'} is not defined here: the curve has stopped (r′ = 0)`);
    const cr = cross(V.node, A.node), cc = constant(vnorm2(cr));
    if (which === 'curvature') return constant(S.mul(S.pow(vnorm2(cr), S.num(Q.of(1, 2))), S.pow(vnorm2(V.node), S.num(Q.of(-3, 2)))));
    if (cc.kind === 'exact' && cc.value === 0) return undef('the torsion is not defined here: κ = 0 (r′ and r″ are parallel), so N and B, and with them the torsion, are not defined' + (J.missing === 'does-not-exist' ? '; also, the third derivative r‴ does not exist here' : ''));
    const nj = need(2, 'the torsion'); if (nj) return nj;
    if (J.exact) return constant(S.mul(dot(cr, J.node), S.pow(vnorm2(cr), S.int(-1))));
  }
  return unresolved(`${which} at this point was not computed exactly from the derivatives here`);
}
const approxResult = (x) => (Number.isFinite(x) ? { kind: 'approx', value: x, error: { value: Math.abs(x) * 1e-15 } } : unresolved('not a finite number'));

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

// Values at a parameter value: exact where t is exact and the values are, otherwise approximate. Each quantity uses its
// formula where that applies at t, and otherwise the derivatives at t (derivativesAt), so a third derivative that
// does not exist does not take the speed or the curvature with it.
export function at(C, t) {
  const I = invariants(C), p = { [C.param]: t };
  const out = { speed: valueAt(I.speed, p), curvature: valueAt(I.curvature, p), torsion: valueAt(I.torsion, p) };
  if (Object.values(out).every(isNumber)) return out;
  const D = derivativesAt(C, t);
  for (const k of ['speed', 'curvature', 'torsion']) if (!isNumber(out[k])) out[k] = fromDerivatives(D, k);
  out.derivatives = D;
  return out;
}

// a_T, a_N and |a| at t, by the formulas where they apply and otherwise from the derivatives at t.
export function accelerationAt(C, t, A = acceleration(C)) {
  const p = { [C.param]: t }, out = { aT: valueAt(A.aT, p), aN: valueAt(A.aN, p), accel: valueAt(A.accel, p) };
  if (Object.values(out).every(isNumber)) return out;
  const D = derivativesAt(C, t), [V, Acc] = D.vectors;
  const miss = (k) => (D.vectors.some((w) => w.rUndefined) ? undef('not defined here: r(t) is not defined at this point') : D.vectors[k].missing === 'does-not-exist' ? undef(`not defined here: r${'′'.repeat(k + 1)} does not exist`) : unresolved(`not decided here: ${D.vectors[k].why}`));
  if (!isNumber(out.accel)) out.accel = Acc.missing ? miss(1) : Acc.exact ? constant(S.pow(vnorm2(Acc.node), S.num(Q.of(1, 2)))) : approxResult(Math.hypot(...Acc.value));
  if (!isNumber(out.aT) || !isNumber(out.aN)) {
    if (V.missing || Acc.missing) { const m = V.missing ? miss(0) : miss(1); if (!isNumber(out.aT)) out.aT = m; if (!isNumber(out.aN)) out.aN = m; }
    else if (V.exact && Acc.exact) {
      const vv = constant(vnorm2(V.node));
      if (vv.kind === 'exact' && vv.value === 0) { const m = undef('not defined here: the curve has stopped (r′ = 0)'); out.aT = isNumber(out.aT) ? out.aT : m; out.aN = isNumber(out.aN) ? out.aN : m; }
      else {
        const va = dot(V.node, Acc.node), aa = vnorm2(Acc.node), w = vnorm2(V.node);
        if (!isNumber(out.aT)) out.aT = constant(S.mul(va, S.pow(w, S.num(Q.of(-1, 2)))));
        if (!isNumber(out.aN)) out.aN = constant(S.pow(S.sub(aa, S.mul(S.pow(va, S.int(2)), S.pow(w, S.int(-1)))), S.num(Q.of(1, 2))));
      }
    }
  }
  out.derivatives = D;
  return out;
}

// The Frenet frame in floating point (for drawing): T, and N and B where the direction of turning can be computed.
// `given` may supply r′ and r″ at t as numbers (from derivativesAt) where the formulas do not apply.
// status says why N is missing (3B review, issue C):
//   'defined'      N = (normal part of r″)/|normal part|; aN is that length (2·10⁻¹³ for (t, 10⁻¹³t², 0) at 0: small,
//                  not zero: the decision is relative to |r″|, with no absolute threshold)
//   'zero'         the normal part of r″ is exactly 0 in floating point (r″ = 0, or exactly along T): κ = 0 here as
//                  far as these numbers show; an exact κ, where the page has one, decides
//   'unreliable'   the normal part is within rounding error of 0 relative to |r″| (r″ almost exactly along T), so its
//                  direction cannot be trusted; κ may be small but nonzero
//   null frame     r′ = 0 or not finite: the point has stopped, and T is not defined either.
export function frame(C, t, given = null) {
  const v = given && given.v ? given.v : C.rp(t), a = given && given.a ? given.a : C.rpp(t), sv = Math.hypot(...v);
  if (!(sv > 0) || !v.every(Number.isFinite)) return null;
  const T = v.map((x) => x / sv);
  if (!a.every(Number.isFinite)) return { T, N: null, B: null, aT: NaN, aN: NaN, status: 'unknown' };
  const sa = Math.hypot(...a), at = a[0] * T[0] + a[1] * T[1] + a[2] * T[2], an = a.map((x, i) => x - at * T[i]), na = Math.hypot(...an);
  if (na === 0 || sa === 0) return { T, N: null, B: null, aT: at, aN: 0, status: 'zero' };
  if (na <= 64 * Number.EPSILON * sa) return { T, N: null, B: null, aT: at, aN: na, status: 'unreliable' };
  const N = an.map((x) => x / na), B = [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]];
  return { T, N, B, aT: at, aN: na, status: 'defined' };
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

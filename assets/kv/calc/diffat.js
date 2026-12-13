// Whether a derivative exists at a point, kept apart from whether the derivative FORMULA applies there (Milestone
// 3A.0, corrections of brief part 1, section 8).
//
// sym.derivative gives a formula, valid where its own conditions hold. That set can be smaller than the set where f
// is differentiable: √(x⁴) = x² is differentiable at 0 with derivative 0, but the formula 2x³/√(x⁴) needs x ≠ 0. So a
// formula that does not apply proves nothing. derivativeAt() answers with one of:
//   function-undefined  f itself is not defined at the point (so it has no derivative there)
//   exists              the derivative exists; its value is exact or approximate, and `how` says why:
//                         'formula' (the formula applies at the point),
//                         'identity' (a conservative identity that keeps f's values and domain, then the formula),
//                         'rule' (a proved rule for |u|^p at a zero of u), 'sum' (term by term)
//   one-sided           along the line of differentiation, f's domain lies on one side of the point only; the
//                       one-sided derivative from inside exists
//   nonexistent         proved not to exist: the one-sided derivatives differ (|u| with u′ ≠ 0), or the difference
//                       quotient is unbounded (|u|^p or u^p with 0 < p < 1 and u′ ≠ 0), or the point is isolated in
//                       f's domain along the line of differentiation (no difference quotient to take a limit of)
//   unresolved          the formula does not apply here and no rule decides. Never read as "does not exist".
// The identities and rules are few and deliberately conservative; this is not a computer algebra system. Partial
// derivatives: the other variables are held at the point's values. Existence of partial derivatives is not
// differentiability: see the tangent-plane page, which draws a plane only where the partial derivative formulas apply
// on a whole neighbourhood (continuous partial derivatives, so f is differentiable).
import * as S from './sym.js';
import { Q } from '../la/rational.js';
import { valueAt, coordinate } from './evaluate.js';
import { exact, undef, unresolved, isNumber, describe as describeResult } from './result.js';

const isEvenInt = (e) => e.t === 'n' && e.q.isInteger() && e.q.n % 2n === 0n;
const HALF = Q.of(1, 2);

// Conservative identities, applied bottom-up. Each keeps the value of the expression wherever it is defined:
//   (u^(2m))^(1/2) = |u|^m        |u|^(2m) = u^(2m)        |u^(2m)| = u^(2m)        (u^n)^(1/n) = u for odd n
// The rewritten expression is used with f's ORIGINAL conditions, so f's domain is kept.
export function identities(x, used = []) {
  switch (x.t) {
    case 'add': return S.add(...x.a.map((y) => identities(y, used)));
    case 'mul': {
      // u^(2m) = |u|^(2m), used only inside a product that also has a power of |u|, so that the powers combine:
      // u²·|u|⁻¹ = |u| (3B review, issue C: the second derivative of |t|³ is 3t²/|t| + 3|t| = 6|t| where t ≠ 0)
      const fs = x.a.map((y) => identities(y, used));
      const absOf = (y) => (y.t === 'fn' && y.f === 'abs' ? y.x : y.t === 'pow' && y.b.t === 'fn' && y.b.f === 'abs' ? y.b.x : null);
      const absKeys = new Set(fs.map(absOf).filter(Boolean).map(S.key));
      if (!absKeys.size) return S.mul(...fs);
      return S.mul(...fs.map((y) => {
        if (y.t === 'pow' && isEvenInt(y.e) && absKeys.has(S.key(y.b))) { used.push('u²ᵐ = |u|²ᵐ'); return S.pow(S.fn('abs', y.b), y.e); }
        return y;
      }));
    }
    case 'fn': {
      const u = identities(x.x, used);
      if (x.f === 'abs' && u.t === 'pow' && isEvenInt(u.e)) { used.push('|u²ᵐ| = u²ᵐ'); return u; }
      return S.fn(x.f, u);
    }
    case 'pow': {
      const b = identities(x.b, used), e = x.e;
      if (e.t === 'n') {
        if (b.t === 'pow' && isEvenInt(b.e) && e.q.eq(HALF)) {
          const m = b.e.q.div(2);
          used.push('√(u²ᵐ) = |u|ᵐ');
          if (m.n % 2n === 0n) { used.push('|u|²ᵏ = u²ᵏ'); return S.pow(b.b, S.num(m)); }
          return m.isOne() ? S.fn('abs', b.b) : S.pow(S.fn('abs', b.b), S.num(m));
        }
        if (b.t === 'pow' && b.e.t === 'n' && b.e.q.isInteger() && b.e.q.n % 2n !== 0n && b.e.q.sign() > 0 && e.q.eq(Q.of(1n, b.e.q.n))) { used.push('(uⁿ)^(1/n) = u for odd n'); return b.b; }
        if (b.t === 'fn' && b.f === 'abs' && isEvenInt(e)) { used.push('|u|²ᵐ = u²ᵐ'); return S.pow(b.x, e); }
      }
      return S.pow(b, identities(x.e, used));
    }
    default: return x;
  }
}

// c · u^p or c · |u|^p at the top level (c a number): { c, u, p, abs } or null.
function powerForm(x) {
  let c = Q.ONE, y = x;
  if (y.t === 'mul' && y.a.length === 2 && y.a[0].t === 'n') { c = y.a[0].q; y = y.a[1]; }
  if (y.t === 'fn' && y.f === 'abs') return { c, u: y.x, p: Q.ONE, abs: true };
  if (y.t === 'pow' && y.e.t === 'n' && y.e.q.sign() > 0) {
    if (y.b.t === 'fn' && y.b.f === 'abs') return { c, u: y.b.x, p: y.e.q, abs: true };
    if (!y.e.q.isInteger()) return { c, u: y.b, p: y.e.q, abs: false };
  }
  return null;
}
const isZeroResult = (r) => r.kind === 'exact' && r.value === 0;

// Along variable v through the point, which sides lie in f's domain? For each side: 'inside' (a one-sided
// neighbourhood on that line is in the domain), 'outside' (a punctured one-sided neighbourhood is not), or 'unknown'.
// A condition that holds strictly at the point holds nearby (by continuity). One that holds with equality (g = 0 for
// g ≥ 0, or g = ±1 for g in [−1, 1]) is decided by the sign of the first derivative of g along v that is not 0 at the
// point (Taylor's theorem; up to the sixth, and only when those derivatives are exact numbers there): g ≈ c·tᵏ/k!, so
// its sign is that of c on the right and of c·(−1)ᵏ on the left. A condition that does not depend on v at all (its
// derivative along v is 0 identically) holds on the whole line. Otherwise 'unknown'.
export function lineSides(F, v, point) {
  const worse = (a, b) => (a === 'outside' || b === 'outside' ? 'outside' : a === 'unknown' || b === 'unknown' ? 'unknown' : 'inside');
  let left = 'inside', right = 'inside';
  for (const c of F.conditions || []) {
    const [l, r] = sidesOf(c, F.variables, v, point);
    left = worse(left, l); right = worse(right, r);
  }
  return { left, right };
}
function sidesOf({ rel, expr }, variables, v, point) {
  const G = { expr, conditions: S.domain(expr), variables }, g0 = valueAt(G, point);
  if (g0.kind !== 'exact') return ['unknown', 'unknown'];
  const x = g0.value;
  const strict = rel === '>0' ? x > 0 : rel === '>=0' ? x > 0 : rel === '!=0' ? x !== 0 : rel === '[-1,1]' ? Math.abs(x) < 1 : false;
  if (strict) return ['inside', 'inside'];
  const edge = (rel === '>=0' && x === 0) || (rel === '[-1,1]' && Math.abs(x) === 1);
  if (!edge) return ['unknown', 'unknown'];
  const flip = rel === '[-1,1]' && x === 1 ? -1 : 1;   // g ≤ 1 near the point when 1 − g ≥ 0
  let D = G;
  for (let k = 1; k <= 6; k++) {
    try { D = S.derivative(D, v); } catch (e) { return ['unknown', 'unknown']; }
    if (D.expr.t === 'n' && D.expr.q.isZero()) return k === 1 ? ['inside', 'inside'] : ['unknown', 'unknown'];
    const d = valueAt(D, point);
    if (d.kind !== 'exact') return ['unknown', 'unknown'];
    if (d.value !== 0) {
      const sr = Math.sign(d.value) * flip, sl = sr * (k % 2 ? -1 : 1);
      return [sl > 0 ? 'inside' : 'outside', sr > 0 ? 'inside' : 'outside'];
    }
  }
  return ['unknown', 'unknown'];
}
const provedNonzero = (r) => (r.kind === 'exact' && r.value !== 0) || (r.kind === 'approx' && r.error && Math.abs(r.value) > r.error.value);

export function derivativeAt(F, v, point) {
  const f0 = valueAt(F, point);
  if (f0.kind === 'undefined' || f0.kind === 'indeterminate') return undef('f is not defined at this point, so it has no derivative here', { existence: 'function-undefined' });
  if (!isNumber(f0)) return unresolved(`f could not be evaluated reliably here (${f0.reason || f0.kind})`, { existence: 'unresolved' });
  // the domain along the line of differentiation comes first: a formula can apply at a point no other point of the
  // domain comes near (x + 0·√(−x²) at 0), and a point on the edge of the domain can still have the whole line through
  // it in the domain (√y + x along x at (0, 0))
  const sides = lineSides(F, v, point);
  if (sides.left === 'outside' && sides.right === 'outside') return undef(`the derivative does not exist here: along ${v}, this point is isolated in f's domain (f is defined at no other point nearby on that line), so the difference quotient has nothing to approach`, { existence: 'nonexistent', how: 'domain', formulaApplies: false });
  const twoSided = sides.left === 'inside' && sides.right === 'inside';
  const oneSided = (sides.left === 'inside' && sides.right === 'outside') || (sides.left === 'outside' && sides.right === 'inside');
  const kindOf = (r) => (twoSided ? 'exists' : oneSided ? 'one-sided' : r.oneSided ? 'one-sided' : 'exists');
  const settle = (r, extra) => {
    const e = kindOf(r), note = twoSided && r.oneSided ? `this point is on the edge of f's domain, but along ${v} the domain contains a whole interval around it, so the derivative is two-sided` : undefined;
    return { ...r, ...extra, oneSided: e === 'one-sided', existence: e, ...(note ? { note: extra.note ? `${extra.note}; ${note}` : note } : {}) };
  };
  let D;
  try { D = S.derivative(F, v); } catch (e) { return unresolved(e.message, { existence: 'unresolved' }); }
  const r = valueAt(D, point);
  if (isNumber(r)) return settle(r, { how: 'formula', formulaApplies: true, formula: D });
  const why = `the formula ${S.pretty(D.expr)} does not apply here`;
  const pw = (q) => (q.isInteger() ? q.toString() : `(${q.toString()})`);
  // 1. conservative identities, with f's original conditions
  const used = [], G = identities(F.expr, used);
  if (used.length && S.key(G) !== S.key(F.expr)) {
    try {
      const DG = S.derivative({ expr: G, conditions: F.conditions, variables: F.variables }, v), rg = valueAt(DG, point);
      if (isNumber(rg)) return settle(rg, { how: 'identity', formulaApplies: false, note: `${why}; by ${[...new Set(used)].join(' and ')}, f = ${S.pretty(G)} where f is defined, whose derivative ${S.pretty(DG.expr)} applies here` });
    } catch (e) { /* fall through to the rules */ }
  }
  // 2. sums, term by term (with f's conditions, so each term is defined where f is): if every term has a derivative,
  //    so does the sum; if exactly one term provably has none and every other term has one, the sum has none (else
  //    that term's derivative would be the difference of two that exist). Anything else is not decided here.
  const G2 = identities(F.expr);
  if (G2.t === 'add') {
    const parts = G2.a.map((term) => derivativeAt({ expr: term, conditions: F.conditions, variables: F.variables }, v, point));
    // every term shares f's conditions, so a one-sided term is one-sided on the same side as the others
    const ok = parts.filter((q) => q.existence === 'exists' || q.existence === 'one-sided'), no = parts.filter((q) => q.existence === 'nonexistent');
    if (ok.length === parts.length) {
      const side = ok.some((q) => q.existence === 'one-sided') ? 'one-sided' : 'exists';
      if (ok.every((q) => q.kind === 'exact')) { const node = S.add(...ok.map((q) => q.node)); return exact(S.toFloat(node, {}), S.pretty(node), { node, existence: side, oneSided: side === 'one-sided', how: 'sum', formulaApplies: false, note: `${why}; but each term of f has a derivative here, so the sum does` }); }
    } else if (no.length === 1 && ok.length === parts.length - 1) {
      return undef(`the derivative does not exist here: one term's derivative does not exist (${no[0].reason.replace(/^the derivative does not exist here: /, '')}) and every other term's does`, { existence: 'nonexistent', how: 'sum', formulaApplies: false });
    }
  }
  // 2b. a product that is 0 at the point and vanishes there to a total order above 1 (3B review, issue C): each factor
  //     that is 0 here is bounded by a constant times |h|^q, with q = p for |u|^p or u^p (u differentiable with u = 0
  //     here), q = n for uⁿ, and q = 1 for any other differentiable factor; each factor that is not 0 here is
  //     continuous here (its own conditions hold strictly). With Σq > 1, |f(t₀ + h)| ≤ C|h|^Σq, so f′ = 0. Example:
  //     t·|t| at 0, the derivative of |t|³'s derivative 3t|t|.
  if (G2.t === 'mul' && isZeroResult(f0)) {
    let order = Q.ZERO, ok = true;
    for (const fac of G2.a) {
      if (fac.t === 'n') continue;
      const own = { expr: fac, conditions: S.domain(fac), variables: F.variables }, fv = valueAt(own, point);
      if (!isNumber(fv)) { ok = false; break; }
      if (!isZeroResult(fv)) {
        const sd = lineSides(own, v, point);
        if (sd.left !== 'inside' || sd.right !== 'inside') { ok = false; break; }
        continue;
      }
      const pf = powerForm(fac), intPow = fac.t === 'pow' && fac.e.t === 'n' && fac.e.q.isInteger() && fac.e.q.sign() > 0;
      const base = pf ? pf.u : intPow ? fac.b : fac, q = pf ? pf.p : intPow ? fac.e.q : Q.ONE;
      const B = { expr: base, conditions: S.domain(base), variables: F.variables };
      const db = derivativeAt(B, v, point);
      if (!isZeroResult(valueAt(B, point)) || db.existence !== 'exists') { ok = false; break; }
      order = order.add(q);
    }
    if (ok && order.cmp(Q.ONE) > 0) return settle(exact(0, '0', { node: S.int(0) }), { how: 'rule', formulaApplies: false, note: `${why}; but f is a product that is 0 here and vanishes to total order ${order.toString()} > 1 (it is at most a constant times |h|^${pw(order)}), so the derivative is 0` });
  }
  // 3. rules at a zero of u, for c·|u|^p and c·u^p (0 < p < 1)
  const form = powerForm(identities(F.expr)) || powerForm(F.expr);
  if (form && !form.c.isZero()) {
    const U = { expr: form.u, conditions: S.domain(form.u), variables: F.variables }, u0 = valueAt(U, point);
    if (isZeroResult(u0)) {
      let du;
      try { du = valueAt(S.derivative(U, v), point); } catch (e) { du = { kind: 'unresolved' }; }
      const one = form.p.isOne(), gt1 = form.p.cmp(Q.ONE) > 0, lt1 = form.p.cmp(Q.ONE) < 0;
      if (form.abs && gt1 && isNumber(du)) return exact(0, '0', { node: S.int(0), existence: 'exists', how: 'rule', note: `${why}; but u = ${S.pretty(form.u)} is 0 here and differentiable, so |u|^${pw(form.p)} is at most a constant times |h|^${pw(form.p)}, with ${form.p.toString()} > 1: the derivative is 0`, formulaApplies: false });
      if (form.abs && one && isZeroResult(du)) return exact(0, '0', { node: S.int(0), existence: 'exists', how: 'rule', note: `${why}; but u = ${S.pretty(form.u)} and its derivative are both 0 here, so |u| is small compared with h: the derivative is 0`, formulaApplies: false });
      if (form.abs && one && provedNonzero(du)) return undef(`the derivative does not exist here: u = ${S.pretty(form.u)} is 0 and its derivative is ${S.pretty(du.node || S.num(Q.of(0)))}${du.kind === 'approx' ? ' (approximately)' : ''}, not 0, so the one-sided derivatives of |u| are +|u′| and −|u′|, which differ`, { existence: 'nonexistent', how: 'rule', formulaApplies: false });
      if (lt1 && provedNonzero(du)) {
        const edge = !form.abs && form.p.d % 2n === 0n;
        return undef(`the derivative does not exist here: u = ${S.pretty(form.u)} is 0 and u′ ≠ 0, so the difference quotient of ${form.abs ? '|u|' : 'u'}^${pw(form.p)} grows without bound${edge ? ' from inside the domain (a vertical tangent at its edge)' : ' (a vertical tangent)'}`, { existence: 'nonexistent', how: 'rule', oneSided: edge, formulaApplies: false });
      }
    }
  }
  // 4. a partial derivative is the derivative of the one-variable function obtained by holding the other variables at
  //    the point's values (3B): substitute them exactly and decide that function (√(x² + y²) at (0, 0) along x is
  //    √(x²) = |x|, which has no derivative at 0). The conditions are substituted too, so the domain along the line
  //    is kept.
  const others = (F.variables || []).filter((w) => w !== v);
  if (others.length) {
    const vals = {};
    for (const w of others) { const c = coordinate(point[w]); if (!c.node) { vals.bad = true; break; } vals[w] = c.node; }
    if (!vals.bad) {
      const G = { expr: S.subst(F.expr, vals), conditions: (F.conditions || []).map((c) => ({ ...c, expr: S.subst(c.expr, vals) })), variables: [v] };
      if (S.key(G.expr) !== S.key(F.expr)) {
        const r1 = derivativeAt(G, v, { [v]: point[v] });
        if (r1.existence !== 'unresolved') {
          const held = `with ${others.map((w) => `${w} = ${point[w]}`).join(', ')} held, f is ${S.pretty(G.expr)} along this line`;
          return r1.kind === 'undefined' ? { ...r1, reason: `${r1.reason} (${held})` } : { ...r1, note: `${held}${r1.note ? `; ${r1.note}` : ''}` };
        }
      }
    }
  }
  return unresolved(`${why}, and whether the derivative exists here was not decided (a formula that does not apply proves nothing)`, { existence: 'unresolved', formulaApplies: false });
}

// In words, for a page: never "undefined" for a derivative that might exist.
export function describeDerivativeAt(r) {
  switch (r.existence) {
    case 'function-undefined': return 'none: f is not defined at this point';
    case 'nonexistent': return `does not exist: ${r.reason.replace(/^the derivative does not exist here: /, '')}`;
    case 'unresolved': return `not decided: ${r.reason}`;
    default: return describeResult({ ...r, note: undefined }) + (r.note ? ` (${r.note})` : '');
  }
}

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
//   one-sided           the point is on the edge of f's domain; the one-sided derivative from inside exists
//   nonexistent         proved not to exist: the one-sided derivatives differ (|u| with u′ ≠ 0), or the difference
//                       quotient is unbounded (|u|^p or u^p with 0 < p < 1 and u′ ≠ 0)
//   unresolved          the formula does not apply here and no rule decides. Never read as "does not exist".
// The identities and rules are few and deliberately conservative; this is not a computer algebra system. Partial
// derivatives: the other variables are held at the point's values. Existence of partial derivatives is not
// differentiability: see the tangent-plane page, which draws a plane only where the partial derivative formulas apply
// on a whole neighbourhood (continuous partial derivatives, so f is differentiable).
import * as S from './sym.js';
import { Q } from '../la/rational.js';
import { valueAt } from './evaluate.js';
import { exact, undef, unresolved, isNumber, describe as describeResult } from './result.js';

const isEvenInt = (e) => e.t === 'n' && e.q.isInteger() && e.q.n % 2n === 0n;
const HALF = Q.of(1, 2);

// Conservative identities, applied bottom-up. Each keeps the value of the expression wherever it is defined:
//   (u^(2m))^(1/2) = |u|^m        |u|^(2m) = u^(2m)        |u^(2m)| = u^(2m)        (u^n)^(1/n) = u for odd n
// The rewritten expression is used with f's ORIGINAL conditions, so f's domain is kept.
export function identities(x, used = []) {
  switch (x.t) {
    case 'add': return S.add(...x.a.map((y) => identities(y, used)));
    case 'mul': return S.mul(...x.a.map((y) => identities(y, used)));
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
const provedNonzero = (r) => (r.kind === 'exact' && r.value !== 0) || (r.kind === 'approx' && r.error && Math.abs(r.value) > r.error.value);

export function derivativeAt(F, v, point) {
  const f0 = valueAt(F, point);
  if (f0.kind === 'undefined' || f0.kind === 'indeterminate') return undef('f is not defined at this point, so it has no derivative here', { existence: 'function-undefined' });
  if (!isNumber(f0)) return unresolved(`f could not be evaluated reliably here (${f0.reason || f0.kind})`, { existence: 'unresolved' });
  let D;
  try { D = S.derivative(F, v); } catch (e) { return unresolved(e.message, { existence: 'unresolved' }); }
  const r = valueAt(D, point);
  if (isNumber(r)) return { ...r, existence: r.oneSided ? 'one-sided' : 'exists', how: 'formula', formulaApplies: true, formula: D };
  const why = `the formula ${S.pretty(D.expr)} does not apply here`;
  const pw = (q) => (q.isInteger() ? q.toString() : `(${q.toString()})`);
  // 1. conservative identities, with f's original conditions
  const used = [], G = identities(F.expr, used);
  if (used.length && S.key(G) !== S.key(F.expr)) {
    try {
      const DG = S.derivative({ expr: G, conditions: F.conditions, variables: F.variables }, v), rg = valueAt(DG, point);
      if (isNumber(rg)) return { ...rg, existence: rg.oneSided ? 'one-sided' : 'exists', how: 'identity', formulaApplies: false, note: `${why}; by ${[...new Set(used)].join(' and ')}, f = ${S.pretty(G)} where f is defined, whose derivative ${S.pretty(DG.expr)} applies here` };
    } catch (e) { /* fall through to the rules */ }
  }
  // 2. sums, term by term (with f's conditions, so each term is defined where f is): if every term has a derivative,
  //    so does the sum; if exactly one term provably has none and every other term has one, the sum has none (else
  //    that term's derivative would be the difference of two that exist). Anything else is not decided here.
  const G2 = identities(F.expr);
  if (G2.t === 'add') {
    const parts = G2.a.map((term) => derivativeAt({ expr: term, conditions: F.conditions, variables: F.variables }, v, point));
    const ok = parts.filter((q) => q.existence === 'exists'), no = parts.filter((q) => q.existence === 'nonexistent');
    if (ok.length === parts.length) {
      if (ok.every((q) => q.kind === 'exact')) { const node = S.add(...ok.map((q) => q.node)); return exact(S.toFloat(node, {}), S.pretty(node), { node, existence: 'exists', how: 'sum', formulaApplies: false, note: `${why}; but each term of f has a derivative here, so the sum does` }); }
    } else if (no.length === 1 && ok.length === parts.length - 1) {
      return undef(`the derivative does not exist here: one term's derivative does not exist (${no[0].reason.replace(/^the derivative does not exist here: /, '')}) and every other term's does`, { existence: 'nonexistent', how: 'sum', formulaApplies: false });
    }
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

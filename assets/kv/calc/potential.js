// Conservative fields and potential functions, for Calculo 3D (Milestone 3D).
//
// F is conservative on a region when it is the gradient of some φ there; then ∫_C F · dr depends only on the ends of
// C, every closed loop gives 0, and φ(end) − φ(start) is the integral. The test people are taught — curl F = 0 — is
// **necessary and not sufficient**: it decides the matter only on a domain with no holes (simply connected). The
// standard counterexample is F = (−y, x)/(x² + y²), whose scalar curl is 0 wherever it is defined and whose
// circulation round a circle about the origin is 2π: the origin is missing from its domain, and that one missing
// point is the whole of the difference.
//
// What this module settles, and how:
//   curlZero       exactly, through ratfun.js, or left open and said to be open
//   holes          the points the conditions of F leave out, found from its own conditions, not guessed
//   potential      built by the textbook construction: antiderivative of P in x, then the part that is left in y
//                  (and in z in space). It is returned only when ∇φ = F is then **verified exactly**
//   verify         a φ typed by a learner: ∇φ compared with F component by component, exactly where both can be read
//                  as quotients of polynomials, and otherwise by sampling, which is evidence and not a proof
import * as S from './sym.js';
import { Q } from '../la/rational.js';
import { isZero as ratIsZero, same as ratSame } from './ratfun.js';
import { vanishes } from './vector.js';

// ---------------------------------------------------------------- is the curl zero, and are there holes?
export function curlFree(fld) {
  if (fld.planar) return vanishes(fld.curl, fld.variables);
  const each = fld.curl.map((E) => vanishes(E, fld.variables));
  if (each.every((v) => v.kind === 'zero')) return { kind: 'zero', proved: true, how: 'every component of the curl is exactly 0' };
  const bad = each.find((v) => v.kind === 'nonzero');
  if (bad) return { kind: 'nonzero', proved: true, how: bad.how };
  return { kind: 'unresolved', proved: false, how: 'at least one component of the curl could not be settled exactly' };
}

// The conditions F carries are what its domain leaves out: '(x² + y²) ≠ 0' leaves out one point, 'x > 0' a half plane.
export function holes(fld) {
  const list = fld.conditions.map((c) => ({ text: S.describeCondition ? S.describeCondition(c) : `${S.pretty(c.e)} ${c.rel}`, rel: c.rel, expr: c.e }));
  return { any: list.length > 0, list, simplyConnected: list.length === 0 ? 'yes' : 'unknown' };
}

// ---------------------------------------------------------------- a potential, built and then verified
const ZERO = S.int(0), ONE = S.int(1);
const isZeroExpr = (e) => e.t === 'n' && e.q.sign() === 0;

// ∫ e dv, for the shapes school examples are made of: sums; products with one factor that involves v; powers of v
// with any exponent but −1; 1/v; and sin, cos and exp of v itself. Anything else returns null, and the caller says so.
export function antiderivative(e, v) {
  if (S.freeOf(e, v)) return S.mul(e, S.variable(v));
  switch (e.t) {
    case 'v': return e.name === v ? S.div(S.pow(e, S.int(2)), S.int(2)) : null;
    case 'add': {
      const parts = e.a.map((x) => antiderivative(x, v));
      return parts.every(Boolean) ? S.add(...parts) : null;
    }
    case 'mul': {
      const free = e.a.filter((x) => S.freeOf(x, v)), rest = e.a.filter((x) => !S.freeOf(x, v));
      if (rest.length !== 1) return null;
      const inner = antiderivative(rest[0], v);
      return inner ? S.mul(...free, inner) : null;
    }
    case 'pow': {
      if (!(e.b.t === 'v' && e.b.name === v) || !S.freeOf(e.e, v)) return null;
      if (e.e.t !== 'n') return null;
      if (e.e.q.equals ? e.e.q.equals(Q.of(-1, 1)) : e.e.q.toNumber() === -1) return S.fn('ln', S.fn('abs', e.b));
      const n1 = S.add(e.e, ONE);
      return S.div(S.pow(e.b, n1), n1);
    }
    case 'fn': {
      if (!(e.x.t === 'v' && e.x.name === v)) return null;
      if (e.f === 'sin') return S.neg(S.fn('cos', e.x));
      if (e.f === 'cos') return S.fn('sin', e.x);
      if (e.f === 'exp') return S.fn('exp', e.x);
      return null;
    }
    default: return null;
  }
}

// The textbook construction. In the plane: φ = ∫P dx, then Q − ∂φ/∂y must be free of x, and its antiderivative in y
// is added. In space the same, once more in z. Returns { phi, text } or { reason }.
export function potential(fld) {
  const vs = fld.variables;
  let phi = antiderivative(fld.comps[0].expr, vs[0]);
  if (!phi) return { reason: `the first component could not be integrated with respect to ${vs[0]} here` };
  for (let i = 1; i < vs.length; i++) {
    const rest = S.sub(fld.comps[i].expr, S.diff(phi, vs[i]));
    for (let j = 0; j < i; j++) if (!S.freeOf(rest, vs[j])) return { reason: `after integrating, what is left still involves ${vs[j]}, so no potential is found this way (the field may have none)` };
    const add = antiderivative(rest, vs[i]);
    if (!add) return { reason: `what is left could not be integrated with respect to ${vs[i]} here` };
    phi = S.add(phi, add);
  }
  const ver = verify(fld, { expr: phi, conditions: S.domain(phi), variables: vs });
  if (ver.kind === 'wrong') return { reason: `a candidate was built and then found to be wrong (${ver.how})`, candidate: S.pretty(phi), check: ver };
  // 'evidence' is returned too, labelled as evidence: a potential that samples cannot fault but that could not be
  // compared exactly is still worth showing, so long as the page does not call it proved
  return { phi, text: S.pretty(phi), verified: ver.kind === 'verified', check: ver };
}

// Does ∇φ = F? Exactly where both sides can be read as quotients of polynomials; otherwise by sampling, which is
// evidence and not a proof, and is reported as such.
export function verify(fld, phi) {
  const vs = fld.variables;
  const grad = vs.map((v) => S.diff(phi.expr, v));
  const parts = [];
  for (let i = 0; i < vs.length; i++) {
    // two expressions written identically are equal, whatever they are made of: that settles sin, ln and the rest
    if (S.text(grad[i]) === S.text(fld.comps[i].expr)) { parts.push('same'); continue; }
    const r = ratSame(grad[i], fld.comps[i].expr, vs);
    if (r.kind === 'different') return { kind: 'wrong', how: `∂φ/∂${vs[i]} is not F${i + 1}: ${r.reason}`, at: i };
    parts.push(r.kind);
  }
  if (parts.every((k) => k === 'same')) return { kind: 'verified', how: 'every partial derivative of φ equals the matching component of F, exactly', grad };
  // sampling: a difference that shows up anywhere settles it the other way; all zeros is only evidence
  const diffs = vs.map((v, i) => ({ expr: S.sub(grad[i], fld.comps[i].expr), conditions: [], variables: vs }));
  for (const d of diffs) {
    const v = vanishes(d, vs);
    if (v.kind === 'nonzero') return { kind: 'wrong', how: `∇φ and F differ: ${v.how}`, grad };
  }
  return { kind: 'evidence', how: 'the two agree at every sample point, and at least one component could not be compared exactly: this is evidence, not a proof', grad };
}

// The value φ(end) − φ(start), which is what a conservative field's integral along any path between them comes to.
export function difference(phi, from, to, variables) {
  const at = (pt) => S.toFloat(S.subst(phi.expr, Object.fromEntries(variables.map((v, i) => [v, S.fromText(String(pt[i]), []).expr]))), {});
  const a = at(from), b = at(to);
  return Number.isFinite(a) && Number.isFinite(b) ? b - a : null;
}

export { ratIsZero, isZeroExpr, ZERO };

// The computations of the explorers B3 (directional derivatives), B4 (the chain rule) and B5 (the Hessian), without any
// page code (Milestone 3B), so that the independent verification (tools/verify/calc3b-export.mjs) runs exactly what the
// pages run. Moved here from the page modules, with the page's state passed in as arguments.
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { isNumber, approx } from '../calc/result.js';
import { derivativeAt } from '../calc/diffat.js';
import { criticalPoints, symEig2 } from '../calc/critical.js';
import { fn2, value, partialAt, secondAt, quotient, provedDifferentiable, eigSym2, num, node } from './diffkit.js';
import { domainDecider } from '../calc/enclose.js';

// Two floating-point values of the same quantity agree when they differ by at most 10⁻¹² of the sizes involved: the
// values and T, the sum of the sizes of the terms that make one of them (so a sum that cancels to about 0 is judged
// against its terms, and multiplying f by any a ≠ 0 decides the same way). 3B.1: the explorers used 10⁻¹²·max(1, |v|),
// an absolute 10⁻¹² for small values.
export const agreeRel = (a, b, T = 0) => Math.abs(a - b) <= 1e-12 * Math.max(Math.abs(a), Math.abs(b), T);

export const K = (e) => valueAt({ expr: e, conditions: S.domain(e), variables: [] }, {});
const HALF = S.fromText('1/2', []).expr, sq = (x) => S.mul(x, x);

// ---------------------------------------------------------------- B1
// The four second partial derivatives at (x, y) (f_ab means (f_a)_b: first a, then b): by their formulas, or at a
// preset's separately defined point from its proved facts (fromDefinition).
export function secondPartials(fn, x, y, facts = null) {
  const sec = {};
  for (const [a2, b2] of [['x', 'x'], ['x', 'y'], ['y', 'x'], ['y', 'y']]) {
    const key = `f${a2}${b2}`, fact = fn.isSpecial(x, y) && facts && facts[key];
    sec[key] = fact ? { kind: 'exact', value: num(fact), text: S.pretty(node(fact)), node: node(fact), fromDefinition: true } : secondAt(fn, a2, b2, x, y);
  }
  return sec;
}
// Clairaut's hypothesis at (x, y), as the explorer decides it: f and both mixed partial formulas defined on a whole box
// around the point (so the mixed partials are continuous there). false means "not shown", not "fails".
export function clairautHypothesis(fn, x, y) {
  const a = num(x), b = num(y), d = 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
  return domainDecider(S.mergeConditions(fn.F.conditions, fn.d('x', 'y').conditions, fn.d('y', 'x').conditions), ['x', 'y'])([[a - d, a + d], [b - d, b + d]]) === 'inside';
}

// ---------------------------------------------------------------- B2
// The linearization's parts at (x, y): f there and both partial derivatives (existence kept apart from the formulas).
export function linearization(fn, x, y, facts = null) {
  const f0 = value(fn, x, y), px = partialAt(fn, 'x', x, y, facts), py = partialAt(fn, 'y', x, y, facts);
  return { f0, px, py, ok: isNumber(f0) && isNumber(px) && isNumber(py), exactAll: [f0, px, py].every((r) => r.kind === 'exact' && r.node) };
}
// Whether f is differentiable at (x, y): proved, disproved (with the reason), or only evidence.
export function differentiabilityVerdict(fn, x, y, Lr, facts = null) {
  if (!isNumber(Lr.f0)) return { kind: 'disproved', text: 'f is not defined at this point, so it is not differentiable here.' };
  const bad = [['x', Lr.px], ['y', Lr.py]].find(([, r]) => r.existence === 'nonexistent');
  if (bad) return { kind: 'disproved', text: `Not differentiable here (proved): ∂f/∂${bad[0]} does not exist at this point, so there is no tangent plane.` };
  if (!Lr.ok) return { kind: 'evidence', text: 'Not decided: whether both partial derivatives exist here was not settled, so no plane is drawn.' };
  if (provedDifferentiable(fn, x, y)) return { kind: 'proved', text: 'Differentiable here (proved): the partial derivative formulas are defined, and so continuous, on a whole box around the point, and a theorem then gives differentiability. The plane is the tangent plane.' };
  const f = facts;
  if (f && f.path != null && num(x) === 0 && num(y) === 0) return { kind: 'disproved', text: `Not differentiable here (proved), although both partial derivatives exist: ${f.pathWhy}. The plane drawn from the partial derivatives is not a tangent plane.` };
  return { kind: 'evidence', text: 'Not decided by a proof: the partial derivatives exist here, but they were not shown to be continuous nearby. The ratio graph below is evidence about differentiability, not a proof either way.' };
}
// The error ratio (f(P + r·u) − L(P + r·u))/r along the unit vector u: exact where f's values and L's coefficients
// are exact; otherwise in floating point (deg: the direction in degrees, for that case).
export function errorRatio(fn, x, y, u, r, Lr, deg) {
  const q = quotient(fn, x, y, u, r); if (!isNumber(q)) return q;
  if (q.kind === 'exact' && Lr.exactAll && q.node) {
    const lin = S.add(S.mul(Lr.px.node || S.num(0), u[0]), S.mul(Lr.py.node || S.num(0), u[1])), e = S.sub(q.node, lin), v = valueAt({ expr: e, conditions: S.domain(e), variables: [] }, {});
    if (isNumber(v)) return v;
  }
  return approx(q.value - (Lr.px.value * Math.cos(deg * Math.PI / 180) + Lr.py.value * Math.sin(deg * Math.PI / 180)), 'floating point');
}

// ---------------------------------------------------------------- B3
// The unit vector u, exactly, and how it was obtained: from an angle in degrees, or a typed vector v (u = v/|v|).
export function unitDirection(mode, deg, vec) {
  if (mode === 'vector') {
    const v = vec.map(node), len = S.pow(S.add(sq(v[0]), sq(v[1])), HALF);
    if (K(len).value === 0) return { error: 'The zero vector has no direction.' };
    return { u: v.map((c) => S.div(c, len)), v, len, text: `v = (${vec.join(', ')}), |v| = ${S.pretty(len)}, so u = v/|v| = (${v.map((c) => S.pretty(S.div(c, len))).join(', ')})` };
  }
  const t = S.mul(node(deg), S.div(S.constant('pi'), S.int(180))), u = [S.fn('cos', t), S.fn('sin', t)];
  return { u, text: `u = (cos ${deg}°, sin ${deg}°) = (${u.map(S.pretty).join(', ')}), a unit vector` };
}
// D_u f at p = (x, y): the derivative at s = 0 of f(p + s·u), decided by diffat (two-sided), never by the gradient
// formula; at a preset's separately defined point, the proved value from its facts.
export function directionalAt(fn, p, u, facts = null) {
  const [x, y] = p;
  if (fn.isSpecial(x, y) && facts && facts.dir) { const n = facts.dir(u), r = K(n); return { ...r, existence: 'exists', note: 'from the definition (see the explanation)' }; }
  const s = S.variable('s'), vals = { x: S.add(node(x), S.mul(s, u[0])), y: S.add(node(y), S.mul(s, u[1])) };
  const G = { expr: S.subst(fn.F.expr, vals), conditions: fn.F.conditions.map((c) => ({ ...c, expr: S.subst(c.expr, vals) })), variables: ['s'] };
  return derivativeAt(G, 's', { s: '0' });
}

// ---------------------------------------------------------------- B4
// The rate of climb along r(t) = (x(t), y(t)) at t: ∇f(r(t)) · r′(t) where its parts are available, and the derivative
// of the composite f(r(t)) decided directly (diffat), which exists or not regardless of the chain rule's hypotheses.
export function chainPath(fn, r, t) {
  const X = S.fromText(r[0], ['t']), Y = S.fromText(r[1], ['t']);
  const comp = { expr: S.subst(fn.F.expr, { x: X.expr, y: Y.expr }), conditions: S.mergeConditions(X.conditions, Y.conditions, fn.F.conditions.map((c) => ({ ...c, expr: S.subst(c.expr, { x: X.expr, y: Y.expr }) }))), variables: ['t'] };
  const xt = valueAt(X, { t }), yt = valueAt(Y, { t }), dx = derivativeAt(X, 't', { t }), dy = derivativeAt(Y, 't', { t });
  const pt = [xt, yt].every((q) => q.kind === 'exact' && q.node) ? [S.text(xt.node), S.text(yt.node)] : null;
  const gx = pt ? partialAt(fn, 'x', ...pt) : null, gy = pt ? partialAt(fn, 'y', ...pt) : null, diff = pt && provedDifferentiable(fn, ...pt);
  let chain = null;
  if (gx && gy && [gx, gy, dx, dy].every((q) => q.kind === 'exact' && q.node)) chain = K(S.add(S.mul(gx.node, dx.node), S.mul(gy.node, dy.node)));
  else if (gx && gy && [gx, gy, dx, dy].every(isNumber)) chain = { kind: 'approx', method: 'floating point', value: gx.value * dx.value + gy.value * dy.value };
  const direct = derivativeAt(comp, 't', { t });
  // agreement within 10⁻¹² of the sizes involved: the two values and the chain rule's two terms (3B.1: was 10⁻¹²·max(1, |value|),
  // an absolute 10⁻¹² that called any two small rates equal)
  const T = chain && [gx, gy, dx, dy].every(isNumber) ? Math.abs(gx.value * dx.value) + Math.abs(gy.value * dy.value) : 0;
  const agree = chain && isNumber(direct) ? agreeRel(chain.value, direct.value, T) : null;
  return { X, Y, comp, xt, yt, dx, dy, pt, gx, gy, diff, chain, direct, agree };
}
// D(f∘g)(p) as the product Df(g(p))·Dg(p), against the partial derivatives of h = f∘g computed directly.
export function chainJacobian(fSrc, g, p) {
  const fn = fn2(fSrc), G1 = S.fromText(g[0], ['u', 'v']), G2 = S.fromText(g[1], ['u', 'v']), pt = { u: p[0], v: p[1] };
  const gx = valueAt(G1, pt), gy = valueAt(G2, pt);
  const Dg = [[derivativeAt(G1, 'u', pt), derivativeAt(G1, 'v', pt)], [derivativeAt(G2, 'u', pt), derivativeAt(G2, 'v', pt)]];
  const ok = [gx, gy].every((q) => q.kind === 'exact' && q.node), at = ok ? [S.text(gx.node), S.text(gy.node)] : null;
  const Df = at ? [partialAt(fn, 'x', ...at), partialAt(fn, 'y', ...at)] : null;
  const H = { expr: S.subst(fn.F.expr, { x: G1.expr, y: G2.expr }), conditions: S.mergeConditions(G1.conditions, G2.conditions, fn.F.conditions.map((c) => ({ ...c, expr: S.subst(c.expr, { x: G1.expr, y: G2.expr }) }))), variables: ['u', 'v'] };
  const Dh = [derivativeAt(H, 'u', pt), derivativeAt(H, 'v', pt)];
  const allExact = Df && [...Df, ...Dg.flat()].every((q) => q.kind === 'exact' && q.node);
  const prod = allExact ? [0, 1].map((j) => K(S.add(S.mul(Df[0].node, Dg[0][j].node), S.mul(Df[1].node, Dg[1][j].node)))) : Df && [...Df, ...Dg.flat()].every(isNumber) ? [0, 1].map((j) => ({ kind: 'approx', method: 'floating point', value: Df[0].value * Dg[0][j].value + Df[1].value * Dg[1][j].value })) : null;
  const Tj = (j) => (Df && [...Df, Dg[0][j], Dg[1][j]].every(isNumber) ? Math.abs(Df[0].value * Dg[0][j].value) + Math.abs(Df[1].value * Dg[1][j].value) : 0);
  const agree = prod && Dh.every(isNumber) && prod.every((q, j) => agreeRel(q.value, Dh[j].value, Tj(j)));
  return { fn, G1, G2, gx, gy, ok, Dg, Df, H, Dh, prod, agree };
}
// dy/dx = −F_x/F_y at p on F(x, y) = c, with the cases where the implicit function theorem does not give it.
// status: 'ok' | 'unavailable' (a partial derivative is not available) | 'singular' (F_x = F_y = 0) | 'vertical' (F_y = 0)
export function implicitSlope(Fsrc, cText, p) {
  const fn = fn2(Fsrc), [x, y] = p, Fv = value(fn, x, y), c = num(cText);
  const Fx = partialAt(fn, 'x', x, y), Fy = partialAt(fn, 'y', x, y);
  // near the curve: |F − c| at most 10⁻⁹ of |c|, of |F| or of |∇F| times the window's width 5 (about the distance to
  // the curve); 3B.1: was 10⁻⁹·max(1, |c|), absolute for a small F
  const ng = isNumber(Fx) && isNumber(Fy) ? Math.hypot(Fx.value, Fy.value) : 0;
  const on = Fv.kind === 'exact' && K(S.sub(Fv.node, node(cText))).value === 0, near = isNumber(Fv) && Math.abs(Fv.value - c) <= 1e-9 * Math.max(Math.abs(c), Math.abs(Fv.value), 5 * ng);
  let dydx = null, status;
  if (!isNumber(Fx) || !isNumber(Fy)) status = 'unavailable';
  else if (Fy.value === 0 && Fx.value === 0) status = 'singular';
  else if (Fy.value === 0) status = 'vertical';
  else { status = 'ok'; dydx = Fx.kind === 'exact' && Fy.kind === 'exact' && Fx.node && Fy.node ? K(S.neg(S.div(Fx.node, Fy.node))) : { kind: 'approx', method: 'floating point', value: -Fx.value / Fy.value }; }
  return { fn, Fv, on, near, Fx, Fy, dydx, status };
}

// ---------------------------------------------------------------- B5
// The critical points in the box B: exact for a preset (its list, checked here exactly: ∇f = 0 exactly at each), or
// 'line' for a line of critical points; otherwise the corrected numerical search (critical.js), with its statistics.
export function findCritical(fn, pr, k, B) {
  const list = pr ? (typeof pr.cps === 'function' ? pr.cps(k) : pr.cps) : null;
  if (list === 'line') {
    const dir = pr.family ? (num(k) === 2 ? 'y = −x' : 'y = x') : 'y = x';
    return { exact: true, line: dir, points: [['0', '0']], text: `every point of the line ${dir} is a critical point (solved exactly: ∇f = 0 exactly on it); the second-derivative test is inconclusive at each of them` };
  }
  if (list) {
    const ok = list.every(([x, y]) => [fn.d('x'), fn.d('y')].every((E) => { const r = valueAt(E, { x, y }); return r.kind === 'exact' && r.value === 0; }));
    return { exact: ok, points: list, text: `${list.length} critical point${list.length === 1 ? '' : 's'} in the window, solved exactly${ok ? ' (checked here: ∇f = 0 exactly at each)' : ''}; there are no others` };
  }
  // coordinates within 10⁻⁹ of the window's width of 0 are written as 0 (Newton's rounding, like 6·10⁻¹⁷); the floats are kept
  const W = Math.max(B.x[1] - B.x[0], B.y[1] - B.y[0]), r = criticalPoints(fn.F, B), pts = r.map((q) => q.p.map((v) => String(Math.abs(v) < 1e-9 * W ? 0 : +v.toPrecision(6))));
  return { exact: false, points: pts, floats: r.map((q) => q.p), numeric: r, search: r.search, text: r.search && r.search.constant ? 'f is constant: every point is critical' : `found ${pts.length} by Newton's method from ${r.search.starts} starting points (${r.search.converged} converged); others may exist` };
}
// The Hessian at a point: exact entries where possible, the determinant, eigenvalues and the test (pf: floating-point
// coordinates of a point found numerically; then everything is computed in floating point).
export const fl = (E, pf) => approx(S.compileFloat(E, ['x', 'y'])(pf), 'floating point');
// scale: for a point found numerically (pf), the size of f's Hessian on the window (critical.js: Hscale); an
// eigenvalue at most 10⁻⁹ of it counts as 0, as in the search itself
export function hessianAt(fn, x, y, pf = null, scale = null) {
  const H = [['x', 'x'], ['x', 'y'], ['y', 'y']].map(([a, b]) => (pf ? fl(fn.d(a, b), pf) : valueAt(fn.d(a, b), { x, y })));
  if (!H.every(isNumber)) return { error: 'a second partial derivative is not available here' };
  const exact = H.every((r) => r.kind === 'exact' && r.node), [a, b, d] = H;
  const det = exact ? K(S.sub(S.mul(a.node, d.node), S.mul(b.node, b.node))) : approx(a.value * d.value - b.value * b.value, 'floating point');
  const eigE = exact ? eigSym2(a.node, b.node, d.node) : null, num2 = symEig2(a.value, b.value, d.value);
  const lam = eigE ? eigE.values : num2.values;
  // eigenvalue signs: exact for exact entries (a rational eigenvalue's own sign; p ± q√f with √f irrational is never 0,
  // so its floating-point sign is right); otherwise 0 when below 10⁻⁹ of the Hessian's size on the window (for a
  // point found numerically: an approximate location next to a degenerate point, as for x⁴ + y⁴, has a tiny but
  // nonzero Hessian), or of the larger eigenvalue here. 3B.1: the code used 10⁻⁹·max(1, larger), an absolute 10⁻⁹
  // that called every eigenvalue of a small Hessian 0 (10⁻¹⁴(x² − y²) was 'inconclusive', not a saddle)
  const big = Math.max(Math.abs(num2.values[0]), Math.abs(num2.values[1]));
  const s = eigE ? (eigE.rational ? eigE.rational.map((q) => q.sign()) : lam.map(Math.sign)) : num2.values.map((l) => (Math.abs(l) <= 1e-9 * (scale > 0 ? scale : big) ? 0 : Math.sign(l)));
  const kind = s.includes(0) ? 'inconclusive' : s[0] > 0 ? 'minimum' : s[1] < 0 ? 'maximum' : 'saddle';
  return { H, exact, det, eigE, lam, vec: num2.vectors, kind };
}
// at a point of the explorer: the gradient and value, exact or (at a numerically found point) in floating point
export function gradientAt(fn, x, y, pf = null) {
  const gx = pf ? fl(fn.d('x'), pf) : valueAt(fn.d('x'), { x, y }), gy = pf ? fl(fn.d('y'), pf) : valueAt(fn.d('y'), { x, y }), f0 = pf ? approx(fn.f(pf), 'floating point') : value(fn, x, y);
  return { gx, gy, f0 };
}

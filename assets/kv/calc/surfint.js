// Parametric surfaces and the integrals over them, for Calculo 3D (Milestone 3D).
//
// A surface is given by r(u, v) = (x(u, v), y(u, v), z(u, v)) on a rectangle of parameters (the v bounds may depend
// on u). Its two partial derivatives r_u and r_v span the tangent plane; their cross product r_u × r_v is normal to
// the surface, points to the side the parameterization chooses, and its length is how much a small rectangle of
// parameters is stretched into a patch of surface:
//
//     area of the patch ≈ ‖r_u × r_v‖ Δu Δv,   so   ∬ f dS = ∬ f(r(u, v)) ‖r_u × r_v‖ du dv
//     oriented flux      ∬ F · dS = ∬ F(r(u, v)) · (r_u × r_v) du dv
//
// The scalar integral carries a square root and does not change sign when the orientation is reversed; the flux
// integral is a dot product with the vector area element, and does. Where r_u × r_v is zero the parameterization is
// singular — a pole of a sphere, the tip of a cone — and the surface itself may be perfectly smooth there; a
// singular parameterization is not a singular surface, and this module keeps the two apart. Covering a piece of
// surface twice counts twice in these integrals, which is why ∬ 1 dS is the area only when the parameterization
// covers the surface once.
import * as S from './sym.js';
import { parseRegion, integrate as integrateRegion } from './regions.js';
import { valueAt } from './evaluate.js';
import { domainDecider } from './enclose.js';
import { isNumber } from './result.js';

export const UV = ['u', 'v'];
const XY = ['x', 'y'];

export function surface(srcs, params = UV) {
  if (srcs.length !== 3) throw new S.SymError('A surface needs three components: x(u, v), y(u, v) and z(u, v).');
  const comps = srcs.map((s) => S.fromText(String(s), params));
  const conditions = S.mergeConditions(...comps.map((c) => c.conditions));
  const d = (i, v) => S.derivative(comps[i], v);
  const ru = [0, 1, 2].map((i) => d(i, params[0]));
  const rv = [0, 1, 2].map((i) => d(i, params[1]));
  const cr = (a, b) => [
    S.sub(S.mul(a[1].expr, b[2].expr), S.mul(a[2].expr, b[1].expr)),
    S.sub(S.mul(a[2].expr, b[0].expr), S.mul(a[0].expr, b[2].expr)),
    S.sub(S.mul(a[0].expr, b[1].expr), S.mul(a[1].expr, b[0].expr)),
  ];
  const crossExpr = cr(ru, rv);
  const withConds = (expr) => ({ expr, conditions: S.mergeConditions(conditions, S.domain(expr)), variables: params, formulaOnly: true });
  const cross = crossExpr.map(withConds);
  const sq = S.add(...crossExpr.map((e) => S.mul(e, e)));
  const speed = withConds(S.pow(sq, S.num(require1over2())));
  const fs = comps.map((c) => S.compileFloat(c, params));
  const crossF = crossExpr.map((e) => S.compileFloat({ expr: e, variables: params }, params));
  const inside = domainDecider(conditions, params, { depth: 10 });
  return {
    srcs: srcs.map(String), comps, params, conditions, ru, rv, cross, speed, crossSquared: withConds(sq),
    r: (u, v) => fs.map((f) => f([u, v])),
    normal: (u, v) => crossF.map((f) => f([u, v])),
    stretch: (u, v) => { const n = crossF.map((f) => f([u, v])); return n.every(Number.isFinite) ? Math.hypot(...n) : NaN; },
    definedOn: (box) => inside(box),
  };
}
// 1/2 as the rational the engine uses, without importing a second rational type into this module's hot path
let HALF = null;
function require1over2() {
  if (!HALF) { const t = S.fromText('1/2', []); HALF = t.expr.q; }
  return HALF;
}

// The tangent vectors, the normal and the stretch at one point, exactly where they are exact.
export function at(srf, pt) {
  const val = (E) => valueAt({ expr: E.expr, conditions: E.conditions, variables: srf.params, formulaOnly: true }, pt);
  return {
    point: srf.comps.map((c) => val(c)),
    ru: srf.ru.map(val), rv: srf.rv.map(val), cross: srf.cross.map(val),
    stretch: val(srf.speed), stretchSquared: val(srf.crossSquared),
  };
}

// Whether the parameterization is singular at a point: r_u × r_v = 0 there, so the two tangent vectors do not span
// a plane. The surface may still be smooth there, and this says only what the parameterization does.
export function singularAt(srf, pt) {
  const c = at(srf, pt).cross;
  if (!c.every(isNumber)) return { kind: 'unknown', how: 'the cross product could not be evaluated there' };
  const zero = c.every((r) => Math.abs(r.value) <= 1e-14);
  return zero
    ? { kind: 'singular', how: 'r_u × r_v is zero here, so the parameterization does not span a tangent plane at this point — which says nothing about the surface itself' }
    : { kind: 'regular', how: 'r_u × r_v is not zero here' };
}

// ---------------------------------------------------------------- the integrals
// The parameter rectangle is integrated through the same machinery as the multiple-integral explorers: u and v are
// renamed x and y, because that is what a Cartesian region here is made of, and the expression is substituted
// directly rather than written out and read back.
function overParameters(E, bounds, srf, opts = {}) {
  const [a, b] = srf.params;
  const toXY = (e) => S.subst(e, { [a]: S.variable('x'), [b]: S.variable('y') });
  const spec = {
    system: 'cartesian2', order: ['y', 'x'],
    bounds: { x: [bounds.u[0], bounds.u[1]], y: [renameText(bounds.v[0], a), renameText(bounds.v[1], a)] },
  };
  const parsed = parseRegion(spec);
  if (parsed.error || !parsed.region) return { result: { kind: 'unresolved', reason: parsed.error || 'the parameter rectangle could not be read' }, spec };
  const expr = toXY(E.expr);
  const F = { expr, conditions: S.mergeConditions((E.conditions || []).map((c) => ({ ...c, expr: toXY(c.expr) })), S.domain(expr)), variables: XY, formulaOnly: true };
  // regions.integrate takes the evaluation budget as maxEval, not budget
  return { result: integrateRegion(parsed.region, F, { maxEval: opts.budget || 1500000 }), spec };
}
// a bound written in u becomes the same bound written in x
const renameText = (text, u) => String(text).replace(new RegExp(`\\b${u}\\b`, 'g'), 'x');

// ∬ f dS, which does not change when the orientation is reversed
export function scalarSurface(srf, f, bounds, opts = {}) {
  const sub = Object.fromEntries(['x', 'y', 'z'].map((v, i) => [v, srf.comps[i].expr]));
  const g = S.subst(f.expr, sub);
  const moved = (f.conditions || []).map((c) => ({ ...c, expr: S.subst(c.expr, sub) }));
  const expr = S.mul(g, srf.speed.expr);
  const E = { expr, conditions: S.mergeConditions(moved, srf.speed.conditions, S.domain(expr)), variables: srf.params, formulaOnly: true };
  const r = overParameters(E, bounds, srf, opts);
  return { ...r.result, integrand: E, orientation: 'none', note: 'with respect to surface area: reversing the orientation does not change it' };
}

// the area of what the parameterization covers, counting a piece covered twice twice over
export const area = (srf, bounds, opts = {}) => scalarSurface(srf, S.fromText('1', ['x', 'y', 'z']), bounds, opts);

// ∬ F · dS, which changes sign when the orientation is reversed
export function flux(srf, fld, bounds, { reversed = false, ...opts } = {}) {
  const sub = Object.fromEntries(['x', 'y', 'z'].map((v, i) => [v, srf.comps[i].expr]));
  const terms = fld.comps.map((c, i) => {
    const gi = S.subst(c.expr, sub);
    return { expr: S.mul(gi, srf.cross[i].expr), conditions: S.mergeConditions((c.conditions || []).map((d) => ({ ...d, expr: S.subst(d.expr, sub) })), srf.cross[i].conditions) };
  });
  let expr = S.add(...terms.map((t) => t.expr));
  if (reversed) expr = S.neg(expr);
  const E = { expr, conditions: S.mergeConditions(...terms.map((t) => t.conditions), S.domain(expr)), variables: srf.params, formulaOnly: true };
  const r = overParameters(E, bounds, srf, opts);
  return { ...r.result, integrand: E, orientation: reversed ? 'reversed' : 'as parameterized', note: 'reversing the orientation changes the sign' };
}

// A few surfaces worth having by name, with parameter rectangles that cover each of them once.
export const SURFACES = {
  plane: { name: 'A piece of a plane', srcs: ['u', 'v', '0'], u: ['-1', '1'], v: ['-1', '1'] },
  graph: { name: 'The graph of a function', srcs: ['u', 'v', 'u^2 - v^2'], u: ['-1', '1'], v: ['-1', '1'] },
  cylinder: { name: 'A cylinder', srcs: ['cos(u)', 'sin(u)', 'v'], u: ['0', '2*pi'], v: ['-1', '1'] },
  sphere: { name: 'A sphere', srcs: ['sin(u)*cos(v)', 'sin(u)*sin(v)', 'cos(u)'], u: ['0', 'pi'], v: ['0', '2*pi'] },
  hemisphere: { name: 'The top half of a sphere', srcs: ['sin(u)*cos(v)', 'sin(u)*sin(v)', 'cos(u)'], u: ['0', 'pi/2'], v: ['0', '2*pi'] },
  cone: { name: 'A cone', srcs: ['u*cos(v)', 'u*sin(v)', 'u'], u: ['0', '1'], v: ['0', '2*pi'] },
  paraboloid: { name: 'A paraboloid', srcs: ['u*cos(v)', 'u*sin(v)', 'u^2'], u: ['0', '1'], v: ['0', '2*pi'] },
  torus: { name: 'A torus', srcs: ['(2 + cos(u))*cos(v)', '(2 + cos(u))*sin(v)', 'sin(u)'], u: ['0', '2*pi'], v: ['0', '2*pi'] },
  disc: { name: 'A flat disc', srcs: ['u*cos(v)', 'u*sin(v)', '0'], u: ['0', '1'], v: ['0', '2*pi'] },
  twice: { name: 'A cylinder covered twice', srcs: ['cos(u)', 'sin(u)', 'v'], u: ['0', '4*pi'], v: ['-1', '1'] },
};

// Vector fields for Calculo 3D (Milestone 3D): a field as two or three expressions, its Jacobian matrix, its
// divergence and its curl, each as an expression, with the conditions under which the formula applies.
//
// A field in the plane is F = (P(x, y), Q(x, y)); in space F = (P, Q, R) in (x, y, z). Everything here is symbolic,
// so at an exact point (1/2, π/4) the values come out exact where they are, as everywhere else in the engine. The
// drawing of a field is sample.sampleField; the integrals along curves are lineint.js.
//
// Divergence is the trace of the Jacobian: div F = ∂P/∂x + ∂Q/∂y + ∂R/∂z. Curl is built from the off-diagonal
// entries of the antisymmetric part: curl F = (∂R/∂y − ∂Q/∂z, ∂P/∂z − ∂R/∂x, ∂Q/∂x − ∂P/∂y), and in the plane the
// one number ∂Q/∂x − ∂P/∂y, which is the z component of the curl of (P, Q, 0). Neither is the curvature of a flow
// line: a field can have straight flow lines and nonzero curl (shear), and curved flow lines and zero curl.
import * as S from './sym.js';
import { valueAt } from './evaluate.js';
import { domainDecider } from './enclose.js';
import { isZero as rationalIsZero } from './ratfun.js';
import { Q } from '../la/rational.js';

export const PLANE = ['x', 'y'];
export const SPACE = ['x', 'y', 'z'];

// field(['-y', 'x']) or field(['-y', 'x', '0.3']); two sources make a plane field, three a space field.
export function field(srcs, variables = srcs.length === 2 ? PLANE : SPACE) {
  if (srcs.length !== variables.length) throw new S.SymError('A field needs one component for each variable.');
  return fieldFrom(srcs.map((s) => S.fromText(String(s), variables)), variables, srcs.map(String));
}

// The same field built from expressions that are already in hand, such as the curl of another field. Writing those
// out as text and reading them back loses nothing mathematically but can be refused as too large, so a field derived
// from another is built this way.
export function fieldFrom(comps, variables = comps.length === 2 ? PLANE : SPACE, srcs = null) {
  if (comps.length !== variables.length) throw new S.SymError('A field needs one component for each variable.');
  const planar = variables.length === 2;
  const conditions = S.mergeConditions(...comps.map((c) => c.conditions));
  const fs = comps.map((c) => S.compileFloat(c, variables));
  // the Jacobian: J[i][j] = ∂Fi/∂xj, each carrying the conditions of the component it came from
  const jac = comps.map((c) => variables.map((v) => S.derivative(c, v)));
  const mk = (expr, from) => ({ expr, conditions: S.mergeConditions(...from.map((c) => c.conditions), S.domain(expr)), variables, formulaOnly: true });
  const div = mk(S.add(...variables.map((v, i) => jac[i][i].expr)), jac.map((row, i) => row[i]));
  const curl = planar
    ? mk(S.sub(jac[1][0].expr, jac[0][1].expr), [jac[1][0], jac[0][1]])
    : [[2, 'y', 1, 'z'], [0, 'z', 2, 'x'], [1, 'x', 0, 'y']].map(([a, va, b, vb]) => {
      const i = variables.indexOf(va), j = variables.indexOf(vb);
      return mk(S.sub(jac[a][i].expr, jac[b][j].expr), [jac[a][i], jac[b][j]]);
    });
  const inside = domainDecider(conditions, variables, { depth: 10 });
  return {
    srcs: srcs || comps.map((c) => S.pretty(c.expr)), comps, variables, planar, conditions, jac, div, curl,
    // the field at a point, as floating point; null where it is not defined
    F: (p) => { const v = fs.map((f) => f(p)); return v.every(Number.isFinite) ? v : null; },
    // 'inside', 'outside' or 'meets': whether the field is defined on a box, decided by interval arithmetic
    definedOn: (boxes) => inside(boxes),
  };
}

// The value of one expression of the field at a point given as text ({ x: '1/2', y: 'pi/4' }): exact where it is.
export const at = (fld, E, pt) => valueAt({ expr: E.expr, conditions: E.conditions, variables: fld.variables, formulaOnly: true }, pt);

// The Jacobian at a point, as results (exact where they are), in reading order.
export const jacobianAt = (fld, pt) => fld.jac.map((row) => row.map((E) => at(fld, E, pt)));

// The symmetric and antisymmetric parts of the Jacobian, as expressions. The symmetric part stretches and shears;
// the antisymmetric part turns, and in space its three independent entries are the curl's components halved.
export function parts(fld) {
  const n = fld.variables.length, half = S.num(Q.of(1, 2));
  const sym = [], anti = [];
  for (let i = 0; i < n; i++) {
    sym.push([]); anti.push([]);
    for (let j = 0; j < n; j++) {
      sym[i].push(S.mul(half, S.add(fld.jac[i][j].expr, fld.jac[j][i].expr)));
      anti[i].push(S.mul(half, S.sub(fld.jac[i][j].expr, fld.jac[j][i].expr)));
    }
  }
  return { symmetric: sym, antisymmetric: anti };
}

// Whether an expression is identically zero. First exactly: written as one quotient of polynomials over
// K = Q(√2, √3)[π], it is zero wherever its denominator is not exactly when its numerator is the zero polynomial
// (ratfun.js). Where that reading fails — a root of an expression, a logarithm, a trigonometric function — the
// answer falls back to sampling, which can only show that it is **not** zero, or leave the question open. An open
// question is reported as open: it is never called zero on the strength of samples.
export function vanishes(E, variables, { samples = 97 } = {}) {
  const exactly = rationalIsZero(E.expr, variables);
  if (exactly.kind === 'zero') return { kind: 'zero', proved: true, how: exactly.reason };
  if (exactly.kind === 'nonzero') {
    const witness = sampleNonZero(E, variables, samples);
    return { kind: 'nonzero', proved: true, how: exactly.reason, ...(witness || {}) };
  }
  const witness = sampleNonZero(E, variables, samples);
  if (witness) return { kind: 'nonzero', proved: true, how: witness.how };
  return { kind: 'unresolved', proved: false, how: `it could not be read as a quotient of polynomials (${exactly.reason}), and it is 0 at every sample point, which is evidence and not a proof` };
}

// a point where the expression is plainly not zero, from a fixed spread that is the same on every run
function sampleNonZero(E, variables, samples) {
  const f = S.compileFloat({ expr: E.expr, variables }, variables);
  for (let k = 0; k < samples; k++) {
    const p = variables.map((_, i) => ((((k + 1) * (7 + 3 * i)) % 23) - 11) / 4 + 0.13 * (i + 1));
    const v = f(p);
    if (Number.isFinite(v) && Math.abs(v) > 1e-9) return { how: `it is ${v.toPrecision(3)} at (${p.map((c) => c.toFixed(2)).join(', ')})`, at: p, value: v };
  }
  return null;
}

// Green's theorem for Calculo 3D (Milestone 3D), in both forms, with each side worked out on its own.
//
//   circulation form   ∮_∂D (P dx + Q dy) = ∬_D (∂Q/∂x − ∂P/∂y) dA
//   flux form          ∮_∂D (P dy − Q dx) = ∬_D (∂P/∂x + ∂Q/∂y) dA
//
// The two sides are never derived from each other here: the boundary integral is a sum of line integrals over the
// boundary pieces (lineint.js), and the area integral is a double integral over the region (regions.js, the same
// machinery the multiple-integral explorers use). The page shows both and the learner compares them. A numerical
// match is not a proof, and the pages say so.
//
// Hypotheses. The theorem needs P and Q to have continuous partial derivatives on an open set containing D and its
// boundary. If the field is not defined somewhere inside D — the vortex at the origin — the theorem does not apply,
// and `troubleInside` finds that out from the field's own conditions by interval arithmetic rather than by guessing.
// For a region with a hole, the positively oriented boundary runs anticlockwise round the outside and **clockwise**
// round the hole, so that D stays on the left throughout.
import * as S from './sym.js';
import { parseRegion, integrate as integrateRegion } from './regions.js';
import { field } from './vector.js';
import { curve } from './curves.js';
import { work } from './lineint.js';
import { exact, approx, unresolved, isNumber, sig } from './result.js';
import { Q } from '../la/rational.js';

const TAU = '2*pi';
const seg = (a, b) => ({ srcs: [`(${a[0]}) + t*((${b[0]}) - (${a[0]}))`, `(${a[1]}) + t*((${b[1]}) - (${a[1]}))`, '0'], t: ['0', '1'], text: `the segment from (${a.join(', ')}) to (${b.join(', ')})` });

// ---------------------------------------------------------------- the regions this explorer offers
export function regionOf(spec) {
  const k = spec.kind;
  if (k === 'rect') {
    const [a, b, c, d] = [spec.x[0], spec.x[1], spec.y[0], spec.y[1]].map(Number);
    return {
      kind: k, label: `the rectangle ${a} ≤ x ≤ ${b}, ${c} ≤ y ≤ ${d}`, bbox: { x: [a, b], y: [c, d] },
      area: (b - a) * (d - c),
      membership: (p) => (p[0] >= a && p[0] <= b && p[1] >= c && p[1] <= d ? 1 : 0),
      boundary: [seg([a, c], [b, c]), seg([b, c], [b, d]), seg([b, d], [a, d]), seg([a, d], [a, c])],
      areaSpec: () => ({ system: 'cartesian2', order: ['y', 'x'], bounds: { x: [String(a), String(b)], y: [String(c), String(d)] }, rewrite: (e) => e, vars: ['x', 'y'] }),
    };
  }
  if (k === 'disc' || k === 'annulus') {
    const R = Number(spec.R), r0 = k === 'annulus' ? Number(spec.r) : 0;
    return {
      kind: k, label: k === 'disc' ? `the disc of radius ${R} about the origin` : `the ring ${r0} ≤ r ≤ ${R} about the origin`,
      bbox: { x: [-R, R], y: [-R, R] }, area: Math.PI * (R * R - r0 * r0),
      membership: (p) => { const d = Math.hypot(p[0], p[1]); return d <= R && d >= r0 ? 1 : 0; },
      boundary: [
        { srcs: [`${R}*cos(t)`, `${R}*sin(t)`, '0'], t: ['0', TAU], text: `the circle of radius ${R}, anticlockwise` },
        ...(k === 'annulus' ? [{ srcs: [`${r0}*cos(t)`, `${-r0}*sin(t)`, '0'], t: ['0', TAU], text: `the circle of radius ${r0}, clockwise, because the hole's boundary is traced the other way` }] : []),
      ],
      areaSpec: () => ({ system: 'polar', order: ['r', 'theta'], bounds: { r: [String(r0), String(R)], theta: ['0', TAU] }, rewrite: (e) => e, vars: ['x', 'y', 'r', 'theta'] }),
    };
  }
  if (k === 'triangle') {
    // the vertices, put in anticlockwise order; the integral is taken over the unit triangle, pulled back by the
    // affine map (u, v) ↦ A + u(B − A) + v(C − A), whose Jacobian determinant is twice the triangle's area
    let [A, B, C] = spec.points.map((p) => p.map(Number));
    const twice = (B[0] - A[0]) * (C[1] - A[1]) - (C[0] - A[0]) * (B[1] - A[1]);
    if (twice < 0) [B, C] = [C, B];
    const det = Math.abs(twice);
    const xs = [A[0], B[0], C[0]], ys = [A[1], B[1], C[1]];
    // the unit triangle's own variables are called x and y, because that is what a Cartesian region here is made of;
    // the integrand is rewritten so that its x and y mean the point of the real triangle that (x, y) maps to
    const xu = `(${A[0]}) + x*((${B[0]}) - (${A[0]})) + y*((${C[0]}) - (${A[0]}))`;
    const yu = `(${A[1]}) + x*((${B[1]}) - (${A[1]})) + y*((${C[1]}) - (${A[1]}))`;
    return {
      kind: k, label: `the triangle with corners (${A.join(', ')}), (${B.join(', ')}) and (${C.join(', ')})`,
      bbox: { x: [Math.min(...xs), Math.max(...xs)], y: [Math.min(...ys), Math.max(...ys)] },
      area: det / 2, vertices: [A, B, C],
      membership: (p) => {
        const s = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
        const d1 = s(A, B, p), d2 = s(B, C, p), d3 = s(C, A, p);
        return d1 >= -1e-12 && d2 >= -1e-12 && d3 >= -1e-12 ? 1 : 0;
      },
      boundary: [seg(A, B), seg(B, C), seg(C, A)],
      // the integrand is rewritten in u and v, and multiplied by the constant |det|
      // the integrand is rewritten so that its x and y mean the point of the real triangle that (x, y) maps to,
      // and multiplied by the constant |det|. The expression is substituted directly, never written out and read
      // back: a round trip through text can make a big expression bigger than the parser will take.
      areaSpec: () => ({
        system: 'cartesian2', order: ['y', 'x'], bounds: { x: ['0', '1'], y: ['0', '1 - x'] }, vars: ['x', 'y'],
        rewrite: (e) => S.mul(S.num(Q.of(Math.round(det * 1e9), 1e9)), S.subst(e, { x: S.fromText(xu, ['x', 'y']).expr, y: S.fromText(yu, ['x', 'y']).expr })),
      }),
    };
  }
  throw new S.SymError(`Unknown region ${k}`);
}
// ---------------------------------------------------------------- the two sides
// ∮ of a one-form along the whole boundary, as a sum over its pieces. reversed: traverse every piece backwards.
function boundaryIntegral(fldSrcs, region, { reversed = false } = {}) {
  const F = field(fldSrcs, ['x', 'y', 'z']);
  const pieces = region.boundary.map((piece) => {
    const C = curve(piece.srcs, 't');
    const a = S.toFloat(S.fromText(piece.t[0], []).expr, {}), b = S.toFloat(S.fromText(piece.t[1], []).expr, {});
    const r = reversed ? work(C, F, b, a, { loText: piece.t[1], hiText: piece.t[0] }) : work(C, F, a, b, { loText: piece.t[0], hiText: piece.t[1] });
    return { text: piece.text, result: r };
  });
  return { pieces, total: sumResults(pieces.map((p) => p.result)) };
}

// the sum of several results: exact when every piece is, with the pieces' own exact writings joined
export function sumResults(list) {
  if (!list.length) return exact(0, '0');
  if (list.some((r) => !isNumber(r))) return unresolved('one of the pieces could not be computed');
  const value = list.reduce((s, r) => s + r.value, 0);
  if (list.every((r) => r.kind === 'exact')) {
    const terms = list.map((r) => r.text).filter((t) => t && t !== '0');
    return exact(value, terms.length ? terms.join(' + ') : '0', { note: 'exact on every piece of the boundary' });
  }
  const err = list.reduce((s, r) => s + (r.error && Number.isFinite(r.error.value) ? r.error.value : 0), 0);
  return approx(value, { value: err }, { note: 'the pieces added up; at least one of them is numerical' });
}

export const circulation = (fld, region, opts) => boundaryIntegral([fld.srcs[0], fld.srcs[1], '0'], region, opts);
export const fluxOut = (fld, region, opts) => boundaryIntegral([`-(${fld.srcs[1]})`, fld.srcs[0], '0'], region, opts);

// the area integrals, through the same machinery as the multiple-integral explorers
function areaIntegral(E, region, opts = {}) {
  const spec = region.areaSpec();
  const parsed = parseRegion(spec);
  if (parsed.error || !parsed.region) return { result: unresolved(parsed.error || 'the region could not be read'), spec };
  const expr = spec.rewrite(E.expr);
  const F = { expr, conditions: S.mergeConditions(E.conditions || [], S.domain(expr)), variables: spec.vars, formulaOnly: true };
  // regions.integrate takes the evaluation budget as maxEval; the page's slider is that budget
  return { result: integrateRegion(parsed.region, F, { maxEval: opts.budget || 1500000 }), spec, region: parsed.region };
}
export const curlArea = (fld, region, opts) => areaIntegral(fld.curl, region, opts);
export const divArea = (fld, region, opts) => areaIntegral(fld.div, region, opts);

// ---------------------------------------------------------------- the hypotheses
// Is the field undefined anywhere in the region? Decided by interval arithmetic over small boxes that lie inside it,
// so that an answer of 'none' means no box inside the region could contain a point the field misses.
export function troubleInside(fld, region, { grid = 14 } = {}) {
  if (!fld.conditions.length) return { kind: 'none', how: 'the field is defined everywhere in the plane' };
  const { x, y } = region.bbox, hx = (x[1] - x[0]) / grid, hy = (y[1] - y[0]) / grid;
  const found = [];
  let checked = 0, edge = 0;
  for (let i = 0; i < grid; i++) {
    for (let j = 0; j < grid; j++) {
      const box = [[x[0] + i * hx, x[0] + (i + 1) * hx], [y[0] + j * hy, y[0] + (j + 1) * hy]];
      const corners = [[box[0][0], box[1][0]], [box[0][1], box[1][0]], [box[0][0], box[1][1]], [box[0][1], box[1][1]], [(box[0][0] + box[0][1]) / 2, (box[1][0] + box[1][1]) / 2]];
      const inside = corners.every((p) => region.membership(p) === 1);
      if (!inside) { if (corners.some((p) => region.membership(p) === 1)) edge++; continue; }
      checked++;
      let verdict = 'inside';
      try { verdict = fld.definedOn(box); } catch (e) { verdict = 'unknown'; }
      if (verdict !== 'inside' && found.length < 6) found.push({ box, verdict });
    }
  }
  if (found.length) return { kind: 'trouble', how: `the field is not defined everywhere inside the region: it fails somewhere in the box x from ${sig(found[0].box[0][0], 3)} to ${sig(found[0].box[0][1], 3)}, y from ${sig(found[0].box[1][0], 3)} to ${sig(found[0].box[1][1], 3)}`, boxes: found, checked };
  return { kind: 'none', how: `the field is defined on every one of the ${checked} boxes that lie wholly inside the region${edge ? `; ${edge} boxes on the edge were not decided this way` : ''}`, checked, edge };
}

// How the two sides compare, said plainly, without calling a match a proof.
export function compare(left, right, { name = 'the two sides' } = {}) {
  if (!isNumber(left) || !isNumber(right)) return { kind: 'unresolved', text: `${name} cannot be compared: one of them was not computed.` };
  const d = Math.abs(left.value - right.value), scale = Math.max(1, Math.abs(left.value), Math.abs(right.value));
  const tol = Math.max(1e-9 * scale, 4 * ((left.error && left.error.value) || 0) + 4 * ((right.error && right.error.value) || 0));
  return {
    kind: d <= tol ? 'agree' : 'differ', difference: d, tolerance: tol,
    text: d <= tol
      ? `${name} agree to within ${sig(tol, 2)}, which is what the theorem says they should do. Agreement of two numbers is not a proof of the theorem; it is a check that nothing here contradicts it.`
      : `${name} differ by ${sig(d, 3)}, which is more than the ${sig(tol, 2)} the two calculations could explain between them.`,
  };
}

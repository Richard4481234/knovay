// Stokes' theorem and the divergence theorem for Calculo 3D (Milestone 3D, work package 3D.4).
//
// Both are statements that two quite different integrals come out equal:
//   Stokes      ∬_S (curl F) · dS  =  ∮_∂S F · dr      the boundary traced so that the surface stays on the left
//   divergence  ∭_E (div F) dV     =  ∯_∂E F · dS      the boundary taken outward
// Nothing here assumes the theorem it is checking. Each side is computed on its own: the surface and volume
// integrals through surfint.js and regions.js, the boundary integrals through lineint.js and surfint.js, and the
// two are then compared with green.js's compare, which reports agreement as a check and never as a proof.
//
// The boundary of a parameterized surface is the image of the rectangle of parameters' own boundary, traced
// anticlockwise in (u, v). That is what makes the orientations match: with the normal r_u × r_v, walking the
// boundary that way keeps the surface on the left. Two of those four edges can be nothing at all — a sphere's pole
// is one point, and a closed surface's two seam edges are the same curve traced both ways — and this module says
// which, rather than quietly dropping them.
import * as S from './sym.js';
import { fieldFrom } from './vector.js';
import { curve } from './curves.js';
import { work } from './lineint.js';
import { flux, scalarSurface } from './surfint.js';
import { parseRegion, integrate as integrateRegion } from './regions.js';
import { sumResults, compare } from './green.js';
import { exact, approx, unresolved, isNumber, sig } from './result.js';

// ---------------------------------------------------------------- the boundary of a parameterized surface
// The four edges of the rectangle [a, b] × [c, d], anticlockwise, each as a curve in t from 0 to 1.
const EDGES = [
  { name: 'the bottom edge', fixed: 'v', at: 0, along: 'u', forward: true },
  { name: 'the right edge', fixed: 'u', at: 1, along: 'v', forward: true },
  { name: 'the top edge', fixed: 'v', at: 1, along: 'u', forward: false },
  { name: 'the left edge', fixed: 'u', at: 0, along: 'v', forward: false },
];

export function boundary(srf, bounds) {
  const [pu, pv] = srf.params;
  const text = { u: [String(bounds.u[0]), String(bounds.u[1])], v: [String(bounds.v[0]), String(bounds.v[1])] };
  const T = S.variable('t');
  const num = (t) => S.toFloat(S.fromText(String(t), []).expr, {});
  const lin = (lo, hi, forward) => {
    const A = S.fromText(lo, []).expr, B = S.fromText(hi, []).expr;
    // forward: A + (B − A)t; backward: B − (B − A)t
    const span = S.sub(B, A);
    return forward ? S.add(A, S.mul(span, T)) : S.sub(B, S.mul(span, T));
  };
  const out = [];
  for (const e of EDGES) {
    const fixedText = text[e.fixed][e.at];
    const fixedExpr = S.fromText(fixedText, []).expr;
    const moving = lin(text[e.along][0], text[e.along][1], e.forward);
    const sub = e.fixed === 'u' ? { [pu]: fixedExpr, [pv]: moving } : { [pu]: moving, [pv]: fixedExpr };
    const comps = srf.comps.map((c) => S.subst(c.expr, sub));
    const still = comps.every((x) => S.freeOf(x, 't'));
    out.push({
      ...e, fixedText, exprs: comps, still,
      where: `${e.fixed} = ${fixedText}, ${e.along} from ${e.forward ? text[e.along][0] : text[e.along][1]} to ${e.forward ? text[e.along][1] : text[e.along][0]}`,
      span: Math.abs(num(text[e.along][1]) - num(text[e.along][0])),
    });
  }
  // a pair of opposite edges that trace the same curve in opposite directions is a seam: together they contribute 0
  const same = (a, b) => a.exprs.every((x, i) => S.text(x) === S.text(b.exprs[i]));
  const seam = [];
  for (const [i, j] of [[0, 2], [1, 3]]) {
    const back = { exprs: out[j].exprs.map((x) => S.subst(x, { t: S.sub(S.int(1), S.variable('t')) })) };
    if (!out[i].still && !out[j].still && same(out[i], back)) { seam.push(i, j); }
  }
  for (const k of seam) out[k].seam = true;
  return out;
}

// ---------------------------------------------------------------- Stokes' theorem
export function stokes(srf, fld, bounds, { reversed = false, budget = null } = {}) {
  if (fld.planar) return { error: 'Stokes\u2019 theorem here needs a field in space: give three components.' };
  const curlField = fieldFrom(fld.curl, fld.variables);
  const surfaceSide = flux(srf, curlField, bounds, budget ? { reversed, budget } : { reversed });
  const edges = boundary(srf, bounds).map((e) => {
    if (e.still) return { ...e, result: exact(0, '0'), note: 'this edge is a single point, so nothing is travelled along it' };
    let C;
    try { C = curve(e.exprs.map((x) => S.text(x)), 't'); } catch (err) { return { ...e, result: unresolved(err.message) }; }
    const r = work(C, fld, 0, 1, { loText: '0', hiText: '1' });
    return { ...e, result: reversed ? negate(r) : r, note: e.seam ? 'a seam: this edge and the one opposite trace the same curve in opposite directions, so the two cancel' : '' };
  });
  const boundarySide = sumResults(edges.map((e) => e.result));
  return {
    curl: curlField, surfaceSide, boundarySide, edges,
    comparison: compare(surfaceSide, boundarySide, { name: 'the flux of the curl and the work round the boundary' }),
    closed: edges.every((e) => e.still || e.seam),
    orientation: reversed ? 'reversed' : 'as parameterized',
  };
}

// a result with the other sign, keeping what is known about it
function negate(r) {
  if (!isNumber(r)) return r;
  if (r.kind === 'exact') return exact(-r.value, r.text === '0' ? '0' : `−(${r.text})`);
  return approx(-r.value, r.error, { note: r.note });
}

// ---------------------------------------------------------------- the divergence theorem
// A solid is a region for the triple integral together with the pieces of its boundary, each a parameterized
// surface already turned outward. The two descriptions are written out by hand for each solid and never derived
// from each other, so that the comparison is between two independent calculations.
export const SOLIDS = {
  box: {
    name: 'A box', about: 'The simplest case: six flat faces, each with a constant outward normal.',
    params: [{ key: 'a', label: 'half-width', value: 1, min: 0.3, max: 2, step: 0.1 }, { key: 'h', label: 'half-height', value: 1, min: 0.3, max: 2, step: 0.1 }],
    region: ({ a, h }) => ({ system: 'cartesian3', order: ['z', 'y', 'x'], bounds: { x: [`-${a}`, `${a}`], y: [`-${a}`, `${a}`], z: [`-${h}`, `${h}`] } }),
    faces: ({ a, h }) => [
      { name: 'the face at x = +' + a, srcs: [`${a}`, 'u', 'v'], u: [`-${a}`, `${a}`], v: [`-${h}`, `${h}`], reversed: false },
      { name: 'the face at x = −' + a, srcs: [`-${a}`, 'u', 'v'], u: [`-${a}`, `${a}`], v: [`-${h}`, `${h}`], reversed: true },
      { name: 'the face at y = +' + a, srcs: ['u', `${a}`, 'v'], u: [`-${a}`, `${a}`], v: [`-${h}`, `${h}`], reversed: true },
      { name: 'the face at y = −' + a, srcs: ['u', `-${a}`, 'v'], u: [`-${a}`, `${a}`], v: [`-${h}`, `${h}`], reversed: false },
      { name: 'the top, z = +' + h, srcs: ['u', 'v', `${h}`], u: [`-${a}`, `${a}`], v: [`-${a}`, `${a}`], reversed: false },
      { name: 'the bottom, z = −' + h, srcs: ['u', 'v', `-${h}`], u: [`-${a}`, `${a}`], v: [`-${a}`, `${a}`], reversed: true },
    ],
  },
  ball: {
    name: 'A ball', about: 'One closed piece of boundary, and no edges at all.',
    params: [{ key: 'R', label: 'radius', value: 1, min: 0.3, max: 2, step: 0.1 }],
    region: ({ R }) => ({ system: 'spherical', order: ['rho', 'phi', 'theta'], bounds: { rho: ['0', `${R}`], phi: ['0', 'pi'], theta: ['0', '2*pi'] } }),
    faces: ({ R }) => [
      { name: 'the sphere', srcs: [`${R}*sin(u)*cos(v)`, `${R}*sin(u)*sin(v)`, `${R}*cos(u)`], u: ['0', 'pi'], v: ['0', '2*pi'], reversed: false },
    ],
  },
  cylinder: {
    name: 'A cylinder', about: 'A curved side and two flat caps: three pieces that must be turned outward separately.',
    params: [{ key: 'R', label: 'radius', value: 1, min: 0.3, max: 2, step: 0.1 }, { key: 'h', label: 'height', value: 2, min: 0.4, max: 3, step: 0.1 }],
    region: ({ R, h }) => ({ system: 'cylindrical', order: ['z', 'r', 'theta'], bounds: { r: ['0', `${R}`], theta: ['0', '2*pi'], z: ['0', `${h}`] } }),
    faces: ({ R, h }) => [
      { name: 'the side', srcs: [`${R}*cos(u)`, `${R}*sin(u)`, 'v'], u: ['0', '2*pi'], v: ['0', `${h}`], reversed: false },
      { name: 'the top cap', srcs: ['u*cos(v)', 'u*sin(v)', `${h}`], u: ['0', `${R}`], v: ['0', '2*pi'], reversed: false },
      { name: 'the bottom cap', srcs: ['u*cos(v)', 'u*sin(v)', '0'], u: ['0', `${R}`], v: ['0', '2*pi'], reversed: true },
    ],
  },
  cone: {
    name: 'A cone', about: 'A slanting side and a flat base; the tip is a singular point of the parameterization.',
    params: [{ key: 'R', label: 'radius', value: 1, min: 0.3, max: 2, step: 0.1 }, { key: 'h', label: 'height', value: 1, min: 0.4, max: 3, step: 0.1 }],
    region: ({ R, h }) => ({ system: 'cylindrical', order: ['z', 'r', 'theta'], bounds: { r: ['0', `${R}`], theta: ['0', '2*pi'], z: [`(${h})*r/(${R})`, `${h}`] } }),
    faces: ({ R, h }) => [
      { name: 'the slanting side', srcs: ['u*cos(v)', 'u*sin(v)', `(${h})*u/(${R})`], u: ['0', `${R}`], v: ['0', '2*pi'], reversed: true },
      { name: 'the top, z = ' + h, srcs: ['u*cos(v)', 'u*sin(v)', `${h}`], u: ['0', `${R}`], v: ['0', '2*pi'], reversed: false },
    ],
  },
  halfBall: {
    name: 'Half a ball', about: 'A dome and the flat disc it stands on.',
    params: [{ key: 'R', label: 'radius', value: 1, min: 0.3, max: 2, step: 0.1 }],
    region: ({ R }) => ({ system: 'spherical', order: ['rho', 'phi', 'theta'], bounds: { rho: ['0', `${R}`], phi: ['0', 'pi/2'], theta: ['0', '2*pi'] } }),
    faces: ({ R }) => [
      { name: 'the dome', srcs: [`${R}*sin(u)*cos(v)`, `${R}*sin(u)*sin(v)`, `${R}*cos(u)`], u: ['0', 'pi/2'], v: ['0', '2*pi'], reversed: false },
      { name: 'the flat disc underneath', srcs: ['u*cos(v)', 'u*sin(v)', '0'], u: ['0', `${R}`], v: ['0', '2*pi'], reversed: true },
    ],
  },
};

// ∭ div F dV over the solid, through the same machinery as the triple-integral explorers
export function divVolume(solid, values, fld, { budget = null } = {}) {
  const spec = solid.region(values);
  const parsed = parseRegion({ ...spec, f: '0' });
  if (parsed.error || !parsed.region) return unresolved(parsed.error || 'the solid could not be read');
  const E = { expr: fld.div.expr, conditions: fld.div.conditions, variables: ['x', 'y', 'z'], formulaOnly: true };
  return integrateRegion(parsed.region, E, budget ? { maxEval: budget } : {});
}

// ∯ F · dS over every piece of the boundary, each turned outward
export function outwardFlux(solid, values, fld, surfaceOf, { budget = null } = {}) {
  const pieces = solid.faces(values).map((f) => {
    let srf;
    try { srf = surfaceOf(f.srcs); } catch (e) { return { ...f, result: unresolved(e.message) }; }
    return { ...f, srf, result: flux(srf, fld, { u: f.u, v: f.v }, budget ? { reversed: f.reversed, budget } : { reversed: f.reversed }) };
  });
  return { pieces, total: sumResults(pieces.map((p) => p.result)) };
}

export function divergenceTheorem(solid, values, fld, surfaceOf, opts = {}) {
  const volumeSide = divVolume(solid, values, fld, opts);
  const { pieces, total } = outwardFlux(solid, values, fld, surfaceOf, opts);
  return {
    volumeSide, boundarySide: total, pieces,
    comparison: compare(volumeSide, total, { name: 'the integral of the divergence and the flux out through the boundary' }),
  };
}

// ---------------------------------------------------------------- the hypotheses
// Both theorems need the field to be defined, with continuous derivatives, everywhere on the thing being integrated
// over. The decision here is made by interval arithmetic on boxes, as in green.js: it can say that the field is
// defined on every box it checked, which is evidence and not a proof, and it reports honestly when it cannot decide.
export function troubleOn(fld, boxes) {
  if (!fld.conditions.length) return { kind: 'none', how: 'the field is defined everywhere in space' };
  const found = [];
  let checked = 0, undecided = 0;
  for (const box of boxes) {
    let verdict = 'inside';
    try { verdict = fld.definedOn(box); } catch (e) { verdict = 'unknown'; }
    if (verdict === 'inside') { checked++; continue; }
    if (verdict === 'unknown') { undecided++; continue; }
    if (found.length < 6) found.push({ box, verdict });
  }
  if (found.length) {
    const b = found[0].box;
    return { kind: 'trouble', found, how: `the field is not defined everywhere here: it fails somewhere in the box x from ${sig(b[0][0], 3)} to ${sig(b[0][1], 3)}, y from ${sig(b[1][0], 3)} to ${sig(b[1][1], 3)}, z from ${sig(b[2][0], 3)} to ${sig(b[2][1], 3)}` };
  }
  return { kind: 'none', checked, undecided, how: `the field is defined on every one of the ${checked} boxes that were checked${undecided ? `; ${undecided} could not be decided this way` : ''}` };
}

// the boxes a surface passes through, for the test above
export function boxesOf(points, n = 6) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const p of points) for (let i = 0; i < 3; i++) { if (!Number.isFinite(p[i])) continue; lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); }
  if (!lo.every(Number.isFinite)) return [];
  const out = [];
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < n; k++) {
    out.push([0, 1, 2].map((m) => {
      const w = Math.max(1e-6, (hi[m] - lo[m]) / n), s = [i, j, k][m];
      return [lo[m] + s * w, lo[m] + (s + 1) * w];
    }));
  }
  return out;
}

export { compare, scalarSurface };

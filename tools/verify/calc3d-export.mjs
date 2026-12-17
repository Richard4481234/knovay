// Exports the Calculo 3D engine's answers for Milestone 3D (vector calculus), for the independent check in
// calc3d_check.py (SymPy and mpmath, which share no code with the engine). Usage:
//   node tools/verify/calc3d-export.mjs > /tmp/calc3d.json
// Seed 20261216. Work package 3D.1 covers vector fields (calc/vector.js), the exact "identically zero?" decision
// (calc/ratfun.js), flow lines (calc/fieldline.js) and line integrals (calc/lineint.js). Expressions are exported in
// sym.js's fully bracketed text form, which the checker parses itself.
import * as S from '../../assets/kv/calc/sym.js';
import { field, jacobianAt, parts, vanishes, at as valueAtExpr } from '../../assets/kv/calc/vector.js';
import { flowLine } from '../../assets/kv/calc/fieldline.js';
import { curve, invariants } from '../../assets/kv/calc/curves.js';
import { work, scalar, contributions } from '../../assets/kv/calc/lineint.js';
import { curlFree, potential, verify, holes, antiderivative } from '../../assets/kv/calc/potential.js';
import { regionOf, circulation, curlArea, fluxOut, divArea, troubleInside } from '../../assets/kv/calc/green.js';
import { surface, at as surfaceAt, singularAt, scalarSurface, area as surfaceArea, flux as surfaceFlux, SURFACES as SURFACES_PRESET } from '../../assets/kv/calc/surfint.js';
import { stokes, boundary, divergenceTheorem, SOLIDS } from '../../assets/kv/calc/stokes.js';
import { fieldFrom } from '../../assets/kv/calc/vector.js';
import { boundaryState } from '../../assets/kv/learn/sims/boundary.js';
import { fluidState } from '../../assets/kv/learn/sims/fluid.js';
import { pathsState } from '../../assets/kv/learn/sims/paths.js';

let seed = 20261216;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const rat = (lo, hi) => { const d = pick([1, 2, 3, 4]); const n = lo * d + Math.floor(rnd() * ((hi - lo) * d + 1)); return d === 1 ? String(n) : `${n}/${d}`; };

const R = (r) => (r ? { kind: r.kind, value: Number.isFinite(r.value) ? r.value : null, text: r.text || null, error: r.error && Number.isFinite(r.error.value) ? r.error.value : null } : null);
const out = { meta: { seed: 20261216, generatedBy: 'tools/verify/calc3d-export.mjs', package: '3D.4' } };

// ---------------------------------------------------------------- fields: Jacobian, divergence, curl
const PLANE_FIELDS = [
  ['constant', ['1', '1/2']],
  ['source', ['x', 'y']],
  ['sink', ['-x', '-y']],
  ['rotation', ['-y', 'x']],
  ['rotation and expansion', ['x - y', 'x + y']],
  ['shear', ['y', '0']],
  ['saddle', ['x', '-y']],
  ['inverse distance', ['x/(x^2+y^2)', 'y/(x^2+y^2)']],
  ['vortex', ['-y/(x^2+y^2)', 'x/(x^2+y^2)']],
  ['family a=2 b=3', ['2*x - 3*y', '3*x + 2*y']],
  ['family a=-1 b=0', ['-x', '-y']],
  ['polynomial', ['x^2*y - y^3', 'x*y^2 + 3*x']],
  ['trigonometric', ['sin(x)*cos(y)', 'cos(x)*sin(y)']],
  ['gradient of x^2+y^2', ['2*x', '2*y']],
  ['gradient of x*y', ['y', 'x']],
];
const SPACE_FIELDS = [
  ['helical', ['-y', 'x', '2/5']],
  ['radial in space', ['x', 'y', 'z']],
  ['curl-free in space', ['y*z', 'x*z', 'x*y']],
  ['mixed', ['x^2*y', 'y*z + x', 'z^2 - y']],
  ['twisting', ['-y*z', 'x*z', '0']],
];
// a few random polynomial fields, so the check is not only of hand-picked cases
for (let k = 0; k < 8; k++) {
  const t = () => `${rat(-3, 3)}*x^${pick([1, 2])}*y^${pick([1, 2])}`;
  PLANE_FIELDS.push([`random plane ${k + 1}`, [`${t()} + ${rat(-3, 3)}`, `${t()} + ${rat(-3, 3)}*x`]]);
}
for (let k = 0; k < 4; k++) {
  const t = () => `${rat(-2, 2)}*x^${pick([1, 2])}*y*z`;
  SPACE_FIELDS.push([`random space ${k + 1}`, [t(), t(), t()]]);
}

out.fields = [];
for (const [space, list] of [[false, PLANE_FIELDS], [true, SPACE_FIELDS]]) {
  for (const [name, srcs] of list) {
    const f = field(srcs, space ? ['x', 'y', 'z'] : ['x', 'y']);
    const pts = [];
    for (let k = 0; k < 3; k++) {
      const pt = Object.fromEntries(f.variables.map((v) => [v, rat(-2, 2)]));
      if (Object.values(pt).every((t) => t === '0') && /\(x\^2\+y\^2\)/.test(srcs.join(''))) pt.x = '1/2';
      pts.push({
        point: pt,
        F: f.comps.map((c) => R(valueAtExpr(f, c, pt))),
        div: R(valueAtExpr(f, f.div, pt)),
        curl: f.planar ? R(valueAtExpr(f, f.curl, pt)) : f.curl.map((E) => R(valueAtExpr(f, E, pt))),
        jac: jacobianAt(f, pt).map((row) => row.map(R)),
      });
    }
    const { symmetric, antisymmetric } = parts(f);
    out.fields.push({
      name, srcs, vars: f.variables, planar: f.planar,
      jac: f.jac.map((row) => row.map((E) => S.text(E.expr))),
      div: S.text(f.div.expr),
      curl: f.planar ? S.text(f.curl.expr) : f.curl.map((E) => S.text(E.expr)),
      symmetric: symmetric.map((row) => row.map(S.text)),
      antisymmetric: antisymmetric.map((row) => row.map(S.text)),
      divZero: pickVerdict(vanishes(f.div, f.variables)),
      curlZero: f.planar ? pickVerdict(vanishes(f.curl, f.variables)) : f.curl.map((E) => pickVerdict(vanishes(E, f.variables))),
      at: pts,
    });
  }
}
function pickVerdict(v) { return { kind: v.kind, proved: !!v.proved }; }

// ---------------------------------------------------------------- flow lines
out.flow = [];
for (const [name, srcs, start, opts] of [
  ['rotation', ['-y', 'x'], [1, 0], {}],
  ['rotation inner', ['-y', 'x'], [0.4, 0.3], {}],
  ['vortex', ['-y/(x^2+y^2)', 'x/(x^2+y^2)'], [0.5, 0], {}],
  ['vortex at the hole', ['-y/(x^2+y^2)', 'x/(x^2+y^2)'], [0, 0], {}],
  ['source', ['x', 'y'], [0.3, 0.2], {}],
  ['sink', ['-x', '-y'], [1.5, 1.2], {}],
  ['saddle', ['x', '-y'], [0.1, 1], {}],
  ['saddle at rest', ['x', '-y'], [0, 0], {}],
  ['shear', ['y', '0'], [0, 0.5], {}],
  ['constant, step limit', ['1', '0'], [-1.9, 0], { maxSteps: 7, step: 0.05, maxStep: 0.05 }],
  ['constant, length limit', ['1', '0'], [-1.9, 0], { maxLength: 1.5 }],
  ['cancelled', ['1', '0'], [0, 0], { cancelled: () => true }],
]) {
  const box = { x: [-2, 2], y: [-2, 2] };
  const f = field(srcs, ['x', 'y']);
  const line = flowLine(f, start, { box, maxLength: 20, ...opts });
  const every = Math.max(1, Math.floor(line.points.length / 12));
  out.flow.push({
    name, srcs, start, box, opts: { maxSteps: opts.maxSteps || null, maxLength: opts.maxLength ?? 20, cancelled: !!opts.cancelled },
    stop: line.stop, steps: line.steps, length: line.length,
    points: line.points.filter((_, i) => i % every === 0 || i === line.points.length - 1),
    last: line.points[line.points.length - 1],
  });
}

// ---------------------------------------------------------------- line integrals
const LINES = [
  { name: 'work round the unit circle', kind: 'work', F: ['-y', 'x', '0'], r: ['cos(t)', 'sin(t)', '0'], t: ['0', '2*pi'] },
  { name: 'radial field round the circle', kind: 'work', F: ['x', 'y', '0'], r: ['cos(t)', 'sin(t)', '0'], t: ['0', '2*pi'] },
  { name: 'work along a segment', kind: 'work', F: ['x', 'y', '0'], r: ['t', '2*t', '0'], t: ['0', '1'] },
  { name: 'work along a parabola', kind: 'work', F: ['y', 'x^2', '0'], r: ['t', 't^2', '0'], t: ['0', '1'] },
  { name: 'work against a constant field', kind: 'work', F: ['1', '0', '0'], r: ['-t', '0', '0'], t: ['0', '2'] },
  { name: 'work on a standing path', kind: 'work', F: ['1', '1', '0'], r: ['1', '1', '0'], t: ['0', '3'] },
  { name: 'work in space', kind: 'work', F: ['z', 'x', 'y'], r: ['t', 't^2', 't^3'], t: ['0', '1'] },
  { name: 'work round a helix', kind: 'work', F: ['-y', 'x', '1'], r: ['cos(t)', 'sin(t)', 't'], t: ['0', '2*pi'] },
  { name: 'length of the unit circle', kind: 'arc', f: '1', r: ['cos(t)', 'sin(t)', '0'], t: ['0', '2*pi'] },
  { name: 'a wire that gets heavier', kind: 'arc', f: 'x + y', r: ['t', '2*t', '0'], t: ['0', '1'] },
  { name: 'length of a helix turn', kind: 'arc', f: '1', r: ['cos(t)', 'sin(t)', 't/3'], t: ['0', '2*pi'] },
  { name: 'a cusp in the parameterization', kind: 'arc', f: '1', r: ['t^3', 't^2', '0'], t: ['-1', '1'] },
  { name: 'arc length with a polynomial density', kind: 'arc', f: 'x^2', r: ['t', '0', '0'], t: ['0', '2'] },
  { name: 'arc length of a standing path', kind: 'arc', f: '1', r: ['1', '1', '0'], t: ['0', '3'] },
];
const numOf = (t) => S.toFloat(S.fromText(String(t), []).expr, {});
out.line = [];
for (const L of LINES) {
  const C = curve(L.r, 't'), a = numOf(L.t[0]), b = numOf(L.t[1]);
  const F = L.kind === 'work' ? field(L.F, ['x', 'y', 'z']) : null;
  const fexpr = L.kind === 'arc' ? S.fromText(L.f, ['x', 'y', 'z']) : null;
  const run = (lo, hi, loT, hiT) => (L.kind === 'work' ? work(C, F, lo, hi, { loText: loT, hiText: hiT }) : scalar(C, fexpr, lo, hi, { loText: loT, hiText: hiT }));
  const forward = run(a, b, L.t[0], L.t[1]);
  const backward = run(b, a, L.t[1], L.t[0]);
  // the same path covered twice as fast: r(2t) on half the interval
  const fastSrcs = L.r.map((s) => s.replace(/\bt\b/g, '(2*t)'));
  const Cf = curve(fastSrcs, 't');
  const fast = L.kind === 'work' ? work(Cf, F, a / 2, b / 2, { loText: `(${L.t[0]})/2`, hiText: `(${L.t[1]})/2` }) : scalar(Cf, fexpr, a / 2, b / 2, { loText: `(${L.t[0]})/2`, hiText: `(${L.t[1]})/2` });
  const c = contributions(forward.integrand, Math.min(a, b), Math.max(a, b), 400);
  out.line.push({
    ...L, integrand: S.text(forward.integrand.expr), speed: S.text(invariants(C).speed.expr),
    forward: R(forward), backward: R(backward), fast: R(fast), orientation: forward.orientation,
    trapezium: c.trapezium,
  });
}

// ---------------------------------------------------------------- 3D.2: potentials and Green's theorem
const POT = [
  ['gradient of x^2+y^2', ['2*x', '2*y']],
  ['gradient of xy', ['y', 'x']],
  ['gradient of x^2 y + y^3', ['2*x*y', 'x^2 + 3*y^2']],
  ['gradient of y sin x', ['y*cos(x)', 'sin(x)']],
  ['gradient of y e^x', ['exp(x)*y', 'exp(x)']],
  ['rotation, which has none', ['-y', 'x']],
  ['shear, which has none', ['y', '0']],
  ['the vortex', ['-y/(x^2+y^2)', 'x/(x^2+y^2)']],
  ['the inverse-distance field', ['x/(x^2+y^2)', 'y/(x^2+y^2)']],
  ['a polynomial with curl', ['x^2*y', 'x*y^2']],
];
out.potential = POT.map(([name, srcs]) => {
  const f = field(srcs, ['x', 'y']);
  const c = curlFree(f), p = potential(f), h = holes(f);
  return {
    name, srcs, curlZero: { kind: c.kind, proved: !!c.proved }, holes: h.any,
    phi: p.phi ? S.text(p.phi) : null, verified: !!p.verified, reason: p.reason || null,
  };
});
// potentials typed by a learner, right and wrong
out.verify = [
  ['the vortex-like gradient', ['x/(x^2+y^2)', 'y/(x^2+y^2)'], 'ln(x^2+y^2)/2', 'verified'],
  ['a constant may be added', ['2*x', '2*y'], 'x^2+y^2+7', 'verified'],
  ['plainly wrong', ['x/(x^2+y^2)', 'y/(x^2+y^2)'], 'x^2+y^2', 'wrong'],
  ['wrong by a factor', ['2*x', '2*y'], '2*(x^2+y^2)', 'wrong'],
  ['right, with a trigonometric part', ['y*cos(x)', 'sin(x)'], 'y*sin(x)', 'verified'],
].map(([name, srcs, phiSrc]) => {
  const f = field(srcs, ['x', 'y']);
  const v = verify(f, S.fromText(phiSrc, ['x', 'y']));
  return { name, srcs, phi: phiSrc, kind: v.kind };
});
out.antiderivative = [['x^2', 'x'], ['y', 'x'], ['1/x', 'x'], ['sin(x)', 'x'], ['exp(x)*y', 'x'], ['x/(x^2+y^2)', 'x'], ['x^3*y^2', 'y']]
  .map(([src, v]) => { const a = antiderivative(S.fromText(src, ['x', 'y']).expr, v); return { src, v, result: a ? S.text(a) : null }; });

const GREEN = [
  ['rotation over the unit disc', ['-y', 'x'], { kind: 'disc', R: 1 }],
  ['rotation over a disc of radius 2', ['-y', 'x'], { kind: 'disc', R: 2 }],
  ['a source over a disc', ['x', 'y'], { kind: 'disc', R: 2 }],
  ['a polynomial over a rectangle', ['x*y', 'x^2'], { kind: 'rect', x: [0, 2], y: [-1, 1] }],
  ['rotation over a rectangle', ['-y', 'x'], { kind: 'rect', x: [0, 2], y: [0, 1] }],
  ['a polynomial over the unit triangle', ['x*y', 'x^2'], { kind: 'triangle', points: [[0, 0], [1, 0], [0, 1]] }],
  ['rotation over a slanted triangle', ['-y', 'x'], { kind: 'triangle', points: [[0, 0], [2, 0], [1, 2]] }],
  ['the same triangle given clockwise', ['-y', 'x'], { kind: 'triangle', points: [[0, 0], [1, 2], [2, 0]] }],
  ['a cubic field over a triangle', ['y^2', 'x^3'], { kind: 'triangle', points: [[-1, 0], [1, 0], [0, 1]] }],
  ['the vortex over a ring', ['-y/(x^2+y^2)', 'x/(x^2+y^2)'], { kind: 'annulus', R: 1, r: 0.4 }],
  ['the vortex inside a disc, outside the hypotheses', ['-y/(x^2+y^2)', 'x/(x^2+y^2)'], { kind: 'disc', R: 1 }],
  ['a singularity outside D', ['0', '1/(x-3)'], { kind: 'disc', R: 1 }],
  ['a constant field over a ring', ['1', '2'], { kind: 'annulus', R: 1.5, r: 0.5 }],
];
out.green = GREEN.map(([name, srcs, spec]) => {
  const f = field(srcs, ['x', 'y']), reg = regionOf(spec);
  const c = circulation(f, reg), ca = curlArea(f, reg, { budget: 600000 });
  const fx = fluxOut(f, reg), da = divArea(f, reg, { budget: 600000 });
  const cr = circulation(f, reg, { reversed: true });
  return {
    name, srcs, spec, area: reg.area, pieces: reg.boundary.length,
    circulation: R(c.total), curlArea: R(ca.result), flux: R(fx.total), divArea: R(da.result),
    reversedCirculation: R(cr.total), trouble: troubleInside(f, reg).kind,
    curl: S.text(f.curl.expr), div: S.text(f.div.expr),
    boundary: reg.boundary.map((p) => ({ srcs: p.srcs, t: p.t, text: p.text })),
  };
});

// ---------------------------------------------------------------- 3D.3: parametric surfaces, surface integrals, flux
// Hand-picked surfaces whose answers are known, and random polynomial ones where everything can be checked exactly.
const SURFACES_CASES = [
  { name: 'unit sphere', r: ['sin(u)*cos(v)', 'sin(u)*sin(v)', 'cos(u)'], u: ['0', 'pi'], v: ['0', '2*pi'], at: [['pi/3', 'pi/4'], ['pi/2', '0'], ['0', '1']] },
  { name: 'cylinder of radius 1, height 2', r: ['cos(u)', 'sin(u)', 'v'], u: ['0', '2*pi'], v: ['-1', '1'], at: [['1', '0'], ['pi/2', '1/2']] },
  { name: 'the graph of z = u^2 - v^2', r: ['u', 'v', 'u^2 - v^2'], u: ['-1', '1'], v: ['-1', '1'], at: [['1/2', '1/3'], ['0', '0']] },
  { name: 'a flat disc in polar parameters', r: ['u*cos(v)', 'u*sin(v)', '0'], u: ['0', '1'], v: ['0', '2*pi'], at: [['1/2', 'pi/3'], ['0', '1']] },
  { name: 'a cone', r: ['u*cos(v)', 'u*sin(v)', 'u'], u: ['0', '1'], v: ['0', '2*pi'], at: [['1/2', '0'], ['0', '2']] },
  { name: 'a paraboloid', r: ['u*cos(v)', 'u*sin(v)', 'u^2'], u: ['0', '1'], v: ['0', '2*pi'], at: [['3/4', 'pi/6']] },
  { name: 'a torus with radii 2 and 1', r: ['(2 + cos(u))*cos(v)', '(2 + cos(u))*sin(v)', 'sin(u)'], u: ['0', '2*pi'], v: ['0', '2*pi'], at: [['1', '2']] },
  { name: 'a plane patch', r: ['u', 'v', '0'], u: ['-1', '1'], v: ['-1', '1'], at: [['0', '0'], ['1/2', '-1/3']] },
  { name: 'a twisted polynomial patch', r: ['u + v', 'u - v', 'u*v'], u: ['0', '1'], v: ['0', '1'], at: [['1/3', '2/3'], ['0', '1']] },
  { name: 'a cylinder covered twice', r: ['cos(v)', 'sin(v)', 'u'], u: ['0', '2'], v: ['0', '4*pi'], at: [['1', '1']] },
];
// random polynomial surfaces, so the checks are not only of hand-picked cases
for (let k = 0; k < 6; k++) {
  const term = () => pick(['u', 'v', 'u*v', 'u^2', 'v^2', '1']);
  SURFACES_CASES.push({
    name: `random polynomial surface ${k + 1}`, random: true,
    r: [`${rat(-2, 2)}*${term()} + ${rat(-2, 2)}*${term()}`, `${rat(-2, 2)}*${term()} + ${rat(-2, 2)}*${term()}`, `${rat(-2, 2)}*${term()}`],
    u: ['0', '1'], v: ['0', '1'], at: [[rat(0, 1), rat(0, 1)]],
  });
}
const SURF_SCALARS = ['1', 'z', 'x^2 + y^2'];
const SURF_FIELDS = [['x', 'y', 'z'], ['0', '0', '1'], ['-y', 'x', '0'], ['x^2', '0', 'z']];
out.surface = [];
for (const Scase of SURFACES_CASES) {
  let srf;
  try { srf = surface(Scase.r); } catch (e) { out.surface.push({ ...Scase, unreadable: e.message }); continue; }
  const bnds = { u: Scase.u, v: Scase.v };
  const row = {
    ...Scase,
    ru: srf.ru.map((E) => S.text(E.expr)), rv: srf.rv.map((E) => S.text(E.expr)),
    cross: srf.cross.map((E) => S.text(E.expr)), crossSquared: S.text(srf.crossSquared.expr),
    area: R(surfaceArea(srf, bnds)),
    points: Scase.at.map(([u, v]) => {
      const info = surfaceAt(srf, { u, v }), sing = singularAt(srf, { u, v });
      return { u, v, point: info.point.map(R), ru: info.ru.map(R), rv: info.rv.map(R), cross: info.cross.map(R), stretch: R(info.stretch), stretchSquared: R(info.stretchSquared), singular: sing.kind };
    }),
    scalars: SURF_SCALARS.map((f) => {
      const r = scalarSurface(srf, S.fromText(f, ['x', 'y', 'z']), bnds);
      return { f, integrand: S.text(r.integrand.expr), result: R(r), orientation: r.orientation };
    }),
    fluxes: SURF_FIELDS.map((Fs) => {
      const fld = field(Fs, ['x', 'y', 'z']);
      const fwd = surfaceFlux(srf, fld, bnds);
      const rev = surfaceFlux(srf, fld, bnds, { reversed: true });
      return { F: Fs, integrand: S.text(fwd.integrand.expr), forward: R(fwd), reversed: R(rev), orientation: fwd.orientation };
    }),
  };
  out.surface.push(row);
}

// ---------------------------------------------------------------- 3D.4: Stokes' theorem
// Each case exports both sides, computed from their own definitions, the curl field the engine built, and the four
// edges of the boundary with the verdict on each. The checker recomputes everything from the sources.
const STOKES_SURFACES = ['hemisphere', 'disc', 'paraboloid', 'cone', 'sphere', 'torus', 'cylinder', 'graph', 'plane'];
const STOKES_FIELDS = [['-y', 'x', '0'], ['x', 'y', 'z'], ['z', 'x', 'y'], ['y', '0', '0'], ['x*y', 'y*z', 'z*x'], ['0', '0', 'x^2 + y^2']];
out.stokes = [];
for (const k of STOKES_SURFACES) {
  const d = SURFACES_PRESET[k], srf = surface(d.srcs), bnds = { u: d.u, v: d.v };
  for (const Fs of STOKES_FIELDS) {
    const fld = field(Fs, ['x', 'y', 'z']);
    for (const reversed of [false, true]) {
      const r = stokes(srf, fld, bnds, { reversed });
      out.stokes.push({
        surface: k, srcs: d.srcs, u: d.u, v: d.v, F: Fs, reversed,
        curl: r.curl.comps.map((c) => S.text(c.expr)),
        surfaceSide: R(r.surfaceSide), boundarySide: R(r.boundarySide), closed: r.closed,
        agree: r.comparison.kind,
        edges: r.edges.map((e) => ({ name: e.name, where: e.where, still: !!e.still, seam: !!e.seam, exprs: e.exprs.map((x) => S.text(x)), result: R(e.result) })),
      });
    }
  }
}

// ---------------------------------------------------------------- 3D.4: the divergence theorem
const DIV_FIELDS = [['x', 'y', 'z'], ['0', '0', 'z'], ['-y', 'x', '0'], ['0', '0', 'z^2'], ['x^2', 'y^2', 'z^2'], ['y', 'z', 'x'], ['x*y', 'y*z', 'z*x']];
const DIV_SOLIDS = [['box', { a: 1, h: 1 }], ['box', { a: 1.5, h: 0.5 }], ['ball', { R: 1 }], ['ball', { R: 1.5 }],
  ['cylinder', { R: 1, h: 2 }], ['cylinder', { R: 0.7, h: 1.3 }], ['cone', { R: 1, h: 1 }], ['halfBall', { R: 1 }]];
out.divergence = [];
for (const [k, vals] of DIV_SOLIDS) {
  for (const Fs of DIV_FIELDS) {
    const fld = field(Fs, ['x', 'y', 'z']);
    const r = divergenceTheorem(SOLIDS[k], vals, fld, surface);
    out.divergence.push({
      solid: k, values: vals, F: Fs, div: S.text(fld.div.expr),
      region: SOLIDS[k].region(vals),
      volumeSide: R(r.volumeSide), boundarySide: R(r.boundarySide), agree: r.comparison.kind,
      pieces: r.pieces.map((p) => ({ name: p.name, srcs: p.srcs, u: p.u, v: p.v, reversed: p.reversed, result: R(p.result) })),
    });
  }
}

// ---------------------------------------------------------------- the two activities' simulations
out.activities = {
  fluid: [
    { a: 0, b: 1, cx: 0.6, cy: 0.4, h: 0.6 }, { a: 1, b: 0, cx: -0.5, cy: 0.3, h: 0.4 },
    { a: 0.5, b: -1.25, cx: 1.1, cy: -0.7, h: 1.2 }, { a: -2, b: 2, cx: 0, cy: 0, h: 0.1 },
    { a: 1.75, b: 0.25, cx: -1.2, cy: 1.4, h: 0.3 },
  ].map((v) => ({ in: v, out: fluidState(v) })),
  boundary: [
    { k: 0.8, field: 'spin', mode: 'cap' }, { k: -1.2, field: 'lift', mode: 'closed' }, { k: 0, field: 'both', mode: 'closed' },
    { k: 1.5, field: 'both', mode: 'cap' }, { k: 0.5, field: 'lift', mode: 'cap' }, { k: -0.4, field: 'spin', mode: 'closed' },
  ].map((v) => ({ in: v, out: boundaryState(v) })),
  paths: [
    { field: 'gradient', path: 'short', r: 1, theta: 2 }, { field: 'gradient', path: 'chord', r: 1.8, theta: 5 },
    { field: 'rotation', path: 'short', r: 2, theta: 1 }, { field: 'rotation', path: 'chord', r: 1.4, theta: 3 },
    { field: 'rotation', path: 'long', r: 0.6, theta: 4.2 }, { field: 'vortex', path: 'short', r: 0.4, theta: 2.4 },
    { field: 'vortex', path: 'chord', r: 2, theta: 2.4 }, { field: 'vortex', path: 'long', r: 1, theta: 1.6 },
  ].map((v) => ({ in: v, out: pathsState(v) })),
};

process.stdout.write(JSON.stringify(out));

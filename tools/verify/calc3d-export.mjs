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

let seed = 20261216;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const rat = (lo, hi) => { const d = pick([1, 2, 3, 4]); const n = lo * d + Math.floor(rnd() * ((hi - lo) * d + 1)); return d === 1 ? String(n) : `${n}/${d}`; };

const R = (r) => (r ? { kind: r.kind, value: Number.isFinite(r.value) ? r.value : null, text: r.text || null, error: r.error && Number.isFinite(r.error.value) ? r.error.value : null } : null);
const out = { meta: { seed: 20261216, generatedBy: 'tools/verify/calc3d-export.mjs', package: '3D.1' } };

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

process.stdout.write(JSON.stringify(out));

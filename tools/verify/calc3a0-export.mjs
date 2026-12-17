// Exports the Calculo 3D engine's answers (Milestone 3A.0) on seeded cases, for the independent check in
// calc3a0_check.py (SymPy and mpmath, which share no code with the engine). Usage:
//   node tools/verify/calc3a0-export.mjs > /tmp/calc3a0.json
// Seed 20261212. Expressions are generated with explicit operators (x*y, not xy), so SymPy reads exactly what the
// engine read; the engine's own outputs are written with sym.text(), which both readers accept.
import * as S from '../../assets/kv/calc/sym.js';
import { valueAt } from '../../assets/kv/calc/evaluate.js';
import { quad, integrate, integratePower } from '../../assets/kv/calc/quad.js';
import { curve, at, length } from '../../assets/kv/calc/curves.js';
import * as SAMPLE from '../../assets/kv/calc/sample.js';
import { gridSurface } from '../../assets/kv/view3d/meshes.js';
import { derivativeAt } from '../../assets/kv/calc/diffat.js';

const { sampleGraph, contours, sampleCurve } = SAMPLE;

let seed = 20261212;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const pick = (a) => a[Math.floor(rnd() * a.length)];
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const rat = () => { const q = int(1, 4), p = int(-8, 8); return q === 1 ? String(p) : `${p}/${q}`; };

function gen(d) {
  if (d <= 0) return pick(['x', 'y', String(int(1, 5)), `(${rat()})`]);
  const a = () => gen(d - 1);
  switch (int(0, 13)) {
    case 0: return `(${a()} + ${a()})`;
    case 1: return `(${a()} - ${a()})`;
    case 2: case 3: return `(${a()}*${a()})`;
    case 4: return `(${a()})/(${a()} ^ 2 + ${int(1, 3)})`;
    case 5: return `(${a()})^${int(2, 3)}`;
    case 6: return `sin(${a()})`;
    case 7: return `cos(${a()})`;
    case 8: return `exp((${a()})/3)`;
    case 9: return `ln((${a()})^2 + 1)`;
    case 10: return `atan(${a()})`;
    case 11: return `sqrt((${a()})^2 + ${int(1, 2)})`;
    case 12: return `(${a()})/(${a()})`;                     // a quotient that may be undefined somewhere
    default: return pick(['ln(x)', 'sqrt(x - y)', '1/(x - y)', 'asin(x/3)', 'x^y', 'tan(x)', 'abs(x - 1)', 'cbrt(x*y)']);
  }
}
const FIXED = ['x^2/x', 'x*y/y', '(x^2 - 1)/(x - 1)', 'sqrt(x)^2', 'exp(ln(x))', 'ln(exp(x))', 'sqrt(x^2 + y^2)', '(x^2)^(1/2)', 'atan(y/x)', 'abs(x)^3', 'abs(x)^(3/2)', 'x^y', 'sin(x)^2 + cos(x)^2', 'sqrt(8*x^2)', '(x*y)^3', 'cbrt(-8*x^3)', 'tan(x)*cos(x)', 'asin(x) + acos(x)', 'ln(x^2 + y^2)', 'x^(1/3)*x^(2/3)'];
const ptxt = (F) => S.text(F.expr);
const conds = (G) => G.conditions.map((c) => ({ rel: c.rel, expr: S.text(c.expr), why: c.why }));
const res = (r) => ({ kind: r.kind, text: r.kind === 'exact' ? S.text(r.node) : null, value: Number.isFinite(r.value) ? r.value : null, form: r.form || null, oneSided: !!r.oneSided, err: r.error ? r.error : null });

const out = { seed: 20261212, exprs: [], values: [], quads: [], powers: [], curves: [], lengths: [], contours: [] };
const sources = [...FIXED, ...Array.from({ length: 110 }, () => gen(int(2, 3)))];
for (const src of sources) {
  let F; try { F = S.fromText(src, ['x', 'y']); } catch (e) { out.exprs.push({ src, refused: e.message }); continue; }
  const item = { src, simplified: ptxt(F), conditions: conds(F), d: {} };
  for (const v of ['x', 'y']) { try { const D = S.derivative(F, v); item.d[v] = { expr: S.text(D.expr), conditions: conds(D) }; } catch (e) { item.d[v] = { refused: e.message }; } }
  out.exprs.push(item);
  for (let k = 0; k < 3; k++) {
    const p = { x: rat(), y: rat() };
    out.values.push({ src, point: p, f: res(valueAt(F, p)), dx: item.d.x.expr ? res(valueAt(S.derivative(F, 'x'), p)) : null });
  }
}
// points chosen to be undefined or indeterminate
for (const [src, p] of [['1/x', { x: '0', y: '1' }], ['(x^2 - 1)/(x - 1)', { x: '1', y: '0' }], ['ln(x)', { x: '-1', y: '0' }], ['sqrt(x - y)', { x: '1', y: '2' }], ['x^0', { x: '0', y: '0' }], ['asin(x)', { x: '2', y: '0' }], ['tan(x)', { x: 'pi/2', y: '0' }], ['x/y', { x: '0', y: '0' }]]) {
  out.values.push({ src, point: p, f: res(valueAt(S.fromText(src, ['x', 'y']), p)), dx: null, special: true });
}
// quadrature against mpmath; the estimate must cover the actual error
// Typed integrands go through integrate() (the domain checked on the closed interval, narrow features looked for with
// interval enclosures): the error estimate must cover the actual error, and the enclosure must contain the integral.
// The last rows are the regressions of brief part 1, sections 6 (a narrow peak) and 7 (reversed bounds).
const resq = (r) => ({ ...res(r), enclosure: r.enclosure || null, gap: r.gap ?? null, evaluations: r.evaluations ?? null });
for (const [src, a, b, refPoints] of [['sin(x)', '0', 'pi'], ['exp(-x^2)', '-3', '3'], ['1/(1 + x^2)', '0', '1'], ['sqrt(x)', '0', '1'], ['ln(x)', '1', '2'], ['x^5 - 3x^2 + 1', '-1', '2'], ['cos(10x)', '0', '1'], ['exp(x)*sin(x)', '0', '2'], ['1/sqrt(1 - x^2)', '0', '0.999'], ['atan(x)/x', '0.001', '1'],
  ['exp(-(x - 0.12345)^2/10^(-8))', '0', '1', ['0.12345']], ['exp(10*x)', '0', '1'], ['exp(10*x)', '1', '0'], ['-exp(10*x)', '1', '0'], ['x^3 - x', '2', '-1'], ['sin(x)', '-pi', 'pi'], ['sin(x)', '2', '2']]) {
  const F = S.fromText(src, ['x']), A = S.toFloat(S.fromText(a, []).expr, {}), B = S.toFloat(S.fromText(b, []).expr, {});
  out.quads.push({ src: ptxt(F), typed: src, a, b, refPoints: refPoints || [], r: resq(integrate(F, A, B)) });
}
// what plain sampling can miss: the same peak, as a plain function with no expression (sampling only)
{
  const r = quad((t) => Math.exp(-((t - 0.12345) ** 2) / 1e-8), 0, 1);
  out.quadLimits = [{ name: 'narrow peak, width 1e-4, at 0.12345, plain sampling', src: 'exp(-(x - 0.12345)^2/10^(-8))', a: '0', b: '1', width: 1e-4, r: resq(r) }];
}
for (const [p, a, b] of [['-1/2', 0, 1], ['-1', 0, 1], ['-2', -1, 1], ['-1', 1, 2], ['-1/3', -1, 1], ['2', 0, 3], ['1/2', 0, 4], ['-3/2', 1, 4], ['-1/2', -1, 1], ['-4/5', -1, 2],
  ['2', 3, 0], ['-1/2', 1, 0], ['-1', 1, 0], ['-1', 2, 1], ['-1/3', 1, -1], ['2', 2, 2], ['-1', 0, 0]]) out.powers.push({ p, a: String(a), b: String(b), r: res(integratePower(p, a, b)) });
const CURVES = [['cos(t)', 'sin(t)', 't/4'], ['2cos(t)', '2sin(t)', '3t'], ['t', 't^2', 't^3'], ['t', 't^2', '0'], ['t', '2t', '3t'], ['t^2', 't^3', '0'], ['cos(t)', 'sin(t)', '1 - sin(t)'], ['exp(t)', 'exp(-t)', 't*sqrt(2)'], ['t', 'ln(t)', '0'], ['(2 + cos(3t))*cos(2t)', '(2 + cos(3t))*sin(2t)', 'sin(3t)']];
for (const comps of CURVES) {
  const C = curve(comps);
  for (const t of ['0', '1/2', '1', '2', 'pi/3']) { const v = at(C, t); out.curves.push({ comps: C.comps.map((c) => S.text(c.expr)), t, speed: res(v.speed), kappa: res(v.curvature), tau: res(v.torsion) }); }
}
for (const [comps, a, b] of [[['cos(t)', 'sin(t)', 't/4'], 0, 4 * Math.PI], [['t', 't^2', '2t^3/3'], 0, 1], [['2t', 't^2', 'ln(t)'], 1, Math.E], [['t', 't^2', 't^3'], -1, 1], [['(2 + cos(3t))*cos(2t)', '(2 + cos(3t))*sin(2t)', 'sin(3t)'], 0, 2 * Math.PI]]) {
  const C = curve(comps), L = length(C, a, b);
  out.lengths.push({ comps: C.comps.map((c) => S.text(c.expr)), a, b, r: res(L), lower: L.lowerBound ? L.lowerBound.value : null });
}
// Contours: every vertex with the grid it lies on, so the checker can tell which edge it is on and test the crossing.
const CONTOURS = [['x^2 + y^2', [-2, 2], [32], [1]], ['x^2 - y^2', [-2, 2], [32], [0.5]], ['sin(x)*sin(y)', [-2, 2], [32], [0.3]], ['y - x^2', [-2, 2], [32], [-0.7]],
  ['exp(-(x^2 + y^2))*2', [-2, 2], [32], [1]], ['x^30', [0, 1], [1, 2, 3, 4, 8, 16], [1e-6, 0.001, 0.01, 0.1, 0.5, 0.9, 0.999]], ['(x - 0.25)*y/(x - 0.25)', [0, 1], [1, 3, 8], [0.5]],
  ['(x - 0.5)^9 + y/1000', [0, 1], [1, 3], [0, 0.0004]], ['atan(100000000*(x - 0.3)) + y', [0, 1], [1, 4], [0.5]], ['(x - 0.1)*(y - 0.1)', [-1, 1], [1, 2], [0.05]]];
for (const [src, [lo, hi], ns, levels] of CONTOURS) for (const n of ns) {
  const F = S.fromText(src, ['x', 'y']), f = S.compileFloat(F), bounds = { x: [lo, hi], y: [lo, hi] }, g = sampleGraph(f, bounds, n, { domain: F }), segs = contours(f, g, levels);
  levels.forEach((c, i) => out.contours.push({ src, c, bounds, n, segments: segs[i], unresolved: segs.unresolved ? segs.unresolved[i] : null, stats: segs.stats ? segs.stats[i] : null }));
}
// The original contour regression of the 3A.0 review (brief part 1, section 5): x^30 on one cell over [0, 1]^2, level 0.01.
{
  const F = S.fromText('x^30', ['x', 'y']), f = S.compileFloat(F), g = sampleGraph(f, { x: [0, 1], y: [0, 1] }, 1, { domain: F }), segs = contours(f, g, [0.01]);
  out.regressions = { contourX30: { vertices: segs[0].flat(), stats: segs.stats ? segs.stats[0] : null } };
}
// Surfaces: the triangles each page would draw (from the mesh builder, in the float32 coordinates the GPU receives),
// as their bounding boxes, and the cells the engine says meet the excluded set. The checker derives the domain from
// the expression as typed and tests every box with mpmath's interval arithmetic.
out.geometry = [];
const GEOM = [['(x - 0.5)/(x - 0.5)', [0, 1], [1, 2, 3, 7, 48]], ['(x - 0.25)/(x - 0.25)', [0, 1], [1, 2, 3, 7, 48]], ['x^2/x^2', [-3, 3], [47, 48]], ['1/(x - 0.3)', [-3, 3], [47, 48]],
  ['1/(x + 1/3)', [-3, 3], [48]], ['tan(x)', [-3, 3], [47, 48]], ['ln(x - y)', [-3, 3], [47, 48]], ['sqrt(x^2 + y^2 - 1)', [-3, 3], [47, 48]], ['1/(x^2 + y^2 - 2)', [-3, 3], [48]],
  ['1/(y - x^2)', [-3, 3], [48]], ['1/(x^2 + y^2)', [-3, 3], [47, 48]], ['sqrt(0.01 - (x - 0.31)^2 - (y - 0.27)^2)', [0, 1], [48, 64]], ['sqrt(sin(3*x)*sin(3*y))', [-3, 3], [48]],
  ['atan(200*(x - 0.3))', [-1, 1], [48]], ['exp(-2000*((x - 0.31)^2 + (y - 0.27)^2))', [-3, 3], [48]], ['sin(40*x)', [-3, 3], [48]], ['asin(x/2)*acos(y/2)', [-3, 3], [48]],
  ['x^y', [-3, 3], [48]], ['sqrt(x)/(y - 1)', [-3, 3], [47]], ['ln(1 + x*y)', [-3, 3], [48]]];
for (const [src, [lo, hi], ns] of GEOM) for (const n of ns) {
  const F = S.fromText(src, ['x', 'y']), f = S.compileFloat(F), bounds = { x: [lo, hi], y: [lo, hi] }, g = sampleGraph(f, bounds, n, { domain: F, zWindow: [-4, 4] });
  const m = gridSurface(g), boxes = new Map();
  for (let i = 0; i < m.indices.length; i += 3) {
    const xs = [0, 1, 2].map((k) => m.positions[3 * m.indices[i + k]]), ys = [0, 1, 2].map((k) => m.positions[3 * m.indices[i + k] + 1]);
    const box = [[Math.min(...xs), Math.max(...xs)], [Math.min(...ys), Math.max(...ys)]]; boxes.set(JSON.stringify(box), box);
  }
  const excluded = [];
  if (g.kinds) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (g.kinds[j * n + i] === SAMPLE.CELL.EXCLUDED) {
    const a = j * (n + 1) + i, d = a + n + 2; excluded.push([[g.points[3 * a], g.points[3 * d]], [g.points[3 * a + 1], g.points[3 * d + 1]]]);
  }
  out.geometry.push({ src, n, bounds, drawn: [...boxes.values()], excluded, counts: { excluded: g.excluded ?? g.undefinedCells, unresolved: g.unresolved ?? null, clipped: g.clipped, broken: g.broken } });
}
// Curves: each drawn piece with the parameter of every point (a segment covers the parameters between its ends).
out.curvePieces = [];
const BOX = { x: [-3, 3], y: [-5, 5], z: [-5, 5] };
for (const [comps, a, b] of [[['t', '(t - 0.5)/(t - 0.5)', '0'], 0, 1], [['t', 'tan(t)', '0'], -3, 3], [['t', 'ln(t)', '0'], -1, 2], [['cos(t)', 'sin(t)', 't/4'], 0, 4 * Math.PI],
  [['t', '1/(t - 1/3)', 't'], -1, 1], [['sqrt(1 - t^2)', 't', '0'], -2, 2], [['t', 'sqrt(t)*sqrt(1 - t)', 'asin(t)'], -1, 2]]) {
  const C = curve(comps), P = sampleCurve(C.r, [a, b], { box: BOX, conditions: C.conditions, param: C.param, scale: 3 });
  out.curvePieces.push({ comps, a, b, pieces: P.map((piece) => (piece.ts ? piece.ts.map((t) => (Number.isFinite(t) ? t : null)) : null)) });
}
// Derivative existence (brief part 1, section 8): the engine's answer, checked with SymPy from the definition.
out.derivExist = [];
for (const [src, v, px, py] of [['sqrt(x^4)', 'x', '0', '0'], ['abs(x)', 'x', '0', '0'], ['abs(x)^(3/2)', 'x', '0', '0'], ['sqrt(x)', 'x', '0', '0'], ['x^(3/2)', 'x', '0', '0'],
  ['cbrt(x)', 'x', '0', '0'], ['cbrt(x^3)', 'x', '0', '0'], ['x*abs(x)', 'x', '0', '0'], ['1/x', 'x', '0', '0'], ['ln(x)', 'x', '0', '0'], ['abs(sin(x))', 'x', '0', '0'],
  ['abs(x^2 - 1)', 'x', '1', '0'], ['abs(x - 1)', 'x', '1', '0'], ['sqrt(x^6)', 'x', '0', '0'], ['sqrt(x^2)', 'x', '0', '0'], ['abs(x^2)', 'x', '0', '0'], ['abs(x)^(5/2)', 'x', '0', '0'],
  ['abs(x)^(1/2)', 'x', '0', '0'], ['3*abs(x)', 'x', '0', '0'], ['abs(x - y)', 'x', '1', '1'], ['sqrt(x^2 + y^2)', 'x', '0', '1'], ['sqrt(x^2 + y^2)', 'x', '0', '0'],
  ['x^2*y', 'y', '1', '2'], ['sin(x)*cos(y)', 'x', '1/2', '1/3'], ['sqrt(x - y)', 'x', '1', '1'], ['(x - y)^(3/2)', 'x', '1', '1'], ['x^2/x', 'x', '0', '0'], ['exp(abs(x))', 'x', '0', '0'],
  ['abs(x) + y', 'x', '0', '1/2'], ['abs(x)^(3/2) + sin(x)', 'x', '0', '0'], ['abs(x) + abs(x - 1)', 'x', '0', '0'], ['abs(x) + abs(2*x)', 'x', '0', '0'],
  ['sqrt(y) + x', 'x', '0', '0'], ['x + 0*sqrt(-x^2)', 'x', '0', '0'], ['sqrt(x) + y', 'y', '0', '0'], ['x + sqrt(-(x - 1)^2 - y^2)', 'x', '1', '0'], ['sqrt(y) + x', 'y', '0', '0'], ['y*sqrt(y)', 'y', '0', '0']]) {
  const r = derivativeAt(S.fromText(src, ['x', 'y']), v, { x: px, y: py });
  out.derivExist.push({ src, v, point: { x: px, y: py }, existence: r.existence, kind: r.kind, how: r.how || null, text: r.kind === 'exact' ? S.text(r.node) : null, value: Number.isFinite(r.value) ? r.value : null, err: r.error || null });
}
process.stdout.write(JSON.stringify(out));

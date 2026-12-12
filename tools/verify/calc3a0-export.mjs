// Exports the Calculo 3D engine's answers (Milestone 3A.0) on seeded cases, for the independent check in
// calc3a0_check.py (SymPy and mpmath, which share no code with the engine). Usage:
//   node tools/verify/calc3a0-export.mjs > /tmp/calc3a0.json
// Seed 20261212. Expressions are generated with explicit operators (x*y, not xy), so SymPy reads exactly what the
// engine read; the engine's own outputs are written with sym.text(), which both readers accept.
import * as S from '../../assets/kv/calc/sym.js';
import { valueAt } from '../../assets/kv/calc/evaluate.js';
import { quad, integratePower } from '../../assets/kv/calc/quad.js';
import { curve, at, length } from '../../assets/kv/calc/curves.js';
import { sampleGraph, contours } from '../../assets/kv/calc/sample.js';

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
for (const [src, a, b] of [['sin(x)', '0', 'pi'], ['exp(-x^2)', '-3', '3'], ['1/(1 + x^2)', '0', '1'], ['sqrt(x)', '0', '1'], ['ln(x)', '1', '2'], ['x^5 - 3x^2 + 1', '-1', '2'], ['cos(10x)', '0', '1'], ['exp(x)*sin(x)', '0', '2'], ['1/sqrt(1 - x^2)', '0', '0.999'], ['atan(x)/x', '0.001', '1']]) {
  const F = S.fromText(src, ['x']), f = S.compileFloat(F), A = S.toFloat(S.fromText(a, []).expr, {}), B = S.toFloat(S.fromText(b, []).expr, {});
  out.quads.push({ src: ptxt(F), a, b, r: res(quad((t) => f([t]), A, B)) });
}
for (const [p, a, b] of [['-1/2', 0, 1], ['-1', 0, 1], ['-2', -1, 1], ['-1', 1, 2], ['-1/3', -1, 1], ['2', 0, 3], ['1/2', 0, 4], ['-3/2', 1, 4], ['-1/2', -1, 1], ['-4/5', -1, 2]]) out.powers.push({ p, a: String(a), b: String(b), r: res(integratePower(p, a, b)) });
const CURVES = [['cos(t)', 'sin(t)', 't/4'], ['2cos(t)', '2sin(t)', '3t'], ['t', 't^2', 't^3'], ['t', 't^2', '0'], ['t', '2t', '3t'], ['t^2', 't^3', '0'], ['cos(t)', 'sin(t)', '1 - sin(t)'], ['exp(t)', 'exp(-t)', 't*sqrt(2)'], ['t', 'ln(t)', '0'], ['(2 + cos(3t))*cos(2t)', '(2 + cos(3t))*sin(2t)', 'sin(3t)']];
for (const comps of CURVES) {
  const C = curve(comps);
  for (const t of ['0', '1/2', '1', '2', 'pi/3']) { const v = at(C, t); out.curves.push({ comps: C.comps.map((c) => S.text(c.expr)), t, speed: res(v.speed), kappa: res(v.curvature), tau: res(v.torsion) }); }
}
for (const [comps, a, b] of [[['cos(t)', 'sin(t)', 't/4'], 0, 4 * Math.PI], [['t', 't^2', '2t^3/3'], 0, 1], [['2t', 't^2', 'ln(t)'], 1, Math.E], [['t', 't^2', 't^3'], -1, 1], [['(2 + cos(3t))*cos(2t)', '(2 + cos(3t))*sin(2t)', 'sin(3t)'], 0, 2 * Math.PI]]) {
  const C = curve(comps), L = length(C, a, b);
  out.lengths.push({ comps: C.comps.map((c) => S.text(c.expr)), a, b, r: res(L), lower: L.lowerBound ? L.lowerBound.value : null });
}
for (const [src, c] of [['x^2 + y^2', 1], ['x^2 - y^2', 0.5], ['sin(x)*sin(y)', 0.3], ['y - x^2', -0.7], ['exp(-(x^2 + y^2))*2', 1]]) {
  const F = S.fromText(src, ['x', 'y']), f = S.compileFloat(F), g = sampleGraph(f, { x: [-2, 2], y: [-2, 2] }, 32), [segs] = contours(f, g, [c]);
  out.contours.push({ src: ptxt(F), c, vertices: segs.flat().slice(0, 400) });
}
process.stdout.write(JSON.stringify(out));

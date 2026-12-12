// Sampling, quadrature and curves for Calculo 3D (Milestone 3A.0). Exact values come from calculus done by hand
// (and checked with SymPy in tools/verify/calc3a0_check.py), not from the engine.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../assets/kv/calc/sym.js';
import { sampleGraph, contours, pieces, sampleCurve, sampleField, continuousOn } from '../../assets/kv/calc/sample.js';
import { quad, integratePower } from '../../assets/kv/calc/quad.js';
import { curve, at, length, frame } from '../../assets/kv/calc/curves.js';

const cells = (g) => g.cells.reduce((a, b) => a + b, 0);
const fl = (src) => S.compileFloat(S.fromText(src, ['x', 'y']));

test('surfaces by sampling (no conditions): jumps, asymptotes and holes found; continuous steep functions drawn', () => {
  const floor = sampleGraph((p) => Math.floor(p[0]), { x: [-2.05, 2.05], y: [-1, 1] }, 40);
  assert.equal(floor.broken, 200, 'five jumps × 40 cells');
  const tan = sampleGraph((p) => Math.tan(p[0]), { x: [-3, 3], y: [-1, 1] }, 48);   // no window: the asymptote test itself
  assert.ok(tan.broken >= 96, `two asymptotes break at least two columns (${tan.broken})`);
  const recip = sampleGraph(fl('1/(x^2+y^2)'), { x: [-1, 1], y: [-1, 1] }, 40);   // the origin is a grid point
  assert.ok(recip.excluded >= 4);
  const half = sampleGraph(fl('ln(x - y)'), { x: [-2, 2], y: [-2, 2] }, 40);
  assert.ok(half.excluded > 700 && cells(half) > 700);
  for (const src of ['atan(50x)', 'x^2 - y^2', 'sin(5x) cos(5y)', 'e^(x+y)']) assert.equal(sampleGraph(fl(src), { x: [-1, 1], y: [-1, 1] }, 40).broken, 0, src);
  assert.equal(continuousOn((p) => Math.sign(p[0]), [-1], [1], -1, 1, 2), false);
  assert.equal(continuousOn((p) => 1000 * p[0], [-1], [1], -1000, 1000, 2000), true);
});

test('contours: crossings refined on f, piece counts, saddle cells', () => {
  const f = fl('x^2 + y^2'), g = sampleGraph(f, { x: [-2, 2], y: [-2, 2] }, 40), [c1] = contours(f, g, [1]);
  assert.equal(pieces(c1), 1);
  for (const [a] of c1) assert.ok(Math.abs(f(a) - 1) < 1e-9, 'every vertex on the level curve');
  const h = fl('x^2 - y^2'), gh = sampleGraph(h, { x: [-2, 2], y: [-2, 2] }, 40), [hc] = contours(h, gh, [1]);
  assert.equal(pieces(hc), 2, 'a hyperbola has two branches');
  const fl0 = (p) => Math.floor(p[0]) + p[1] * 0.001, gf = sampleGraph(fl0, { x: [-2.05, 2.05], y: [-1, 1] }, 40);
  for (const [a, b] of contours(fl0, gf, [0.5])[0]) assert.ok(Math.abs(a[0] - b[0]) < 0.2, 'no contour drawn along a jump');
});

test('curves: pieces at undefined points, jumps and the window', () => {
  const tan = sampleCurve((t) => [t, Math.tan(t), 0], [-3, 3], { scale: 5, box: { x: [-3, 3], y: [-5, 5], z: [-1, 1] } });
  assert.equal(tan.length, 3);
  for (const piece of tan) for (const p of piece) assert.ok(Math.abs(p[1]) <= 5 + 1e-9);
  assert.equal(sampleCurve((t) => [t, Math.floor(t), 0], [-2.5, 2.5], { scale: 2 }).length, 6);
  assert.equal(sampleCurve((t) => [t, Math.sqrt(1 - t * t), 0], [-2, 2]).length, 1, 'undefined outside [−1, 1], one piece inside');
  assert.equal(sampleCurve((t) => [Math.cos(t), Math.sin(t), t / 4], [0, 4 * Math.PI]).length, 1);
});

test('fields: no arrow where undefined; the scale is reported', () => {
  const inv = (p) => { const r2 = p[0] ** 2 + p[1] ** 2 + p[2] ** 2; return r2 ? p.map((c) => c / r2 ** 1.5) : [NaN, NaN, NaN]; };
  const s = sampleField(inv, { x: [-2, 2], y: [-2, 2], z: [-2, 2] }, 5);
  assert.equal(s.undefinedPoints, 1); assert.equal(s.arrows.length, 124);
  assert.ok(Math.abs(Math.max(...s.arrows.map((a) => Math.hypot(...a.vector))) - 0.9) < 1e-9, 'longest arrow 0.9 grid steps');
});

test('quadrature: estimates, and no number when it cannot be trusted', () => {
  const cases = [[Math.sin, 0, Math.PI, 2], [(x) => Math.exp(-x * x), -3, 3, 1.7724146965190428], [(x) => 1 / (1 + x * x), 0, 1, Math.PI / 4], [(x) => Math.sqrt(x), 0, 1, 2 / 3]];
  for (const [f, a, b, want] of cases) {
    const r = quad(f, a, b);
    assert.equal(r.kind, 'approx'); assert.equal(r.error.kind, 'estimate');
    assert.ok(Math.abs(r.value - want) <= Math.max(r.error.value, 1e-14), `actual error within the estimate for ∫${a}..${b}`);
  }
  assert.equal(quad((x) => 1 / x, -1, 1).kind, 'unresolved');        // the midpoint 0 is a sample point: undefined there
  assert.equal(quad((x) => 1 / x, 0, 1).kind, 'unresolved');         // diverges: quadrature cannot prove that, so no number
  assert.equal(quad((x) => Math.sin(1 / x), 1e-6, 1, { maxEval: 2000 }).kind, 'unresolved');
});

test('exact power integrals: convergent and divergent improper integrals told apart', () => {
  assert.equal(integratePower('-1/2', 0, 1).text, '2');
  assert.equal(integratePower(-1, 0, 1).kind, 'divergent');
  assert.equal(integratePower(-2, -1, 1).kind, 'divergent');
  assert.equal(integratePower(-1, 1, 2).text, 'ln(2)');
  assert.equal(integratePower('-1/3', -1, 1).text, '0');
  assert.equal(integratePower(2, 0, 3).text, '9');
  assert.equal(integratePower('-1/2', -1, 1).kind, 'undefined');
});

test('curves: exact invariants, frames, length with estimate and guaranteed lower bound', () => {
  const H = curve(['cos(t)', 'sin(t)', 't/4']);
  for (const t of ['0', '1', 'pi/3', '7/2']) { const v = at(H, t); assert.equal(v.speed.text, '√17/4'); assert.equal(v.curvature.text, '16/17'); assert.equal(v.torsion.text, '4/17'); }
  const L = length(H, 0, 4 * Math.PI);
  assert.ok(Math.abs(L.value - Math.sqrt(17) * Math.PI) < 1e-10);
  assert.ok(L.lowerBound.value <= Math.sqrt(17) * Math.PI && L.lowerBound.value > 12.9);
  assert.ok(Math.abs(length(curve(['t', 't^2', '2t^3/3']), 0, 1).value - 5 / 3) < 1e-12);
  assert.ok(Math.abs(length(curve(['2t', 't^2', 'ln(t)']), 1, Math.E).value - Math.E ** 2) < 1e-10);
  assert.equal(at(curve(['t', 't^2', '0']), '1').curvature.text, '2√5/25');
  const line = curve(['t', '2t', '3t']);
  assert.equal(at(line, '1').curvature.text, '0');
  assert.equal(at(line, '1').torsion.kind, 'undefined');      // no osculating plane on a straight line
  assert.equal(frame(line, 1).N, null);
  const cusp = curve(['t^2', 't^3', '0']);
  assert.equal(at(cusp, '0').curvature.kind, 'undefined');    // r′(0) = 0: no curvature formula there
  const fr = frame(H, 1.3), d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  for (const [a, b, w] of [[fr.T, fr.T, 1], [fr.N, fr.N, 1], [fr.B, fr.B, 1], [fr.T, fr.N, 0], [fr.T, fr.B, 0], [fr.N, fr.B, 0]]) assert.ok(Math.abs(d(a, b) - w) < 1e-12);
});

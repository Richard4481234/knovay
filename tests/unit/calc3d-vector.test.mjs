// Milestone 3D, work package 3D.1: vector fields (calc/vector.js), their flow lines (calc/fieldline.js) and line
// integrals (calc/lineint.js). The independent SymPy/mpmath check of many more cases is tools/verify/calc3d_check.py,
// with planted errors in calc3d_planted.py.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../assets/kv/calc/sym.js';
import { field, jacobianAt, parts, vanishes, at } from '../../assets/kv/calc/vector.js';
import { flowLine, flowThrough } from '../../assets/kv/calc/fieldline.js';
import { curve } from '../../assets/kv/calc/curves.js';
import { work, scalar, contributions } from '../../assets/kv/calc/lineint.js';

const p = (E) => S.pretty(E.expr);
const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('divergence and curl of the plane field (ax − by, bx + ay) are 2a and 2b', () => {
  for (const [a, b] of [[0, 0], [1, 0], [0, 1], [2, 3], [-1, 5]]) {
    const F = field([`${a}*x - ${b}*y`, `${b}*x + ${a}*y`]);
    assert.equal(p(F.div), String(2 * a).replace('-', '−'));
    assert.equal(p(F.curl), String(2 * b).replace('-', '−'));
  }
});

test('divergence is the trace of the Jacobian, and curl its antisymmetric part doubled', () => {
  const F = field(['x*y', 'y*z + x', 'z^2 - y'], ['x', 'y', 'z']);
  const trace = S.add(...[0, 1, 2].map((i) => F.jac[i][i].expr));
  assert.equal(S.pretty(trace), p(F.div));
  const { antisymmetric: A, symmetric: Sy } = parts(F);
  // curl = (2A[2][1], 2A[0][2], 2A[1][0]), and the symmetric part is its own transpose
  const twice = (e) => S.pretty(S.mul(S.int(2), e));
  assert.equal(twice(A[2][1]), p(F.curl[0]));
  assert.equal(twice(A[0][2]), p(F.curl[1]));
  assert.equal(twice(A[1][0]), p(F.curl[2]));
  for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) assert.equal(S.pretty(Sy[i][j]), S.pretty(Sy[j][i]));
});

test('the standard fields have the divergence and curl they should', () => {
  const cases = [
    [['1', '2'], '0', '0'],                       // constant
    [['x', 'y'], '2', '0'],                       // radial source
    [['-x', '-y'], '−2', '0'],                    // radial sink
    [['-y', 'x'], '0', '2'],                      // pure rotation
    [['y', '0'], '0', '−1'],                      // shear: straight flow lines, nonzero curl
    [['x', '-y'], '0', '0'],                      // saddle
  ];
  for (const [srcs, div, curl] of cases) {
    const F = field(srcs);
    assert.equal(p(F.div), div, `div of (${srcs.join(', ')})`);
    assert.equal(p(F.curl), curl, `curl of (${srcs.join(', ')})`);
  }
});

test('the vortex (−y, x)/(x² + y²) has zero curl where it is defined, and is undefined at the origin', () => {
  const F = field(['-y/(x^2+y^2)', 'x/(x^2+y^2)']);
  const c = vanishes(F.curl, F.variables), d = vanishes(F.div, F.variables);
  assert.equal(c.kind, 'zero'); assert.equal(c.proved, true);
  assert.equal(d.kind, 'zero'); assert.equal(d.proved, true);
  assert.equal(vanishes(field(['-y', 'x']).curl, ['x', 'y']).kind, 'nonzero');
  assert.equal(F.definedOn([[-1, 1], [-1, 1]]), 'meets');      // the origin is inside this box
  assert.equal(F.definedOn([[1, 2], [1, 2]]), 'inside');
  assert.equal(F.F([0, 0]), null);
});

test('values at an exact point stay exact', () => {
  const F = field(['x^2*y', 'x + y^2']);
  assert.equal(at(F, F.div, { x: '1/2', y: '1/3' }).kind, 'exact');
  assert.equal(jacobianAt(F, { x: '1/2', y: '1/3' })[0][0].text, '1/3');   // ∂(x²y)/∂x = 2xy = 2·½·⅓
});

test('a flow line of pure rotation stays on its circle; a sink and a saddle stop where they should', () => {
  const box = { x: [-2, 2], y: [-2, 2] };
  const rot = flowLine(field(['-y', 'x']), [1, 0], { box, maxLength: 20 });
  assert.equal(rot.stop, 'closed');          // it comes back to where it started
  assert.ok(Math.abs(rot.length - 2 * Math.PI) < 0.1, 'a closed orbit of about the right length');
  const radii = rot.points.map((q) => Math.hypot(...q));
  assert.ok(Math.max(...radii) - Math.min(...radii) < 1e-5, 'the circle drifts');
  assert.equal(flowLine(field(['0', '0']), [1, 1], { box }).stop, 'rest');
  assert.equal(flowLine(field(['x', '-y']), [0, 0], { box }).stop, 'rest');   // the saddle point itself
  assert.equal(flowLine(field(['x', 'y']), [0.3, 0.2], { box }).stop, 'box');
  const both = flowThrough(field(['-y', 'x']), [1, 0], { box, maxLength: 3 });
  assert.equal(both.stops.join(','), 'length,length');   // too short to close
  assert.ok(both.points.length > rot.points.length / 10);
});

test('a flow line does not cross a place where the field is undefined', () => {
  const F = field(['-y/(x^2+y^2)', 'x/(x^2+y^2)']);
  const box = { x: [-2, 2], y: [-2, 2] };
  const line = flowLine(F, [0.5, 0], { box, maxLength: 8 });
  for (const q of line.points) assert.ok(Math.hypot(...q) > 1e-6, 'a point sits on the singularity');
  const radii = line.points.map((q) => Math.hypot(...q));
  assert.ok(Math.max(...radii) - Math.min(...radii) < 1e-5);
  // starting at the singularity itself: nothing is drawn
  assert.equal(flowLine(F, [0, 0], { box }).stop, 'undefinedField');
});

test('a flow line can be stopped, and never runs past its limits', () => {
  const F = field(['1', '0']);
  const box = { x: [-100, 100], y: [-2, 2] };
  assert.equal(flowLine(F, [0, 0], { box, cancelled: () => true }).stop, 'cancelled');
  const short = flowLine(F, [0, 0], { box, maxLength: 1.5 });
  assert.equal(short.stop, 'length');
  assert.ok(short.length <= 1.5 + 1e-9);
  const few = flowLine(F, [0, 0], { box, maxSteps: 5, maxStep: 0.05, step: 0.05 });
  assert.equal(few.stop, 'steps');
  assert.ok(few.steps <= 5);
});

test('work round the unit circle and along a segment, exactly; reversing changes the sign', () => {
  const circle = curve(['cos(t)', 'sin(t)', '0']), rot = field(['-y', 'x', '0'], ['x', 'y', 'z']);
  const round = work(circle, rot, 0, 2 * Math.PI, { loText: '0', hiText: '2*pi' });
  assert.equal(round.kind, 'exact');
  assert.equal(round.text, '2π');
  const seg = curve(['t', '2*t', '0']), rad = field(['x', 'y', '0'], ['x', 'y', 'z']);
  assert.equal(work(seg, rad, 0, 1, { loText: '0', hiText: '1' }).text, '5/2');
  assert.equal(work(seg, rad, 1, 0, { loText: '1', hiText: '0' }).text, '−5/2');
});

test('an arc-length integral does not change when the curve is travelled the other way', () => {
  const seg = curve(['t', '2*t', '0']), f = S.fromText('x+y', ['x', 'y', 'z']);
  const a = scalar(seg, f, 0, 1, { loText: '0', hiText: '1' }), b = scalar(seg, f, 1, 0, { loText: '1', hiText: '0' });
  close(a.value, b.value, 1e-12);
  close(a.value, (3 * Math.sqrt(5)) / 2, 1e-9);
  assert.equal(a.orientation, 'none');
  const circle = curve(['cos(t)', 'sin(t)', '0']);
  const L = scalar(circle, S.fromText('1', ['x', 'y', 'z']), 0, 2 * Math.PI, { loText: '0', hiText: '2*pi' });
  assert.equal(L.text, '2π');     // the length of the unit circle
});

test('the running total of the contributions matches the integral', () => {
  const seg = curve(['t', '2*t', '0']), rad = field(['x', 'y', '0'], ['x', 'y', 'z']);
  const w = work(seg, rad, 0, 1, { loText: '0', hiText: '1' });
  const c = contributions(w.integrand, 0, 1, 400);
  close(c.trapezium, w.value, 1e-6);
  close(c.samples[c.samples.length - 1].running, w.value, 1e-6);
  assert.equal(c.samples.length, 401);
});

test('a field with conditions can be integrated along a curve: its conditions move to the parameter too', () => {
  // the vortex along two arcs that together go once round the origin: ∓π each, 2π in all. Before the conditions were
  // substituted, the integrand still mentioned x and could not be compiled in t at all.
  const F = field(['-y/(x^2+y^2)', 'x/(x^2+y^2)', '0'], ['x', 'y', 'z']);
  const arc = (side) => curve([`1 - 2*t`, `${side * 1.1}*sin(pi*t)`, '0'], 't');
  const a = work(arc(1), F, 0, 1, { loText: '0', hiText: '1' });
  const b = work(arc(-1), F, 0, 1, { loText: '0', hiText: '1' });
  assert.ok(Number.isFinite(a.value) && Number.isFinite(b.value), 'both arcs must be computable');
  close(a.value, Math.PI, 1e-6);          // the arc above the x axis, travelled from (1, 0) to (−1, 0)
  close(b.value, -Math.PI, 1e-6);         // and the one below it
  close(a.value - b.value, 2 * Math.PI, 1e-6);   // together, once round the origin anticlockwise
  const round = work(curve(['cos(t)', 'sin(t)', '0'], 't'), F, 0, 2 * Math.PI, { loText: '0', hiText: '2*pi' });
  close(round.value, 2 * Math.PI, 1e-9);
});

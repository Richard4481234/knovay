// Milestone 3D, work package 3D.2: conservative fields and potentials (calc/potential.js) and Green's theorem in both
// forms (calc/green.js). The independent SymPy/mpmath check covers many more cases.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../assets/kv/calc/sym.js';
import { field } from '../../assets/kv/calc/vector.js';
import { curlFree, potential, verify, antiderivative, holes } from '../../assets/kv/calc/potential.js';
import { regionOf, circulation, curlArea, fluxOut, divArea, compare, troubleInside } from '../../assets/kv/calc/green.js';

const close = (a, b, tol = 1e-9) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('a gradient field is found to be curl-free, and its potential is built and verified exactly', () => {
  for (const [srcs, phi] of [[['2*x', '2*y'], 'x² + y²'], [['y', 'x'], 'xy'], [['2*x*y', 'x^2+3*y^2'], 'x²y + y³'], [['y*cos(x)', 'sin(x)'], 'y sin(x)']]) {
    const f = field(srcs);
    assert.equal(curlFree(f).kind, 'zero', srcs.join(','));
    const p = potential(f);
    assert.equal(p.text, phi, srcs.join(','));
    assert.equal(p.verified, true, `${srcs.join(',')} should be verified exactly`);
  }
  const g = field(['y*z', 'x*z', 'x*y'], ['x', 'y', 'z']);
  assert.equal(potential(g).text, 'xyz');
});

test('a field with curl has no potential, and the construction says so rather than inventing one', () => {
  const f = field(['-y', 'x']);
  assert.equal(curlFree(f).kind, 'nonzero');
  const p = potential(f);
  assert.equal(p.phi, undefined);
  assert.match(p.reason, /still involves/);
});

test('the vortex: curl 0 wherever it is defined, proved, and a hole in its domain', () => {
  const f = field(['-y/(x^2+y^2)', 'x/(x^2+y^2)']);
  const c = curlFree(f);
  assert.equal(c.kind, 'zero');
  assert.equal(c.proved, true);
  const h = holes(f);
  assert.equal(h.any, true);
  assert.equal(h.simplyConnected, 'unknown');
  assert.equal(holes(field(['-y', 'x'])).any, false);
});

test('a potential typed by a learner is verified, or found to be wrong', () => {
  const f = field(['x/(x^2+y^2)', 'y/(x^2+y^2)']);
  assert.equal(verify(f, S.fromText('ln(x^2+y^2)/2', ['x', 'y'])).kind, 'verified');
  assert.equal(verify(f, S.fromText('x^2+y^2', ['x', 'y'])).kind, 'wrong');
  assert.equal(verify(field(['2*x', '2*y']), S.fromText('x^2+y^2+7', ['x', 'y'])).kind, 'verified');   // a constant may be added
});

test('the antiderivative knows what it can and cannot integrate', () => {
  assert.equal(S.pretty(antiderivative(S.fromText('x^2', ['x', 'y']).expr, 'x')), 'x³/3');
  assert.equal(S.pretty(antiderivative(S.fromText('y', ['x', 'y']).expr, 'x')), 'xy');
  assert.equal(S.pretty(antiderivative(S.fromText('1/x', ['x', 'y']).expr, 'x')), 'ln(|x|)');
  assert.equal(antiderivative(S.fromText('x/(x^2+y^2)', ['x', 'y']).expr, 'x'), null);
});

test("Green's theorem: both sides come out exactly equal on a disc, a rectangle and a triangle", () => {
  const cases = [
    [['-y', 'x'], { kind: 'disc', R: 1 }, '2π'],
    [['-y', 'x'], { kind: 'rect', x: [0, 2], y: [0, 1] }, null],
    [['x*y', 'x^2'], { kind: 'triangle', points: [[0, 0], [1, 0], [0, 1]] }, '1/6'],
  ];
  for (const [srcs, spec, text] of cases) {
    const f = field(srcs), R = regionOf(spec);
    const left = circulation(f, R).total, right = curlArea(f, R).result;
    assert.equal(left.kind, 'exact', `${spec.kind}: the boundary integral`);
    assert.equal(right.kind, 'exact', `${spec.kind}: the area integral`);
    if (text) assert.equal(right.text, text);
    close(left.value, right.value, 1e-12);
    assert.equal(compare(left, right).kind, 'agree');
  }
});

test("Green's theorem in flux form, and the area the divergence gives back", () => {
  const f = field(['x', 'y']), R = regionOf({ kind: 'disc', R: 2 });
  const left = fluxOut(f, R).total, right = divArea(f, R).result;
  assert.equal(left.text, '8π');                   // div F = 2, so the flux is twice the area
  close(right.value, 2 * R.area, 1e-12);
  assert.equal(compare(left, right).kind, 'agree');
});

test('reversing the boundary changes the sign of both boundary integrals', () => {
  const f = field(['-y', 'x']), R = regionOf({ kind: 'disc', R: 1 });
  close(circulation(f, R, { reversed: true }).total.value, -circulation(f, R).total.value, 1e-12);
  close(fluxOut(f, R, { reversed: true }).total.value, -fluxOut(f, R).total.value, 1e-12);
});

test("the vortex inside a disc breaks the theorem's hypotheses, and over a ring it does not", () => {
  const f = field(['-y/(x^2+y^2)', 'x/(x^2+y^2)']);
  const disc = regionOf({ kind: 'disc', R: 1 });
  assert.equal(troubleInside(f, disc).kind, 'trouble');
  close(circulation(f, disc).total.value, 2 * Math.PI, 1e-9);   // and the curl is 0 wherever it is defined
  const ring = regionOf({ kind: 'annulus', R: 1, r: 0.4 });
  assert.equal(troubleInside(f, ring).kind, 'none');
  const left = circulation(f, ring).total;
  close(left.value, 0, 1e-9);                                    // the hole's boundary is traced the other way
  assert.equal(compare(left, curlArea(f, ring).result).kind, 'agree');
});

test('a triangle given clockwise is still integrated over the same region', () => {
  const f = field(['-y', 'x']);
  const a = regionOf({ kind: 'triangle', points: [[0, 0], [2, 0], [1, 2]] });
  const b = regionOf({ kind: 'triangle', points: [[0, 0], [1, 2], [2, 0]] });
  close(a.area, b.area, 1e-12);
  close(circulation(f, a).total.value, circulation(f, b).total.value, 1e-12);
  close(circulation(f, a).total.value, 2 * a.area, 1e-9);        // curl 2 over the area
});

// Milestone 3B, the three mathematical corrections from the review of 3A (issues A, B, C). Each test names the case
// the review gave; the independent SymPy/mpmath check of the same cases is tools/verify/calc3b_check.py.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../assets/kv/calc/sym.js';
import { criticalPoints } from '../../assets/kv/calc/critical.js';
import { normaliseTheta, fromCylindrical } from '../../assets/kv/calc/coords.js';
import { curve, invariants, at, frame, accelerationAt, derivativesAt } from '../../assets/kv/calc/curves.js';

const F = (src) => S.fromText(src, ['x', 'y']);
const BOX = { x: [-1, 1], y: [-1, 1] };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

// ---------------------------------------------------------------- A. critical points
test('A: the minimum of 0.00000001(x² + y²) over [−1, 1]² is found, and is a minimum', () => {
  const r = criticalPoints(F('0.00000001*(x^2+y^2)'), BOX);
  assert.equal(r.length, 1); assert.equal(r[0].kind, 'minimum'); assert.equal(r[0].test, 'decided');
  assert.ok(Math.hypot(...r[0].p) < 1e-9, `at the origin, not ${r[0].p}`);
});

test('A: x⁴ + y⁴ has a critical point at the origin, where the second-derivative test is inconclusive', () => {
  const r = criticalPoints(F('x^4+y^4'), BOX);
  assert.equal(r.length, 1, 'one critical point, not none and not a cloud of near-duplicates');
  assert.equal(r[0].test, 'inconclusive'); assert.equal(r[0].kind, 'inconclusive');
  assert.ok(Math.hypot(...r[0].p) < 1e-6);
  for (const src of ['x^4-y^4', '-(x^4+y^4)', 'x^3-y^3']) {
    const q = criticalPoints(F(src), BOX);
    assert.equal(q.length, 1, src); assert.equal(q[0].test, 'inconclusive', `${src}: inconclusive, not a saddle or an extremum`);
  }
});

test('A: scaling f by any positive constant changes nothing (no absolute threshold on H or ∇f)', () => {
  for (const src of ['x^2+y^2', 'x^2-y^2', 'x^3-3*x+y^2', 'x^4+y^4', '(x-y)^2', 'x*y*exp(-(x^2+y^2))']) {
    const base = criticalPoints(F(src), { x: [-2, 2], y: [-2, 2] }), sig = (r) => r.map((q) => `${q.kind}@${q.p.map((v) => v.toFixed(5)).join(',')}`).join(' ');
    for (const c of ['1e-12', '1e-8', '1e8', '1e12']) {
      const r = criticalPoints(F(`${c}*(${src})`), { x: [-2, 2], y: [-2, 2] });
      assert.equal(sig(r).replace(/-0\.00000/g, '0.00000'), sig(base).replace(/-0\.00000/g, '0.00000'), `${c}·(${src})`);
    }
  }
});

test('A: rescaling x and y together with the window changes nothing', () => {
  for (const s of [1e-4, 1, 1e4]) {
    const r = criticalPoints(F(`(x/${s})^2 - 3*(x/${s}) + (y/${s})^2*(x/${s})`), { x: [-3 * s, 3 * s], y: [-3 * s, 3 * s] });
    const u = criticalPoints(F('x^2 - 3*x + y^2*x'), { x: [-3, 3], y: [-3, 3] });
    assert.deepEqual(r.map((q) => q.kind), u.map((q) => q.kind), `scale ${s}`);
    r.forEach((q, i) => assert.ok(near(q.p[0] / s, u[i].p[0], 1e-7) && near(q.p[1] / s, u[i].p[1], 1e-7)));
  }
});

test('A: degenerate cases are told apart: a curve of critical points, none at all, a constant function', () => {
  const line = criticalPoints(F('(x-y)^2'), BOX);
  assert.equal(line.length, 1); assert.equal(line[0].kind, 'curve'); assert.ok(line[0].count > 5);
  for (const p of line[0].curvePoints) assert.ok(Math.abs(p[0] - p[1]) < 1e-9, 'every point on the line y = x');
  const none = criticalPoints(F('x^3+y'), BOX);
  assert.equal(none.length, 0); assert.equal(none.search.converged, 0); assert.equal(none.search.notConverged + none.search.flat + none.search.left, none.search.starts);
  const flat = criticalPoints(F('5'), BOX); assert.equal(flat.length, 0); assert.equal(flat.search.constant, true);
  // still found, still decided
  const two = criticalPoints(F('x^3-3*x+y^2'), { x: [-2, 2], y: [-2, 2] });
  assert.deepEqual(two.map((q) => q.kind), ['saddle', 'minimum']);
  assert.ok(near(two[0].p[0], -1, 1e-12) && near(two[1].p[0], 1, 1e-12));
});

// ---------------------------------------------------------------- B. angle normalisation
const T = (src) => normaliseTheta(S.fromText(src, []).expr);
const TWO_PI = 2 * Math.PI;

test('B: −10⁻¹² and 2π − 10⁻¹² both normalise to 2π − 10⁻¹², never a negative angle', () => {
  for (const src of ['-0.000000000001', '2*pi-0.000000000001']) {
    const r = T(src);
    assert.equal(S.pretty(r.node), '2π − 1/1000000000000', src); assert.equal(r.exact, true);
    assert.ok(r.value > 0 && r.value < TWO_PI, `${src}: ${r.value}`); assert.ok(near(r.value, TWO_PI - 1e-12, 1e-15));
  }
  assert.equal(T('-0.000000000001').turns, -1); assert.equal(T('2*pi-0.000000000001').turns, 0);
});

test('B: exact multiples of 2π give exactly 0; values just beside them stay on their side', () => {
  for (const [src, turns] of [['0', 0], ['2*pi', 1], ['-2*pi', -1], ['4*pi', 2], ['6*pi', 3], ['-4*pi', -2], ['200*pi', 100]]) {
    const r = T(src); assert.equal(S.pretty(r.node), '0', src); assert.equal(r.value, 0); assert.equal(r.turns, turns, src);
  }
  const above = T('2*pi+0.000000000001'); assert.equal(S.pretty(above.node), '1/1000000000000'); assert.equal(above.turns, 1);
  const below = T('4*pi-1/10^15'); assert.equal(below.turns, 1); assert.ok(below.value < TWO_PI && below.value > TWO_PI - 1e-14);
  // a decimal just below 2π is below 2π: it is its own normal form (the float division alone would say one turn)
  // (exactly it is below 2π; its nearest double is the same double as 2π's, so the value can only show ≤)
  const dec = T('6.283185307179586'); assert.equal(dec.turns, 0); assert.equal(dec.exact, true); assert.ok(dec.value > 0 && dec.value <= TWO_PI);
  const neg = T('-6.283185307179586'); assert.equal(neg.turns, -1); assert.ok(neg.value > 0 && neg.value < 1e-15, `${neg.value}`);
});

test('B: negative angles and large inputs', () => {
  assert.equal(S.pretty(T('-pi/3').node), '5π/3');
  assert.equal(S.pretty(T('-7*pi/2').node), 'π/2');
  const big = T('1e20');   // 10²⁰ mod 2π = 5.58183314946424109473… (mpmath, 60 digits)
  assert.equal(big.turns, 15915494309189533576n); assert.ok(near(big.value, 5.5818331494642410947, 1e-15), `${big.value}`);
  const nbig = T('-1e20'); assert.ok(near(nbig.value, TWO_PI - 5.5818331494642410947, 1e-15), `${nbig.value}`);
  const p = fromCylindrical(['1', '1e20', '0'].map((s) => S.fromText(s, []).expr));
  assert.ok(near(p.cartesian[0].value, Math.cos(5.5818331494642410947), 1e-15) && near(p.cartesian[1].value, Math.sin(5.5818331494642410947), 1e-15));
  assert.match(p.notes.join(' '), /15915494309189533576 full turns/);
  // every result lies in [0, 2π)
  for (let k = -40; k <= 40; k++) for (const e of ['', '+1/10^13', '-1/10^13', '+1/3']) {
    const r = T(`${k}*pi${e}`); assert.ok(r.value >= 0 && r.value < TWO_PI, `${k}π${e}: ${r.value}`);
  }
  // a θ that is not a rational combination of 1 and π: decided in floating point, then checked by exact signs
  const irr = T('100*sqrt(2)'); assert.equal(irr.turns, 22); assert.ok(near(irr.value, 100 * Math.SQRT2 - 44 * Math.PI, 1e-12));
});

// ---------------------------------------------------------------- C. derivative orders of curve quantities
test('C: (t, |t|³, 0) at t = 0: speed 1, curvature 0, no third derivative', () => {
  const C = curve(['t', 'abs(t)^3', '0']), I = at(C, '0');
  assert.equal(I.speed.kind, 'exact'); assert.equal(I.speed.value, 1);
  assert.equal(I.curvature.kind, 'exact'); assert.equal(I.curvature.value, 0);
  assert.equal(I.torsion.kind, 'undefined'); assert.match(I.torsion.reason, /κ = 0/);
  const D = derivativesAt(C, '0');
  assert.deepEqual(D.vectors[0].value, [1, 0, 0]); assert.deepEqual(D.vectors[1].value, [0, 0, 0]);
  assert.equal(D.vectors[2].missing, 'does-not-exist'); assert.equal(D.orders[2][1].existence, 'nonexistent');
  const A = accelerationAt(C, '0'); assert.equal(A.aT.value, 0); assert.equal(A.aN.value, 0);
  // the speed's formula carries only r′'s conditions (before 3B it carried r‴'s, t ≠ 0)
  assert.equal(invariants(C).speed.conditions.length, 0);
  assert.ok(invariants(C).torsion.conditions.some((c) => c.rel === '!=0'));
  // away from 0 nothing changed: the formulas apply
  const one = at(C, '1'); assert.equal(one.derivatives, undefined); assert.equal(S.pretty(one.curvature.node), '3√10/50');
});

test('C: (t, 10⁻¹³t², 0) at t = 0: curvature 2·10⁻¹³, small but not zero, with a normal and a normal acceleration', () => {
  const C = curve(['t', '1e-13*t^2', '0']), I = at(C, '0');
  assert.equal(I.curvature.kind, 'exact'); assert.equal(S.pretty(I.curvature.node), '1/5000000000000');
  const fr = frame(C, 0);
  assert.equal(fr.status, 'defined'); assert.deepEqual(fr.N, [0, 1, 0]); assert.equal(fr.aN, 2e-13);
  // zero, and unreliable, are different answers
  assert.equal(frame(curve(['t', '2*t', '3*t']), 1).status, 'zero');
  const nearlyParallel = frame(curve(['t', '0', '0']), 0, { v: [1, 0, 0], a: [1, 1e-17, 0] });
  assert.equal(nearlyParallel.status, 'unreliable'); assert.equal(nearlyParallel.N, null);
  assert.equal(frame(curve(['t^2', 't^3', '0']), 0), null, 'r′ = 0: no frame at all');
});

test('C: where r itself is undefined, so are its derivatives and every curve quantity (t, ln t, 0) at 0', () => {
  const C = curve(['t', 'ln(t)', '0']), I = at(C, '0');
  for (const k of ['speed', 'curvature', 'torsion']) { assert.equal(I[k].kind, 'undefined', k); assert.match(I[k].reason, /r\(t\) is not defined/); }
  const D = derivativesAt(C, '0'); assert.deepEqual(D.vectors.map((v) => v.missing), ['does-not-exist', 'does-not-exist', 'does-not-exist']);
  const A = accelerationAt(C, '0'); assert.equal(A.aT.kind, 'undefined'); assert.equal(A.aN.kind, 'undefined');
  assert.equal(at(C, '1').speed.kind, 'exact');
});

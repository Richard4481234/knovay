// Milestone 3C, multiple integrals: the exact engine (calc/poly.js), adaptive cubature with interval bounds
// (calc/cubature.js), regions and their integrals (calc/regions.js) and the explorers' shared computations
// (calc3d/intcalc.js). The independent SymPy/mpmath check of many more cases is tools/verify/calc3c_check.py, with
// planted errors in calc3c_planted.py.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../assets/kv/calc/sym.js';
import * as P from '../../assets/kv/calc/poly.js';
import { cubature } from '../../assets/kv/calc/cubature.js';
import { parseRegion, integrate, checkRegion, sameRegion, SYSTEMS, pythagoras, labelOf } from '../../assets/kv/calc/regions.js';
import { provedSign, polyOf } from '../../assets/kv/calc/bernstein.js';
import { compileEnclosure } from '../../assets/kv/calc/enclose.js';
import { runIntegralJob } from '../../assets/kv/calc3d/integral-jobs.js';
import * as IC from '../../assets/kv/calc3d/intcalc.js';
import { readNumber } from '../../assets/kv/calc3d/explorer.js';
import { order2State } from '../../assets/kv/learn/sims/order2.js';
import { unwrapState } from '../../assets/kv/learn/sims/unwrap.js';

const near = (a, b, tol) => Math.abs(a - b) <= tol;
const spec2 = (order, bounds) => ({ system: 'cartesian2', order, bounds });
const polar = (b) => ({ system: 'polar', order: ['r', 'theta'], bounds: b });
const sph = (b) => ({ system: 'spherical', order: ['rho', 'phi', 'theta'], bounds: b });
function run(spec, f, opts = {}) {
  const it = runIntegralJob({ items: [{ key: 'a', spec, f, opts }] });
  for (;;) { const s = it.next(); if (s.done) return s.value.items[0].result; }
}
const exact = (r, text) => { assert.equal(r.kind, 'exact', `exact, not ${r.kind}: ${r.reason || ''}`); assert.equal(r.text, text); };
const covers = (r, truth) => {
  assert.equal(r.kind, 'approx');
  assert.ok(Math.abs(r.value - truth) <= r.error.value * (1 + 1e-9) + 1e-15 * Math.abs(truth), `error ${Math.abs(r.value - truth)} above the estimate ${r.error.value}`);
  if (r.bound) assert.ok(r.bound[0] <= truth && truth <= r.bound[1], `interval bound [${r.bound}] misses ${truth}`);
};

// ---------------------------------------------------------------- poly.js
test('poly: exact trig integrals at multiples of π/12', () => {
  assert.equal(P.kpText(P.trigDefinite(2, 0, 0, 24)), 'π');                 // ∫₀^{2π} cos² = π
  assert.equal(P.kpText(P.trigDefinite(0, 1, 0, 12)), '2');                 // ∫₀^π sin = 2
  assert.equal(P.trigDefinite(1, 1, 0, 24).toNumber(), 0);                 // ∫₀^{2π} cos sin = 0
  assert.ok(near(P.trigDefinite(0, 3, 2, 5).toNumber(), (() => { const F = (t) => Math.cos(t) ** 3 / 3 - Math.cos(t); return F(5 * Math.PI / 12) - F(2 * Math.PI / 12); })(), 1e-15));
  assert.ok(near(P.cosK(1).toNumber(), Math.cos(Math.PI / 12), 1e-15), 'cos(π/12) = (√6 + √2)/4 exactly');
});

test('poly: boxes, triangles, polygons, tetrahedra and polytopes, exactly', () => {
  const X = ['x', 'y'], poly = (t, vars = X) => P.fromSym(S.fromText(t, vars).expr, Object.fromEntries(vars.map((v) => [v, P.Poly.variable(vars, v)])), vars).poly;
  assert.equal(P.kpText(P.box(poly('x^2 + y^2'), [['0', '2'], ['0', '2']])), '32/3');
  assert.equal(P.kpText(P.simplex(poly('x*y'), [['0', '0'], ['1', '0'], ['0', '1']])), '1/24');
  assert.equal(P.kpText(P.simplex(poly('x*y'), [['0', '0'], ['0', '1'], ['1', '0']])), '1/24', 'unsigned: the vertex order does not matter');
  const sq = [['0', '0'], ['1', '0'], ['1', '1'], ['0', '1']];
  assert.equal(P.kpText(P.polygon(poly('x'), sq)), '1/2');
  assert.equal(P.kpText(P.polygon(poly('x'), sq.slice().reverse())), '1/2', 'either direction');
  assert.equal(P.kpText(P.simplex(poly('1', ['x', 'y', 'z']), [['0', '0', '0'], ['1', '0', '0'], ['0', '1', '0'], ['0', '0', '1']])), '1/6');
});

test('poly: exact ratios for centres of mass, with π in the denominator', () => {
  // ȳ of the half disc: (2/3) / (π/2) = 4/(3π)
  const my = P.box(P.Poly.constant(['x'], P.KP.of(2)), [['0', '1/3']]);    // 2/3
  const area = P.trigDefinite(0, 0, 0, 6);                                    // ∫₀^{π/2} dθ = π/2
  const r = P.ratio(my, area);
  assert.equal(r.text, '4/(3π)'); assert.ok(near(r.value, 4 / (3 * Math.PI), 1e-15));
});

// ---------------------------------------------------------------- cubature.js
test('cubature: a narrow peak between the first samples is found, and the estimate and the interval bound cover it', () => {
  // the integral of exp(−10000((x − 0.3137)² + (y − 0.2211)²)) over the unit square is π/10000 to 16 digits (the peak's
  // tails beyond the square are below 1e-400). Through regions.js, as the pages run it, with interval enclosures: the
  // feature test splits pieces whose enclosure goes far beyond their samples.
  const r = run(spec2(['y', 'x'], { y: ['0', '1'], x: ['0', '1'] }), 'exp(-10000*((x - 3137/10000)^2 + (y - 2211/10000)^2))', { tol: 1e-9 });
  covers(r, Math.PI / 10000);
  assert.ok(r.bound, 'an interval bound'); assert.equal(r.conditional, false, 'nothing here was only sampled');
});

test('cubature: scale invariance at 10^±14', () => {
  const g = ([x, y]) => Math.exp(x + y), base = cubature(g, 2, { tol: 1e-10 });
  for (const k of [-14, 14]) { const s = 10 ** k, r = cubature(([x, y]) => s * g([x, y]), 2, { tol: 1e-10 }); assert.ok(near(r.value / s, base.value, 1e-12 * base.value), `10^${k}`); }
});

// ---------------------------------------------------------------- regions.js
test('regions: exact integrals in all five systems', () => {
  exact(run(spec2(['y', 'x'], { y: ['x^2', 'x'], x: ['0', '1'] }), 'x*y'), '1/24');
  covers(run(spec2(['x', 'y'], { x: ['y', 'sqrt(y)'], y: ['0', '1'] }), 'x*y', { tol: 1e-10 }), 1 / 24);   // √y: not a polynomial bound, so numerical
  exact(run(polar({ r: ['0', '1'], theta: ['0', '2pi'] }), '1'), 'π');
  exact(run(polar({ r: ['0', '1 + cos(theta)'], theta: ['0', '2pi'] }), '1'), '3π/2');
  exact(run(polar({ r: ['0', 'sin(2theta)'], theta: ['0', 'pi/2'] }), '1'), 'π/8');
  exact(run(sph({ rho: ['0', '1'], phi: ['0', 'pi'], theta: ['0', '2pi'] }), '1'), '4π/3');
  exact(run({ system: 'cylindrical', order: ['z', 'r', 'theta'], bounds: { z: ['r', '1'], r: ['0', '1'], theta: ['0', '2pi'] } }, '1'), 'π/3');
  exact(run({ system: 'cartesian3', order: ['z', 'y', 'x'], bounds: { z: ['0', '1 - x - y'], y: ['0', '1 - x'], x: ['0', '1'] } }, 'x'), '1/24');
});

test('regions: the factor r matters, and leaving it out is reported as a different integral', () => {
  const b = { r: ['0', '1'], theta: ['0', '2pi'] };
  exact(run(polar(b), '1'), 'π');
  exact(run(polar(b), '1', { factor: false }), '2π');
});

test('regions: numerical integrals cover the truth with their estimates and interval bounds', () => {
  covers(run(spec2(['y', 'x'], { y: ['0', '1'], x: ['0', '1'] }), 'exp(x + y)'), (Math.E - 1) ** 2);
  covers(run(spec2(['y', 'x'], { y: ['-sqrt(1 - x^2)', 'sqrt(1 - x^2)'], x: ['-1', '1'] }), '1'), Math.PI);
  covers(run(polar({ r: ['0', '2'], theta: ['0', '2pi'] }), 'exp(-(x^2 + y^2))'), Math.PI * (1 - Math.exp(-4)));
});

test('regions: improper integrals are refused with a witness, not computed', () => {
  for (const [spec, f] of [[spec2(['y', 'x'], { y: ['0', '1'], x: ['0', '1'] }), '(x^2 - y^2)/(x^2 + y^2)^2'], [spec2(['y', 'x'], { y: ['0', '1'], x: ['0', '1'] }), 'ln(y)'], [polar({ r: ['0', '1'], theta: ['0', '2pi'] }), '1/sqrt(x^2 + y^2)']]) {
    const r = run(spec, f);
    assert.equal(r.kind, 'unresolved', f); assert.ok(r.refused && r.improper, f); assert.ok(r.witness && r.witness.point, f);
    assert.equal(labelOf(r), 'not computed');
  }
});

test('regions: crossing bounds, negative r and φ beyond π are caught', () => {
  const c = (spec) => checkRegion(parseRegion(spec).region);
  assert.equal(c(spec2(['y', 'x'], { y: ['x^2', 'x'], x: ['0', '2'] })).ok, false);
  assert.equal(c(polar({ r: ['-1', '1'], theta: ['0', '2pi'] })).ok, false);
  assert.equal(c(sph({ rho: ['0', '1'], phi: ['0', '4'], theta: ['0', '2pi'] })).ok, false);
  const twice = c(polar({ r: ['0', '1'], theta: ['0', '4pi'] }));
  assert.equal(twice.ok, true); assert.equal(twice.overlap, true, 'θ over 4π covers the disc twice');
});

test('regions: same region in both orders, and the swapped-letters mistake', () => {
  const A = [parseRegion(spec2(['y', 'x'], { y: ['x^2', 'x'], x: ['0', '1'] })).region];
  const good = [parseRegion(spec2(['x', 'y'], { x: ['y', 'sqrt(y)'], y: ['0', '1'] })).region];
  const bad = [parseRegion(spec2(['x', 'y'], { x: ['y^2', 'y'], y: ['0', '1'] })).region];
  assert.equal(sameRegion(A, good).same, true);
  const s = sameRegion(A, bad); assert.equal(s.same, false); assert.ok(s.mismatch && s.mismatch.point);
});

test('regions: cos² + sin² is rewritten as 1 (polar x² + y² becomes r²)', () => {
  const e = S.fromText('cos(t)^2*r^2 + sin(t)^2*r^2', ['r', 't']).expr;
  assert.equal(S.key(pythagoras(e)), S.key(S.fromText('r^2', ['r', 't']).expr));
  assert.deepEqual(SYSTEMS.spherical.vars, ['rho', 'phi', 'theta']);
});

// ---------------------------------------------------------------- intcalc.js
const R = (a, b, c, d) => ({ a: readNumber(a), b: readNumber(b), c: readNumber(c), d: readNumber(d) });
const DD = (u0, u1, v0, v1) => ({ u: [readNumber(u0), readNumber(u1)], v: [readNumber(v0), readNumber(v1)] });

test('intcalc: Riemann sums, exactly for polynomials', () => {
  const F = S.fromText('6 - x - 2y', ['x', 'y']), fp = P.fromSym(F.expr, { x: P.Poly.variable(['x', 'y'], 'x'), y: P.Poly.variable(['x', 'y'], 'y') }, ['x', 'y']).poly;
  for (const [m, n] of [[1, 1], [3, 5]]) assert.equal(P.kpText(IC.riemann({ fPoly: fp, f: S.compileFloat(F), rect: R('0', '2', '0', '1'), m, n, rule: 'mid' }).kp), '8', 'midpoint sums of a plane are exact');
  const ll = IC.riemann({ fPoly: fp, f: S.compileFloat(F), rect: R('0', '2', '0', '1'), m: 2, n: 1, rule: 'll' });
  assert.equal(P.kpText(ll.kp), '11');   // (6 + 5)·1·1
  const fl = IC.riemann({ fPoly: null, f: S.compileFloat(S.fromText('exp(x)', ['x', 'y'])), rect: R('0', '1', '0', '1'), m: 2, n: 1, rule: 'll' });
  assert.equal(fl.exact, false); assert.ok(near(fl.value, (1 + Math.exp(0.5)) / 2, 1e-15));
});

test('intcalc: the sign of det J — positive, negative, an orientation change, singular without one, and zero', () => {
  const det = (x, y) => { const X = S.fromText(x, ['u', 'v']), Y = S.fromText(y, ['u', 'v']); return pythagoras(S.sub(S.mul(S.derivative(X, 'u').expr, S.derivative(Y, 'v').expr), S.mul(S.derivative(X, 'v').expr, S.derivative(Y, 'u').expr))); };
  assert.equal(IC.jacobianSign(det('2u + v', 'u + 3v'), DD('0', '1', '0', '1')).kind, 'positive');
  assert.equal(IC.jacobianSign(det('v', '2u'), DD('0', '1', '0', '1')).kind, 'negative');
  const f = IC.jacobianSign(det('u', 'v^2'), DD('-1', '1', '-1', '1'));
  assert.equal(f.kind, 'changes'); assert.ok(f.neg[1] < 0 && f.pos[1] > 0, 'witnesses on each side of v = 0'); assert.equal(f.exact, true, 'both signs exact');
  assert.equal(IC.jacobianSign(det('u^3', 'v'), DD('-1', '1', '0', '1')).kind, 'singular+');
  assert.equal(IC.jacobianSign(det('u*cos(v)', 'u*sin(v)'), DD('0', '1', '0', '2pi')).kind, 'singular+', 'polar: det = r, zero at r = 0');
  assert.equal(IC.jacobianSign(det('v', '1 + v'), DD('0', '1', '0', '1')).kind, 'zero');
});

test('intcalc: overlaps are found for the fold and twice around, not for a one-to-one map', () => {
  const kit = (x, y, D) => { const X = S.fromText(x, ['u', 'v']), Y = S.fromText(y, ['u', 'v']), c = (e) => S.compileFloat({ expr: e.expr, conditions: [], variables: ['u', 'v'] }, ['u', 'v']); return { tx: S.compileFloat(X), ty: S.compileFloat(Y), dJ: [[c(S.derivative(X, 'u')), c(S.derivative(X, 'v'))], [c(S.derivative(Y, 'u')), c(S.derivative(Y, 'v'))]], D }; };
  const fold = kit('u', 'v^2', DD('-1', '1', '-1', '1')), o = IC.overlapSearch(fold);
  assert.ok(o, 'fold'); assert.ok(near(fold.tx(o.a), fold.tx(o.b), 1e-9) && near(fold.ty(o.a), fold.ty(o.b), 1e-9));
  assert.ok(IC.overlapSearch(kit('u*cos(v)', 'u*sin(v)', DD('0', '1', '0', '4pi'))), 'twice around');
  assert.equal(IC.overlapSearch(kit('2u + v', 'u + 3v', DD('0', '1', '0', '1'))), null);
  const area = IC.areaOnce(kit('u*cos(v)', 'u*sin(v)', DD('0', '1', '0', '4pi')));
  assert.ok(near(area, Math.PI, 0.02 * Math.PI), `the disc's area counted once: ${area}`);
  const sq = IC.squareImage(kit('2u + v', 'u + 3v', DD('0', '1', '0', '1')), [0.5, 0.5], 1 / 64);
  assert.ok(near(sq.signed * 64 * 64, 5, 1e-9), 'a linear map scales every square by det = 5');
});

test('intcalc: symmetry findings for C7', () => {
  const find = (spec, f) => IC.symmetryFindings(parseRegion(spec).region, S.fromText(f, SYSTEMS[spec.system].integrand)).map((s) => s.axis);
  assert.deepEqual(find(polar({ r: ['0', '1'], theta: ['0', 'pi'] }), '1'), ['x'], 'the half disc is symmetric under x → −x');
  assert.deepEqual(find(spec2(['y', 'x'], { y: ['0', 'x'], x: ['0', '1'] }), 'x'), []);
  assert.deepEqual(find(polar({ r: ['0', '1 + cos(theta)'], theta: ['0', '2pi'] }), '1'), ['y']);
  assert.deepEqual(find(spec2(['y', 'x'], { y: ['-1', '1'], x: ['-1', '1'] }), 'x'), ['y'], 'density x: only y → −y');
});

// ---------------------------------------------------------------- the activities
test('activities: turn the order around, and unwrap the disc', () => {
  const s = order2State({ order: 'xy', lo: 'y', hi: 'sqrty', s: 0.25 });
  assert.equal(s.match, 1); assert.ok(near(s.sliceT, 0.25, 1e-15)); assert.ok(near(s.valueC, 1 / 24, 1e-15));
  assert.equal(order2State({ order: 'xy', lo: 'y2', hi: 'y', s: 0.5 }).mirror, 1);
  const u = unwrapState({ R: 2, n: 40, rule: 'middle', k: 3 });
  assert.ok(near(u.strips, Math.PI * 4, 1e-12), 'middle-radius strips add up to the area exactly');
  assert.ok(near(u.ringRatio, 5, 1e-9));
  assert.ok(unwrapState({ R: 1, n: 4, rule: 'inner', k: 1 }).strips < Math.PI);
});

// ---------------------------------------------------------------- the worker's job items besides integrals
test('integral jobs: region checks, symmetry, the counted-once area and same-region comparisons run in the job', () => {
  const it = runIntegralJob({ items: [
    { key: 'chk', spec: polar({ r: ['0', '1'], theta: ['0', '4pi'] }), check: true },
    { key: 'bad', spec: spec2(['y', 'x'], { y: ['x^2', 'x'], x: ['0', '2'] }), check: true },
    { key: 'sym', spec: polar({ r: ['0', '1'], theta: ['0', 'pi'] }), f: '1', symmetry: true },
    { key: 'once', area: { x: 'u*cos(v)', y: 'u*sin(v)', d: ['0', '1', '0', '4pi'] } },
    { key: 'same', same: { a: [spec2(['y', 'x'], { y: ['x^2', 'x'], x: ['0', '1'] })], b: [spec2(['x', 'y'], { x: ['y', 'sqrt(y)'], y: ['0', '1'] })] } },
    { key: 'I', spec: polar({ r: ['0', '1'], theta: ['0', '4pi'] }), f: '1' },
  ] });
  let s; for (;;) { s = it.next(); if (s.done) break; }
  const by = Object.fromEntries(s.value.items.map((r) => [r.key, r.result]));
  assert.equal(by.chk.kind, 'check'); assert.equal(by.chk.ok, true); assert.equal(by.chk.overlap, true);
  assert.equal(by.bad.ok, false); assert.ok(by.bad.problems.length);
  assert.deepEqual(by.sym.findings.map((f) => f.axis), ['x']);
  assert.ok(near(by.once.value, Math.PI, 0.02 * Math.PI));
  assert.equal(by.same.kind, 'same'); assert.equal(by.same.same, true);
  exact(by.I, '2π'); assert.equal(by.I.overlap, true, 'the shared check is passed on to the integral');
});

// ---------------------------------------------------------------- 3C.1: what each result promises
test('3C.1: exact sign proofs from Bernstein coefficients, and their limits', () => {
  const pr = (t, o) => provedSign(polyOf(S.fromText(t, ['u0', 'u1']).expr, ['u0', 'u1'], P.fromSym), o);
  assert.equal(pr('u0 - u0^2'), true, 'x − x² ≥ 0 on [0, 1], although it is 0 at both ends');
  assert.equal(pr('(u0 - 1/2)^2'), true, 'a double root at a dyadic point');
  assert.equal(pr('(u0 - 1/3)^2'), null, 'a double root at 1/3: not decided, and the caller says so');
  assert.equal(pr('u0*u1 - 1/100'), false, 'negative at a corner');
  assert.equal(pr('u0 - u0^2', { strict: true }), false, '0 at a corner is not > 0');
});

test('3C.1: a bound is called conditional exactly when a condition was only sampled', () => {
  const lens = run(spec2(['x', 'y'], { x: ['y', 'sqrt(y)'], y: ['0', '1'] }), 'x*y');   // √y − y ≥ 0 touches 0 at both ends
  assert.equal(lens.kind, 'approx'); assert.equal(lens.conditional, true); assert.match(labelOf(lens), /conditional interval bound/);
  assert.equal(lens.validity.region.how, 'sampled');
  const disc = run(spec2(['y', 'x'], { y: ['-sqrt(1 - x^2)', 'sqrt(1 - x^2)'], x: ['-1', '1'] }), 'exp(-(x^2 + y^2))');
  assert.equal(disc.conditional, false, 'the disc’s bounds are proved by interval arithmetic'); assert.equal(disc.validity.region.how, 'interval');
  const ex = run(spec2(['y', 'x'], { y: ['x^2', 'x'], x: ['0', '1'] }), 'x*y');
  assert.equal(ex.kind, 'exact'); assert.equal(ex.validity.region.how, 'exact', 'x − x² ≥ 0 proved exactly');
  const card = run(polar({ r: ['0', '1 + cos(theta)'], theta: ['0', '2pi'] }), 'exp(-r)');
  assert.equal(card.validity.region.how, 'interval', '1 + cos θ ≥ 0 at the cusp: an exact zero sum');
  for (const r of [lens, disc, card]) assert.doesNotMatch(labelOf(r), /certif/);
});

test('3C.1: narrow invalid regions are refused, not given a conditional value', () => {
  const sq = spec2(['y', 'x'], { y: ['0', '1'], x: ['0', '1'] });
  for (const f of ['sqrt((x - 0.3)^2 + (y - 0.4)^2 - 0.000001)', 'sqrt((x - 0.31415)^2 + (y - 0.27183)^2 - 0.0000000001)']) {
    const r = run(sq, f); assert.equal(r.kind, 'unresolved', f); assert.ok(r.refused && r.improper, f);
  }
  const tan = run(spec2(['y', 'x'], { y: ['0', '1'], x: ['1', '2'] }), 'tan(x)');
  assert.ok(tan.refused); assert.ok(Math.abs(tan.witness.point[0] - Math.PI / 2) < 1e-9, 'the witness is the pole itself');
});

test('3C.1: improper integrals are not computed, and the reason does not claim divergence', () => {
  const sq = spec2(['y', 'x'], { y: ['0', '1'], x: ['0', '1'] });
  for (const f of ['ln(y)', '1/sqrt(x)', '1/x^2', 'sin(x)/x', '(x^2 - y^2)/(x - y)']) {
    const r = run(sq, f);
    assert.ok(r.refused && r.improper, f);
    assert.match(r.reason, /can converge or diverge/, f);
    assert.doesNotMatch(r.reason, / diverges|does not exist|has no value/, f);
  }
});

test('3C.1: numbers too large for exact arithmetic are integrated numerically, not an error', () => {
  const r = run(spec2(['y', 'x'], { y: ['0', '1'], x: ['0', '1'] }), '10^150*exp(x + y)');
  covers(r, 1e150 * (Math.E - 1) ** 2);
});

test('3C.1: enclosures keep exact zeros exact, so touching conditions can be proved', () => {
  const E = compileEnclosure(S.fromText('1 + cos(2*pi*u1)', ['u0', 'u1']).expr, ['u0', 'u1']);
  assert.equal(E([[0, 1], [255 / 512, 256 / 512]])[0], 0);
  const R2 = compileEnclosure(S.fromText('2*sqrt(1 - u0^2)', ['u0']).expr, ['u0']);
  assert.equal(R2([[0.99, 1]])[0], 0);
});

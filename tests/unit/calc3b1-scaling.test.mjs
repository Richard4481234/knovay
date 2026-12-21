// Milestone 3B.1: the Lagrange scaling defect and the other scale-dependent tolerances found in the review that
// followed it. Each test names the case; the independent SymPy/mpmath check over scale factors from ±10⁻¹⁴ to ±10¹⁴ is
// tools/verify/calc3b1_check.py (with planted errors in calc3b1_planted.py).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../assets/kv/calc/sym.js';
import { valueAt } from '../../assets/kv/calc/evaluate.js';
import { fn2, quotient, cancels } from '../../assets/kv/calc3d/diffkit.js';
import * as DC from '../../assets/kv/calc3d/diffcalc.js';
import * as OK from '../../assets/kv/calc3d/optkit.js';
import { jobRunner } from '../../assets/kv/calc3d/jobs.js';

const solve = (f, g, c) => { const fo = fn2(f), go = fn2(g), cu = OK.constraintCurve(go, c, null); assert.ok(!cu.error, cu.error); return OK.lagrangeSolve(fo, go, c, null, cu); };
const near = (a, b, tol) => Math.abs(a - b) <= tol;

test('the review case: x on the unit circle written as 10⁻¹⁴x on 10⁻¹⁴(x² + y²) = 10⁻¹⁴', () => {
  const R = solve('1e-14*x', '1e-14*(x^2+y^2)', '1e-14');
  const sols = R.sols.filter((q) => q.status === 'valid').sort((u, v) => u.p[0] - v.p[0]);
  assert.equal(R.sols.length, 2, `${R.sols.length} solutions (the delivered 3B solver gave 169)`);
  assert.equal(R.sing.length, 0, `${R.sing.length} singular points (3B gave 121)`);
  assert.deepEqual(sols.map((q) => q.p.map((v) => Math.round(v * 1e12) / 1e12 + 0)), [[-1, 0], [1, 0]]);
  assert.ok(near(sols[1].v, 1e-14, 1e-28) && near(sols[0].v, -1e-14, 1e-28), 'largest 1e-14, smallest −1e-14');
  assert.deepEqual(sols.map((q) => q.kind), ['local minimum', 'local maximum']);
});

test('λ is multiplied by a/b when f is multiplied by a and g, c by b (both signs, 10⁻¹⁴ to 10¹⁴)', () => {
  const base = solve('x*y', 'x^2+y^2', '2').sols, key = (q) => q.p.map((v) => Math.round(v * 1e8)).join();
  for (const [a, b] of [[1e-14, 1], [1, 1e-14], [1e14, 1e14], [-1e7, 1e-10], [1e-14, -1e14], [-1, -1]]) {
    const R = solve(`${a}*(x*y)`, `${b}*(x^2+y^2)`, `${b}*2`);
    assert.equal(R.sols.length, base.length, `a = ${a}, b = ${b}`);
    for (const q of R.sols) {
      const q0 = base.find((u) => key(u) === key(q));
      assert.ok(q0 && q.status === 'valid', `a = ${a}, b = ${b}: ${q.p}`);
      assert.ok(near(q.lam, (q0.lam * a) / b, 1e-9 * Math.abs((q0.lam * a) / b)), `λ = ${q.lam}, expected ${(q0.lam * a) / b}`);
    }
  }
});

test('the cusp y² = x³ keeps its singular point at every scale of g and c', () => {
  for (const b of [1e-14, 1, 1e14]) { const R = solve('x', `${b}*(y^2-x^3)`, '0'); assert.equal(R.sing.filter((q) => q.status === 'valid').length, 1, `b = ${b}`); assert.equal(R.sols.length, 0); }
});

test('the origin is not a point of x² + y² = 10⁻¹³, and the two close solutions are kept apart', () => {
  const R = solve('x', 'x^2+y^2', '1e-13');
  assert.ok(R.sing.every((q) => q.status !== 'valid'), 'never a confirmed singular point');
  assert.equal(R.sols.filter((q) => q.status === 'valid').length, 2);
});

test('a curve of solutions is reported once and never as confirmed', () => {
  const R = solve('x', 'x*y', '0'), curves = R.sols.filter((q) => q.curve);
  assert.equal(curves.length, 1);
  assert.ok(R.sols.every((q) => q.status !== 'valid' || !q.curve));
  assert.equal(curves[0].status, 'uncertain');
});

test('λ as the rate of the optimum survives scaling (followSolution moved by an absolute 10⁻¹⁴ in 3B)', () => {
  for (const [a, b] of [[1, 1], [1e-14, 1e-14], [1e10, 1e-7]]) {
    const fo = fn2(`${a}*(x*y)`), go = fn2(`${b}*(x^2+y^2)`), c = `${b}*2`, R = OK.lagrangeSolve(fo, go, c, null, OK.constraintCurve(go, c, null)), r = OK.lagrangeRate(fo, go, R, c);
    assert.ok(r && near(r.rate, r.lam, 1e-5 * Math.abs(r.lam)), `a = ${a}, b = ${b}: rate ${r && r.rate}, λ ${r && r.lam}`);
  }
});

test('B6: ties and verdicts are the same for every scale of f', () => {
  const run = (src) => { const fn = fn2(src), Rg = OK.regionOf({ type: 'rect', p: ['0', '3', '0', '2'] }), s = OK.searchRegion(fn, Rg), G = OK.gridCheck(fn, Rg); const cands = s.cands.map((q) => ({ ...q, v: { value: fn.f(q.p) } })); return OK.extremeSummary(cands, G); };
  const base = run('x^2 - 2*x*y + 2*y');
  for (const a of [1e-14, 1e14, -1e-14]) {
    const S1 = run(`${a}*(x^2 - 2*x*y + 2*y)`);
    assert.deepEqual([S1.maxTies.length, S1.minTies.length], a > 0 ? [base.maxTies.length, base.minTies.length] : [base.minTies.length, base.maxTies.length], `a = ${a}`);
    assert.ok(!S1.gridAbove && !S1.gridBelow);
  }
});

test('B5: 10⁻¹⁴(x² − y²) is a saddle, x⁴ + y⁴ stays inconclusive at a numerically found point', () => {
  const B = { x: [-2, 2], y: [-2, 2] };
  for (const [src, want] of [['1e-14*(x^2-y^2)', 'saddle'], ['1e-14*(x^2+y^2)', 'minimum'], ['-1e14*(x^2+y^2)', 'maximum'], ['x^4+y^4', 'inconclusive'], ['1e-14*(x^4+y^4)', 'inconclusive']]) {
    const fn = fn2(src), C = DC.findCritical(fn, null, '1', B), H = DC.hessianAt(fn, ...C.points[0], C.floats[0], C.search.Hscale);
    assert.equal(H.kind, want, src);
  }
});

test('B4 and B3: agreement is judged against the sizes of the terms (agreeRel)', () => {
  assert.equal(DC.chainPath(fn2('1e-14*(x*y)'), ['1 + t', '2 - t'], '1/2').agree, true);
  assert.equal(DC.agreeRel(3e-14, 0, 1e-14), false, 'two different small numbers are not equal');
  assert.equal(DC.agreeRel(1 + 1e-15, 1, 0), true);
  assert.equal(DC.agreeRel(1e-30, -1e-30, 1), true, 'a sum that cancels is judged against its terms');
});

test('B1: the cancellation flag counts the digits the two values share, at any scale', () => {
  const q = (src, h) => quotient(fn2(src), '1/2', '1', [S.int(1), S.int(0)], h);
  for (const src of ['sin(x*y)', '1e-14*sin(x*y)', '1e14*sin(x*y)']) assert.equal(q(src, '1/10').kind, 'exact', 'exact quotients: no rounding, no flag');
  assert.equal(cancels(1, 1 + 1e-9), true);
  assert.equal(cancels(1e-14, 1e-14 * (1 + 1e-9)), true, 'the same digits shared at 10⁻¹⁴');
  assert.equal(cancels(1e-14, 2e-14), false, 'small values are not cancellation by themselves (3B: max(1, |f|))');
  assert.equal(cancels(0, 1e-20), false, 'no cancellation where one value is 0');
});

test('the evaluator decides 10⁻¹⁴√2 and 1/(10⁻¹⁴x), and still declines sin(πx) near x = 1', () => {
  const v = (src, pt) => valueAt(S.fromText(src, Object.keys(pt)), pt).kind;
  assert.equal(v('1/(1e-14*sqrt(2))', {}), 'exact');
  assert.equal(v('1/(1e-14*x)', { x: 0.5 }), 'approx');
  assert.equal(v('1/(sin(pi*x))', { x: 1.0000000000000002 }), 'unresolved');
  assert.equal(v('1/(x - 0.1)', { x: 0.1000000000001 }), 'unresolved', 'its sign is known but floating point has lost its digits');
});

test('jobs: without workers the newest request wins and older results are never delivered', async () => {
  const got = [];
  let resolve;
  const done = new Promise((r) => { resolve = r; });
  const J = jobRunner('unused.js', (job) => job.n * 2, { onDone: (r) => { got.push(r); resolve(); } });
  J.request({ n: 1 }); J.request({ n: 2 }); J.request({ n: 3 });
  let timeout;
  try {
    await Promise.race([done, new Promise((_, reject) => {
      timeout = setTimeout(() => reject(new Error('the fallback never completed')), 2000);
    })]);
    assert.deepEqual(got, [6]);
    assert.equal(J.busy, false);
  } finally { clearTimeout(timeout); J.dispose(); }
});

test('runOptJob returns plain data for both pages (what the worker sends)', () => {
  const L = OK.runOptJob({ kind: 'lagrange', f: 'x*y', g: 'x^2 + y^2', c: '2', preset: null });
  assert.equal(L.R.sols.length, 4); assert.ok(L.curve.lines && !L.curve.at); assert.doesNotThrow(() => structuredClone(L));
  const B = OK.runOptJob({ kind: 'region', f: 'x*y', region: { type: 'disc', p: ['0', '0', '1'] }, search: true });
  assert.ok(B.search.cands.length > 0 && B.grid.n > 0); assert.doesNotThrow(() => structuredClone(B));
  assert.ok(OK.curveFromData(L.curve).at(0.5).every(Number.isFinite));
});

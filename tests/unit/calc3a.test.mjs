// Milestone 3A: the engine behind the eight Calculo 3D explorers, on the specification's presets (docs/m3/08-math-
// specs-3a.md), which are fixed tests here; the seeded and independent checks are in tools/verify/calc3a_check.py.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../assets/kv/calc/sym.js';
import { Q } from '../../assets/kv/la/rational.js';
import * as A from '../../assets/kv/calc/space.js';
import * as QD from '../../assets/kv/calc/quadrics.js';
import * as CO from '../../assets/kv/calc/coords.js';
import { levelSurface, MAX } from '../../assets/kv/calc/isosurface.js';
import { criticalPoints, crossings } from '../../assets/kv/calc/critical.js';
import { curve, at, acceleration, length } from '../../assets/kv/calc/curves.js';
import { valueAt, coordinate } from '../../assets/kv/calc/evaluate.js';
import { substituted } from '../../assets/kv/calc3d/curvekit.js';
import { mountainState, peakOf } from '../../assets/kv/learn/sims/mountain.js';
import { helixState } from '../../assets/kv/learn/sims/helix.js';
import { createLabStore, lessonProgress, keyedStorage, exportAll, importAll, eraseAll, lessonStoreIds } from '../../assets/kv/learn/labstore.js';
import { createProgress, memoryStorage, KEY } from '../../assets/kv/learn/progress.js';

const nodeOf = (t) => coordinate(t).node;
const pretty = (n) => S.pretty(n);

test('A1: the preset distances, octants and sphere are exact', () => {
  const d = (P, R) => A.rootText(A.distance(P, R).root);
  assert.equal(d(['1', '2', '2'], ['0', '0', '0']), '3');
  assert.equal(d(['1', '1', '1'], ['2', '3', '4']), '√14');
  assert.equal(d(['-1', '2', '0'], ['3', '-2', '7']), '9');
  assert.equal(d(['0', '0', '0'], ['1/2', '1/2', '0']), '√2/2');
  assert.equal(A.octant(['2', '0', '-3']).text, 'in the xz-plane, in no octant');
  assert.equal(A.octant(['-1', '-1', '-1']).roman, 'VII');
  assert.equal(A.octant(['0', '0', '5']).kind, 'axis');
  const s = A.completeSquare('-2', '0', '4', '4');
  assert.deepEqual(s.centre.map(String), ['1', '0', '−2']); assert.equal(s.R2.toString(), '9'); assert.equal(A.rootText(s.radius), '3');
  assert.equal(A.completeSquare('0', '0', '0', '0').kind, 'point'); assert.equal(A.completeSquare('2', '0', '0', '-5').kind, 'empty');
  // on the sphere exactly, not nearly: (1, 0, 1) is at distance exactly 3 from (1, 0, −2)
  assert.equal(A.membership(['1', '0', '1'], s.centre, s.R2).where, 'on');
  assert.equal(A.membership(['1', '0', '1.0001'], s.centre, s.R2).where, 'outside');
  // the investigation: a point at distance exactly 5 with no zero coordinate
  assert.ok(A.distance(['0', '0', '0'], ['3', '2.4', '3.2']).sq.eq(25));
});

test('A3: the preset traces are classified exactly, with their standard forms', () => {
  const tr = (cfg, plane, k) => QD.trace(QD.quadric(cfg), plane, k);
  const t1 = tr({ signs: [1, 1, 1], a: 1, b: 1, c: 2 }, 'z', '1');
  assert.equal(t1.type, 'circle'); assert.equal(t1.standard, 'x² + y² = 3/4'); assert.equal(A.rootText(t1.semi[0]), '√3/2');
  const t2 = tr({ family: 'paraboloid', signs: [1, 1], c: 1 }, 'x', '1');
  assert.equal(t2.type, 'parabola'); assert.equal(t2.standard, 'z = y² + 1');
  assert.equal(tr({ signs: [1, 1, -1] }, 'z', '0').type, 'circle');
  const t4 = tr({ signs: [1, 1, -1] }, 'x', '1'); assert.equal(t4.type, 'two-lines'); assert.match(t4.name, /z = ±y/);
  assert.equal(tr({ signs: [1, 1, -1], d: 0 }, 'z', '0').type, 'point');
  assert.equal(tr({ signs: [-1, -1, 1] }, 'z', '1/2').type, 'empty');
  assert.equal(tr({ signs: [-1, -1, 1] }, 'z', '2').type, 'circle');
  assert.equal(tr({ family: 'paraboloid', signs: [-1, 1], c: 1 }, 'z', '0').type, 'two-lines');
  assert.equal(tr({ family: 'paraboloid', signs: [-1, 1], c: 1 }, 'z', '1').type, 'hyperbola');
  // the kinds, and one sign turning one sheet into two
  const kind = (signs, d = 1) => QD.quadric({ signs, d }).type;
  assert.equal(kind([1, 1, -1]), 'hyperboloid-1'); assert.equal(kind([1, -1, -1]), 'hyperboloid-2'); assert.equal(kind([1, 1, 1]), 'ellipsoid');
  assert.equal(kind([1, 1, -1], 0), 'cone'); assert.equal(kind([-1, -1, -1]), 'empty'); assert.equal(QD.quadric({ signs: [1, 1, 1], a: 2, b: 2, c: 2 }).name, 'sphere');
  // every parametrized point satisfies its equation
  for (const cfg of [{ signs: [1, 1, 1], a: '1/2', b: 2, c: 3 }, { signs: [1, -1, 1], a: 2, b: 1, c: 1 }, { signs: [-1, 1, -1] }, { signs: [1, -1, 1], d: 0 }, { family: 'paraboloid', signs: [1, 1], a: 2, b: 1, c: '1/2' }, { family: 'paraboloid', signs: [1, -1], c: 2 }]) {
    const Qd = QD.quadric(cfg);
    for (const part of QD.parametrization(Qd, 3)) for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) {
      const p = part.f(part.u[0] + (part.u[1] - part.u[0]) * i / 6, part.v[0] + (part.v[1] - part.v[0]) * j / 6);
      assert.ok(Math.abs(QD.residual(Qd, p)) <= 1e-9 * (1 + Math.hypot(...p) ** 2), `${QD.equationText(Qd)} at ${p}`);
    }
  }
  assert.throws(() => QD.quadric({ a: 0 }), /positive/);
});

test('A8: the preset conversions are exact, undefined angles are undefined, refusals are explained', () => {
  const c = (p) => CO.fromCartesian(p.map(nodeOf));
  const o = c(['1', '1', 'sqrt(2)']);
  assert.deepEqual([pretty(o.r.node), pretty(o.theta.node), pretty(o.z.node)], ['√2', 'π/4', '√2']);
  assert.deepEqual([pretty(o.rho.node), pretty(o.phi.node)], ['2', 'π/4']);
  assert.deepEqual(CO.reconstruct(o), { cylindrical: 'exact', spherical: 'exact' });
  const ax = c(['0', '0', '-3']); assert.ok(ax.theta.undefined); assert.equal(pretty(ax.phi.node), 'π'); assert.equal(pretty(ax.rho.node), '3');
  const w = c(['-1', 'sqrt(3)', '0']); assert.deepEqual([pretty(w.r.node), pretty(w.theta.node), pretty(w.phi.node)], ['2', '2π/3', 'π/2']);
  const or = c(['0', '0', '0']); assert.ok(or.theta.undefined && or.phi.undefined);
  const ns = c(['1', '2', '2']); assert.equal(pretty(ns.theta.node), 'arctan(2)'); assert.equal(pretty(ns.phi.node), 'arccos(2/3)');
  assert.match(CO.fromCylindrical(['-1', '0', '0'].map(nodeOf)).error, /cannot be negative/);
  assert.match(CO.fromSpherical(['1', '0', '4'].map(nodeOf)).error, /between 0 and π/);
  const turned = CO.fromCylindrical(['1', '9pi/4', '0'].map(nodeOf)); assert.equal(pretty(turned.theta.node), 'π/4'); assert.match(turned.notes.join(' '), /full turn/);
  const sp = CO.fromSpherical(['2', 'pi/4', 'pi/4'].map(nodeOf)); assert.deepEqual(sp.cartesian.map((x) => pretty(x.node)), ['1', '1', '√2']);
  // round trips to 10⁻¹² for 1000 random points
  for (let i = 0; i < 1000; i++) {
    const p = [((i * 37) % 997) / 100 - 5, ((i * 53) % 991) / 100 - 5, ((i * 71) % 983) / 100 - 5].map((v) => +v.toFixed(2));
    const r = c(p.map((v) => String(v)));
    if (r.theta.undefined) continue;
    const back = [r.rho.value * Math.sin(r.phi.value) * Math.cos(r.theta.value), r.rho.value * Math.sin(r.phi.value) * Math.sin(r.theta.value), r.rho.value * Math.cos(r.phi.value)];
    back.forEach((b, k) => assert.ok(Math.abs(b - p[k]) <= 1e-12 * Math.max(1, Math.abs(p[k])), `${p}`));
  }
});

test('level surfaces: residuals, pieces, empty sets, a cone, no false sheet at a pole, and the caps', () => {
  const run = (src, c, n = 24) => { const F = S.fromText(src, ['x', 'y', 'z']), f = S.compileFloat(F); return { r: levelSurface(f, { x: [-3, 3], y: [-3, 3], z: [-3, 3] }, n, c), f }; };
  const { r: sph, f } = run('x^2 + y^2 + z^2', 4);
  assert.equal(sph.stats.components, 1); assert.ok(sph.stats.triangles > 1000);
  for (let i = 0; i < sph.positions.length; i += 3) assert.ok(Math.abs(f([sph.positions[i], sph.positions[i + 1], sph.positions[i + 2]]) - 4) < 3e-6);
  assert.ok(sph.stats.maxResidual <= 4e-9);
  assert.equal(run('((x-1.5)^2+y^2+z^2)*((x+1.5)^2+y^2+z^2)', 1).r.stats.components, 2);
  assert.equal(run('x^2 + y^2 + z^2', -1).r.stats.triangles, 0);
  assert.equal(run('x^2 + y^2 - z^2', 0).r.stats.components, 1);
  for (const n of [24, 25]) {   // a grid vertex on the pole, and cubes straddling it
    const { r } = run('1/x', 1, n);
    for (let i = 0; i < r.positions.length; i += 3) assert.ok(Math.abs(r.positions[i] - 1) < 1e-6, `vertex at x = ${r.positions[i]} (n = ${n})`);
  }
  // caps: the grid is limited, and a surface over the triangle limit is cut off and says so
  assert.equal(levelSurface(f, { x: [-3, 3], y: [-3, 3], z: [-3, 3] }, 500, 4, { maxTriangles: 100 }).stats.n, MAX.n);
  assert.equal(levelSurface(f, { x: [-3, 3], y: [-3, 3], z: [-3, 3] }, 24, 4, { maxTriangles: 100 }).stats.truncated, true);
});

test('critical points: the mountain\'s saddle is exactly where the formula puts it; crossings are found at a saddle\'s level', () => {
  const F = S.fromText('2exp(-((x-1)^2+y^2)) + 2exp(-((x+1)^2+y^2))', ['x', 'y']), cps = criticalPoints(F, { x: [-3, 3], y: [-3, 3] });
  const s = cps.filter((q) => q.kind === 'saddle'); assert.equal(s.length, 1); assert.ok(Math.abs(s[0].value - 4 / Math.E) < 1e-14);
  assert.equal(cps.filter((q) => q.kind === 'maximum').length, 2);
  const st = mountainState({ h: 2, d: 1, c: 1, px: 0, py: 0, pick: 'none' }); assert.ok(Math.abs(st.saddle - 4 / Math.E) < 1e-15);
  const xmax = cps.find((q) => q.kind === 'maximum' && q.p[0] > 0).p[0]; assert.ok(Math.abs(st.peakX - xmax) < 1e-9, `${st.peakX} vs ${xmax}`);
  assert.ok(Number.isNaN(mountainState({ h: 2, d: 0.6, c: 1, px: 0, py: 0, pick: 'none' }).saddle));
  assert.equal(peakOf(2, 0.5).x, 0);
  assert.deepEqual(crossings([[[0, 0], [1, 1]], [[0, 0], [-1, 1]], [[0, 0], [1, -1]], [[0, 0], [-1, -1]]]), [[0, 0]]);
});

test('curves: a_T and a_N exact for the presets, κ by both formulas, and the examples\' exact lengths', () => {
  const C = curve(['cos(t)', 'sin(t)', 't/4']), Ac = acceleration(C), I = at(C, '1/2');
  assert.equal(pretty(I.speed.node), '√17/4'); assert.equal(pretty(I.curvature.node), '16/17'); assert.equal(pretty(I.torsion.node), '4/17');
  assert.equal(valueAt(Ac.aT, { t: '1/2' }).value, 0); assert.equal(pretty(valueAt(Ac.aN, { t: '1/2' }).node), '1');
  const circle = curve(['2cos(3t/2)', '2sin(3t/2)', '0']); assert.equal(pretty(valueAt(acceleration(circle).aN, { t: '1' }).node), '9/2');   // s²/R = 9/2
  const line = curve(['t', '1 + 2t', '3 - t']); assert.equal(at(line, '0').curvature.value, 0); assert.notEqual(at(line, '0').torsion.kind, 'exact');
  const par = curve(['t', 't^2', '0']); assert.equal(at(par, '0').curvature.value, 2);
  const cusp = curve(['t^2', 't^3', '0']); assert.notEqual(at(cusp, '0').curvature.kind, 'exact');
  for (const [r, a, b, L] of [[['cos(t)', 'sin(t)', 't/4'], 0, 4 * Math.PI, Math.sqrt(17) * Math.PI], [['t', 't^2', '(2/3)t^3'], 0, 1, 5 / 3], [['2t', 't^2', 'ln(t)'], 1, Math.E, Math.E ** 2], [['3cos(t)', '3sin(t)', '0'], 0, 4 * Math.PI, 12 * Math.PI], [['t^2', 't^3', '0'], -1, 1, 2 * (13 * Math.sqrt(13) - 8) / 27]]) {
    const q = length(curve(r), a, b);
    assert.ok(Math.abs(q.value - L) <= Math.max(10 * q.error.value, 1e-10 * L), `${r}: ${q.value} vs ${L}`);
    assert.ok(q.lowerBound.value <= L * (1 + 1e-12));
  }
  // reparametrizing by substitution in the typed text keeps names intact
  assert.deepEqual(substituted(['cos(t)', 'tan(t) + sqrt(t)', '2t^2'], 'double'), ['cos((2t))', 'tan((2t)) + sqrt((2t))', '2(2t)^2']);
  assert.deepEqual(substituted(['atan(t)'], 'reverse'), ['atan((-t))']);
});

test('the helix activity\'s closed forms agree with the general formulas', () => {
  for (const [a, b] of [[1, 0.25], [1, 1], [2, 0.5], [3, -2]]) for (const t of ['1/2', '1', '2']) {
    const tv = S.toFloat(nodeOf(t), {}), C = curve([`${a}cos(t)`, `${a}sin(t)`, `(${b})t`]), I = at(C, t), h = helixState({ a, b, t: tv, kind: 'steady' });
    assert.ok(Math.abs(h.kappa - I.curvature.value) < 1e-12 && Math.abs(h.tau - I.torsion.value) < 1e-12 && Math.abs(h.speed - I.speed.value) < 1e-12, `${a} ${b} ${t}`);
    const C2 = curve([`${a}cos(t^2/2)`, `${a}sin(t^2/2)`, `(${b})t^2/2`]), I2 = at(C2, t), A2 = acceleration(C2), h2 = helixState({ a, b, t: tv, kind: 'speeding' });
    assert.ok(Math.abs(h2.kappa - I2.curvature.value) < 1e-12 && Math.abs(h2.speed - I2.speed.value) < 1e-12, `${a} ${b} ${t} speeding`);
    assert.ok(Math.abs(h2.aT - valueAt(A2.aT, { t }).value) < 1e-12 && Math.abs(h2.aN - valueAt(A2.aN, { t }).value) < 1e-9, `${a} ${b} ${t} components`);
  }
  // the task "κ = 1/2 with a = 1" is hit exactly on the controls' grid at b = ±1
  assert.equal(helixState({ a: 1, b: 1, t: 1, kind: 'steady' }).kappa, 0.5); assert.equal(helixState({ a: 1, b: -1, t: 1, kind: 'steady' }).kappa, 0.5);
});

test('activity progress lives in Calculo 3D\'s own store, never in kv-learn, and travels in the progress file', () => {
  const st = memoryStorage(); const keys = new Map(); const storage = { ...st, getItem: st.getItem, setItem: (k, v) => { keys.set(k, v); st.setItem(k, v); }, removeItem: (k) => { keys.delete(k); st.removeItem(k); }, get length() { return keys.size; }, key: (i) => [...keys.keys()][i] };
  const L = lessonProgress('calculo-3d', storage);
  L.completeStage('read-the-mountain', 'explore'); L.mastery('read-the-mountain', 75, true);
  assert.ok(storage.getItem('kv-learn:lessons:calculo-3d')); assert.equal(storage.getItem(KEY), null, 'kv-learn untouched');
  assert.deepEqual(lessonStoreIds(storage), ['calculo-3d']);
  const linearia = createProgress(storage); linearia.completeStage('when-volume-disappears', 'intro');
  assert.ok(!storage.getItem('kv-learn:lessons:calculo-3d').includes('when-volume-disappears'));
  assert.ok(!storage.getItem(KEY).includes('read-the-mountain'));
  const lab = createLabStore('calculo-3d', storage); lab.complete('coordinates-distance', 'octant-seven');
  const file = exportAll(linearia, storage, 0), parsed = JSON.parse(file);
  assert.ok(parsed.lessonStores['calculo-3d'].lessons['read-the-mountain'].mastery.passed); assert.ok(parsed.labStores['calculo-3d']);
  // loading the file elsewhere restores both; older code would ignore lessonStores and labStores
  const st2 = memoryStorage(), k2 = new Map(), storage2 = { getItem: st2.getItem, setItem: (k, v) => { k2.set(k, v); st2.setItem(k, v); }, removeItem: (k) => { k2.delete(k); st2.removeItem(k); }, get length() { return k2.size; }, key: (i) => [...k2.keys()][i] };
  const r = importAll(createProgress(storage2), file, 'merge', storage2); assert.ok(r.ok); assert.equal(r.lessonStores, 1);
  assert.ok(lessonProgress('calculo-3d', storage2).lesson('read-the-mountain').mastery.passed);
  eraseAll(createProgress(storage2), storage2); assert.equal(lessonProgress('calculo-3d', storage2).lesson('read-the-mountain'), null);
  assert.throws(() => keyedStorage(storage, 'kv-learn'), /bad lesson store key/);
});

// Exports the Calculo 3D engine's answers for the Milestone 3A explorers on presets and seeded cases, for the
// independent check in calc3a_check.py (SymPy and mpmath, which share no code with the engine). Usage:
//   node tools/verify/calc3a-export.mjs > /tmp/calc3a.json
// Seed 20261213. Everything the engine says is exported as it says it (exact forms as text, floats as numbers,
// float32 geometry as the numbers the view would draw), so the checker judges the engine's own output.
import * as S from '../../assets/kv/calc/sym.js';
import { Q } from '../../assets/kv/la/rational.js';
import * as A from '../../assets/kv/calc/space.js';
import * as QD from '../../assets/kv/calc/quadrics.js';
import * as CO from '../../assets/kv/calc/coords.js';
import { levelSurface } from '../../assets/kv/calc/isosurface.js';
import { criticalPoints } from '../../assets/kv/calc/critical.js';
import { curve, at, frame, length, acceleration } from '../../assets/kv/calc/curves.js';
import { valueAt, coordinate } from '../../assets/kv/calc/evaluate.js';
import { sampleGraph, contours } from '../../assets/kv/calc/sample.js';
import { gridSurface, paramSurface } from '../../assets/kv/view3d/meshes.js';
import { mountainState } from '../../assets/kv/learn/sims/mountain.js';
import { helixState } from '../../assets/kv/learn/sims/helix.js';

let seed = 20261213;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];
const frac = () => { const d = pick([1, 1, 2, 3, 4, 5, 10]); return d === 1 ? String(int(-9, 9)) : `${int(-30, 30)}/${d}`; };
const rootOut = (r) => (r.rational ? { rational: r.rational.toInput() } : { coef: r.coef.toInput(), f: r.f.toString() });
const out = { meta: { seed: 20261213, generatedBy: 'tools/verify/calc3a-export.mjs' } };

// ---------------------------------------------------------------- A1: distances, octants, spheres
const pts = [[['1', '2', '2'], ['0', '0', '0']], [['1', '1', '1'], ['2', '3', '4']], [['-1', '2', '0'], ['3', '-2', '7']], [['2', '0', '-3'], ['0', '0', '0']]];
for (let i = 0; i < 500; i++) pts.push([[frac(), frac(), frac()], [frac(), frac(), frac()]]);
out.distances = pts.map(([P, R]) => { const d = A.distance(P, R); return { P, R, sq: d.sq.toInput(), root: rootOut(d.root), octP: A.octant(P), mid: A.midpoint(P, R).map((x) => x.toInput()) }; });
const sph = [['-2', '0', '4', '4']];
for (let i = 0; i < 200; i++) sph.push([String(int(-9, 9)), String(int(-9, 9)), String(int(-9, 9)), String(int(-20, 20))]);
out.spheres = sph.map((k) => { const s = A.completeSquare(...k); const P = [frac(), frac(), frac()]; return { k, centre: s.centre.map((x) => x.toInput()), R2: s.R2.toInput(), kind: s.kind, radius: s.radius ? rootOut(s.radius) : null, P, where: s.kind === 'empty' ? null : A.membership(P, s.centre, s.R2).where }; });

// ---------------------------------------------------------------- A3: quadrics, traces, parametrizations
const quadCases = [
  { family: 'centred', signs: [1, 1, 1], d: 1, a: '1', b: '1', c: '2', plane: 'z', k: '1' },
  { family: 'paraboloid', signs: [1, 1], a: '1', b: '1', c: '1', plane: 'x', k: '1' },
  { family: 'centred', signs: [1, 1, -1], d: 1, a: '1', b: '1', c: '1', plane: 'z', k: '0' },
  { family: 'centred', signs: [1, 1, -1], d: 1, a: '1', b: '1', c: '1', plane: 'x', k: '1' },
  { family: 'centred', signs: [1, 1, -1], d: 0, a: '1', b: '1', c: '1', plane: 'z', k: '0' },
  { family: 'centred', signs: [-1, -1, 1], d: 1, a: '1', b: '1', c: '1', plane: 'z', k: '1/2' },
];
const abc = () => pick(['1/5', '1/2', '2/3', '1', '3/2', '2', '5/2', '3', '4', '5']);
for (let i = 0; i < 300; i++) {
  const fam = pick(['centred', 'centred', 'centred', 'paraboloid']);
  quadCases.push(fam === 'centred' ? { family: fam, signs: [pick([1, -1]), pick([1, -1]), pick([1, -1])], d: pick([1, 1, 0]), a: abc(), b: abc(), c: abc(), plane: pick(['x', 'y', 'z']), k: pick(['0', '1/2', '1', '-1', '3/2', '2', '-2', '1/3', '5/2']) } : { family: fam, signs: [pick([1, -1]), pick([1, -1])], a: abc(), b: abc(), c: abc(), plane: pick(['x', 'y', 'z']), k: pick(['0', '1/2', '1', '-1', '2', '-3/2']) });
}
out.quadrics = quadCases.map((c) => {
  const Qd = QD.quadric(c), T = QD.trace(Qd, c.plane, c.k), W = 3;
  const params = QD.parametrization(Qd, W).map((p) => { const samples = []; for (let i = 0; i < 12; i++) { const u = p.u[0] + (p.u[1] - p.u[0]) * rnd(), v = p.v[0] + (p.v[1] - p.v[0]) * rnd(); samples.push(p.f(u, v)); } return samples; }).flat();
  const mesh = QD.parametrization(Qd, W).map((p) => paramSurface(p.f, p.u, p.v, 16, 12, { box: { x: [-W, W], y: [-W, W], z: [-W, W] } }));
  const meshPts = []; for (const m of mesh) for (let i = 0; i < m.positions.length; i += 3 * 7) meshPts.push([m.positions[i], m.positions[i + 1], m.positions[i + 2]]);
  const tp = QD.tracePolylines(T, W, 40).map((pp) => QD.lift(T, pp)).flat().filter((_, i) => i % 5 === 0);
  return { ...c, type: Qd.type, equation: QD.equationText(Qd), trace: { type: T.type, E: T.E.toInput(), A: T.A.toInput(), B: T.B.toInput(), semi: T.semi ? T.semi.map(rootOut) : null, slope: T.slope ? rootOut(T.slope) : null, along: T.along || null, vertex: T.vertex ? T.vertex.toInput() : null, c2: T.c2 ? T.c2.toInput() : null, offset: T.offset ? rootOut(T.offset) : null, u: T.u, v: T.v }, params, meshPts, tracePts: tp };
});

// ---------------------------------------------------------------- A2: domains of drawn surfaces (with clipping)
const surf = ['4 - x^2 - y^2', 'sqrt(9 - x^2 - y^2)', 'ln(x - y)', '1/(x^2 + y^2)', 'sin(x)*cos(y)', '1 - x/2 - y/3', 'sqrt(x^2 + y^2)', '(x^2 - y^2)/(x^2 + y^2)', 'sqrt(x*y)', '1/(x - y)', 'asin(x/2)', 'ln(4 - x^2) + sqrt(y)'];
out.surfaces = surf.map((src) => {
  const F = S.fromText(src, ['x', 'y']), f = S.compileFloat(F), W = 3, Z = 3;
  const g = sampleGraph(f, { x: [-W, W], y: [-W, W] }, 32, { zWindow: [-Z, Z], domain: F });
  const m = gridSurface(g, { clipZ: [-Z, Z] }), verts = [];
  for (let i = 0; i < m.positions.length; i += 3) verts.push([m.positions[i], m.positions[i + 1], m.positions[i + 2]]);
  return { src, W, Z, conditions: F.conditions.map((c) => ({ rel: c.rel, expr: S.text(c.expr) })), verts };
});

// ---------------------------------------------------------------- A4: level surfaces, critical points
const LS = [['x^2 + y^2 + z^2', 4, 1], ['x^2/4 + y^2 + z^2/2', 1, 1], ['((x-1.5)^2+y^2+z^2)*((x+1.5)^2+y^2+z^2)', 1, 2], ['x^2 + y^2 + z^2', -1, 0], ['x^2 + y^2 - z^2', 0, null], ['x^2 + y^2 - z^2', 1, 1], ['1/x', 1, 1], ['sqrt(4 - x^2 - y^2 - z^2)', 1, 1]];
out.levelSurfaces = LS.map(([src, c, comps]) => {
  const F = S.fromText(src, ['x', 'y', 'z']), r = levelSurface(S.compileFloat(F), { x: [-3, 3], y: [-3, 3], z: [-3, 3] }, 25, c);
  const v = []; for (let i = 0; i < r.positions.length; i += 3 * 3) v.push([r.positions[i], r.positions[i + 1], r.positions[i + 2]]);
  return { src, c, expectComponents: comps, components: r.stats.components, triangles: r.stats.triangles, unresolved: r.stats.unresolved, excluded: r.stats.excluded, maxResidual: r.stats.maxResidual, verts: v };
});
const CP = ['2*exp(-((x-1)^2+y^2)) + 2*exp(-((x+1)^2+y^2))', 'x^2 - y^2', 'x^2 + y^2', 'sin(x)*sin(y)', 'x^3 - 3*x + y^2'];
out.critical = CP.map((src) => ({ src, points: criticalPoints(S.fromText(src, ['x', 'y']), { x: [-3, 3], y: [-3, 3] }).map((q) => ({ p: q.p, value: q.value, kind: q.kind })) }));
out.contours = ['x^2 - y^2', '2*exp(-((x-1)^2+y^2)) + 2*exp(-((x+1)^2+y^2))'].map((src) => { const F = S.fromText(src, ['x', 'y']), f = S.compileFloat(F), g = sampleGraph(f, { x: [-3, 3], y: [-3, 3] }, 48, { domain: F }), lv = [0, 0.5, 1, 1.4715177646857693]; return { src, levels: lv, segs: contours(f, g, lv).map((L) => L.flat().filter((_, i) => i % 3 === 0)) }; });

// ---------------------------------------------------------------- A5–A7: curves
const CUR = [
  { r: ['cos(t)', 'sin(t)', 't/4'], ab: ['0', '4*pi'], exactL: 'sqrt(17)*pi' }, { r: ['t', 't^2', '(2/3)*t^3'], ab: ['0', '1'], exactL: '5/3' },
  { r: ['2*t', 't^2', 'ln(t)'], ab: ['1', 'e'], exactL: 'exp(2)' }, { r: ['3*cos(t)', '3*sin(t)', '0'], ab: ['0', '4*pi'], exactL: '12*pi' },
  { r: ['t^2', 't^3', '0'], ab: ['-1', '1'], exactL: '2*(13*sqrt(13) - 8)/27' }, { r: ['(2 + cos(3*t))*cos(2*t)', '(2 + cos(3*t))*sin(2*t)', 'sin(3*t)'], ab: ['0', '2*pi'] },
  { r: ['t', 't^2', 't^3'], ab: ['-1.2', '1.2'] }, { r: ['cos(t)', 'sin(t)', '1 - sin(t)'], ab: ['0', '2*pi'] }, { r: ['t', '1 + 2*t', '3 - t'], ab: ['-2', '2'] },
  { r: ['t', 't^2', '0'], ab: ['-1.5', '1.5'] }, { r: ['cos(t^2)', 'sin(t^2)', '0'], ab: ['0', '2.5'] }, { r: ['2*cos(3*t/2)', '2*sin(3*t/2)', '0'], ab: ['0', '4*pi/3'] },
];
const term = () => pick(['t', 't^2', 't^3', 'sin(t)', 'cos(t)', 'exp(t/3)', 'sin(2*t)', 'cos(3*t)', '(1 + t^2)', 'atan(t)']);
for (let i = 0; i < 200; i++) CUR.push({ r: [0, 1, 2].map(() => `${int(1, 3)}*${term()}${pick(['', ` + ${term()}`, ` - ${int(1, 2)}*${term()}`])}`), ab: [String(int(-2, 0)), String(int(1, 2))], generated: true });
out.curves = CUR.map((c) => {
  const C = curve(c.r), [a, b] = c.ab.map((s) => S.toFloat(coordinate(s).node, {})), Ac = acceleration(C);
  const ts = ['1/2', '1', '-1/3', '2/3', '0'].filter((s) => { const v = S.toFloat(coordinate(s).node, {}); return v >= a && v <= b; }).slice(0, 3);
  const vals = ts.map((t) => { const I = at(C, t); const g = (r) => ({ kind: r.kind, text: r.node ? S.text(r.node) : null, value: Number.isFinite(r.value) ? r.value : null }); return { t, speed: g(I.speed), curvature: g(I.curvature), torsion: g(I.torsion), aT: g(valueAt(Ac.aT, { t })), aN: g(valueAt(Ac.aN, { t })) }; });
  const frames = []; for (let i = 0; i < 6; i++) { const t = a + (b - a) * (i + 0.5) / 6, fr = frame(C, t); if (fr) frames.push({ t, T: fr.T, N: fr.N, B: fr.B, aT: fr.aT, aN: fr.aN, acc: C.rpp(t) }); }
  const L = length(C, a, b), reparam = c.generated ? null : (() => { const C2 = curve(c.r.map((s) => s.replace(/(?<![A-Za-z])t(?![A-Za-z])/g, '(2*t)'))), L2 = length(C2, a / 2, b / 2); const C3 = curve(c.r.map((s) => s.replace(/(?<![A-Za-z])t(?![A-Za-z])/g, '(-t)'))), L3 = length(C3, -b, -a); return { double: L2.value ?? null, reverse: L3.value ?? null }; })();
  const poly = [1, 4, 16, 64].map((n) => { let s = 0, prev = C.r(a); for (let i = 1; i <= n; i++) { const p = C.r(a + (b - a) * i / n); s += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]); prev = p; } return { n, L: s }; });
  return { r: c.r, ab: c.ab, a, b, exactL: c.exactL || null, generated: !!c.generated, d1: C.d1.map((d) => S.text(d.expr)), d2: C.d2.map((d) => S.text(d.expr)), values: vals, frames, length: { kind: L.kind, value: L.value ?? null, error: L.error ? L.error.value : null, lower: L.lowerBound ? L.lowerBound.value : null }, reparam, poly };
});

// ---------------------------------------------------------------- A8: coordinates
const special = ['0', '1', '-1', '2', 'sqrt(2)', 'sqrt(3)', '-sqrt(3)', '1/2', '-3'];
const coordCases = [['1', '1', 'sqrt(2)'], ['0', '0', '-3'], ['-1', 'sqrt(3)', '0'], ['0', '0', '0'], ['1', '2', '2'], ['0', '-2', '0'], ['-1', '-1', '0']];
for (let i = 0; i < 120; i++) coordCases.push([pick(special), pick(special), pick(special)]);
const show = (v) => (v.undefined ? { undefined: true } : v.node ? { text: S.text(v.node), value: v.value, special: !!v.special } : { value: v.value, approx: true });
out.coords = coordCases.map((p) => { const o = CO.fromCartesian(p.map((s) => coordinate(s).node)); return { p, r: show(o.r), theta: show(o.theta), z: show(o.z), rho: show(o.rho), phi: show(o.phi), back: CO.reconstruct(o) }; });
const cylS = [['sqrt(2)', 'pi/4', 'sqrt(2)'], ['2', '3*pi/4', '1'], ['1', '9*pi/4', '0'], ['0', '1', '5']], sphS = [['2', 'pi/4', 'pi/4'], ['2', 'pi/3', 'pi/6'], ['3', '1', '2'], ['1', '0', 'pi'], ['0', '1', '1']];
out.fromCyl = cylS.map((v) => { const o = CO.fromCylindrical(v.map((s) => coordinate(s).node)); return { v, xyz: o.cartesian.map((c) => S.text(c.node)), rho: S.text(o.rho.node), phi: show(o.phi), theta: show(o.theta) }; });
out.fromSph = sphS.map((v) => { const o = CO.fromSpherical(v.map((s) => coordinate(s).node)); return { v, xyz: o.cartesian.map((c) => S.text(c.node)), r: S.text(o.r.node), theta: show(o.theta) }; });
out.refused = [['cyl', ['-1', '0', '0']], ['sph', ['1', '0', '4']], ['sph', ['-2', '0', '1']]].map(([sys, v]) => ({ sys, v, error: (sys === 'cyl' ? CO.fromCylindrical : CO.fromSpherical)(v.map((s) => coordinate(s).node)).error || null }));
const rt = []; for (let i = 0; i < 1000; i++) { const p = [int(-500, 500) / 100, int(-500, 500) / 100, int(-500, 500) / 100]; const o = CO.fromCartesian(p.map((x) => coordinate(Q.parse(x.toFixed(2)).toInput()).node)); rt.push({ p, r: o.r.value, theta: o.theta.undefined ? null : o.theta.value, rho: o.rho.value, phi: o.phi.undefined ? null : o.phi.value }); }
out.roundTrips = rt;

// ---------------------------------------------------------------- the activities' closed forms
out.mountain = [[2, 1], [1.5, 1.5], [3, 0.9], [2, 0.5], [1, 2]].map(([h, d]) => { const s = mountainState({ h, d, c: 1, px: 0.5, py: 0.5, pick: 'A' }); return { h, d, peak: s.peak, peakX: s.peakX, saddle: Number.isFinite(s.saddle) ? s.saddle : null, near: s.near, far: s.far, sA: s.sA, sB: s.sB }; });
out.helix = [];
for (const [a, b] of [[1, 0.25], [1, 1], [2, 0.5], [3, -2], [0.5, 0]]) for (const kind of ['steady', 'speeding']) for (const t of [0.5, 1, 2.5]) out.helix.push({ a, b, kind, t, ...helixState({ a, b, t, kind }) });

process.stdout.write(JSON.stringify(out));

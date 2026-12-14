// Exports the Calculo 3D engine's answers for the Milestone 3C explorers (C1–C7) and their two activities, for the
// independent check in calc3c_check.py (SymPy and mpmath, which share no code with the engine). Usage:
//   node tools/verify/calc3c-export.mjs > /tmp/calc3c.json
// Seed 20261214. Everything is computed by the modules the pages use: calc/poly.js (exact integrals), calc/regions.js
// and calc/cubature.js (through calc3d/integral-jobs.js, exactly as the pages' worker runs them), calc3d/intcalc.js
// (Riemann sums, the sign of det J, overlaps, measured areas, symmetry) and the activities' simulations. The
// examples (presets) are copied from the page modules; the checker verifies their stated facts independently.
import * as S from '../../assets/kv/calc/sym.js';
import * as P from '../../assets/kv/calc/poly.js';
import { Q } from '../../assets/kv/la/rational.js';
import { parseRegion, sameRegion, checkRegion, SYSTEMS, pythagoras, labelOf, decide } from '../../assets/kv/calc/regions.js';
import { provedSign, polyOf as bernPoly } from '../../assets/kv/calc/bernstein.js';
import { runIntegralJob } from '../../assets/kv/calc3d/integral-jobs.js';
import { valueAt } from '../../assets/kv/calc/evaluate.js';
import * as IC from '../../assets/kv/calc3d/intcalc.js';
import { readNumber } from '../../assets/kv/calc3d/explorer.js';
import { order2State } from '../../assets/kv/learn/sims/order2.js';
import { unwrapState } from '../../assets/kv/learn/sims/unwrap.js';

let seed = 20261214;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];
const rat = (lo, hi, dens = [1, 2, 3, 4]) => { const d = pick(dens); const n = int(lo * d, hi * d); return d === 1 ? String(n) : `${n}/${d}`; };
const out = { meta: { seed: 20261214, generatedBy: 'tools/verify/calc3c-export.mjs' } };
const kp = (x) => (x instanceof P.KP ? x.toJSON() : null);
// an integral through the pages' own job runner
function job(items) { const it = runIntegralJob({ items }); for (;;) { const s = it.next(); if (s.done) return Object.fromEntries(s.value.items.map((r) => [r.key, r.result])); } }
const R = (r) => (r ? { kind: r.kind, value: Number.isFinite(r.value) ? r.value : null, kp: r.kp || null, text: r.text || null, estimate: r.error ? r.error.value : null, bound: r.bound || null, conditional: !!r.conditional, validity: r.validity || null, label: r.kind ? labelOf(r) : null, refused: !!r.refused, improper: !!r.improper, witness: r.witness || null, reason: r.reason || null, edge: r.edge || null, unsettled: r.unsettled || null, overlap: !!r.overlap, numeric: r.numeric ? R(r.numeric) : null } : null);
const one = (spec, f, opts = {}) => R(job([{ key: 'a', spec, f, opts }]).a);

// random polynomials that both the engine and SymPy read
function polyText(vars, deg, density = 0.5) {
  const terms = [], mono = (e) => e.map((k, i) => (k ? (k === 1 ? vars[i] : `${vars[i]}^${k}`) : '')).filter(Boolean).join('*');
  const rec = (pre, i, left) => { if (i === vars.length) { if (rnd() < density) { const m = mono(pre), c = int(-4, 4) || 1; terms.push(m ? `${c}*${m}` : String(c)); } return; } for (let k = 0; k <= left; k++) rec([...pre, k], i + 1, left - k); };
  rec([], 0, deg);
  return terms.length ? terms.join(' + ') : vars.join('*');
}

// ---------------------------------------------------------------- 1. ∫ cos^m sin^n over angles at multiples of π/12
out.trig = [];
for (let k = 0; k < 70; k++) { const m = int(0, 6), n = int(0, 6), a = int(-12, 24), b = int(-12, 30); out.trig.push({ m, n, a, b, kp: P.trigDefinite(m, n, a, b).toJSON() }); }

// ---------------------------------------------------------------- 2. exact integrals over standard shapes
const V2 = ['x', 'y'], V3 = ['x', 'y', 'z'], polyOf = (t, vars) => P.fromSym(S.fromText(t, vars).expr, Object.fromEntries(vars.map((v) => [v, P.Poly.variable(vars, v)])), vars).poly;
out.shapes = [];
for (let k = 0; k < 14; k++) { const f = polyText(V2, int(1, 4)), b = [[rat(-2, 1), rat(1, 3)], [rat(-2, 1), rat(1, 3)]]; out.shapes.push({ kind: 'box2', f, bounds: b, kp: kp(P.box(polyOf(f, V2), b)) }); }
for (let k = 0; k < 8; k++) { const f = polyText(V3, int(1, 3)), b = [[rat(-1, 0), rat(1, 2)], [rat(-1, 0), rat(1, 2)], [rat(-1, 0), rat(1, 2)]]; out.shapes.push({ kind: 'box3', f, bounds: b, kp: kp(P.box(polyOf(f, V3), b)) }); }
for (let k = 0; k < 14; k++) { const f = polyText(V2, int(1, 4)), T = [0, 1, 2].map(() => [rat(-2, 2), rat(-2, 2)]); out.shapes.push({ kind: 'triangle', f, verts: T, kp: kp(P.simplex(polyOf(f, V2), T)) }); }
for (let k = 0; k < 10; k++) {   // simple polygons: vertices around a centre at increasing angles, rational coordinates
  const f = polyText(V2, int(1, 3)), n = int(4, 7), angles = Array.from({ length: n }, (_, i) => (2 * Math.PI * (i + 0.2 + 0.6 * rnd())) / n);
  const verts = angles.map((t) => { const r = 1 + rnd(); return [String(Math.round(r * Math.cos(t) * 4)) + '/4', String(Math.round(r * Math.sin(t) * 4)) + '/4']; });
  out.shapes.push({ kind: 'polygon', f, verts: rnd() < 0.5 ? verts : verts.slice().reverse(), kp: kp(P.polygon(polyOf(f, V2), verts)) });
}
for (let k = 0; k < 8; k++) { const f = polyText(V3, int(1, 3)), T = [0, 1, 2, 3].map(() => [rat(-1, 2), rat(-1, 2), rat(-1, 2)]); out.shapes.push({ kind: 'tetra', f, verts: T, kp: kp(P.simplex(polyOf(f, V3), T)) }); }
{ const cube = [[[0,0,0],[0,1,0],[1,1,0]],[[0,0,0],[1,1,0],[1,0,0]],[[0,0,1],[1,0,1],[1,1,1]],[[0,0,1],[1,1,1],[0,1,1]],[[0,0,0],[1,0,0],[1,0,1]],[[0,0,0],[1,0,1],[0,0,1]],[[0,1,0],[0,1,1],[1,1,1]],[[0,1,0],[1,1,1],[1,1,0]],[[0,0,0],[0,0,1],[0,1,1]],[[0,0,0],[0,1,1],[0,1,0]],[[1,0,0],[1,1,0],[1,1,1]],[[1,0,0],[1,1,1],[1,0,1]]].map((f) => f.map((p) => p.map(String)));
  for (let k = 0; k < 4; k++) { const f = polyText(V3, int(1, 3)); out.shapes.push({ kind: 'polytope', f, faces: cube, kp: kp(P.polytope(polyOf(f, V3), cube)) }); } }

// ---------------------------------------------------------------- 3. integrals over regions (exact and numerical)
out.regions = [];
const add = (area, name, spec, f, opts = {}) => out.regions.push({ area, name, spec, f, opts, result: one(spec, f, opts) });
const C2 = (order, bounds) => ({ system: 'cartesian2', order, bounds }), C3c = (order, bounds) => ({ system: 'cartesian3', order, bounds });
const PO = (b) => ({ system: 'polar', order: ['r', 'theta'], bounds: b }), CY = (b) => ({ system: 'cylindrical', order: ['z', 'r', 'theta'], bounds: b }), SP = (b) => ({ system: 'spherical', order: ['rho', 'phi', 'theta'], bounds: b });
// random exact cases: Cartesian with polynomial bounds, and polar, cylindrical, spherical with angles at multiples of π/12
for (let k = 0; k < 12; k++) { const a = rat(-1, 0), b = rat(1, 2), g = pick(['x^2', 'x', '0', '-x', 'x^2 - 1']), w = pick(['1', 'x^2 + 1', '2', 'x^2 + x + 1']); add('random', `type I ${k}`, C2(['y', 'x'], { y: [g, `${g} + ${w}`], x: [a, b] }), polyText(V2, int(1, 3))); }
for (let k = 0; k < 6; k++) { const g = pick(['0', 'y^2']), w = pick(['1', 'y + 1']); add('random', `type II ${k}`, C2(['x', 'y'], { x: [g, `${g} + ${w}`], y: [rat(-1, 0), rat(1, 2)] }), polyText(V2, int(1, 3))); }
for (let k = 0; k < 10; k++) { const t0 = int(-6, 6), t1 = t0 + int(1, 24), c = pick(['1', '2', '1 + cos(theta)/2', '2 + sin(theta)', '1 + cos(2theta)/3']); add('random', `polar ${k}`, PO({ r: ['0', c], theta: [`${t0}*pi/12`, `${t1}*pi/12`] }), polyText(['x', 'y'], int(0, 2))); }
for (let k = 0; k < 6; k++) { add('random', `cylindrical ${k}`, CY({ z: [pick(['0', 'r', 'r^2']), pick(['2', '3', 'r + 2'])], r: ['0', pick(['1', '1 + cos(theta)/2'])], theta: ['0', `${int(6, 24)}*pi/12`] }), polyText(V3, int(0, 2))); }
for (let k = 0; k < 6; k++) { const p1 = int(1, 12); add('random', `spherical ${k}`, SP({ rho: ['0', pick(['1', '2'])], phi: ['0', `${p1}*pi/12`], theta: ['0', `${int(6, 24)}*pi/12`] }), polyText(V3, int(0, 2))); }
for (let k = 0; k < 6; k++) { add('random', `cartesian3 ${k}`, C3c(['z', 'y', 'x'], { z: ['0', pick(['1 - x - y', '1 + x*y', 'x + y + 1'])], y: ['0', pick(['1 - x', 'x', '1'])], x: ['0', '1'] }), polyText(V3, int(1, 2))); }
// numerical cases (not polynomials): checked against mpmath (or SymPy's exact value) by the checker
for (const [name, spec, f] of [
  ['exp over a square', C2(['y', 'x'], { y: ['0', '1'], x: ['0', '1'] }), 'exp(x + y)'],
  ['sin cos', C2(['y', 'x'], { y: ['0', 'pi/2'], x: ['0', 'pi'] }), 'sin(x)*cos(y)'],
  ['under a dome', C2(['y', 'x'], { y: ['-1', '1'], x: ['-1', '1'] }), 'sqrt(4 - x^2 - y^2)'],
  ['type II with a root', C2(['x', 'y'], { x: ['y', 'sqrt(y)'], y: ['0', '1'] }), 'x*y'],
  ['quarter disc', C2(['y', 'x'], { y: ['0', 'sqrt(1 - x^2)'], x: ['0', '1'] }), 'x'],
  ['disc area', C2(['y', 'x'], { y: ['-sqrt(1 - x^2)', 'sqrt(1 - x^2)'], x: ['-1', '1'] }), '1'],
  ['e^(x^2) triangle', C2(['y', 'x'], { y: ['0', 'x'], x: ['0', '1'] }), 'exp(x^2)'],
  ['e^(x^2) triangle, x inside', C2(['x', 'y'], { x: ['y', '1'], y: ['0', '1'] }), 'exp(x^2)'],
  ['log of a shifted point', C2(['y', 'x'], { y: ['0', '1'], x: ['0', '1'] }), 'ln(1 + x + y)'],
  ['a bump', C2(['y', 'x'], { y: ['-2', '2'], x: ['-2', '2'] }), 'exp(-(x^2 + y^2))'],
  ['polar hemisphere', PO({ r: ['0', '2'], theta: ['0', '2pi'] }), 'sqrt(4 - x^2 - y^2)'],
  ['polar bump', PO({ r: ['0', '2'], theta: ['0', '2pi'] }), 'exp(-(x^2 + y^2))'],
  ['polar log', PO({ r: ['1', '2'], theta: ['0', 'pi'] }), 'ln(x^2 + y^2)'],
  ['tetra exp', C3c(['z', 'y', 'x'], { z: ['0', '1 - x - y'], y: ['0', '1 - x'], x: ['0', '1'] }), 'exp(x + y + z)'],
  ['ball exp', SP({ rho: ['0', '1'], phi: ['0', 'pi'], theta: ['0', '2pi'] }), 'exp(-rho)'],
  ['shell 1/rho^2', SP({ rho: ['1', '2'], phi: ['0', 'pi'], theta: ['0', '2pi'] }), '1/(x^2 + y^2 + z^2)'],
  ['cone in spherical', SP({ rho: ['0', '1/cos(phi)'], phi: ['0', 'pi/4'], theta: ['0', '2pi'] }), '1'],
  ['ball in cylindrical', CY({ z: ['-sqrt(1 - r^2)', 'sqrt(1 - r^2)'], r: ['0', '1'], theta: ['0', '2pi'] }), '1'],
  ['ice cream in cylindrical', CY({ z: ['sqrt(3)*r', 'sqrt(4 - r^2)'], r: ['0', '1'], theta: ['0', '2pi'] }), '1'],
  ['half ball z in cylindrical', CY({ z: ['0', 'sqrt(1 - r^2)'], r: ['0', '1'], theta: ['0', '2pi'] }), 'z'],
]) add('numeric', name, spec, f, { tol: spec.system.endsWith('3') || ['cylindrical', 'spherical'].includes(spec.system) ? 1e-8 : 1e-9 });
// refusals and region problems
for (const [name, spec, f] of [
  ['Fubini counterexample', C2(['y', 'x'], { y: ['0', '1'], x: ['0', '1'] }), '(x^2 - y^2)/(x^2 + y^2)^2'],
  ['ln y on the square', C2(['y', 'x'], { y: ['0', '1'], x: ['0', '1'] }), 'ln(y)'],
  ['1/r on the disc', PO({ r: ['0', '1'], theta: ['0', '2pi'] }), '1/sqrt(x^2 + y^2)'],
  ['1/x crossing', C2(['y', 'x'], { y: ['0', '1'], x: ['-1', '1'] }), '1/x'],
  ['bounds crossing', C2(['y', 'x'], { y: ['x^2', 'x'], x: ['0', '2'] }), '1'],
  ['negative r', PO({ r: ['-1', '1'], theta: ['0', '2pi'] }), '1'],
  ['phi beyond pi', SP({ rho: ['0', '1'], phi: ['0', '4'], theta: ['0', '2pi'] }), '1'],
]) add('refusal', name, spec, f);

// ---------------------------------------------------------------- 4. adversarial integrands on the unit square and cube
out.adversarial = [];
const unit2 = C2(['y', 'x'], { y: ['0', '1'], x: ['0', '1'] }), unit3 = C3c(['z', 'y', 'x'], { z: ['0', '1'], y: ['0', '1'], x: ['0', '1'] });
for (const [name, spec, f] of [
  ['narrow peak on the grid', unit2, 'exp(-10000*((x - 3/10)^2 + (y - 1/5)^2))'],
  ['narrow peak between samples', unit2, 'exp(-10000*((x - 3137/10000)^2 + (y - 2211/10000)^2))'],
  ['two peaks', unit2, 'exp(-4000*((x - 0.21)^2 + (y - 0.77)^2)) + exp(-4000*((x - 0.68)^2 + (y - 0.33)^2))'],
  ['fast oscillation', unit2, 'sin(50x)*cos(50y)'],
  ['oscillation near a point', unit2, 'sin(1/(x^2 + y^2 + 0.01))'],
  ['near singular', unit2, '1/sqrt(x^2 + y^2 + 0.000001)'],
  ['cancellation', unit2, '1000*(x - 1/2)*(y + 1) + exp(x*y)/1000'],
  ['peak in a cube', unit3, 'exp(-1000*((x - 0.31)^2 + (y - 0.47)^2 + (z - 0.6)^2))'],
]) out.adversarial.push({ name, spec, f, result: one(spec, f, { tol: 1e-9, maxEval: 1500000 }) });

// 3C.1: more adversarial integrands and regions — narrow singularities, narrow invalid regions, transcendental
// enclosures, near-zero integrals, cancellation, extreme scales. Each must be covered by its estimate and bound, or
// refused or unresolved; never a confident wrong number, never an unconditional bound on a condition only sampled.
const sq = C2(['y', 'x'], { y: ['0', '1'], x: ['0', '1'] });
for (const [name, spec, f, opts] of [
  ['singular point inside, on a grid line', sq, '1/sqrt((x - 1/2)^2 + (y - 1/4)^2)'],
  ['singular point inside, between samples', sq, '1/sqrt((x - 0.31415)^2 + (y - 0.27183)^2)'],
  ['near-singular spike, defined everywhere', sq, '1/((x - 0.31415)^2 + (y - 0.27183)^2 + 0.000001)'],
  ['log spike, defined everywhere', sq, 'ln((x - 0.31415)^2 + (y - 0.27183)^2 + 0.000000000001)'],
  ['narrow invalid disc, radius 10^-3', sq, 'sqrt((x - 0.3)^2 + (y - 0.4)^2 - 0.000001)'],
  ['narrow invalid disc, radius 10^-5', sq, 'sqrt((x - 0.31415)^2 + (y - 0.27183)^2 - 0.0000000001)'],
  ['narrow invalid strip', sq, 'sqrt(abs(x - 0.6180339) + 0.0000001 - 0.0000002)'],
  ['touches zero at an interior point', sq, 'sqrt((x - 0.31415)^2 + (y - 0.27183)^2)'],
  ['asin at its limit on the edge', C2(['y', 'x'], { y: ['0', '1'], x: ['-1', '1'] }), 'asin(x)*y'],
  ['transcendental: exp(sin(10x))cos(y)', sq, 'exp(sin(10x))*cos(y)'],
  ['transcendental: atan(20(x - y))', sq, 'atan(20*(x - y))'],
  ['transcendental: tan near its pole', C2(['y', 'x'], { y: ['0', '1'], x: ['0', '1.5'] }), 'tan(x)*y'],
  ['tan across its pole', C2(['y', 'x'], { y: ['0', '1'], x: ['1', '2'] }), 'tan(x)'],
  ['near-zero: sin(2πx)sin(2πy)', sq, 'sin(2*pi*x)*sin(2*pi*y)'],
  ['near-zero: (x - 1/2)e^y', sq, '(x - 1/2)*exp(y)'],
  ['cancellation: 10^8(x - 1/2) + 10^-8 e^(xy)', sq, '100000000*(x - 1/2) + exp(x*y)/100000000'],
  ['cancellation: (1 + 10^-10 e^x) - 1', sq, '(1 + exp(x)/10000000000) - 1'],
  ['extreme scale: 10^150 e^(x + y)', sq, '10^150*exp(x + y)'],
  ['extreme scale: 10^-150 e^(x + y)', sq, '10^(-150)*exp(x + y)'],
  ['extreme scale: a 10^-6 square', C2(['y', 'x'], { y: ['0', '1/1000000'], x: ['0', '1/1000000'] }), 'exp(1000000*(x + y))'],
  ['extreme scale: a 10^6 square', C2(['y', 'x'], { y: ['0', '1000000'], x: ['0', '1000000'] }), 'exp(-(x + y)/1000000)'],
  ['3D: narrow invalid ball', C3c(['z', 'y', 'x'], { z: ['0', '1'], y: ['0', '1'], x: ['0', '1'] }), 'sqrt((x - 0.3)^2 + (y - 0.4)^2 + (z - 0.5)^2 - 0.0001)'],
]) out.adversarial.push({ name, spec, f, result: one(spec, f, { tol: 1e-9, maxEval: 1500000, ...(opts || {}) }) });

// 3C.1: improper integrals are not evaluated, and their refusal must not claim divergence. The checker classifies each
// with SymPy: some converge, some diverge, some have a removable gap.
out.improper = [];
for (const [name, kind, spec, f] of [
  ['ln y on the square (converges to −1)', 'converges', sq, 'ln(y)'],
  ['1/√x on the square (converges to 2)', 'converges', sq, '1/sqrt(x)'],
  ['1/r on the unit disc (converges to 2π)', 'converges', PO({ r: ['0', '1'], theta: ['0', '2pi'] }), '1/sqrt(x^2 + y^2)'],
  ['1/x² on the square (diverges)', 'diverges', sq, '1/x^2'],
  ['1/(x² + y²) on the disc (diverges)', 'diverges', PO({ r: ['0', '1'], theta: ['0', '2pi'] }), '1/(x^2 + y^2)'],
  ['sin(x)/x on the square (removable at x = 0)', 'removable', sq, 'sin(x)/x'],
  ['(x² − y²)/(x − y) on the square (removable on the diagonal)', 'removable', sq, '(x^2 - y^2)/(x - y)'],
]) out.improper.push({ name, kind, spec, f, result: one(spec, f) });

// 3C.1: region validity — how each check was established, for regions of every kind
out.validity = [];
for (const [name, spec] of [
  ['lens y from x² to x', C2(['y', 'x'], { y: ['x^2', 'x'], x: ['0', '1'] })], ['lens x from y to √y', C2(['x', 'y'], { x: ['y', 'sqrt(y)'], y: ['0', '1'] })],
  ['quarter disc', C2(['y', 'x'], { y: ['0', 'sqrt(1 - x^2)'], x: ['0', '1'] })], ['disc', C2(['y', 'x'], { y: ['-sqrt(1 - x^2)', 'sqrt(1 - x^2)'], x: ['-1', '1'] })],
  ['triangle', C2(['y', 'x'], { y: ['0', 'x'], x: ['0', '1'] })], ['tent', C2(['y', 'x'], { y: ['x^2', '2 - x'], x: ['0', '1'] })],
  ['cardioid', PO({ r: ['0', '1 + cos(theta)'], theta: ['0', '2pi'] })], ['petal', PO({ r: ['0', 'sin(2theta)'], theta: ['0', 'pi/2'] })],
  ['circle through the origin', PO({ r: ['0', '2cos(theta)'], theta: ['-pi/2', 'pi/2'] })], ['tetrahedron', C3c(['z', 'y', 'x'], { z: ['0', '1 - x - y'], y: ['0', '1 - x'], x: ['0', '1'] })],
  ['ice-cream cone', CY({ z: ['sqrt(3)*r', 'sqrt(4 - r^2)'], r: ['0', '1'], theta: ['0', '2pi'] })], ['ball', SP({ rho: ['0', '1'], phi: ['0', 'pi'], theta: ['0', '2pi'] })],
  ['cone in spherical', SP({ rho: ['0', '1/cos(phi)'], phi: ['0', 'pi/4'], theta: ['0', '2pi'] })], ['wedge 0 ≤ z ≤ y', C3c(['z', 'y', 'x'], { z: ['0', 'y'], y: ['0', '1'], x: ['0', '2'] })],
  ['bounds crossing (not a region)', C2(['y', 'x'], { y: ['x^2', 'x'], x: ['0', '2'] })],
]) { const c = checkRegion(parseRegion(spec).region); out.validity.push({ name, spec, ok: c.ok, validity: c.validity || null, notes: c.notes, results: { one: one(spec, '1'), exp: one(spec, spec.system === 'cartesian2' || spec.system === 'polar' ? 'exp(-(x^2 + y^2))' : 'exp(-(x^2 + y^2 + z^2))') } }); }

// 3C.1: the exact sign proofs (bernstein.js) on random polynomials over the unit square: true must be right (the
// checker proves it with SymPy), false comes with a negative corner value
out.bernstein = [];
{ // its own random numbers, so that the cases after it are those of 3C
  const saved = seed; seed = 20261215;
for (let k = 0; k < 40; k++) {
  const deg = int(1, 4), t = polyText(['u0', 'u1'], deg, 0.6), shift = rat(-1, 3, [1, 2, 4, 8]), txt = `(${t})^2 + ${shift}*(u0 - u0^2)`;
  const p = bernPoly(S.fromText(txt, ['u0', 'u1']).expr, ['u0', 'u1'], P.fromSym);
  if (p) out.bernstein.push({ text: txt, proved: provedSign(p), strict: provedSign(p, { strict: true }) });
}
  seed = saved;
}
for (const txt of ['u0 - u0^2', '4u0*u1*(1 - u0)*(1 - u1)', '(u0 - 1/2)^2', '(u0 - 1/3)^2', '(u0 - 1/2)^2 + (u1 - 1/2)^2 - 1/1000000', 'u0^3 - u0^2/2 + u0/16', '1 + u0*u1 - u0 - u1']) {
  const p = bernPoly(S.fromText(txt, ['u0', 'u1']).expr, ['u0', 'u1'], P.fromSym);
  out.bernstein.push({ text: txt, proved: provedSign(p), strict: provedSign(p, { strict: true }) });
}

// ---------------------------------------------------------------- 5. scale: integrands times 10^±k, regions stretched by L
out.scale = [];
for (const [name, spec, f] of [['exp', unit2, 'exp(x + y)'], ['xy', C2(['y', 'x'], { y: ['x^2', 'x'], x: ['0', '1'] }), 'x*y'], ['polar bump', PO({ r: ['0', '1'], theta: ['0', '2pi'] }), 'exp(-(x^2 + y^2))'], ['tetra exp', C3c(['z', 'y', 'x'], { z: ['0', '1 - x - y'], y: ['0', '1 - x'], x: ['0', '1'] }), 'exp(x + y + z)']]) {
  const base = one(spec, f, { tol: 1e-9 });
  for (const k of [-14, -7, 7, 14]) out.scale.push({ name, k, kind: 'integrand', base, result: one(spec, `10^(${k})*(${f})`, { tol: 1e-9 }) });
}
for (const L of ['1/1000', '1000']) {   // the unit square stretched by L, the integrand read at (x/L, y/L): the integral scales by L²
  const spec = C2(['y', 'x'], { y: ['0', L], x: ['0', L] });
  out.scale.push({ name: 'stretched exp', L, kind: 'region', base: one(unit2, 'exp(x + y)', { tol: 1e-9 }), result: one(spec, `exp(x/(${L}) + y/(${L}))`, { tol: 1e-9 }) });
}

// ---------------------------------------------------------------- 6. C1: Riemann sums
out.c1 = [];
const c1presets = [['x^2 + y^2', ['0', '2', '0', '2']], ['6 - x - 2y', ['0', '2', '0', '1']], ['x*y', ['-1', '2', '-1', '1']], ['x^2 - y^2', ['-1', '1', '-1', '1']], ['exp(-(x^2 + y^2))', ['-2', '2', '-2', '2']], ['sin(x)*cos(y)', ['0', 'pi', '0', 'pi/2']], ['sqrt(4 - x^2 - y^2)', ['-1', '1', '-1', '1']]];
for (const [f, r] of [...c1presets, ...Array.from({ length: 6 }, () => [polyText(V2, int(1, 4)), [rat(-2, 0), rat(1, 2), rat(-2, 0), rat(1, 2)]])]) {
  const F = S.fromText(f, V2), fl = S.compileFloat(F), fp = P.fromSym(F.expr, { x: P.Poly.variable(V2, 'x'), y: P.Poly.variable(V2, 'y') }, V2).poly || null;
  const rect = Object.fromEntries(['a', 'b', 'c', 'd'].map((k, i) => [k, readNumber(r[i])]));
  const sums = [];
  for (const [m, n] of [[1, 1], [2, 3], [4, 4], [8, 8]]) for (const rule of ['ll', 'mid', 'ur']) { const s = IC.riemann({ fPoly: fp, f: fl, rect, m, n, rule }); sums.push({ m, n, rule, exact: s.exact, kp: s.exact ? s.kp.toJSON() : null, value: s.value }); }
  out.c1.push({ f, rect: r, sums, integral: one({ system: 'cartesian2', order: ['y', 'x'], bounds: { y: [r[2], r[3]], x: [r[0], r[1]] } }, f, { tol: 1e-9 }) });
}

// ---------------------------------------------------------------- 7. C2: both orders, the same-region checks
out.c2 = [];
const c2presets = [
  ['Between y = x² and y = x', 'x*y', [{ y: ['x^2', 'x'], x: ['0', '1'] }], [{ x: ['y', 'sqrt(y)'], y: ['0', '1'] }], true],
  ['Easy one way', 'exp(x^2)', [{ y: ['0', 'x'], x: ['0', '1'] }], [{ x: ['y', '1'], y: ['0', '1'] }], true],
  ['Quarter disc', 'x', [{ y: ['0', 'sqrt(1 - x^2)'], x: ['0', '1'] }], [{ x: ['0', 'sqrt(1 - y^2)'], y: ['0', '1'] }], true],
  ['Two pieces one way', '1', [{ y: ['x^2', '2 - x'], x: ['0', '1'] }], [{ x: ['0', 'sqrt(y)'], y: ['0', '1'] }, { x: ['0', '2 - y'], y: ['1', '2'] }], true],
  ['A mistake: swapping the letters', 'x*y', [{ y: ['x^2', 'x'], x: ['0', '1'] }], [{ x: ['y^2', 'y'], y: ['0', '1'] }], false],
  ['Triangle, investigation', '1', [{ y: ['0', 'x'], x: ['0', '1'] }], [{ x: ['y', '1'], y: ['0', '1'] }], true],
  ['Tent, investigation', '1', [{ y: ['0', 'x'], x: ['0', '1'] }, { y: ['0', '2 - x'], x: ['1', '2'] }], [{ x: ['y', '2 - y'], y: ['0', '1'] }], true],
  ['Tent, wrong split', '1', [{ y: ['0', 'x'], x: ['0', '1.5'] }, { y: ['0', '2 - x'], x: ['1', '2'] }], [{ x: ['y', '2 - y'], y: ['0', '1'] }], false],
];
for (const [name, f, A, B] of c2presets) {
  const pa = A.map((b) => parseRegion(C2(['y', 'x'], b)).region), pb = B.map((b) => parseRegion(C2(['x', 'y'], b)).region), same = sameRegion(pa, pb);
  out.c2.push({ name, f, yx: A, xy: B, same: same.same, mismatch: same.mismatch, tested: same.tested, yxResults: A.map((b) => one(C2(['y', 'x'], b), f, { tol: 1e-9 })), xyResults: B.map((b) => one(C2(['x', 'y'], b), f, { tol: 1e-9 })) });
}

// C2's illustration of Fubini's counterexample, one order at a time (computed in the worker on the page)
out.c2fubini = IC.fubiniSlices('(x^2 - y^2)/(x^2 + y^2)^2');

// ---------------------------------------------------------------- 8. C3, C4, C5: the explorers' examples, with and without the factor, in other systems
out.c3 = [];
for (const [name, f, b, cart] of [
  ['Unit disc', '1', { r: ['0', '1'], theta: ['0', '2pi'] }, { order: ['y', 'x'], bounds: { y: ['-sqrt(1-x^2)', 'sqrt(1-x^2)'], x: ['-1', '1'] } }],
  ['Hemisphere', 'sqrt(4 - x^2 - y^2)', { r: ['0', '2'], theta: ['0', '2pi'] }, null],
  ['Annulus', 'x^2 + y^2', { r: ['1', '2'], theta: ['0', '2pi'] }, null],
  ['Cardioid', '1', { r: ['0', '1 + cos(theta)'], theta: ['0', '2pi'] }, null],
  ['One petal', '1', { r: ['0', 'sin(2theta)'], theta: ['0', 'pi/2'] }, null],
  ['A bump', 'exp(-(x^2 + y^2))', { r: ['0', '2'], theta: ['0', '2pi'] }, { order: ['y', 'x'], bounds: { y: ['-sqrt(4-x^2)', 'sqrt(4-x^2)'], x: ['-2', '2'] } }],
  ['Circle through the origin', 'x', { r: ['0', '2cos(theta)'], theta: ['-pi/2', 'pi/2'] }, { order: ['y', 'x'], bounds: { y: ['-sqrt(2x-x^2)', 'sqrt(2x-x^2)'], x: ['0', '2'] } }],
  ['Twice around', '1', { r: ['0', '1'], theta: ['0', '4pi'] }, null],
]) out.c3.push({ name, f, b, cart, with: one(PO(b), f, { tol: 1e-9 }), without: one(PO(b), f, { tol: 1e-9, factor: false }), cartesian: cart ? one({ system: 'cartesian2', ...cart }, f, { tol: 1e-9 }) : null });
out.c4 = [];
const tet = { zyx: { z: ['0', '1 - x - y'], y: ['0', '1 - x'], x: ['0', '1'] }, zxy: { z: ['0', '1 - x - y'], x: ['0', '1 - y'], y: ['0', '1'] }, yzx: { y: ['0', '1 - x - z'], z: ['0', '1 - x'], x: ['0', '1'] }, yxz: { y: ['0', '1 - x - z'], x: ['0', '1 - z'], z: ['0', '1'] }, xzy: { x: ['0', '1 - y - z'], z: ['0', '1 - y'], y: ['0', '1'] }, xyz: { x: ['0', '1 - y - z'], y: ['0', '1 - z'], z: ['0', '1'] } };
const wedge = { zyx: { z: ['0', 'y'], y: ['0', '1'], x: ['0', '2'] }, zxy: { z: ['0', 'y'], x: ['0', '2'], y: ['0', '1'] }, yzx: { y: ['z', '1'], z: ['0', '1'], x: ['0', '2'] }, yxz: { y: ['z', '1'], x: ['0', '2'], z: ['0', '1'] }, xzy: { x: ['0', '2'], z: ['0', 'y'], y: ['0', '1'] }, xyz: { x: ['0', '2'], y: ['z', '1'], z: ['0', '1'] } };
for (const [name, f, orders] of [['Tetrahedron', 'x', tet], ['Wedge', 'z', wedge], ['Under a paraboloid', '1', { zyx: { z: ['0', '4 - x^2 - y^2'], y: ['-1', '1'], x: ['-1', '1'] }, zxy: { z: ['0', '4 - x^2 - y^2'], x: ['-1', '1'], y: ['-1', '1'] } }], ['Under z = 1 - x over a triangle', 'y', { zyx: { z: ['0', '1 - x'], y: ['0', 'x'], x: ['0', '1'] }, zxy: { z: ['0', '1 - x'], x: ['y', '1'], y: ['0', '1'] }, xzy: { x: ['y', '1 - z'], z: ['0', '1 - y'], y: ['0', '1'] } }], ['Exponential over the tetrahedron', 'exp(x + y + z)', { zyx: tet.zyx, xyz: tet.xyz }]]) {
  const res = {}; for (const [o, b] of Object.entries(orders)) res[o] = one(C3c(o.split(''), b), f, { tol: 1e-8 });
  out.c4.push({ name, f, orders, results: res });
}
out.c5 = [];
for (const [name, sys, f, b, other] of [
  ['Cylinder', 'cylindrical', '1', { z: ['0', '2'], r: ['0', '1'], theta: ['0', '2pi'] }, null],
  ['Cone', 'cylindrical', '1', { z: ['r', '1'], r: ['0', '1'], theta: ['0', '2pi'] }, { sys: 'spherical', b: { rho: ['0', '1/cos(phi)'], phi: ['0', 'pi/4'], theta: ['0', '2pi'] } }],
  ['Bowl: z', 'cylindrical', 'z', { z: ['r^2', '4'], r: ['0', '2'], theta: ['0', '2pi'] }, null],
  ['Ball', 'spherical', '1', { rho: ['0', '1'], phi: ['0', 'pi'], theta: ['0', '2pi'] }, { sys: 'cylindrical', b: { z: ['-sqrt(1 - r^2)', 'sqrt(1 - r^2)'], r: ['0', '1'], theta: ['0', '2pi'] } }],
  ['Ice-cream cone', 'spherical', '1', { rho: ['0', '2'], phi: ['0', 'pi/6'], theta: ['0', '2pi'] }, { sys: 'cylindrical', b: { z: ['sqrt(3)*r', 'sqrt(4 - r^2)'], r: ['0', '1'], theta: ['0', '2pi'] } }],
  ['Half ball: z', 'spherical', 'z', { rho: ['0', '1'], phi: ['0', 'pi/2'], theta: ['0', '2pi'] }, { sys: 'cylindrical', b: { z: ['0', 'sqrt(1 - r^2)'], r: ['0', '1'], theta: ['0', '2pi'] } }],
  ['Shell', 'spherical', '1/(x^2 + y^2 + z^2)', { rho: ['1', '2'], phi: ['0', 'pi'], theta: ['0', '2pi'] }, null],
  ['A cloud', 'spherical', 'exp(-rho)', { rho: ['0', '1'], phi: ['0', 'pi'], theta: ['0', '2pi'] }, null],
]) {
  const ord = sys === 'cylindrical' ? ['z', 'r', 'theta'] : ['rho', 'phi', 'theta'], spec = { system: sys, order: ord, bounds: b };
  out.c5.push({ name, sys, f, b, with: one(spec, f, { tol: 1e-8 }), without: one(spec, f, { tol: 1e-8, factor: false }), other: other ? { ...other, result: one({ system: other.sys, order: other.sys === 'cylindrical' ? ['z', 'r', 'theta'] : ['rho', 'phi', 'theta'], bounds: other.b }, f, { tol: 1e-8 }) } : null });
}

// ---------------------------------------------------------------- 9. C6: Jacobians, signs, overlaps, the change of variables
out.c6 = [];
const UV = ['u', 'v'];
const c6maps = [
  ['Polar coordinates', 'u*cos(v)', 'u*sin(v)', ['0', '1', '0', '2pi'], ['1/2', 'pi/4'], { system: 'cartesian2', order: ['y', 'x'], bounds: { y: ['-sqrt(1 - x^2)', 'sqrt(1 - x^2)'], x: ['-1', '1'] } }],
  ['Polar, twice around', 'u*cos(v)', 'u*sin(v)', ['0', '1', '0', '4pi'], ['1/2', 'pi/4'], { system: 'cartesian2', order: ['y', 'x'], bounds: { y: ['-sqrt(1 - x^2)', 'sqrt(1 - x^2)'], x: ['-1', '1'] } }],
  ['A linear map', '2u + v', 'u + 3v', ['0', '1', '0', '1'], ['1/2', '1/2'], null],
  ['A reflection and a stretch', 'v', '2u', ['0', '1', '0', '1'], ['1/2', '1/2'], null],
  ['A fold', 'u', 'v^2', ['-1', '1', '-1', '1'], ['1/2', '1/2'], { system: 'cartesian2', order: ['y', 'x'], bounds: { y: ['0', '1'], x: ['-1', '1'] } }],
  ['Singular, no fold', 'u^3', 'v', ['-1', '1', '0', '1'], ['1/2', '1/2'], { system: 'cartesian2', order: ['y', 'x'], bounds: { y: ['0', '1'], x: ['-1', '1'] } }],
  ['Squaring', 'u^2 - v^2', '2u*v', ['0', '1', '0', '1'], ['1/2', '1/2'], null],
];
for (let k = 0; k < 8; k++) c6maps.push([`random ${k}`, polyText(UV, int(1, 2), 0.6), polyText(UV, int(1, 2), 0.6), [rat(-1, 0), rat(1, 2), rat(-1, 0), rat(1, 2)], [rat(0, 1, [2, 4]), rat(0, 1, [2, 4])], null]);
for (const [name, xs, ys, d, p, image] of c6maps) {
  const X = S.fromText(xs, UV), Y = S.fromText(ys, UV), J = [[S.derivative(X, 'u'), S.derivative(X, 'v')], [S.derivative(Y, 'u'), S.derivative(Y, 'v')]];
  const det = pythagoras(S.sub(S.mul(J[0][0].expr, J[1][1].expr), S.mul(J[0][1].expr, J[1][0].expr)));
  const D = { u: [readNumber(d[0]), readNumber(d[1])], v: [readNumber(d[2]), readNumber(d[3])] };
  const tx = S.compileFloat(X), ty = S.compileFloat(Y), dJ = J.map((row) => row.map((e) => S.compileFloat({ expr: e.expr, conditions: [], variables: UV }, UV)));
  // 3C.1: the page gets these from the worker's 'jacobian' job (integral-jobs.js → intcalc.jacobianFacts), so the
  // export takes them from the same job, and records whether the direct calls give the same answers
  const jac = job([{ key: 'jac', jacobian: { x: xs, y: ys, d } }]).jac;
  const sign = jac.sign, overlap = jac.overlap;
  const viaJob = { kind: jac.kind, same: JSON.stringify(sign) === JSON.stringify(IC.jacobianSign(det, D)) && JSON.stringify(overlap) === JSON.stringify(IC.overlapSearch({ tx, ty, dJ, D, N: 32 })) };
  const pv = [readNumber(p[0]).value, readNumber(p[1]).value], detAt = valueAt({ expr: det, conditions: [], variables: UV }, { u: p[0], v: p[1] });
  const shrink = [4, 16, 64].map((k) => ({ k, area: IC.squareImage({ tx, ty }, pv, 1 / k).signed }));
  // as the page does: |det J| replaced by ±det J only where the sign is proved
  const proved = ['positive', 'negative', 'zero'].includes(sign.kind) || sign.proved;
  const absDet = proved && ['positive', 'singular+', 'zero'].includes(sign.kind) ? det : proved && ['negative', 'singular-'].includes(sign.kind) ? S.neg(det) : S.fn('abs', det);
  const ren = (e) => S.text(S.subst(e, { u: S.variable('x'), v: S.variable('y') }));
  const spec = { system: 'cartesian2', order: ['y', 'x'], bounds: { y: [d[2], d[3]], x: [d[0], d[1]] } };
  const f = 'x^2 + y';   // an integrand on T(D) for the change of variables (f(T) |det J|, with x and y renamed)
  const fT = S.mul(S.subst(S.fromText(f, ['x', 'y']).expr, { x: X.expr, y: Y.expr }), absDet);
  const r = job([{ key: 'abs', spec, f: ren(absDet) }, { key: 'sgn', spec, f: ren(det) }, { key: 'f', spec, f: ren(fT) }, ...(image ? [{ key: 'direct', spec: image, f }] : [])]);
  out.c6.push({ name, x: xs, y: ys, d, p, viaJob, det: S.text(det), detAt: { kind: detAt.kind, value: detAt.value, text: detAt.node ? S.text(detAt.node) : null }, sign, overlap, shrink, areaOnce: IC.areaOnce({ tx, ty, D }), f, image, abs: R(r.abs), sgn: R(r.sgn), cov: R(r.f), direct: image ? R(r.direct) : null });
}

// ---------------------------------------------------------------- 10. C7: mass, centres, symmetry
out.c7 = [];
const ORD = { cartesian2: ['y', 'x'], polar: ['r', 'theta'], cartesian3: ['z', 'y', 'x'], cylindrical: ['z', 'r', 'theta'], spherical: ['rho', 'phi', 'theta'] };
for (const [name, sys, f, b] of [
  ['Half disc', 'polar', '1', { r: ['0', '1'], theta: ['0', 'pi'] }], ['Triangle, density x', 'cartesian2', 'x', { y: ['0', 'x'], x: ['0', '1'] }],
  ['Quarter disc, density r', 'polar', 'r', { r: ['0', '1'], theta: ['0', 'pi/2'] }], ['Cardioid', 'polar', '1', { r: ['0', '1 + cos(theta)'], theta: ['0', '2pi'] }],
  ['Half ball', 'spherical', '1', { rho: ['0', '1'], phi: ['0', 'pi/2'], theta: ['0', '2pi'] }], ['Cone', 'cylindrical', '1', { z: ['r', '1'], r: ['0', '1'], theta: ['0', '2pi'] }],
  ['Tetrahedron, density x + y + z', 'cartesian3', 'x + y + z', { z: ['0', '1 - x - y'], y: ['0', '1 - x'], x: ['0', '1'] }], ['Bowl, density z', 'cylindrical', 'z', { z: ['r^2', '4'], r: ['0', '2'], theta: ['0', '2pi'] }],
  ['Square, density x', 'cartesian2', 'x', { y: ['0', '1'], x: ['0', '1'] }], ['Square, density x^2 + y^2 (symmetric about the centre lines only)', 'cartesian2', 'x^2 + y^2', { y: ['-1', '1'], x: ['-1', '1'] }],
]) {
  const spec = { system: sys, order: ORD[sys], bounds: b }, dims = SYSTEMS[sys].dims, cs = dims === 2 ? ['x', 'y'] : ['x', 'y', 'z'];
  const items = [{ key: 'M', spec, f }, ...cs.map((c) => ({ key: `m${c}`, spec, f: `${c}*(${f})` }))], r = job(items.map((it) => ({ ...it, opts: { tol: dims === 2 ? 1e-9 : 1e-8 } })));
  const M = r.M, centre = [];
  // the exact ratio as the page computes it
  const toKP = (list) => { const t = []; for (const [p, comps] of list) { while (t.length <= p) t.push(P.K.of(0)); t[p] = new P.K(comps.map((s) => Q.parse(s))); } return new P.KP(t); };
  for (const c of cs) { const m = r[`m${c}`]; const ex = M.kind === 'exact' && m.kind === 'exact' ? P.ratio(toKP(m.kp), toKP(M.kp)) : null; centre.push(ex ? { exact: true, text: ex.text, value: ex.value } : { exact: false, value: m.value / M.value }); }
  const region = parseRegion(spec).region, F = S.fromText(f, ['x', 'y', 'z', 'r', 'theta', 'rho', 'phi']);
  out.c7.push({ name, sys, f, b, mass: R(M), moments: Object.fromEntries(cs.map((c) => [c, R(r[`m${c}`])])), centre, symmetry: IC.symmetryFindings(region, F) });
}

// ---------------------------------------------------------------- 11. the activities
out.activities = { order2: [], unwrap: [] };
for (const order of ['yx', 'xy']) for (const lo of ['0', 'y', 'y2', 'sqrty']) for (const hi of ['y', 'y2', 'sqrty', '1']) for (const s of [0, 0.25, 0.5, 0.8]) out.activities.order2.push({ v: { order, lo, hi, s }, st: order2State({ order, lo, hi, s }) });
for (const R0 of [0.5, 1, 2, 3]) for (const n of [1, 4, 6, 40]) for (const rule of ['inner', 'middle', 'outer']) for (const k of [1, 3, 40]) out.activities.unwrap.push({ v: { R: R0, n, rule, k }, st: unwrapState({ R: R0, n, rule, k }) });

// ---------------------------------------------------------------- 12. region checks the pages report
out.checks = [];
for (const [name, spec] of [['crossing bounds', C2(['y', 'x'], { y: ['x^2', 'x'], x: ['0', '2'] })], ['cardioid pinch', PO({ r: ['0', '1 + cos(theta)'], theta: ['0', '2pi'] })], ['twice around', PO({ r: ['0', '1'], theta: ['0', '4pi'] })], ['negative r', PO({ r: ['-1', '1'], theta: ['0', '2pi'] })]]) {
  const c = checkRegion(parseRegion(spec).region); out.checks.push({ name, spec, ok: c.ok, problems: c.problems, notes: c.notes, overlap: c.overlap });
}

process.stdout.write(JSON.stringify(out));

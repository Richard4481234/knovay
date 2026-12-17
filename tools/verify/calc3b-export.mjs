// Exports the Calculo 3D engine's answers for the Milestone 3B explorers (B1–B7), the three activities and the three
// corrections from the review of 3A, for the independent check in calc3b_check.py (SymPy and mpmath, which share no
// code with the engine). Usage:
//   node tools/verify/calc3b-export.mjs > /tmp/calc3b.json
// Seed 20261213. The explorers' computations are imported from the same modules the pages use (calc3d/diffkit.js,
// diffcalc.js, optkit.js; calc/critical.js, coords.js, curves.js), so the checker judges what the pages show. The
// examples (presets) are copied from the page modules; the checker verifies their stated facts independently.
import * as S from '../../assets/kv/calc/sym.js';
import { criticalPoints } from '../../assets/kv/calc/critical.js';
import { normaliseTheta } from '../../assets/kv/calc/coords.js';
import { curve, at, frame, derivativesAt, accelerationAt } from '../../assets/kv/calc/curves.js';
import { valueAt } from '../../assets/kv/calc/evaluate.js';
import { fn2, partialAt, quotient, provedDifferentiable, node } from '../../assets/kv/calc3d/diffkit.js';
import * as DC from '../../assets/kv/calc3d/diffcalc.js';
import * as OK from '../../assets/kv/calc3d/optkit.js';
import { uphillState } from '../../assets/kv/learn/sims/uphill.js';
import { saddleState } from '../../assets/kv/learn/sims/saddle.js';
import { boxState } from '../../assets/kv/learn/sims/box.js';

let seed = 20261213;
const rnd = () => ((seed = (seed * 48271) % 2147483647) / 2147483647);
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const pick = (a) => a[Math.floor(rnd() * a.length)];
const rat = (lo = -3, hi = 3) => { const d = pick([1, 1, 2, 3, 4, 5]); const n = int(lo * d, hi * d); return d === 1 ? String(n) : `${n}/${d}`; };
const coef = () => { const c = int(-5, 5) || 1; return c; };
const out = { meta: { seed: 20261213, generatedBy: 'tools/verify/calc3b-export.mjs' } };

// a result, as the engine states it: kind, value, exact text (engine syntax, which the checker parses) and existence
const R = (r) => (r == null ? null : {
  kind: r.kind, value: Number.isFinite(r.value) ? r.value : null, text: r.node ? S.text(r.node) : null,
  existence: r.existence || null, how: r.how || null, method: r.method || null, fromDefinition: !!r.fromDefinition,
});

// random functions of x and y that both the engine and SymPy read: polynomials, and products with sin, cos, exp
function poly(deg) {
  const terms = [];
  // monomials written as a reader would (no x^0 or y^1: the engine reads x^0 as undefined at x = 0, as 0^0 is)
  const mono = (i, j) => [i ? (i === 1 ? 'x' : `x^${i}`) : '', j ? (j === 1 ? 'y' : `y^${j}`) : ''].filter(Boolean).join('*');
  for (let i = 0; i <= deg; i++) for (let j = 0; j <= deg - i; j++) if (rnd() < 0.55) { const m = mono(i, j); terms.push(m ? `${coef()}*${m}` : String(coef())); }
  return terms.length ? terms.join(' + ') : 'x*y';
}
const smooth = () => pick([
  () => poly(3), () => poly(2), () => `${poly(1)}*sin(x)`, () => `exp(${coef()}*x*y/4)`, () => `cos(x - y)*${poly(1)}`,
  () => `(${poly(2)})/(1 + x^2 + y^2)`, () => `sqrt(4 + x^2 + y^2)`, () => `ln(2 + x^2 + y^4)`,
])();

// ---------------------------------------------------------------- corrections (issues A, B, C)
const cpCase = (src, box, scale = null) => {
  const F = S.fromText(scale ? `${scale}*(${src})` : src, ['x', 'y']), r = criticalPoints(F, box);
  return { src, scale, box, points: r.map((q) => ({ p: q.p, kind: q.kind, test: q.test || null, value: q.value, count: q.count || null, curvePoints: q.curvePoints ? q.curvePoints.slice(0, 12) : null })), search: r.search };
};
const BOX1 = { x: [-1, 1], y: [-1, 1] }, BOX2 = { x: [-2, 2], y: [-2, 2] };
out.critical = [
  cpCase('0.00000001*(x^2+y^2)', BOX1), cpCase('x^4+y^4', BOX1), cpCase('x^4-y^4', BOX1), cpCase('-(x^4+y^4)', BOX1),
  cpCase('x^3-y^3', BOX1), cpCase('x^2+y^4', BOX1), cpCase('x^2*y^2', BOX1), cpCase('(x-y)^2', BOX1), cpCase('x^3+y', BOX1), cpCase('5', BOX1),
  cpCase('x^3-3*x+y^2', BOX2), cpCase('-(x^2-1)^2-y^2', BOX2), cpCase('x^3-3*x*y^2', BOX2), cpCase('x*y*exp(-(x^2+y^2))', BOX2),
  cpCase('sin(x)*sin(y)', BOX2), cpCase('x^2-3*x+y^2*x', { x: [-3, 3], y: [-3, 3] }),
];
for (const src of ['x^2+y^2', 'x^2-y^2', 'x^3-3*x+y^2', 'x^4+y^4', '(x-y)^2', 'x*y*exp(-(x^2+y^2))', 'x^2+2*x*y+3*y^2-x'])
  for (const c of ['1e-12', '1e-8', '1e-4', '1e4', '1e8', '1e12']) out.critical.push({ ...cpCase(src, BOX2, c), scaleOf: src });
// random quadratics and cubics (exact critical points known to SymPy)
for (let i = 0; i < 40; i++) { const src = `${coef()}*x^2 + ${coef()}*x*y + ${coef()}*y^2 + ${coef()}*x + ${coef()}*y`; out.critical.push(cpCase(src, { x: [-6, 6], y: [-6, 6] })); }
for (let i = 0; i < 25; i++) { const src = `x^3 + ${coef()}*x + ${coef()}*y^2 + ${int(-2, 2)}*x*y`; out.critical.push(cpCase(src, { x: [-4, 4], y: [-4, 4] })); }

const thetaIn = ['-0.000000000001', '2*pi-0.000000000001', '2*pi+0.000000000001', '0', '2*pi', '-2*pi', '4*pi', '200*pi', '-200*pi',
  '-pi/3', '-7*pi/2', '1e20', '-1e20', '123456789', '6.283185307179586', '-6.283185307179586', '4*pi-1/10^15', '1/10^300', '-1/10^300',
  '100*sqrt(2)', '-100*sqrt(2)', '1000000*pi+1/7', '-1', '-1/2', '7', '-100', 'pi', '-pi', '3*pi/2', '-3*pi/2', '2*pi-1/10^20'];
for (let k = -12; k <= 12; k++) for (const e of ['', '+1/10^13', '-1/10^13', '+1/3']) thetaIn.push(`${k}*pi${e}`);
for (let i = 0; i < 80; i++) thetaIn.push(pick([() => rat(-40, 40), () => `${rat(-9, 9)}*pi + ${rat(-3, 3)}`, () => `${int(-30, 30)}*sqrt(${pick([2, 3, 5, 7])})`, () => `${int(1, 9)}e${int(5, 18)}`])());
out.theta = thetaIn.map((src) => { const r = normaliseTheta(S.fromText(src, []).expr); return { src, text: S.text(r.node), value: r.value, turns: String(r.turns), exact: !!r.exact, uncertain: !!r.uncertain }; });

const curveCase = (r, t) => {
  const C = curve(r), I = at(C, t), A = accelerationAt(C, t), D = derivativesAt(C, t), tv = Number(S.toFloat(S.fromText(t, []).expr, {}));
  // r′ and r″ for the frame as the explorer A7 takes them: the formulas, or where one does not apply, the derivatives at t
  const Dp = I.derivatives || A.derivatives;
  const vecAt = (forms, k) => { const xs = forms.map((c) => valueAt(c, { t })); return xs.every((x) => Number.isFinite(x.value)) || !Dp || Dp.vectors[k].missing ? xs : Dp.orders[k]; };
  const fr = frame(C, tv, { v: vecAt(C.d1, 0).map((x) => x.value), a: vecAt(C.d2, 1).map((x) => x.value) });
  return {
    r, t, speed: R(I.speed), curvature: R(I.curvature), torsion: R(I.torsion), aT: R(A.aT), aN: R(A.aN),
    orders: D.vectors.map((v) => (v.missing ? { missing: v.missing } : { value: v.value, text: v.node ? v.node.map((n) => S.text(n)) : null })),
    frame: fr ? { status: fr.status, T: fr.T || null, N: fr.N || null, aN: fr.aN ?? null } : null,
  };
};
out.curves = [
  curveCase(['t', 'abs(t)^3', '0'], '0'), curveCase(['t', '1e-13*t^2', '0'], '0'), curveCase(['t', 't*abs(t)', '0'], '0'),
  curveCase(['t^2', 't^3', '0'], '0'), curveCase(['t', 'abs(t)^3', 't^4'], '0'), curveCase(['cos(t)', 'sin(t)', 't'], '1'),
  curveCase(['t', 't^2', 't^3'], '0'), curveCase(['t', 't^2', 't^3'], '1/2'), curveCase(['t', '2*t', '3*t'], '1'), curveCase(['t', 'abs(t)^3', '0'], '1'),
  curveCase(['t', '1e-13*t^2', '0'], '1'), curveCase(['t', 'abs(t)^5', 'abs(t)^4'], '0'), curveCase(['sin(t)', 't^3', 'abs(t)^3'], '0'), curveCase(['t', 'ln(t)', '0'], '0'), curveCase(['t', 'ln(t)', '0'], '1'),
];

// ---------------------------------------------------------------- B1 partial derivatives
const CLAIRAUT_FAILS = { src: 'x*y*(x^2-y^2)/(x^2+y^2)', special: { x: '0', y: '0', value: '0' }, facts: { fx: '0', fy: '0', fxy: '-1', fyx: '1' } };
const B1P = [
  { src: 'x^2*y + y^3', p: ['1', '2'] }, { src: 'sin(x)*cos(y)', p: ['pi/3', 'pi/4'] }, { src: 'exp(x*y)', p: ['0', '1'] },
  { src: 'abs(x) + y^2', p: ['0', '1'] }, { src: 'sqrt(x^2 + y^2)', p: ['0', '0'] }, { ...CLAIRAUT_FAILS, p: ['1/2', '1/2'] }, { ...CLAIRAUT_FAILS, p: ['0', '0'] },
  { src: 'abs(x*y)', p: ['0', '0'] }, { src: 'sqrt(x) + y', p: ['0', '1'] }, { src: '(x^2+y^2)^(1/3)', p: ['0', '0'] }, { src: 'x*abs(y)', p: ['1', '0'] },
];
for (let i = 0; i < 70; i++) B1P.push({ src: smooth(), p: [rat(-2, 2), rat(-2, 2)] });
const HS = ['1/10', '1/1000', '1/10^6', '-1/100'];
out.b1 = B1P.map((c) => {
  const fn = fn2(c.src, c.special || null), [x, y] = c.p, facts = c.facts || null;
  return {
    src: c.src, special: c.special || null, facts, p: c.p,
    fx: R(partialAt(fn, 'x', x, y, facts)), fy: R(partialAt(fn, 'y', x, y, facts)),
    second: Object.fromEntries(Object.entries(DC.secondPartials(fn, x, y, facts)).map(([k, v]) => [k, R(v)])),
    clairaut: DC.clairautHypothesis(fn, x, y),
    quotients: HS.map((h) => ({ h, x: R(quotient(fn, x, y, [S.int(1), S.int(0)], h)), y: R(quotient(fn, x, y, [S.int(0), S.int(1)], h)) })),
  };
});

// ---------------------------------------------------------------- B2 tangent planes
const B2P = [
  { src: 'x^2 + y^2', p: ['1', '1'] }, { src: 'exp(x)*sin(y)', p: ['0', 'pi/2'] }, { src: '(x^2 - y^2)/3', p: ['1', '1/2'] }, { src: 'sqrt(x^2 + y^2)', p: ['0', '0'] },
  { src: 'x*y/(x^2+y^2)', special: { x: '0', y: '0', value: '0' }, facts: { fx: '0', fy: '0', path: 45, pathWhy: 'f = 1/2 along y = x' }, p: ['0', '0'] },
  { src: 'sqrt(abs(x*y))', facts: { path: 45, pathWhy: '(f − L)/r = 1/√2 along y = x' }, p: ['0', '0'] },
  { src: 'abs(x) + y', p: ['0', '0'] }, { src: 'x*y', p: ['0', '0'] }, { src: '(x^2+y^2)^(1/3)', p: ['0', '0'] }, { src: 'abs(x)*y', p: ['0', '0'] },
];
for (let i = 0; i < 50; i++) B2P.push({ src: smooth(), p: [rat(-2, 2), rat(-2, 2)] });
const RS = ['1/10', '1/10^3', '1/10^6'], DEGS = ['0', '45', '90', '210'];
out.b2 = B2P.map((c) => {
  const fn = fn2(c.src, c.special || null), [x, y] = c.p, facts = c.facts || null, Lr = DC.linearization(fn, x, y, facts), v = DC.differentiabilityVerdict(fn, x, y, Lr, facts);
  return {
    src: c.src, special: c.special || null, p: c.p, f0: R(Lr.f0), px: R(Lr.px), py: R(Lr.py), ok: Lr.ok, verdict: v.kind, proved: provedDifferentiable(fn, x, y),
    ratios: Lr.ok ? DEGS.flatMap((deg) => { const t = S.mul(node(deg), S.div(S.constant('pi'), S.int(180))), u = [S.fn('cos', t), S.fn('sin', t)]; return RS.map((r) => ({ deg, r, ratio: R(DC.errorRatio(fn, x, y, u, r, Lr, Number(deg))) })); }) : [],
  };
});

// ---------------------------------------------------------------- B3 gradient and directional derivatives
const K = DC.K, sq = (e) => S.mul(e, e);
const NOT_GRADIENT = { src: 'x^2*y/(x^4+y^2)', special: { x: '0', y: '0', value: '0' }, facts: { fx: '0', fy: '0', dir: (u) => (K(u[1]).value === 0 ? S.int(0) : S.div(sq(u[0]), u[1])) } };
const B3P = [
  { src: '4 - x^2 - 2*y^2', p: ['1', '1/2'] }, { src: 'x^2*y', p: ['1', '1'] }, { src: 'sin(x) + cos(y)', p: ['pi/6', 'pi/3'] }, { src: '1 - x^2 - y^2', p: ['0', '0'] },
  { ...NOT_GRADIENT, p: ['0', '0'] }, { src: 'sqrt(x^2 + y^2)', p: ['0', '0'] }, { src: 'abs(x) + y', p: ['0', '1'] },
];
for (let i = 0; i < 40; i++) B3P.push({ src: smooth(), p: [rat(-2, 2), rat(-2, 2)] });
const DIRS = [['angle', '0'], ['angle', '30'], ['angle', '45'], ['angle', '90'], ['angle', '135'], ['angle', '210'], ['angle', '300'], ['vector', ['3', '4']], ['vector', ['-1', '2']], ['vector', ['0', '-5']]];
out.b3 = B3P.map((c) => {
  const fn = fn2(c.src, c.special || null), [x, y] = c.p, facts = c.facts || null, gx = partialAt(fn, 'x', x, y, facts), gy = partialAt(fn, 'y', x, y, facts);
  return {
    src: c.src, special: c.special || null, p: c.p, gx: R(gx), gy: R(gy), proved: provedDifferentiable(fn, x, y),
    dirs: DIRS.map(([mode, a]) => { const d = DC.unitDirection(mode, mode === 'angle' ? a : '0', mode === 'vector' ? a : ['1', '0']); return { mode, a, u: d.u.map((n) => S.text(n)), du: R(DC.directionalAt(fn, c.p, d.u, facts)) }; }),
  };
});

// ---------------------------------------------------------------- B4 chain rule
const PATHS = [
  { f: 'x^2 + y^2', r: ['2cos(t)', '2sin(t)'], t: 'pi/4' }, { f: '4 - x^2 - 2*y^2', r: ['t', 't^2/2'], t: '1' }, { f: 'x*y', r: ['1 + t', '2 - t'], t: '1/2' },
  { f: 'x + 2*y', r: ['t^3', 't^3'], t: '0' }, { f: 'sqrt(x^2 + y^2)', r: ['t', '0'], t: '0' }, { f: 'sqrt(x^2 + y^2)', r: ['t^2', '0'], t: '0' },
];
for (let i = 0; i < 40; i++) PATHS.push({ f: smooth(), r: [pick(['t', 't^2', 'cos(t)', `${coef()}*t + 1`, 'sin(2*t)']), pick(['t^3', 'sin(t)', `${coef()} - t`, 'exp(t/3)', 't'])], t: rat(-2, 2) });
out.b4paths = PATHS.map((c) => {
  const P = DC.chainPath(fn2(c.f), c.r, c.t);
  return { ...c, xt: R(P.xt), yt: R(P.yt), dx: R(P.dx), dy: R(P.dy), gx: R(P.gx), gy: R(P.gy), diff: P.diff, chain: R(P.chain), direct: R(P.direct), agree: P.agree };
});
const JACS = [
  { f: 'x^2 + y^2', g: ['u*cos(v)', 'u*sin(v)'], p: ['2', 'pi/3'] }, { f: 'x*y', g: ['u*cos(v)', 'u*sin(v)'], p: ['1', 'pi/6'] }, { f: 'x^2 - y', g: ['u + 2*v', 'v'], p: ['1', '1'] },
];
for (let i = 0; i < 30; i++) JACS.push({ f: smooth(), g: [pick(['u*v', 'u + v', 'u^2 - v', 'u*cos(v)', 'exp(u)']), pick(['u - v', 'v^2', 'u*sin(v)', '2*u + 3*v', 'u*v^2'])], p: [rat(-2, 2), rat(-2, 2)] });
out.b4jac = JACS.map((c) => {
  const J = DC.chainJacobian(c.f, c.g, c.p);
  return { ...c, gx: R(J.gx), gy: R(J.gy), Df: J.Df ? J.Df.map(R) : null, Dg: J.Dg.map((row) => row.map(R)), Dh: J.Dh.map(R), prod: J.prod ? J.prod.map(R) : null, agree: !!J.agree };
});
const IMPS = [
  { F: 'x^2 + y^2', c: '1', p: ['3/5', '4/5'] }, { F: 'x^2/4 + y^2', c: '1', p: ['2', '0'] }, { F: 'x^3 + y^3 - 3*x*y', c: '0', p: ['3/2', '3/2'] },
  { F: 'x^3 + y^3 - 3*x*y', c: '0', p: ['0', '0'] }, { F: 'y^2 - x^3', c: '0', p: ['0', '0'] }, { F: 'y^2 - x^3', c: '0', p: ['1', '1'] }, { F: 'x^2 + y^2', c: '1', p: ['1', '0'] },
];
for (let i = 0; i < 30; i++) { const F = poly(3), p = [rat(-2, 2), rat(-2, 2)]; IMPS.push({ F, c: null, p }); }
out.b4imp = IMPS.map((c) => {
  const cText = c.c ?? S.text(DC.implicitSlope(c.F, '0', c.p).Fv.node || S.int(0));   // a random case: c = F(p), so the point is on the curve
  const I = DC.implicitSlope(c.F, cText, c.p);
  return { F: c.F, c: cText, p: c.p, on: I.on, near: I.near, Fx: R(I.Fx), Fy: R(I.Fy), status: I.status, dydx: R(I.dydx) };
});

// ---------------------------------------------------------------- B5 Hessians and critical points
const B5P = [
  { src: 'x^3 - 3*x + y^2', cps: [['-1', '0'], ['1', '0']] }, { src: '-(x^2 - 1)^2 - y^2', cps: [['-1', '0'], ['0', '0'], ['1', '0']] },
  { src: 'x^3 - 3*x*y^2', cps: [['0', '0']] }, { src: 'x^4 + y^4', cps: [['0', '0']] }, { src: 'x^4 - y^4', cps: [['0', '0']] }, { src: '(x - y)^2', cps: 'line' }, { src: 'sin(x)*sin(y)', cps: null },
];
for (const k of ['-3', '-2', '-1', '0', '1/2', '1', '3/2', '2', '5/2', '3']) B5P.push({ src: `x^2 + (${k})*x*y + y^2`, family: true, k, cps: Math.abs(Number(S.toFloat(S.fromText(k, []).expr, {}))) === 2 ? 'line' : [['0', '0']] });
for (let i = 0; i < 30; i++) B5P.push({ src: `x^3 + ${coef()}*x + ${coef()}*y^2 + ${int(-2, 2)}*x*y`, cps: null });
const B0_5 = { x: [-2, 2], y: [-2, 2] };
out.b5 = B5P.map((c) => {
  const fn = fn2(c.src), C = DC.findCritical(fn, c.cps === undefined ? null : { cps: c.cps, family: !!c.family }, c.k || '1', B0_5);
  const pts = (C.floats || C.points.map(() => null)).map((pf, i) => {
    const [x, y] = C.points[i], H = DC.hessianAt(fn, x, y, pf, pf && C.search ? C.search.Hscale : null);
    return { p: C.points[i], pf, kind: H.kind || null, error: H.error || null, H: H.H ? H.H.map(R) : null, det: H.det ? R(H.det) : null, lam: H.lam || null, eig: H.eigE ? { text: H.eigE.text, rational: H.eigE.rational ? H.eigE.rational.map((q) => q.toString()) : null } : null };
  });
  // the Hessian at some points that are not critical, too (the explorer shows it anywhere)
  const probes = [['1/2', '-1'], ['1', '1']].map(([x, y]) => { const H = DC.hessianAt(fn, x, y); return { p: [x, y], kind: H.kind || null, H: H.H ? H.H.map(R) : null, det: H.det ? R(H.det) : null, lam: H.lam || null }; });
  return { src: c.src, preset: c.cps !== null, line: C.line || null, exact: C.exact, search: C.search || null, points: pts, probes };
});

// ---------------------------------------------------------------- B6 extreme values on a region
const B6P = [
  { src: 'x^2 - 2*x*y + 2*y', region: { type: 'rect', p: ['0', '3', '0', '2'] } }, { src: 'x^2 + y^2 - 2*x', region: { type: 'disc', p: ['0', '0', '2'] } },
  { src: 'x*y', region: { type: 'tri', p: ['-1', '-1', '2', '-1', '-1', '2'] } }, { src: 'sqrt(x^2 + y^2) - x/2', region: { type: 'rect', p: ['-1', '1', '-1', '1'] } },
  { src: 'x*exp(-x^2 - y^2)', region: { type: 'disc', p: ['0', '0', '2'] } },
  // a narrow peak that a search may miss (the explorer never claims a search is complete)
  { src: 'exp(-((x - 3/10)^2 + (y - 1/5)^2)*10000) - (x^2 + y^2)/100', region: { type: 'rect', p: ['-1', '1', '-1', '1'] }, adversarial: true },
];
for (let i = 0; i < 30; i++) {
  const type = pick(['rect', 'disc', 'tri']), src = `${coef()}*x^2 + ${coef()}*x*y + ${coef()}*y^2 + ${coef()}*x + ${coef()}*y` + (rnd() < 0.4 ? ` + x^3/${int(2, 6)}` : '');
  const region = type === 'rect' ? { type, p: [String(int(-3, -1)), String(int(0, 3)), String(int(-3, -1)), String(int(0, 3))] } : type === 'disc' ? { type, p: [String(int(-1, 1)), String(int(-1, 1)), String(int(1, 2))] } : { type, p: ['-2', '-1', '2', '-2', String(int(-1, 1)), '2'] };
  B6P.push({ src, region });
}
out.b6 = B6P.map((c) => {
  const fn = fn2(c.src), Rg = OK.regionOf(c.region);
  if (Rg.error) return { ...c, error: Rg.error };
  const s = OK.searchRegion(fn, Rg), G = OK.gridCheck(fn, Rg);
  const vals = s.cands.map((q) => ({ p: q.p, kind: q.kind, v: fn.f(q.p) })).filter((q) => Number.isFinite(q.v));
  const mx = vals.reduce((m, q) => (q.v > m.v ? q : m), vals[0]), mn = vals.reduce((m, q) => (q.v < m.v ? q : m), vals[0]);
  return { ...c, cands: vals, max: mx, min: mn, grid: { lo: G.lo, hi: G.hi, n: G.n } };
});

// ---------------------------------------------------------------- B7 Lagrange multipliers
const B7P = [
  { f: 'x*y', g: 'x^2 + y^2', c: '2', param: ['sqrt(2)*cos(t)', 'sqrt(2)*sin(t)'], tr: [0, 2 * Math.PI], closed: true, compact: true, sols: [['1', '1', '1/2'], ['-1', '-1', '1/2'], ['1', '-1', '-1/2'], ['-1', '1', '-1/2']], sing: [] },
  { f: 'x + y', g: 'x^2 + y^2', c: '1', param: ['cos(t)', 'sin(t)'], tr: [0, 2 * Math.PI], closed: true, compact: true, sols: [['sqrt(2)/2', 'sqrt(2)/2', 'sqrt(2)/2'], ['-sqrt(2)/2', '-sqrt(2)/2', '-sqrt(2)/2']], sing: [] },
  { f: 'x^2 + 2*y^2', g: 'x + y', c: '3', param: ['t', '3 - t'], tr: [-1, 4], compact: false, sols: [['2', '1', '4']], sing: [] },
  { f: 'x^2 + y^2', g: 'x*y', c: '1', param: ['t', '1/t'], tr: [0.34, 2.9], compact: false, sols: [['1', '1', '2'], ['-1', '-1', '2']], sing: [] },
  { f: 'x', g: 'y^2 - x^3', c: '0', param: ['t^2', 't^3'], tr: [-1.4, 1.4], compact: false, sols: [], sing: [['0', '0']] },
];
const typed = [];
for (let i = 0; i < 25; i++) {
  const g = pick([`x^2/${int(1, 4)} + y^2/${int(1, 4)}`, 'x^2 + y^2', `x^2 + ${int(1, 3)}*x*y/2 + y^2`]), c = String(int(1, 4));
  typed.push({ f: pick([`${coef()}*x + ${coef()}*y`, `x*y`, `x^2 - ${coef()}*y`, `${coef()}*x^2 + y`]), g, c });
}
typed.push({ f: 'x', g: 'y^2 - x^3', c: '0' }, { f: 'x + y', g: 'x^2 + y^2', c: '1' });
out.b7 = [...B7P.map((p) => ({ ...p, preset: true })), ...typed.map((p) => ({ ...p, preset: false }))].map((c) => {
  const f = fn2(c.f), g = fn2(c.g), pr = c.preset ? c : null, curveObj = OK.constraintCurve(g, c.c, pr);
  if (curveObj.error) return { f: c.f, g: c.g, c: c.c, preset: c.preset, error: curveObj.error };
  const L = OK.lagrangeSolve(f, g, c.c, pr, curveObj);
  // λ as a rate, as the page computes it (3B.1: lagrangeRate, with a step relative to c and g's size)
  const RT = OK.lagrangeRate(f, g, L, c.c), q = RT ? RT.q : null, rate = RT ? RT.rate : null;
  return {
    f: c.f, g: c.g, c: c.c, preset: c.preset, compact: !!c.compact, exact: L.exact,
    sols: L.sols.filter((s) => s.status === 'valid').map((s) => ({ x: s.x ?? null, y: s.y ?? null, l: s.l ?? null, p: s.p, lam: s.lam, v: s.v, onCurve: s.onCurve, kind: s.kind })),
    unconfirmed: L.sols.filter((s) => s.status !== 'valid').length,
    sing: L.sing.filter((s) => s.status === 'valid').map((s) => ({ x: s.x ?? null, y: s.y ?? null, p: s.p, v: s.v })),
    along: L.along.map((a) => ({ p: a.p, v: a.v, kind: a.kind, lagrange: a.lagrange, singular: a.singular })),
    rate: rate, rateLam: q ? q.lam : null, rateAt: q ? q.p : null,
  };
});

// ---------------------------------------------------------------- activities
out.uphill = [];
for (let i = 0; i < 60; i++) { const v = { px: int(-8, 8) / 4, py: int(-8, 8) / 4, theta: int(0, 71) * 5, showGrad: true }; out.uphill.push({ in: v, out: uphillState(v) }); }
out.saddle = [];
for (const surf of ['family', 'cubic', 'quartic+', 'quartic-']) for (const k of surf === 'family' ? [-3, -2.5, -2, -1, 0, 1, 1.5, 2, 2.25, 3] : [1]) for (const which of surf === 'cubic' ? ['left', 'right'] : ['left'])
  for (const verdict of ['none', 'minimum', 'maximum', 'saddle', 'inconclusive']) { const v = { surf, k, which, verdict }; out.saddle.push({ in: v, out: saddleState(v) }); }
out.box = [];
for (let i = 0; i < 60; i++) { const v = { x: int(2, 24) / 4, y: int(2, 24) / 4, S: pick([12, 6, 27, 48, 3]) }; out.box.push({ in: v, out: boxState(v) }); }

process.stdout.write(JSON.stringify(out, (k, v) => (typeof v === 'bigint' ? String(v) : Number.isNaN(v) ? null : v === Infinity || v === -Infinity ? null : v)));

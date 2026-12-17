// Exports the engine's answers for the Milestone 3B.1 scaling checks, for the independent check in calc3b1_check.py
// (SymPy and mpmath). Usage:
//   node tools/verify/calc3b1-export.mjs > /tmp/calc3b1.json
//
// The review found that B7's Lagrange solver accepted every start for f = 10⁻¹⁴x on g = 10⁻¹⁴(x² + y²) = 10⁻¹⁴ (169
// "solutions", 121 "singular points"). Each area below takes problems whose answers are known and multiplies f by a,
// and g and c together by b, for a and b from ±10⁻¹⁴ to ±10¹⁴, separately and together; the checker verifies every
// answer against SymPy's exact solution of the scaled problem and against the unscaled one (positions unchanged, values
// multiplied by a, λ by a/b, maxima and minima exchanged when a < 0). `legacy` holds what the delivered 3B solver
// (tools/verify/legacy/optkit-3b.mjs, the code at fdfe4dc) returns on the review case and a few others: the planted-
// error script feeds it to the checker, which must fail on it.
import * as S from '../../assets/kv/calc/sym.js';
import { valueAt } from '../../assets/kv/calc/evaluate.js';
import { levelSurface } from '../../assets/kv/calc/isosurface.js';
import { fn2, quotient, partialAt } from '../../assets/kv/calc3d/diffkit.js';
import * as DC from '../../assets/kv/calc3d/diffcalc.js';
import * as OK from '../../assets/kv/calc3d/optkit.js';
import * as LEG from './legacy/optkit-3b.mjs';

const FACTORS = [1e-14, 1e-10, 1e-7, 1e-3, 1, 1e3, 1e7, 1e10, 1e14].flatMap((v) => [v, -v]);
const PAIRS = [...FACTORS.map((a) => [a, 1]), ...FACTORS.map((b) => [1, b]), ...FACTORS.map((a) => [a, a]),
  [1e-14, 1e14], [1e14, 1e-14], [-1e-14, 1e14], [1e14, -1e-14], [-1e14, -1e-14], [1e-14, -1e-7], [1e7, 1e-10]];
const sc = (a, e) => (a === 1 ? e : `${a}*(${e})`);
const out = { meta: { generatedBy: 'tools/verify/calc3b1-export.mjs', factors: FACTORS, pairs: PAIRS } };

// ---------------------------------------------------------------- B7: Lagrange under scaling
const LB = [
  { f: 'x', g: 'x^2+y^2', c: '1', review: true },
  { f: 'x*y', g: 'x^2+y^2', c: '2' }, { f: 'x^2+2*y^2', g: 'x+y', c: '3' }, { f: 'x^2+y^2', g: 'x*y', c: '1' },
  { f: 'x', g: 'y^2-x^3', c: '0' }, { f: 'x+y', g: 'x^2+y^2', c: '1' }, { f: 'x^2-y', g: 'x^2/2+y^2/3', c: '2' },
];
const lagr = (f, g, c) => {
  const fo = fn2(f), go = fn2(g), cu = OK.constraintCurve(go, c, null);
  if (cu.error) return { error: cu.error };
  const R = OK.lagrangeSolve(fo, go, c, null, cu), rate = OK.lagrangeRate(fo, go, R, c);
  return {
    sols: R.sols.map((q) => ({ p: q.p, lam: q.lam, status: q.status, rs: q.rs, rf: q.rf, corr: q.corr, kind: q.kind, onCurve: q.onCurve, v: q.v, curve: q.curve ? q.curve.count : null })),
    sing: R.sing.map((q) => ({ p: q.p, status: q.status })),
    along: R.along.map((a) => ({ p: a.p, v: a.v, kind: a.kind, lagrange: a.lagrange, singular: a.singular, refined: a.refined })),
    rate: rate ? { d: rate.d, rate: rate.rate, lam: rate.lam, p: rate.q.p } : null, stats: R.stats, scales: { F: R.scales.F, G: R.scales.G, Gv: R.scales.Gv },
  };
};
out.s7 = [];
LB.forEach((B, base) => {
  for (const [a, b] of PAIRS) {
    const f = sc(a, B.f), g = sc(b, B.g), c = b === 1 ? B.c : `${b}*${B.c}`;
    out.s7.push({ base, a, b, f, g, c, baseF: B.f, baseG: B.g, baseC: B.c, review: !!B.review && a === 1e-14 && b === 1e-14, ...lagr(f, g, c) });
  }
});
// a curve of solutions (f constant along a piece of the constraint) and a constraint far smaller than its window
out.s7extra = [
  { f: 'x', g: 'x*y', c: '0', what: 'f = x is constant (0) along the piece x = 0 of xy = 0: a curve of solutions, never confirmed point by point' },
  { f: 'x', g: 'x^2+y^2', c: '1e-13', what: 'a circle of radius about 3·10⁻⁷: the origin, where ∇g = 0, is NOT on it' },
].map((q) => ({ ...q, ...lagr(q.f, q.g, q.c) }));

// ---------------------------------------------------------------- the delivered 3B solver, for the planted errors
const leg = (f, g, c) => { const fo = fn2(f), go = fn2(g), cu = LEG.constraintCurve(go, c, null); if (cu.error) return { error: cu.error }; const R = LEG.lagrangeSolve(fo, go, c, null, cu); return { sols: R.sols.map((q) => ({ p: q.p, lam: q.lam, status: 'valid', kind: q.kind, onCurve: q.onCurve, v: q.v })), sing: R.sing.map((q) => ({ p: q.p, status: 'valid' })) }; };
out.legacy = { review: leg('1e-14*(x)', '1e-14*(x^2+y^2)', '1e-14*1'), cusp: leg('x*y^2', 'y^2-x^3', '0'), quartic: leg('x^4+y', 'x^4+y^4', '1') };

// ---------------------------------------------------------------- B6: regions under scaling of f
const RB = [
  { src: 'x^2 - 2*x*y + 2*y', region: { type: 'rect', p: ['0', '3', '0', '2'] } }, { src: 'x^2 + y^2 - 2*x', region: { type: 'disc', p: ['0', '0', '2'] } },
  { src: 'x*y', region: { type: 'tri', p: ['-1', '-1', '2', '-1', '-1', '2'] } }, { src: 'sqrt(x^2 + y^2) - x/2', region: { type: 'rect', p: ['-1', '1', '-1', '1'] } },
  { src: 'x^2 + y^2', region: { type: 'disc', p: ['0', '0', '1'] }, open: true },
];
out.s6 = [];
RB.forEach((B, base) => {
  for (const a of FACTORS) {
    const src = sc(a, B.src), fn = fn2(src), Rg = OK.regionOf(B.region), s = OK.searchRegion(fn, Rg), G = OK.gridCheck(fn, Rg), bd = OK.boundaryRange(fn, Rg);
    let cands = s.cands.map((q) => ({ p: q.p, kind: q.kind, v: { kind: 'approx', value: fn.f(q.p) } })).filter((q) => Number.isFinite(q.v.value));
    if (B.open) cands = cands.filter((q) => q.kind === 'interior' || q.kind === 'nondiff');
    const Sm = OK.extremeSummary(cands, G, { open: !!B.open, boundary: bd });
    out.s6.push({ base, a, src, baseSrc: B.src, region: B.region, open: !!B.open, cands: cands.map((q) => ({ p: q.p, kind: q.kind, v: q.v.value })), max: Sm.mx ? Sm.mx.p : null, min: Sm.mn ? Sm.mn.p : null, maxTies: Sm.maxTies.length, minTies: Sm.minTies.length, gridAbove: !!Sm.gridAbove, gridBelow: !!Sm.gridBelow, noMax: Sm.noMax ?? null, noMin: Sm.noMin ?? null, grid: { lo: G.lo, hi: G.hi } });
  }
});

// ---------------------------------------------------------------- B5: kinds of critical points under scaling
const HB = ['x^3 - 3*x + y^2', 'x^2 - y^2', 'x^4 + y^4', '-(x^2 - 1)^2 - y^2', 'x^2 + x*y + y^2'];
const BOX = { x: [-2, 2], y: [-2, 2] };
out.s5 = [];
HB.forEach((src0, base) => {
  for (const a of FACTORS) {
    const src = sc(a, src0), fn = fn2(src), C = DC.findCritical(fn, null, '1', BOX);
    const pts = (C.floats || []).map((pf, i) => { const H = DC.hessianAt(fn, ...C.points[i], pf, C.search ? C.search.Hscale : null); return { p: pf, kind: H.kind || null, lam: H.lam || null }; });
    out.s5.push({ base, a, src, baseSrc: src0, points: pts });
  }
});

// ---------------------------------------------------------------- B4: the chain rule's agreement under scaling
const PB = [{ f: 'x^2 + y^2', r: ['2cos(t)', '2sin(t)'], t: 'pi/4' }, { f: 'x*y', r: ['1 + t', '2 - t'], t: '1/2' }, { f: 'x^2 - 3*y', r: ['t^2', 'sin(t)'], t: '0.3' }, { f: 'exp(x)*y', r: ['t', 't^3'], t: '-0.7' }];
out.s4 = [];
PB.forEach((B, base) => { for (const a of FACTORS) { const P = DC.chainPath(fn2(sc(a, B.f)), B.r, B.t); out.s4.push({ base, a, f: sc(a, B.f), r: B.r, t: B.t, agree: P.agree, chain: P.chain ? P.chain.value : null, direct: P.direct ? P.direct.value : null }); } });

// ---------------------------------------------------------------- B3: D_u f against ∇f · u under scaling (agreeRel)
// three smooth cases (they must agree for every a) and x²y/(x⁴ + y²) at the origin, where f is not differentiable and
// D_u f = u₁²/u₂ ≠ ∇f · u = 0 (they must disagree for every a)
const K = DC.K, sq = (e) => S.mul(e, e);
const UB = [{ f: 'x^2*y', p: ['1', '2'] }, { f: 'sin(x)*y', p: ['2/5', '-13/10'] }, { f: '4 - x^2 - 2*y^2', p: ['1', '1/2'] }, { f: 'x^2*y/(x^4+y^2)', p: ['0', '0'], not: true }];
out.s3 = [];
UB.forEach((B, base) => {
  for (const a of FACTORS) {
    const aN = S.fromText(String(a), []).expr, special = B.not ? { x: '0', y: '0', value: '0' } : null, fn = fn2(sc(a, B.f), special);
    const facts = B.not ? { fx: '0', fy: '0', dir: (u) => (K(u[1]).value === 0 ? S.int(0) : S.mul(aN, S.div(sq(u[0]), u[1]))) } : null;
    const u = DC.unitDirection('angle', '30', ['1', '0']).u, Du = DC.directionalAt(fn, B.p, u, facts);
    const gx = partialAt(fn, 'x', ...B.p, facts), gy = partialAt(fn, 'y', ...B.p, facts), uf = u.map((e) => K(e).value);
    const dot = gx.value * uf[0] + gy.value * uf[1], T = Math.abs(gx.value * uf[0]) + Math.abs(gy.value * uf[1]);
    out.s3.push({ base, a, f: sc(a, B.f), p: B.p, not: !!B.not, du: Number.isFinite(Du.value) ? Du.value : null, dot, agree: DC.agreeRel(Du.value, dot, T) });
  }
});

// ---------------------------------------------------------------- B1: the difference quotient's cancellation flag under scaling
const QB = [{ f: 'x^2 + y', p: ['1', '2'] }, { f: 'sin(x*y)', p: ['1/2', '1'] }, { f: 'x*y', p: ['0', '0'] }];
out.s1 = [];
QB.forEach((B, base) => { for (const a of FACTORS) for (const h of ['1/10', '1/1000', '1/10000000', '1/10000000000']) { const q = quotient(fn2(sc(a, B.f)), B.p[0], B.p[1], [S.int(1), S.int(0)], h); out.s1.push({ base, a, f: sc(a, B.f), p: B.p, h, kind: q.kind, value: Number.isFinite(q.value) ? q.value : null, cancellation: !!q.cancellation }); } });

// ---------------------------------------------------------------- the evaluator: signs of small constants (signOf, conditions at floating-point points)
const EB = [['1/(1e-14*sqrt(2))', {}], ['1/(1e-14*sqrt(3)*x)', { x: '2' }], ['1/(1e-14*x)', { x: 0.5 }], ['sqrt(1e-14*x)', { x: 0.3 }], ['1/(x - 0.1)', { x: 0.1000000000001 }],
  ['1/(sin(pi*x))', { x: 1.0000000000000002 }], ['1/(x - 0.1)', { x: 0.1 }], ['log(1e-20*x)', { x: 0.7 }], ['1/(exp(-40)*x)', { x: '3' }], ['1/(10^-15 + x)', { x: '0' }]];
out.se = EB.map(([src, pt]) => { const F = S.fromText(src, Object.keys(pt)), r = valueAt(F, pt); return { src, pt, kind: r.kind, value: Number.isFinite(r.value) ? r.value : null, text: r.node ? S.text(r.node) : null }; });

// ---------------------------------------------------------------- level surfaces: the jump test under scaling
out.siso = [];
for (const [src0, c0, what] of [['x^2 + y^2 + z^2', '1.1', 'a sphere (radius √1.1, off the grid): every crossing is real'], ['1/x', '0', 'a pole, not a crossing: 1/x is never 0']]) for (const a of FACTORS) {
  const F = S.fromText(sc(a, src0), ['x', 'y', 'z']), f = S.compileFloat(F), c = a * Number(c0);
  const M = levelSurface(f, { x: [-2, 2], y: [-2, 2], z: [-2, 2] }, 20, c);
  let nearPlane = 0; for (let i = 0; i < M.positions.length; i += 3) if (Math.abs(M.positions[i]) < 1e-6) nearPlane++;
  out.siso.push({ src: sc(a, src0), base: src0, a, what, vertices: M.positions.length / 3, onPlaneX0: nearPlane });
}

process.stdout.write(JSON.stringify(out, (k, v) => (typeof v === 'bigint' ? String(v) : Number.isNaN(v) ? null : v === Infinity || v === -Infinity ? null : v)));

// Integration in one variable for Calculo 3D (Milestone 3A.0, corrected): adaptive Gauss–Kronrod quadrature with an
// error estimate, an expression-aware wrapper that checks the domain and looks for narrow features with interval
// enclosures, and exact integrals of powers that show when an improper integral converges or diverges.
//
// Integrals are oriented: ∫_a^b = −∫_b^a, and ∫_a^a = 0. Lengths and areas are not (curves.length is never negative).
//
// quad() returns an approx result whose error is an ESTIMATE (the difference between the 7-point Gauss and 15-point
// Kronrod rules, summed over the pieces): what the method believes, not a guarantee. Every result says how far apart
// its samples were (gap): a feature narrower than that between two samples can be missed entirely, and then the
// estimate is wrong without knowing it. That is a limit of finite sampling. Known features can be handled by giving
// breakpoints (points) or more initial pieces (initial); integrate() can find narrow features for typed expressions
// with interval enclosures, within a budget, but no finite method finds every narrow feature of every function.
// quad() is unresolved, with no number, when the integrand is undefined at a sample point, when the tolerance is not
// reached within the evaluation budget, or when an enclosure still shows that a piece may hide a feature.
import { Q } from '../la/rational.js';
import * as S from './sym.js';
import { approx, estimate, exact, divergent, unresolved, undef } from './result.js';
import { compileEnclosure, domainDecider } from './enclose.js';

// Gauss–Kronrod 7–15 nodes and weights on [−1, 1] (standard values, to 15 significant digits or more).
const XK = [0.991455371120812639, 0.949107912342758525, 0.864864423359769073, 0.741531185599394440, 0.586087235467691130, 0.405845151377397167, 0.207784955007898468, 0];
const WK = [0.022935322010529225, 0.063092092629978553, 0.104790010322250184, 0.140653259715525919, 0.169004726639267903, 0.190350578064785410, 0.204432940075298892, 0.209482141084727828];
const WG = [0.129484966168869693, 0.279705391489276668, 0.381830050505118945, 0.417959183673469388];   // at XK[1], XK[3], XK[5], XK[7]
const GAP = XK[6];   // the widest gap between neighbouring nodes, as a fraction of the half-width (centre to the next node)

function gk15(f, a, b) {   // a < b
  const c = (a + b) / 2, h = (b - a) / 2;
  const fc = f(c); let k = WK[7] * fc, g = WG[3] * fc, lo = fc, hi = fc;
  for (let i = 0; i < 7; i++) {
    const x = h * XK[i], f1 = f(c - x), f2 = f(c + x);
    k += WK[i] * (f1 + f2);
    if (i % 2 === 1) g += WG[(i - 1) / 2] * (f1 + f2);
    lo = Math.min(lo, f1, f2); hi = Math.max(hi, f1, f2);
  }
  return { a, b, value: k * h, err: Math.abs((k - g) * h), lo, hi };
}
// The union of enclosures of f over n equal parts of [a, b] (null if f is defined nowhere there).
function encloseOn(enc, a, b, n) {
  let lo = Infinity, hi = -Infinity, any = false;
  for (let i = 0; i < n; i++) { const E = enc([[a + (b - a) * i / n, a + (b - a) * (i + 1) / n]]); if (E) { any = true; lo = Math.min(lo, E[0]); hi = Math.max(hi, E[1]); } }
  return any ? [lo, hi] : null;
}

// quad(f, a, b, options): the oriented integral of a plain function f of one number.
//   tol: relative tolerance on the estimate; maxEval: evaluation budget.
//   points: breakpoints inside the interval (known features, kinks, peaks), with pieces graded towards each (grade
//     halvings); initial: equal pieces per segment.
//   enclose: (box) → [lo, hi], an enclosure of f (compileEnclosure); with it, a piece whose enclosure goes far beyond
//     its samples (see hides below) is split further, and the result also carries an enclosure of the integral
//     itself (bound: [lo, hi], as reliable as the enclosures).
export function quad(f, a, b, { tol = 1e-10, maxEval = 20000, points = [], grade = 24, initial = 1, enclose = null } = {}) {
  if (!(Number.isFinite(a) && Number.isFinite(b))) return unresolved('the interval must have finite ends');
  if (a === b) {
    return Number.isFinite(f(a)) ? exact(0, '0', { node: S.int(0), note: 'the interval has no length' }) : undef('the integrand is undefined at the only point of the interval');
  }
  const sign = a < b ? 1 : -1, lo = Math.min(a, b), hi = Math.max(a, b);
  let evals = 0, bad = null, scale = 0;
  const g = (x) => { evals++; const v = f(x); if (!Number.isFinite(v)) { if (bad === null) bad = x; } else if (Math.abs(v) > scale) scale = Math.abs(v); return v; };
  // breakpoints, each with pieces graded geometrically towards it (2^−1 … 2^−grade of the neighbouring segment), because
  // Gauss–Kronrod never samples the ends of a piece: a feature at a breakpoint would otherwise still fall between samples
  const bps = [...new Set(points.filter((p) => Number.isFinite(p) && p > lo && p < hi))].sort((p, q) => p - q);
  const raw = [lo, ...bps, hi], graded = [...raw];
  bps.forEach((p, i) => { const left = p - raw[i], right = raw[i + 2] - p; for (let k = 1; k <= grade; k++) { graded.push(p - left * 2 ** -k, p + right * 2 ** -k); } });
  const cuts = [...new Set(graded)].sort((p, q) => p - q);
  const n0 = Math.max(1, Math.min(10000, Math.floor(initial)));
  let pieces = [];
  for (let i = 0; i + 1 < cuts.length; i++) for (let k = 0; k < n0; k++) pieces.push(gk15(g, cuts[i] + (cuts[i + 1] - cuts[i]) * k / n0, cuts[i] + (cuts[i + 1] - cuts[i]) * (k + 1) / n0));
  const undefinedAt = () => unresolved(`the integrand is undefined or infinite at t ≈ ${bad.toPrecision(6)}`);
  if (bad !== null) return undefinedAt();
  const total = () => pieces.reduce((s, p) => s + p.value, 0), errSum = () => pieces.reduce((s, p) => s + p.err, 0);
  // May this piece hide a feature its samples missed? Only with an enclosure, and only for gross misses: interval
  // enclosures over-estimate (a little more where an expression repeats a variable), so a piece is suspect when its
  // enclosure goes beyond its samples by more than 4 times their spread AND by more than 5% of the largest value seen,
  // and that could change the integral by more than the tolerance. Smaller features can still be missed.
  const withOver = (p) => { if (enclose) { const E = encloseOn(enclose, p.a, p.b, 8); p.over = E ? Math.max(E[1] - p.hi, p.lo - E[0], 0) : 0; } else p.over = 0; return p; };
  pieces.forEach(withOver);
  const hides = (p, T) => p.over > Math.max(4 * (p.hi - p.lo), 0.05 * scale) && (p.b - p.a) * p.over > tol * Math.max(1, Math.abs(T)) && p.b - p.a > (hi - lo) * 2 ** -40;
  let refinedForFeatures = 0;
  for (;;) {
    const T = total(), E = errSum(), suspect = enclose ? pieces.filter((p) => hides(p, T)) : [];
    if (E <= tol * Math.max(1, Math.abs(T)) && !suspect.length) break;
    if (evals + 30 > maxEval) {
      if (suspect.length) return unresolved(`the samples give ≈ ${T.toPrecision(6)}, but an interval enclosure shows the integrand may be much larger than the samples near t ≈ ${((suspect[0].a + suspect[0].b) / 2).toPrecision(6)}, and the budget of ${maxEval} evaluations ran out before that was settled`, { evaluations: evals });
      return unresolved(`the quadrature did not reach its tolerance in ${maxEval} evaluations (estimated error ${E.toPrecision(2)}); the integrand may be unbounded or oscillate fast`, { evaluations: evals });
    }
    const w = suspect.length ? suspect.reduce((p, q) => (q.b - q.a > p.b - p.a ? q : p)) : pieces.reduce((p, q) => (q.err > p.err ? q : p));
    if (suspect.length) refinedForFeatures++;
    const m = (w.a + w.b) / 2;
    if (!(m > w.a && m < w.b)) return unresolved('the interval could not be divided further in floating point');
    const L = withOver(gk15(g, w.a, m)), R = withOver(gk15(g, m, w.b));
    if (bad !== null) return undefinedAt();
    pieces = pieces.filter((p) => p !== w); pieces.push(L, R);
  }
  pieces.sort((p, q) => p.a - q.a);
  let value = total(), err = errSum();
  err = Math.max(err, 1e-15 * Math.max(1, Math.abs(value)) * pieces.length);   // never below rounding: an estimate of 0 would overstate it
  const gap = Math.max(...pieces.map((p) => (p.b - p.a) / 2 * GAP));
  const extra = { evaluations: evals, pieces: pieces.length, gap, refinedForFeatures };
  if (enclose) {   // an enclosure of the integral: Σ (width × enclosure of f) over the final pieces, each in 8 parts
    let L = 0, U = 0;
    for (const p of pieces) { const Ep = encloseOn(enclose, p.a, p.b, 8); if (!Ep) { L = -Infinity; U = Infinity; break; } L += (p.b - p.a) * Ep[0]; U += (p.b - p.a) * Ep[1]; }
    if (value < L - err || value > U + err) return unresolved(`the quadrature (≈ ${value.toPrecision(6)}) lies outside the interval enclosure of the integral [${L.toPrecision(6)}, ${U.toPrecision(6)}], so neither can be trusted here`, extra);
    extra.enclosure = sign > 0 ? [L, U] : [-U, -L];
  }
  return approx(sign * value, 'adaptive Gauss–Kronrod quadrature (7–15 points)', estimate(err), extra);
}

// integrate(F, a, b, options): the oriented integral of a typed expression in one variable (F from sym.fromText with
// one variable). The domain is checked on the whole closed interval first, from the expression as typed:
//   - defined throughout (proved by enclosures): every supported function is continuous on its domain, so this is an
//     ordinary (proper) integral; it is computed by quad() with the enclosure, which also looks for narrow features;
//   - undefined somewhere in it: an improper integral, or no integral; it is never computed as an ordinary one. Powers
//     of the variable alone go to the exact integratePower (convergent or divergent); anything else is unresolved;
//   - undecided: unresolved.
export function integrate(F, a, b, opts = {}) {
  const v = F.variables[0], f1 = S.compileFloat(F), f = (t) => f1([t]);
  if (!(Number.isFinite(a) && Number.isFinite(b))) return unresolved('the interval must have finite ends');
  const lo = Math.min(a, b), hi = Math.max(a, b);
  const d = domainDecider(F.conditions || [], [v], { depth: 12 })([[lo, hi]]);
  if (d !== 'inside') {
    const e = F.expr;
    if (e.t === 'pow' && e.b.t === 'v' && e.e.t === 'n' && Number.isInteger(a * 2 ** 20) && Number.isInteger(b * 2 ** 20)) {
      return integratePower(e.e.q, Q.of(Math.round(a * 2 ** 20), 2 ** 20), Q.of(Math.round(b * 2 ** 20), 2 ** 20));
    }
    if (a === b) return undef('the integrand is undefined at the only point of the interval');
    return d === 'meets'
      ? unresolved(`the integrand is not defined at every point of [${lo}, ${hi}], so this is an improper integral (or none); it is not computed as an ordinary one`)
      : unresolved(`it could not be shown that the integrand is defined at every point of [${lo}, ${hi}]`);
  }
  return quad(f, a, b, { ...opts, enclose: compileEnclosure(F.expr, [v]) });
}

// ∫_a^b x^p dx exactly, for rational p and rational a, b (oriented: ∫_b^a = −∫_a^b; ∫_a^a = 0 where x^p is defined at
// a). The integral is improper when p < 0 and 0 is in [a, b]: it converges when p > −1 (∫₀¹ x^(−1/2) dx = 2) and
// diverges when p ≤ −1 (∫₀¹ dx/x). A negative base with a non-whole p is outside the real domain unless the
// denominator of p is odd.
export function integratePower(p, a, b) {
  p = Q.of(p); a = Q.of(a); b = Q.of(b);
  if (a.cmp(b) === 0) {
    const bad = (a.sign() === 0 && p.sign() <= 0) || (a.sign() < 0 && !p.isInteger() && p.d % 2n === 0n);
    return bad ? undef(`x^(${p.toString()}) is not defined at the only point of the interval`) : exact(0, '0', { node: S.int(0), note: 'the interval has no length' });
  }
  if (a.cmp(b) > 0) {   // oriented: the same integral with the sign changed
    const r = integratePower(p, b, a);
    if (r.kind !== 'exact') return r;
    const v = S.neg(r.node); return exact(S.toFloat(v, {}), S.pretty(v), { node: v, improper: r.improper, oriented: 'reversed' });
  }
  if (!p.isInteger() && p.d % 2n === 0n && a.sign() < 0) return undef(`x^(${p.toString()}) is not real for negative x`);
  const containsZero = a.sign() <= 0 && b.sign() >= 0;
  if (p.sign() < 0 && containsZero) {
    if (p.cmp(Q.MINUS_ONE) <= 0) return divergent(`x^(${p.toString()}) is unbounded at 0 and its integral near 0 grows without bound (p ≤ −1)`);
    if (a.sign() < 0 && b.sign() > 0) {   // both sides of 0: the sum of two convergent improper integrals
      const left = integratePower(p, a, Q.ZERO), right = integratePower(p, Q.ZERO, b);
      if (left.kind !== 'exact' || right.kind !== 'exact') return left.kind !== 'exact' ? left : right;
      const v = S.add(left.node, right.node); return exact(S.toFloat(v, {}), S.pretty(v), { node: v, improper: true });
    }
  }
  const X = (t) => S.num(t);
  let v;
  if (p.eq(Q.MINUS_ONE)) v = S.sub(S.fn('ln', S.fn('abs', X(b))), S.fn('ln', S.fn('abs', X(a))));
  else { const p1 = S.num(p.add(Q.ONE)); v = S.div(S.sub(S.pow(X(b), p1), S.pow(X(a), p1)), p1); }
  return exact(S.toFloat(v, {}), S.pretty(v), { node: v, improper: p.sign() < 0 && containsZero });
}

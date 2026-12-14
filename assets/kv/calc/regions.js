// Regions and their integrals for Calculo 3D (Milestone 3C): regions described by iterated bounds in Cartesian, polar,
// cylindrical and spherical coordinates, checked, and integrated exactly where the integrand and the bounds are
// polynomials, or numerically with an estimate and, where possible, an interval bound.
//
// A region is a list of variables, innermost first, each with a lower and an upper bound that may use only the
// variables outside it: 0 ≤ x ≤ 1, x² ≤ y ≤ x is { order: ['y', 'x'], bounds: { y: ['x^2', 'x'], x: ['0', '1'] } }.
// The bounds map the unit square or cube onto the region, one variable at a time,
//   v_i = lo_i + (hi_i − lo_i)·u_i      (u_i in [0, 1], the outer variables already fixed),
// so ∫_R f dA = ∫_{[0,1]^d} f(v(u))·J(v(u))·Π (hi_i − lo_i) du, where J is the coordinates' own factor (r in polar and
// cylindrical coordinates, ρ² sin φ in spherical ones). Everything numerical then happens on the unit square or cube.
//
// What is checked before anything is computed:
//   - the bounds are in order (lo ≤ hi for every value of the outer variables), so they describe a region;
//   - r ≥ 0 and ρ ≥ 0, and φ in [0, π]: the conventions of 3A's coordinates explorer;
//   - an angle that runs over more than one full turn counts points more than once: allowed (it is the overlapping
//     example), and said;
//   - the integrand is defined at every point of the region. If it is undefined at a point of the region (inside or on
//     its edge, such as 1/r at the centre of a disc), the integral is improper, and it is not computed: an improper
//     integral may converge or diverge, and evaluating it is outside this engine. Where a square root's or an inverse
//     sine's argument reaches its limit exactly on the region's edge (√(1 − x² − y²) over the unit disc), rounding
//     cannot decide the last thin margin; the integral is then computed with that stated.
//
// How each condition was established (3C.1), reported with every result as its validity:
//   'exact'    proved in exact rational arithmetic (a polynomial's Bernstein coefficients, bernstein.js, or a rational
//              constant);
//   'interval' proved by interval arithmetic with outward rounding (enclose.js), under its numerical assumption;
//   'sampled'  in thin cells where a condition holds with equality (the region's edge, a cusp), checked only at sample
//              points. Then nothing that depends on it is called proved: an exact value is exact for the iterated
//              integral as written, and an interval bound is conditional on the sampled cells.
import * as S from './sym.js';
import * as P from './poly.js';
import { compileEnclosure } from './enclose.js';
import { provedSign, polyOf } from './bernstein.js';
import { cubatureSteps } from './cubature.js';
import { sig } from './result.js';

// ---------------------------------------------------------------- coordinate systems
// vars: the region's variables; integrand: the variables an integrand may use; map: x, y, z in the region's
// variables; factor: the volume factor; angles: variables that are angles (exact integrals need their bounds to be
// multiples of π/12); polyVars / polyMap: the variables of the exact computation and how typed names map onto them.
const sys = (d) => Object.freeze(d);
export const SYSTEMS = {
  cartesian2: sys({ dims: 2, vars: ['x', 'y'], integrand: ['x', 'y'], map: { x: 'x', y: 'y' }, factor: '1', angles: [], name: 'Cartesian' }),
  polar: sys({ dims: 2, vars: ['r', 'theta'], integrand: ['x', 'y', 'r', 'theta'], map: { x: 'r*cos(theta)', y: 'r*sin(theta)' }, factor: 'r', angles: ['theta'], name: 'polar' }),
  cartesian3: sys({ dims: 3, vars: ['x', 'y', 'z'], integrand: ['x', 'y', 'z'], map: { x: 'x', y: 'y', z: 'z' }, factor: '1', angles: [], name: 'Cartesian' }),
  cylindrical: sys({ dims: 3, vars: ['r', 'theta', 'z'], integrand: ['x', 'y', 'z', 'r', 'theta'], map: { x: 'r*cos(theta)', y: 'r*sin(theta)', z: 'z' }, factor: 'r', angles: ['theta'], name: 'cylindrical' }),
  spherical: sys({ dims: 3, vars: ['rho', 'phi', 'theta'], integrand: ['x', 'y', 'z', 'rho', 'phi', 'theta'], map: { x: 'rho*sin(phi)*cos(theta)', y: 'rho*sin(phi)*sin(theta)', z: 'rho*cos(phi)' }, factor: 'rho^2*sin(phi)', angles: ['phi', 'theta'], name: 'spherical' }),
};
export const SYMBOL = { x: 'x', y: 'y', z: 'z', r: 'r', theta: 'θ', rho: 'ρ', phi: 'φ' };
const node = (text, vars) => S.fromText(text, vars).expr;
const PRETTY_FACTOR = { cartesian2: '', polar: 'r', cartesian3: '', cylindrical: 'r', spherical: 'ρ² sin φ' };
export const factorText = (system) => PRETTY_FACTOR[system];

// ---------------------------------------------------------------- reading a region
// spec: { system, order: [innermost, …, outermost], bounds: { v: [loText, hiText] } }
// Returns { region } or { error, field } (field: "v.lo" or "v.hi", the entry to mark).
export function parseRegion(spec) {
  const def = SYSTEMS[spec.system];
  if (!def) return { error: `Unknown coordinate system ${spec.system}` };
  const order = spec.order;
  if (!Array.isArray(order) || order.length !== def.dims || new Set(order).size !== def.dims || !order.every((v) => def.vars.includes(v))) return { error: 'The order of integration must use each variable once' };
  const lo = {}, hi = {};
  for (let i = 0; i < order.length; i++) {
    const v = order[i], outer = order.slice(i + 1), b = (spec.bounds || {})[v] || [];
    for (const [k, text, store] of [['lo', b[0], lo], ['hi', b[1], hi]]) {
      const field = `${v}.${k}`, what = `The ${k === 'lo' ? 'lower' : 'upper'} bound for ${SYMBOL[v]}`;
      if (text == null || !String(text).trim()) return { error: `${what}: type a bound`, field };
      try {
        const F = S.fromText(String(text), outer);
        const v0 = S.toFloat(F.expr, Object.fromEntries(outer.map((w) => [w, 0.37])));
        if (!outer.length && !Number.isFinite(v0)) return { error: `${what} is not a finite number`, field };
        store[v] = { expr: F.expr, conditions: F.conditions, text: String(text).trim() };
      } catch (e) {
        const msg = e.message || String(e);
        if (!outer.length) return { error: `${what} must be a number: the outermost variable's bounds are constants${/Unknown name/.test(msg) ? '' : ` (${msg})`}`, field };
        return { error: /Unknown name/.test(msg) ? `${what} may use only ${outer.map((w) => SYMBOL[w]).join(' and ')}, the variables outside it` : `${what}: ${msg}`, field };
      }
    }
  }
  return { region: { system: spec.system, def, order: order.slice(), lo, hi, dims: def.dims } };
}
// "0 ≤ y ≤ x², 0 ≤ x ≤ 1" style text, innermost first
export function regionText(region) {
  return region.order.map((v) => `${S.pretty(region.lo[v].expr)} ≤ ${SYMBOL[v]} ≤ ${S.pretty(region.hi[v].expr)}`).join(', ');
}
// "∫₀¹ ∫_{x²}^{x} … dy dx"
export function integralText(region, fText, { factor = true } = {}) {
  const f = factor && PRETTY_FACTOR[region.system] ? `(${fText}) ${PRETTY_FACTOR[region.system]}` : fText;
  const outerFirst = region.order.slice().reverse();
  return `${outerFirst.map((v) => `∫ from ${S.pretty(region.lo[v].expr)} to ${S.pretty(region.hi[v].expr)}`).join(' ')} ${f} ${region.order.map((v) => `d${SYMBOL[v]}`).join(' ')}`;
}

// ---------------------------------------------------------------- the map from the unit cube
const U = (i) => `u${i}`;
// env: each region variable as an expression in u0 … u(d−1); jac: the factors hi − lo, in u.
function compose(region) {
  const env = {}, jac = [];
  for (let i = region.dims - 1; i >= 0; i--) {
    const v = region.order[i], lo = S.subst(region.lo[v].expr, env), hi = S.subst(region.hi[v].expr, env), w = S.sub(hi, lo);
    env[v] = S.add(lo, S.mul(w, S.variable(U(i))));
    jac[i] = w;
  }
  return { env, jac };
}
// The integrand F (typed in the system's integrand variables) in the region's own variables, with cos²u + sin²u
// replaced by 1 wherever the two appear with the same factor (x² + y² becomes r², and x² + y² + z² becomes ρ²). That
// identity holds everywhere, and without it interval enclosures of x² + y² in polar coordinates are needlessly wide.
function inSystem(region, expr) {
  const def = region.def, sv = def.vars, m = {};
  for (const [k, t] of Object.entries(def.map)) if (!sv.includes(k)) m[k] = node(t, sv);
  return def.angles.length ? pythagoras(S.subst(expr, m)) : S.subst(expr, m);
}
const isTrigSq = (x, f) => x.t === 'pow' && x.e.t === 'n' && x.e.q.eq(2) && x.b.t === 'fn' && x.b.f === f;
function splitTrig(term, f) {   // every way to write term = rest · f(arg)²: [{ arg, rest }]
  if (isTrigSq(term, f)) return [{ arg: term.b.x, rest: S.int(1) }];
  if (term.t === 'mul') return term.a.map((y, i) => (isTrigSq(y, f) ? { arg: y.b.x, rest: S.mul(...term.a.filter((_, j) => j !== i)) } : null)).filter(Boolean);
  return [];
}
export function pythagoras(x) {
  switch (x.t) {
    case 'add': {
      let terms = x.a.map(pythagoras);
      for (let changed = true; changed;) {
        changed = false;
        outer: for (let i = 0; i < terms.length; i++) {
          for (const c of splitTrig(terms[i], 'cos')) {
            for (let j = 0; j < terms.length; j++) {
              if (j === i) continue;
              for (const s2 of splitTrig(terms[j], 'sin')) {
                if (S.key(s2.arg) === S.key(c.arg) && S.key(s2.rest) === S.key(c.rest)) {
                  terms = terms.filter((_, k) => k !== i && k !== j); terms.push(c.rest); changed = true; break outer;
                }
              }
            }
          }
        }
        if (changed) { const t = S.add(...terms); terms = t.t === 'add' ? t.a : [t]; }
      }
      return terms.length === 1 ? terms[0] : S.add(...terms);
    }
    case 'mul': return S.mul(...x.a.map(pythagoras));
    case 'pow': return S.pow(pythagoras(x.b), pythagoras(x.e));
    case 'fn': return S.fn(x.f, pythagoras(x.x));
    default: return x;
  }
}
// mapper(region) → (u) → { v: { r, theta, … }, p: [x, y(, z)] }: for drawing the region from its parameters
export function mapper(region) {
  const { env } = compose(region), us = region.order.map((_, i) => U(i));
  const fs = region.def.vars.map((v) => S.compileFloat({ expr: env[v], conditions: [], variables: us }, us));
  const def = region.def, sv = def.vars;
  const xyz = Object.keys(def.map).map((k) => S.compileFloat({ expr: node(def.map[k], sv), conditions: [], variables: sv }, sv));
  return (u) => { const vals = fs.map((f) => f(u)); return { v: Object.fromEntries(sv.map((k, i) => [k, vals[i]])), p: xyz.map((f) => f(vals)) }; };
}

// ---------------------------------------------------------------- deciding conditions over the unit cube
// decide(conds, d) → { verdict: 'inside' | 'meets' | 'edge' | 'unresolved', witness, edgeMeasure, edgeCells }
// conds: [{ rel, expr (in u), why }]. 'meets' gives a witness point u where a condition fails. 'edge': every condition
// holds on the whole cube except in cells touching its boundary, where only conditions that may hold with equality
// there (≥ 0, |·| ≤ 1) remain undecided, failing at most by rounding (10⁻⁹ of their size).
const TOL = 1e-12;   // a failure smaller than this, relative to the condition's size, is treated as rounding (3C.1: was 10⁻⁹)
function verdictOf(rel, [lo, hi]) {
  switch (rel) {
    case '>0': return lo > 0 ? 'inside' : hi <= 0 ? 'meets' : 'mixed';
    case '>=0': return lo >= 0 ? 'inside' : hi < 0 ? 'meets' : 'mixed';
    case '!=0': return lo > 0 || hi < 0 ? 'inside' : lo === 0 && hi === 0 ? 'meets' : 'mixed';
    case '[-1,1]': return lo >= -1 && hi <= 1 ? 'inside' : lo > 1 || hi < -1 ? 'meets' : 'mixed';
  }
  return 'mixed';
}
const amount = (rel, v) => (rel === '>0' ? (v <= 0 ? Math.max(-v, Number.MIN_VALUE) : 0) : rel === '>=0' ? Math.max(-v, 0) : rel === '!=0' ? (v === 0 ? 1 : 0) : rel === '[-1,1]' ? Math.max(Math.abs(v) - 1, 0) : 0);
const tolerant = (rel) => rel === '>=0' || rel === '[-1,1]';
export function decide(conds, d, { depth = d === 2 ? 9 : 6, budget = 60000 } = {}) {
  const us = Array.from({ length: d }, (_, i) => U(i));
  const live0 = [];
  let how = 'exact';   // weakened to 'interval' and 'sampled' as conditions need those
  for (const c of conds) {
    // a condition that does not depend on the region's position is decided once, exactly for a rational number
    if (us.every((u) => S.freeOf(c.expr, u))) {
      const v = c.expr.t === 'n' ? c.expr.q.sign() : S.toFloat(c.expr, {});
      const ok = c.rel === '>0' ? v > 0 : c.rel === '>=0' ? v >= 0 : c.rel === '!=0' ? v !== 0 : c.rel === '[-1,1]' ? (c.expr.t === 'n' ? c.expr.q.abs().cmp(1) <= 0 : Math.abs(v) <= 1) : false;
      if (!ok) return { verdict: 'meets', witness: { u: us.map(() => 0.5), why: c.why } };
      if (c.expr.t !== 'n') how = 'interval';
      continue;
    }
    // a polynomial condition with rational coefficients: proved exactly, where its Bernstein coefficients allow
    if (exactlyProved(c, us)) continue;
    how = 'interval';
    const enc = compileEnclosure(c.expr, us);
    // the centred form g(c) + ∇g(box)·(box − c), where g is continuously differentiable: much tighter than the plain
    // enclosure for expressions that repeat a variable, such as 1 − u − (1 − u)·v; both hold, so they are intersected
    let grad = null;
    if (!containsAbs(c.expr)) { try { const gs = us.map((u) => compileEnclosure(S.diff(c.expr, u), us)); grad = (b) => gs.map((e) => e(b)); } catch (e) { grad = null; } }
    const both = (box) => {
      const E = enc(box); if (!E || !grad) return E;
      const G = grad(box), mid = box.map(([a, b]) => (a + b) / 2), Ec = enc(mid.map((m) => [m, m]));
      if (!Ec || !G.every((Gi) => Gi && Number.isFinite(Gi[0]) && Number.isFinite(Gi[1]))) return E;
      let rem = 0; G.forEach((Gi, i) => { rem += Math.max(Math.abs(Gi[0]), Math.abs(Gi[1])) * (box[i][1] - box[i][0]) / 2; });
      rem = rem * (1 + 2 ** -40) + 1e-300;
      const lo = Math.max(E[0], Ec[0] - rem), hi = Math.min(E[1], Ec[1] + rem);
      return lo <= hi ? [lo, hi] : E;
    };
    live0.push({ ...c, enc: both, val: S.compileFloat({ expr: c.expr, conditions: [], variables: us }, us) });
  }
  const cs = live0;
  let used = 0, witness = null, edge = 0, edgeCells = [], unresolvedAt = null, interior = false;
  const onFace = (p) => p.some((x) => x === 0 || x === 1);
  const touches = (box) => box.some(([a, b]) => a === 0 || b === 1);
  function corners(box) { let pts = [[]]; for (const [a, b] of box) pts = pts.flatMap((p) => [[...p, a], [...p, b]]); pts.push(box.map(([a, b]) => (a + b) / 2)); return pts; }
  function visit(box, k, live) {
    if (witness || unresolvedAt) return;
    used++;
    const mixed = [];
    for (const c of live) {
      const G = c.enc(box);
      if (G === null) { witness = { u: box.map(([a, b]) => (a + b) / 2), why: c.why }; return; }
      const v = verdictOf(c.rel, G);
      if (v === 'meets') { witness = { u: box.map(([a, b]) => (a + b) / 2), why: c.why }; return; }
      if (v === 'mixed') mixed.push(c);
    }
    if (!mixed.length) return;
    for (const c of mixed) {
      let size = 1, neg = false, pos = false;
      for (const p of corners(box)) {
        const g = c.val(p); if (!Number.isFinite(g)) continue;
        size = Math.max(size, Math.abs(g));
        const a = amount(c.rel, g);
        if (a > 0 && !(tolerant(c.rel) && a <= TOL * size && onFace(p))) { witness = { u: p, why: c.why }; return; }
        if (g < 0) neg = true; else if (g > 0) pos = true;
      }
      if (c.rel === '!=0' && neg && pos) { witness = { u: zeroBetween(c, corners(box)), why: c.why }; return; }
    }
    if (k === 0 || used > budget) {
      // undecided at the finest level: accepted only for conditions that may hold with equality (≥ 0, |·| ≤ 1), and
      // only when a grid of points across the cell shows no failure beyond rounding (such cells lie where the
      // condition is 0 or ±1: along the region's edge, or where two bounds meet, as at the cardioid's cusp)
      if (mixed.every((c) => tolerant(c.rel))) {
        const n = 4, pts = [];
        const rec = (pre, i) => { if (i === d) { pts.push(pre); return; } const [a, b] = box[i]; for (let j = 0; j <= n; j++) rec([...pre, a + (b - a) * j / n], i + 1); };
        rec([], 0);
        for (const c of mixed) {
          let size = 1; const vals = pts.map((p) => c.val(p)); for (const g of vals) if (Number.isFinite(g)) size = Math.max(size, Math.abs(g));
          for (let j = 0; j < pts.length; j++) { const g = vals[j]; if (Number.isFinite(g) && amount(c.rel, g) > TOL * size) { witness = { u: pts[j], why: c.why }; return; } }
          // 3C.1: a narrow place where the condition fails can fall between the samples (a dip of radius 10⁻⁵ inside a
          // cell of side 2⁻⁹). Descend from the worst sample towards the condition's minimum inside the cell: a dip is
          // found, and becomes a witness; a condition that only touches 0, as along an edge, stays at 0.
          const dip = descend(c, box, pts[worstSample(c, vals)]);
          if (dip && amount(c.rel, dip.g) > TOL * size) { witness = { u: dip.p, why: c.why }; return; }
        }
        let vol = 1; for (const [a, b] of box) vol *= b - a; edge += vol; edgeCells.push(box); if (!touches(box)) interior = true;
        return;
      }
      unresolvedAt = box.map(([a, b]) => (a + b) / 2); return;
    }
    let kids = [[]];
    for (const [a, b] of box) { const m = (a + b) / 2; kids = kids.flatMap((h) => [[...h, [a, m]], [...h, [m, b]]]); }
    for (const kb of kids) visit(kb, k - 1, mixed);
  }
  visit(us.map(() => [0, 1]), depth, cs);
  if (witness) return { verdict: 'meets', witness };
  if (unresolvedAt) return { verdict: 'unresolved', at: unresolvedAt, exhausted: used > budget };
  return edge > 0 ? { verdict: 'edge', edgeMeasure: edge, edgeCells, interior, how: 'sampled' } : { verdict: 'inside', how };
}
// where a condition that must not be 0 is 0: bisection between two corners where it has opposite signs (3C.1: the
// witness was the cell's centre, which can be far from the zero)
function zeroBetween(c, pts) {
  const vals = pts.map((p) => c.val(p));
  const i = vals.findIndex((g) => g < 0), j = vals.findIndex((g) => g > 0);
  let a = pts[i], b = pts[j], ga = vals[i];
  for (let k = 0; k < 60; k++) {
    const m = a.map((x, t) => (x + b[t]) / 2), g = c.val(m);
    if (!Number.isFinite(g)) return m;   // undefined there: also a witness
    if (g === 0) return m;
    if ((g < 0) === (ga < 0)) { a = m; ga = g; } else b = m;
  }
  return a.map((x, t) => (x + b[t]) / 2);
}
// the sample where the condition is closest to failing: smallest g for ≥ 0, largest |g| for |g| ≤ 1
function worstSample(c, vals) {
  let k = 0, best = Infinity;
  vals.forEach((g, j) => { if (!Number.isFinite(g)) return; const m = c.rel === '[-1,1]' ? 1 - Math.abs(g) : g; if (m < best) { best = m; k = j; } });
  return k;
}
// projected gradient descent on the condition's margin (g for ≥ 0, 1 − |g| for |g| ≤ 1) inside a box, with central
// differences and backtracking: a heuristic search that can only find failures, never prove their absence
function descend(c, box, start) {
  const margin = (p) => { const g = c.val(p); return Number.isFinite(g) ? (c.rel === '[-1,1]' ? 1 - Math.abs(g) : g) : NaN; };
  const clamp = (p) => p.map((x, i) => Math.min(box[i][1], Math.max(box[i][0], x)));
  const w = Math.max(...box.map(([a, b]) => b - a));
  let p = start.slice(), m = margin(p);
  if (!Number.isFinite(m)) return null;
  let step = w / 4;
  for (let it = 0; it < 30 && step > w * 1e-9; it++) {
    const h = w * 1e-6, grad = p.map((x, i) => { const a = p.slice(), b = p.slice(); a[i] = x + h; b[i] = x - h; return (margin(a) - margin(b)) / (2 * h); });
    const n = Math.hypot(...grad); if (!(n > 0) || !Number.isFinite(n)) break;
    let moved = false;
    while (step > w * 1e-9) { const q = clamp(p.map((x, i) => x - (step * grad[i]) / n)), mq = margin(q); if (mq < m) { p = q; m = mq; moved = true; step *= 1.5; break; } step /= 2; }
    if (!moved) break;
  }
  const g = c.val(p);
  return Number.isFinite(g) ? { p, g } : null;
}
function exactlyProved(c, us) {
  if (!['>=0', '>0', '[-1,1]'].includes(c.rel)) return false;
  let p;
  try { p = polyOf(c.expr, us, P.fromSym); } catch (e) { return false; }
  if (!p) return false;
  if (c.rel === '[-1,1]') { const one = P.Poly.constant(us, P.ONEP); return provedSign(one.sub(p)) === true && provedSign(one.add(p)) === true; }
  return provedSign(p, { strict: c.rel === '>0' }) === true;
}
const WEAKER = { exact: 0, interval: 1, sampled: 2 };
const weaker = (a, b) => (WEAKER[b] > WEAKER[a] ? b : a);

// ---------------------------------------------------------------- checking a region
// Returns { ok, problems: [text], notes: [text], overlap, validity } — problems make the bounds unusable as a region.
// validity: { how: 'exact' | 'interval' | 'sampled', sampled: [{ what, measure, interior }] } — how the weakest of the
// checks was established (see the head of this file).
export function checkRegion(region) {
  const { env, jac } = compose(region), d = region.dims, problems = [], notes = [];
  const validity = { how: 'exact', sampled: [] };
  const record = (r, what) => {
    if (r.verdict === 'edge') { validity.how = 'sampled'; validity.sampled.push({ what, measure: r.edgeMeasure, interior: r.interior }); }
    else if (r.how) validity.how = weaker(validity.how, r.how);
  };
  const conds = [];
  // the bounds' own domains, in the outer variables
  region.order.forEach((v) => { for (const k of ['lo', 'hi']) for (const c of region[k][v].conditions) conds.push({ rel: c.rel, expr: S.subst(c.expr, env), why: `the ${k === 'lo' ? 'lower' : 'upper'} bound for ${SYMBOL[v]} needs ${S.describeCondition(c)}` }); });
  if (conds.length) {
    const r = decide(conds, d);
    if (r.verdict === 'meets') return { ok: false, problems: [`The bounds are not defined everywhere they are used: ${r.witness.why}, which fails ${at(region, r.witness.u)}.`], notes, validity };
    if (r.verdict === 'unresolved') return { ok: false, problems: ['It could not be decided whether the bounds are defined everywhere they are used.'], notes, validity };
    record(r, 'that the bounds are defined');
    if (r.verdict === 'edge') notes.push(`Where a bound's square root or inverse sine reaches the end of its domain (pieces totalling ${sig(r.edgeMeasure, 2)} of the region's coordinates), that the bound is defined was checked at sample points only.`);
  }
  // order: hi − lo ≥ 0 for every value of the outer variables
  for (let i = 0; i < d; i++) {
    const v = region.order[i], r = decide([{ rel: '>=0', expr: jac[i], why: 'order' }], d);
    if (r.verdict === 'meets') problems.push(`For some ${region.order.slice(i + 1).map((w) => SYMBOL[w]).join(' and ') || 'value'}, the lower bound for ${SYMBOL[v]} is above the upper bound (${at(region, r.witness.u)}), so these bounds do not describe a region. To integrate in the other direction, swap them.`);
    else if (r.verdict === 'unresolved') problems.push(`It could not be decided whether the lower bound for ${SYMBOL[v]} stays below the upper bound.`);
    else if (r.verdict === 'edge' && r.interior) notes.push(`The bounds for ${SYMBOL[v]} meet inside the region (as at a cusp); near there their order was checked at sample points only.`);
    else if (r.verdict === 'edge') notes.push(`The bounds for ${SYMBOL[v]} meet at the region's edge; near there (pieces totalling ${sig(r.edgeMeasure, 2)} of the region's coordinates) their order was checked at sample points only.`);
    if (r.verdict !== 'meets' && r.verdict !== 'unresolved') record(r, `that the lower bound for ${SYMBOL[v]} is below the upper one`);
  }
  // conventions
  const conv = [];
  for (const v of region.order) {
    if (v === 'r' || v === 'rho') conv.push({ rel: '>=0', expr: S.subst(region.lo[v].expr, env), why: `${SYMBOL[v]} ≥ 0: ${SYMBOL[v]} is a distance` });
    if (v === 'phi') { conv.push({ rel: '>=0', expr: S.subst(region.lo[v].expr, env), why: 'φ ≥ 0: φ is measured down from the positive z-axis, from 0 to π' }); conv.push({ rel: '>=0', expr: S.sub(S.constant('pi'), S.subst(region.hi[v].expr, env)), why: 'φ ≤ π: φ is measured down from the positive z-axis, from 0 to π' }); }
  }
  for (const c of conv) {
    const r = decide([c], d);
    if (r.verdict === 'meets') problems.push(`The bounds need ${c.why}; this fails ${at(region, r.witness.u)}.`);
    else if (r.verdict === 'unresolved') problems.push(`It could not be decided whether ${c.why.split(':')[0]} holds throughout.`);
    else { record(r, `that ${c.why.split(':')[0]}`); if (r.verdict === 'edge') notes.push(`That ${c.why.split(':')[0]} was checked at sample points only where it holds with equality.`); }
  }
  let overlap = false;
  for (const v of region.def.angles) {
    if (v !== 'theta') continue;
    const i = region.order.indexOf(v);
    if (i === d - 1) {
      const span = S.toFloat(region.hi[v].expr, {}) - S.toFloat(region.lo[v].expr, {});
      if (span > 2 * Math.PI * (1 + 1e-12)) { overlap = true; notes.push(`θ runs over ${sig(span / (2 * Math.PI), 4)} turns, more than one, so some points are covered more than once and the integral counts them that many times.`); }
    }
  }
  return { ok: !problems.length, problems, notes, overlap, validity };
}
// a parameter point u as a point of the region, in words
function at(region, u) {
  try {
    const m = mapper(region)(u), names = region.def.vars.map((v) => `${SYMBOL[v]} ≈ ${sig(m.v[v], 4)}`);
    return `at ${names.join(', ')}`;
  } catch (e) { return 'somewhere in the region'; }
}

// ---------------------------------------------------------------- exact integrals
const POLY = {
  cartesian2: { vars: ['x', 'y'], map: (V) => ({ x: V('x'), y: V('y') }), step: (v) => ({ var: v }) },
  polar: { vars: ['r', 'c', 's'], map: (V) => ({ x: V('r').mul(V('c')), y: V('r').mul(V('s')), r: V('r'), theta: { angle: [1, 2] } }), step: (v) => (v === 'theta' ? { angle: [1, 2] } : { var: v }) },
  cartesian3: { vars: ['x', 'y', 'z'], map: (V) => ({ x: V('x'), y: V('y'), z: V('z') }), step: (v) => ({ var: v }) },
  cylindrical: { vars: ['r', 'c', 's', 'z'], map: (V) => ({ x: V('r').mul(V('c')), y: V('r').mul(V('s')), z: V('z'), r: V('r'), theta: { angle: [1, 2] } }), step: (v) => (v === 'theta' ? { angle: [1, 2] } : { var: v }) },
  spherical: { vars: ['p', 'cf', 'sf', 'ct', 'st'], map: (V) => ({ x: V('p').mul(V('sf')).mul(V('ct')), y: V('p').mul(V('sf')).mul(V('st')), z: V('p').mul(V('cf')), rho: V('p'), phi: { angle: [1, 2] }, theta: { angle: [3, 4] } }), step: (v) => (v === 'phi' ? { angle: [1, 2] } : v === 'theta' ? { angle: [3, 4] } : { var: 'p' }) },
};
const FACTOR = { cartesian2: () => null, cartesian3: () => null, polar: (V) => V('r'), cylindrical: (V) => V('r'), spherical: (V) => V('p').mul(V('p')).mul(V('sf')) };
// exactIntegral(region, expr, { factor }) → { kp, poly } or { reason }. expr: the integrand (sym node in the system's
// integrand variables). factor false leaves out r or ρ² sin φ (to show what that does).
export function exactIntegral(region, expr, { factor = true } = {}) {
  const pd = POLY[region.system], V = (n) => P.Poly.variable(pd.vars, n), map = pd.map(V);
  const f = P.fromSym(expr, map, pd.vars);
  if (!f.poly) return { reason: `the integrand is not a polynomial (${f.reason})` };
  let p = f.poly;
  const fac = FACTOR[region.system](V); if (factor && fac) p = p.mul(fac);
  const steps = [];
  for (const v of region.order) {
    const st = pd.step(v);
    if (st.angle) {
      const a = P.angleTwelfths(region.lo[v].expr), b = P.angleTwelfths(region.hi[v].expr);
      if (a === null || b === null) return { reason: `the bounds for ${SYMBOL[v]} are not multiples of π/12 (exact values are known only for those)` };
      steps.push({ angle: st.angle, lo: a, hi: b });
    } else {
      const lo = P.fromSym(region.lo[v].expr, map, pd.vars), hi = P.fromSym(region.hi[v].expr, map, pd.vars);
      if (!lo.poly || !hi.poly) return { reason: `the bounds for ${SYMBOL[v]} are not polynomials (${(lo.reason || hi.reason)})` };
      steps.push({ var: st.var, lo: lo.poly, hi: hi.poly });
    }
  }
  try {
    const out = P.iterated(p, steps);
    if (!(out instanceof P.KP)) return { reason: 'the bounds left a variable unintegrated' };
    return { kp: out };
  } catch (e) {
    if (e instanceof P.PolyError) return { reason: e.message };
    if (e && e.name === 'LimitError') return { reason: `its numbers grew too large for exact arithmetic (${e.message.toLowerCase()})` };
    throw e;
  }
}

// ---------------------------------------------------------------- numerical integrals
// The integrand on the unit cube (with r or ρ² sin φ unless factor is false, and the bounds' factors), and the
// conditions it needs there: the integrand's own and those of its composed form.
export function composed(region, F, { factor = true } = {}) {
  const { env, jac } = compose(region), d = region.dims;
  let g = inSystem(region, F.expr);
  if (factor && region.def.factor !== '1') g = S.mul(g, node(region.def.factor, region.def.vars));
  g = S.subst(g, env);
  for (const w of jac) g = S.mul(g, w);
  const conds = [];
  for (const c of F.conditions || []) conds.push({ rel: c.rel, expr: S.subst(inSystem(region, c.expr), env), why: S.describeCondition(c) });
  for (const c of S.domain(g)) conds.push({ rel: c.rel, expr: c.expr, why: S.describeCondition(c) });
  return { expr: g, conds, us: Array.from({ length: d }, (_, i) => U(i)) };
}
function containsAbs(x) { return  (x.t === 'fn' ? x.f === 'abs' || containsAbs(x.x) : x.t === 'add' || x.t === 'mul' ? x.a.some(containsAbs) : x.t === 'pow' ? containsAbs(x.b) || containsAbs(x.e) : false); }

// integrateSteps(region, F, options): a generator (progress for a worker or a sliced page), returning the result:
//   { kind: 'exact', value, text, spoken, kp, method, validity: { region } }
//     exact for the iterated integral as written; validity.region says how the bounds were shown to describe a region
//   { kind: 'approx', value, error: { kind: 'estimate', value }, bound: [lo, hi] | null, conditional, gap, pieces,
//     evaluations, edge: { measure } | null, method, validity: { region, integrand } }
//     bound: an interval bound (rigorous under enclose.js's numerical assumption); conditional: true when some
//     condition it rests on was checked only at sample points
//   { kind: 'unresolved', reason, refused?, improper? }   refused: the integral is improper or the region is not one
// options: factor (default true), exact (try the exact computation first; default true), numeric (also compute
// numerically when exact: default false), tol, maxEval, boundBudget.
export function* integrateSteps(region, F, { factor = true, exact: tryExact = true, numeric = false, tol = 1e-9, maxEval = null, boundBudget = 30000, checked = null } = {}) {
  const chk = checked || checkRegion(region);
  if (!chk.ok) return { kind: 'unresolved', refused: true, reason: chk.problems.join(' ') };
  let ex = null;
  if (tryExact) {
    const e = exactIntegral(region, F.expr, { factor });
    if (e.kp) ex = { kind: 'exact', value: e.kp.toNumber(), text: e.kp.text(), spoken: P.kpSpoken(e.kp), kp: e.kp.toJSON(), method: 'exact: the integrand and the bounds are polynomials', overlap: chk.overlap, validity: { region: chk.validity || { how: 'interval', sampled: [] } } };
    else ex = { reason: e.reason };
    if (ex.kind && !numeric) return ex;
  }
  yield { phase: 'checking' };
  let C;
  try { C = composed(region, F, { factor }); } catch (e) { return { kind: 'unresolved', reason: `the integrand could not be set up over the region (${e.message})` }; }
  const d = region.dims, D = decide(C.conds, d);
  if (D.verdict === 'meets') { const w = mapper(region)(D.witness.u); return { kind: 'unresolved', refused: true, improper: true, witness: { u: D.witness.u, point: w.p, coords: w.v, why: D.witness.why }, reason: `The integrand is not defined ${at(region, D.witness.u)}, a point of the region (it needs ${D.witness.why}), so this is an improper integral. Improper integrals can converge or diverge; this page does not evaluate them, so no value is given. That says nothing about whether this one has a value.` }; }
  if (D.verdict === 'unresolved') return { kind: 'unresolved', reason: `it could not be decided whether the integrand is defined throughout the region${D.exhausted ? ' within the budget of checks' : ''} (undecided ${at(region, D.at)})` };
  let edge = null;
  const enclose = compileEnclosure(C.expr, C.us);
  if (D.verdict === 'edge') {
    for (const b of D.edgeCells) { const E = enclose(b); if (!E || !Number.isFinite(E[0]) || !Number.isFinite(E[1])) return { kind: 'unresolved', reason: 'near the edge of the region the integrand may be unbounded, so the integral may be improper (it might still converge); this page does not evaluate improper integrals, so it is not computed' }; }
    edge = { measure: D.edgeMeasure, interior: D.interior };
  }
  let grad = null;
  if (!containsAbs(C.expr)) {
    try { const gs = C.us.map((u) => compileEnclosure(S.diff(C.expr, u), C.us)); grad = (b) => gs.map((e) => e(b)); } catch (e) { grad = null; }
  }
  const g = S.compileFloat({ expr: C.expr, conditions: [], variables: C.us }, C.us);
  const r = yield* cubatureSteps(g, d, { tol, maxEval: maxEval || (d === 2 ? 1500000 : 3000000), enclose, encloseGrad: grad, boundBudget });
  if (r.kind !== 'approx') return { kind: 'unresolved', reason: r.reason, ...(ex && ex.kind ? { exact: ex } : {}) };
  const regionValidity = chk.validity || { how: 'interval', sampled: [] };
  const validity = { region: regionValidity, integrand: { how: D.verdict === 'edge' ? 'sampled' : D.how || 'interval', measure: edge ? edge.measure : 0 } };
  const conditional = !!r.bound && (regionValidity.how === 'sampled' || D.verdict === 'edge');
  const out = { kind: 'approx', value: r.value, error: r.error, bound: r.bound || null, conditional, gap: r.gap, pieces: r.pieces, evaluations: r.evaluations, edge, unsettled: r.unsettled || null, method: r.method, overlap: chk.overlap, validity };
  if (ex && ex.kind) return { ...ex, numeric: out };
  if (ex && ex.reason) out.notExact = ex.reason;
  return out;
}
export function integrate(region, F, opts) { const it = integrateSteps(region, F, opts); for (;;) { const s = it.next(); if (s.done) return s.value; } }

// How an integral reads on a page: the value, then how it was obtained.
export function describeIntegral(r, { digits = 8 } = {}) {
  if (!r) return '';
  if (r.kind === 'exact') return `${r.text}${/[π√/]/.test(r.text) ? ` ≈ ${sig(r.value, digits)}` : ''} (exact)`;
  if (r.kind === 'approx') {
    const parts = [`estimated error ${sig(r.error.value, 2)}`];
    if (r.bound) parts.push(`${r.conditional ? 'conditional interval bound' : 'interval bound'} ${sig(r.bound[0], digits)} to ${sig(r.bound[1], digits)}`);
    return `≈ ${sig(r.value, digits)} (numerical: ${parts.join('; ')})`;
  }
  return r.refused ? `not computed: ${r.reason}` : `could not be computed reliably: ${r.reason}`;
}
// The kind of a result in the page's words (proposal §9.4, terms corrected in 3C.1): exact; estimate, with an interval
// bound (or a conditional one); estimate; not computed; unresolved
export const labelOf = (r) => (r.kind === 'exact' ? 'exact' : r.kind === 'approx' ? (r.bound ? (r.conditional ? 'estimate, with a conditional interval bound' : 'estimate, with an interval bound') : 'estimate') : r.refused ? 'not computed' : 'unresolved');

// ---------------------------------------------------------------- comparing two descriptions of a region
// membership(region) → (point) → 1 (inside), 0 (outside) or null (within a hair of the edge, where rounding cannot
// tell), for Cartesian regions: the point is inside when each variable lies between its bounds, given the outer ones.
export function membership(region) {
  if (region.system !== 'cartesian2' && region.system !== 'cartesian3') throw new Error('membership: Cartesian regions only');
  const vars = region.def.vars, idx = Object.fromEntries(vars.map((v, i) => [v, i]));
  const fs = region.order.map((v, i) => {
    const outer = region.order.slice(i + 1);
    return { v, lo: S.compileFloat({ expr: region.lo[v].expr, conditions: region.lo[v].conditions, variables: outer }, outer), hi: S.compileFloat({ expr: region.hi[v].expr, conditions: region.hi[v].conditions, variables: outer }, outer), outer };
  });
  return (p, eps = 1e-7) => {
    let edge = false;
    for (const { v, lo, hi, outer } of fs) {
      const args = outer.map((w) => p[idx[w]]), a = lo(args), b = hi(args), x = p[idx[v]];
      if (!Number.isFinite(a) || !Number.isFinite(b)) return 0;
      const tol = eps * (1 + Math.abs(a) + Math.abs(b));
      if (Math.abs(x - a) <= tol || Math.abs(x - b) <= tol) { edge = true; continue; }
      if (x < Math.min(a, b) || x > Math.max(a, b)) return 0;
    }
    return edge ? null : 1;
  };
}
// sameRegion(A, B): A and B are lists of pieces (parsed Cartesian regions, all of one dimension). Every point of a
// grid over the pieces' bounding box (n per side, shifted off the grid lines) is counted in each list (a point in two
// pieces counts twice); points within a hair of an edge are skipped. Returns { same, tested, mismatch } with the first
// point where the counts differ nearest the middle, and how many points differ. Evidence that the regions agree, not a proof: a sliver thinner than the grid can
// differ unseen (the pages also compare the areas).
export function sameRegion(A, B, { n = null } = {}) {
  const d = A[0].dims, N = n || (d === 2 ? 121 : 41), mA = A.map(membership), mB = B.map(membership);
  const box = boundingBox([...A, ...B]);
  let tested = 0, mismatch = null, differ = 0, best = Infinity;
  const at = (k, i) => box[i][0] + (box[i][1] - box[i][0]) * ((k + 0.5 + 0.0137 * (i + 1)) / N);
  const centre = box.map(([a, b]) => (a + b) / 2);
  const idx = new Array(d).fill(0);
  for (let m = 0; m < N ** d; m++) {
    let t = m; for (let i = 0; i < d; i++) { idx[i] = t % N; t = Math.floor(t / N); }
    const p = idx.map((k, i) => at(k, i));
    const cA = mA.map((f) => f(p)), cB = mB.map((f) => f(p));
    if (cA.includes(null) || cB.includes(null)) continue;
    tested++;
    const a = cA.reduce((s, x) => s + x, 0), b = cB.reduce((s, x) => s + x, 0);
    if (a !== b) { differ++; const dist = Math.hypot(...p.map((v, i) => (v - centre[i]) / (box[i][1] - box[i][0]))); if (dist < best) { best = dist; mismatch = { point: p, inA: a, inB: b }; } }
  }
  return { same: !mismatch, tested, mismatch, differ };
}
function boundingBox(regions) {
  const d = regions[0].dims, lo = new Array(d).fill(Infinity), hi = new Array(d).fill(-Infinity);
  for (const R of regions) {
    const m = mapper(R), K = d === 2 ? 24 : 10, idx = new Array(d).fill(0);
    for (let k = 0; k < (K + 1) ** d; k++) {
      let t = k; for (let i = 0; i < d; i++) { idx[i] = t % (K + 1); t = Math.floor(t / (K + 1)); }
      const p = m(idx.map((j) => j / K)).p;
      p.forEach((v, i) => { if (Number.isFinite(v)) { lo[i] = Math.min(lo[i], v); hi[i] = Math.max(hi[i], v); } });
    }
  }
  return lo.map((a, i) => { const pad = (hi[i] - a) * 0.02 + 1e-9; return [a - pad, hi[i] + pad]; });
}

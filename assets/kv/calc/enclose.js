// Interval enclosures of sym expressions over boxes, and a three-way decision about a box: do an expression's domain
// conditions hold everywhere in it, fail somewhere in it, or could that not be decided? (Milestone 3A.0 corrections.)
//
// An enclosure [lo, hi] of g over a box contains every value that g takes at the points of the box where g is
// defined; null means g is defined nowhere in the box. Bounds are widened outward by a relative 2⁻⁴⁶ (about 64 units in
// the last place) and by the smallest normal number, because JavaScript's Math functions are accurate to a few units
// in the last place but are not guaranteed to be correctly rounded. An enclosure is therefore reliable in practice,
// not a formal proof. The independent check (tools/verify/calc3a0_check.py) uses mpmath's interval arithmetic, which
// rounds outward exactly.
//
// This is not a computer algebra system: it bounds values, it does not solve, simplify or integrate.
import { compileFloat } from './sym.js';

const W = 2 ** -46, TINY = 2.2250738585072014e-308, WHOLE = Object.freeze([-Infinity, Infinity]);
const down = (v) => (Number.isFinite(v) ? v - Math.abs(v) * W - TINY : v);
const up = (v) => (Number.isFinite(v) ? v + Math.abs(v) * W + TINY : v);
const I = (lo, hi) => (Number.isNaN(lo) || Number.isNaN(hi) ? WHOLE : [down(lo), up(hi)]);
const m0 = (a, b) => (a === 0 || b === 0 ? 0 : a * b);   // 0 · ∞ = 0 for bounds

// A floating-point sum that comes out exactly 0 is exact (x + y rounds to 0 only when x = −y), so a 0 end of a sum
// needs no widening: then 1 + cos θ ≥ 0 can be decided where it touches 0 (3C.1).
const dn0 = (v) => (v === 0 ? 0 : down(v)), up0 = (v) => (v === 0 ? 0 : up(v));
function iadd(A, B) { const lo = A[0] + B[0], hi = A[1] + B[1]; return Number.isNaN(lo) || Number.isNaN(hi) ? WHOLE : [dn0(lo), up0(hi)]; }
function imul(A, B) {
  // multiplying by exactly ±1 is exact
  if (A[0] === A[1] && Math.abs(A[0]) === 1) return A[0] === 1 ? B : [-B[1], -B[0]];
  if (B[0] === B[1] && Math.abs(B[0]) === 1) return B[0] === 1 ? A : [-A[1], -A[0]];
  const p = [m0(A[0], B[0]), m0(A[0], B[1]), m0(A[1], B[0]), m0(A[1], B[1])];
  const lo = Math.min(...p), hi = Math.max(...p);
  if (Number.isNaN(lo) || Number.isNaN(hi)) return WHOLE;
  // a 0 that comes from a factor 0 is exact; a 0 that could come from underflow is widened like any other value
  const exactZero = (v) => v === 0 && [[A[0], B[0]], [A[0], B[1]], [A[1], B[0]], [A[1], B[1]]].every(([a, b]) => m0(a, b) !== 0 || a === 0 || b === 0);
  return [exactZero(lo) ? 0 : down(lo), exactZero(hi) ? 0 : up(hi)];
}
function ipowInt(A, n) {   // n ≥ 0, an integer
  if (n === 0) return [1, 1];
  const [a, b] = A, pa = Math.pow(a, n), pb = Math.pow(b, n);
  if (n === 1) return A;   // nothing to round
  if (n % 2 === 1) return a >= 0 ? nonneg(I(pa, pb)) : I(pa, pb);
  // an even power is ≥ 0: the widened lower end is clamped at 0, which is still a valid bound (3C.1)
  if (a >= 0) return nonneg(I(pa, pb));
  if (b <= 0) return nonneg(I(pb, pa));
  return nonneg(I(0, Math.max(pa, pb)));
}
const nonneg = (A) => [Math.max(0, A[0]), A[1]];
function recip(A) {
  const [a, b] = A;
  if (a > 0 || b < 0) return I(1 / b, 1 / a);
  if (a === 0 && b === 0) return null;   // 1/0 only
  if (a === 0) return I(1 / b, Infinity);
  if (b === 0) return I(-Infinity, 1 / a);
  return WHOLE;
}
function iroot(A, q) {   // the real q-th root (odd q: of every real; even q: of the non-negative part)
  const r = (v) => (v === Infinity ? Infinity : v === -Infinity ? -Infinity : Math.sign(v) * Math.pow(Math.abs(v), 1 / q));
  if (q % 2 === 1) return I(r(A[0]), r(A[1]));
  if (A[1] < 0) return null;
  return nonneg(I(r(Math.max(A[0], 0)), r(A[1])));   // an even root is ≥ 0
}
function iexp(A) { return nonneg(I(Math.exp(A[0]), Math.exp(A[1]))); }   // exp is > 0
function ilog(A, log) { if (A[1] <= 0) return null; return I(A[0] <= 0 ? -Infinity : log(A[0]), log(A[1])); }
const TAU = 2 * Math.PI;
// Is there a point c + 2kπ (period p) in [a, b]? Tested with a margin, so a turning point at an end is included.
const hits = (a, b, c, p) => { const k = Math.ceil((a - c) / p - 1e-9); return c + k * p <= b + 1e-9 * (1 + Math.abs(b)); };
function isin(A, shift) {   // sin(x + shift), shift 0 for sine and π/2 for cosine
  const [a, b] = A;
  if (!(b - a < TAU) || Math.abs(a) > 1e8 || Math.abs(b) > 1e8) return [-1, 1];
  const fa = shift ? Math.cos(a) : Math.sin(a), fb = shift ? Math.cos(b) : Math.sin(b);
  let lo = Math.min(fa, fb), hi = Math.max(fa, fb);
  if (hits(a, b, Math.PI / 2 - shift, TAU)) hi = 1;
  if (hits(a, b, -Math.PI / 2 - shift, TAU)) lo = -1;
  return [Math.max(-1, down(lo)), Math.min(1, up(hi))];
}
function itan(A) {
  const [a, b] = A;
  if (!(b - a < Math.PI) || Math.abs(a) > 1e8 || Math.abs(b) > 1e8 || hits(a, b, Math.PI / 2, Math.PI)) return WHOLE;
  return I(Math.tan(a), Math.tan(b));
}
function iabs(A) { const [a, b] = A; return a >= 0 ? A : b <= 0 ? [-b, -a] : [0, Math.max(-a, b)]; }

function exactDouble(q, v) {
  if (!Number.isFinite(v)) return false;
  const d = q.d; if ((d & (d - 1n)) !== 0n) return false;   // the denominator must be a power of 2
  const n = q.n < 0n ? -q.n : q.n; return n < 2n ** 53n && d <= 2n ** 1000n;
}
// compileEnclosure(expr, order) → (box) → [lo, hi] or null. box: one [lo, hi] per variable, in the given order.
export function compileEnclosure(expr, order) {
  const idx = Object.fromEntries(order.map((v, i) => [v, i]));
  const lift = (h) => (A) => (A === null ? null : h(A));
  const build = (x) => {
    switch (x.t) {
      // a rational that is exactly a double (an integer below 2⁵³, or one over a power of 2) needs no widening
      case 'n': { const v = x.q.toNumber(), c = exactDouble(x.q, v) ? [v, v] : I(v, v); return () => c; }
      case 'c': { const v = x.name === 'pi' ? Math.PI : Math.E, c = I(v, v); return () => c; }
      case 'v': { const i = idx[x.name]; if (i === undefined) throw new Error(`Unknown variable ${x.name}`); return (box) => box[i]; }
      case 'add': case 'mul': {
        const fs = x.a.map(build), op = x.t === 'add' ? iadd : imul;
        return (box) => { let s = null; for (const f of fs) { const v = f(box); if (v === null) return null; s = s === null ? v : op(s, v); } return s; };
      }
      case 'pow': {
        const b = build(x.b);
        if (x.e.t === 'n') {
          const p = Number(x.e.q.n), q = Number(x.e.q.d), n = Math.abs(p);
          return (box) => {
            let B = b(box); if (B === null) return null;
            if (q !== 1) { B = iroot(B, q); if (B === null) return null; }
            const P = ipowInt(B, n); return p < 0 ? recip(P) : P;
          };
        }
        const e = build(x.e);   // u^v with v not a number: exp(v ln u), defined for u > 0
        return (box) => { const L = lift((B) => ilog(B, Math.log))(b(box)), E = e(box); return L === null || E === null ? null : iexp(imul(E, L)); };
      }
      case 'fn': {
        const a = build(x.x);
        const g = {
          sin: (A) => isin(A, 0), cos: (A) => isin(A, Math.PI / 2), tan: itan,
          asin: (A) => (A[0] > 1 || A[1] < -1 ? null : I(Math.asin(Math.max(A[0], -1)), Math.asin(Math.min(A[1], 1)))),
          acos: (A) => (A[0] > 1 || A[1] < -1 ? null : I(Math.acos(Math.min(A[1], 1)), Math.acos(Math.max(A[0], -1)))),
          atan: (A) => I(Math.atan(A[0]), Math.atan(A[1])), exp: iexp, abs: iabs,
          ln: (A) => ilog(A, Math.log), log10: (A) => ilog(A, Math.log10),
        }[x.f];
        if (!g) throw new Error(`No enclosure for ${x.f}`);
        return (box) => { const A = a(box); return A === null ? null : g(A); };
      }
    }
    throw new Error('bad node');
  };
  return build(expr);
}

// What an enclosure says about one condition on the whole box: 'inside' (holds everywhere), 'meets' (fails
// everywhere, so somewhere) or 'mixed'.
function verdict(rel, [lo, hi]) {
  switch (rel) {
    case '>0': return lo > 0 ? 'inside' : hi <= 0 ? 'meets' : 'mixed';
    case '>=0': return lo >= 0 ? 'inside' : hi < 0 ? 'meets' : 'mixed';
    case '!=0': return lo > 0 || hi < 0 ? 'inside' : lo === 0 && hi === 0 ? 'meets' : 'mixed';
    case '[-1,1]': return lo >= -1 && hi <= 1 ? 'inside' : lo > 1 || hi < -1 ? 'meets' : 'mixed';
  }
  return 'mixed';
}
// A finite value of the condition's expression at a point of the box that shows the condition fails there.
const violates = (rel, v) => (rel === '>0' ? v <= 0 : rel === '>=0' ? v < 0 : rel === '!=0' ? v === 0 : rel === '[-1,1]' ? Math.abs(v) > 1 : false);

function corners(box) {
  let pts = [[]];
  for (const [a, b] of box) pts = pts.flatMap((p) => [[...p, a], [...p, b]]);
  pts.push(box.map(([a, b]) => (a + b) / 2));
  return pts;
}
function halves(box) {
  let out = [[]];
  for (const [a, b] of box) { const m = (a + b) / 2; out = out.flatMap((h) => [[...h, [a, m]], [...h, [m, b]]]); }
  return out;
}

// domainDecider(conditions, order) → decide(box) → 'inside' | 'meets' | 'unresolved', for the closed box.
//   inside      every condition provably holds on the whole box (by enclosure)
//   meets       some condition fails at a point of the box: the enclosure shows it fails everywhere, a sampled point
//               violates it, or (for g ≠ 0) g takes both signs at two points, so by continuity g is 0, or undefined,
//               somewhere between them; either way the expression is undefined somewhere in the box
//   unresolved  neither, after splitting the box in half along every axis up to `depth` times, or after the shared
//               budget of enclosure evaluations ran out
// Every supported function is continuous on its domain, so f is continuous on an 'inside' box.
export function domainDecider(conditions, order, { depth = 4, budget = 60000 } = {}) {
  const cs = conditions.map((c) => ({ rel: c.rel, enc: compileEnclosure(c.expr, order), val: compileFloat({ expr: c.expr, conditions: [] }, order) }));
  let used = 0, exhausted = false;
  function one(c, box, d) {
    used++;
    const G = c.enc(box);
    if (G === null) return 'meets';   // the condition's own expression is undefined throughout the box
    const v = verdict(c.rel, G);
    if (v !== 'mixed') return v;
    let neg = false, pos = false;
    for (const p of corners(box)) {
      const g = c.val(p);
      if (!Number.isFinite(g)) continue;   // undefined there: another condition (its own domain) covers it
      if (violates(c.rel, g)) return 'meets';
      if (g < 0) neg = true; else if (g > 0) pos = true;
    }
    if (c.rel === '!=0' && neg && pos) return 'meets';
    if (d === 0) return 'unresolved';
    if (used > budget) { exhausted = true; return 'unresolved'; }
    let all = true;
    for (const h of halves(box)) { const r = one(c, h, d - 1); if (r === 'meets') return 'meets'; if (r !== 'inside') all = false; }
    return all ? 'inside' : 'unresolved';
  }
  const decide = (box) => {
    let out = 'inside';
    for (const c of cs) { const r = one(c, box, depth); if (r === 'meets') return 'meets'; if (r === 'unresolved') out = 'unresolved'; }
    return out;
  };
  decide.stats = () => ({ used, budget, exhausted });
  return decide;
}

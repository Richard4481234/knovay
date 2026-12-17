// Exact integrals of polynomials for Calculo 3D (Milestone 3C): integrals over rectangles, boxes, triangles,
// polygons, tetrahedra and polytopes, iterated integrals whose bounds are polynomials in the outer variables, and
// integrals over angles in polar, cylindrical and spherical coordinates, all in exact arithmetic.
//
// Numbers. Every value here lies in K[π], polynomials in π whose coefficients lie in K = Q(√2, √3) = {a + b√2 + c√3 +
// d√6 : a, b, c, d rational}. K contains the cosine and sine of every multiple of π/12, so an integral over an angle
// whose bounds are such multiples is exact: ∫₀^{π/6} cos θ dθ = 1/2, the ice-cream cone's volume (16 − 8√3)π/3.
//
// Polynomials. A Poly is a polynomial in a fixed list of variables with coefficients in K[π]. In polar coordinates
// the variables are r and the cosine and sine of θ, written as two separate variables c and s: x = r·c, y = r·s.
// Nothing uses c² + s² = 1 to simplify, and nothing needs to: the integrals are exact either way. A typed expression
// becomes a Poly only when it is a polynomial (whole powers, rational or K[π] coefficients, and cos or sin of a whole
// multiple of an angle variable); fromSym returns null otherwise, with the reason, and the caller integrates
// numerically and says so.
//
// This is exact integration of polynomials, not a computer algebra system: it never integrates anything else.
import { Q, LimitError } from '../la/rational.js';

// ---------------------------------------------------------------- K = Q(√2, √3), basis 1, √2, √3, √6
const RADS = [1, 2, 3, 6];
// √r_i · √r_j = coefficient · √r_k
const MUL = [
  [[0, 1], [1, 1], [2, 1], [3, 1]],
  [[1, 1], [0, 2], [3, 1], [2, 2]],
  [[2, 1], [3, 1], [0, 3], [1, 3]],
  [[3, 1], [2, 2], [1, 3], [0, 6]],
];
export class K {
  constructor(c) { this.c = c; }   // c: four Q
  static of(q) { return new K([Q.of(q), Q.ZERO, Q.ZERO, Q.ZERO]); }
  static root(r, q = Q.ONE) { const c = [Q.ZERO, Q.ZERO, Q.ZERO, Q.ZERO]; c[RADS.indexOf(r)] = Q.of(q); return new K(c); }
  add(b) { return new K(this.c.map((x, i) => x.add(b.c[i]))); }
  sub(b) { return new K(this.c.map((x, i) => x.sub(b.c[i]))); }
  neg() { return new K(this.c.map((x) => x.neg())); }
  scale(q) { q = Q.of(q); return new K(this.c.map((x) => x.mul(q))); }
  mul(b) {
    const out = [Q.ZERO, Q.ZERO, Q.ZERO, Q.ZERO];
    for (let i = 0; i < 4; i++) if (!this.c[i].isZero()) for (let j = 0; j < 4; j++) if (!b.c[j].isZero()) {
      const [k, m] = MUL[i][j]; out[k] = out[k].add(this.c[i].mul(b.c[j]).mul(m));
    }
    return new K(out);
  }
  isZero() { return this.c.every((x) => x.isZero()); }
  isRational() { return this.c[1].isZero() && this.c[2].isZero() && this.c[3].isZero(); }
  eq(b) { return this.c.every((x, i) => x.eq(b.c[i])); }
  toNumber() { return this.c.reduce((s, x, i) => s + x.toNumber() * Math.sqrt(RADS[i]), 0); }
  // the inverse, for division by a nonzero element (conjugates in √2 and √3)
  inv() {
    if (this.isZero()) throw new RangeError('Division by zero');
    const conj2 = (k) => new K([k.c[0], k.c[1].neg(), k.c[2], k.c[3].neg()]);   // √2 → −√2
    const conj3 = (k) => new K([k.c[0], k.c[1], k.c[2].neg(), k.c[3].neg()]);   // √3 → −√3
    const a = conj2(this), n1 = this.mul(a);              // in Q(√3)
    const b = conj3(n1), n2 = n1.mul(b);                  // rational
    return a.mul(b).scale(n2.c[0].inv());
  }
}
const K0 = K.of(0), K1 = K.of(1);

// ---------------------------------------------------------------- K[π]: t[p] is the coefficient of π^p
export class KP {
  constructor(t) { let n = t.length; while (n > 0 && t[n - 1].isZero()) n--; this.t = t.slice(0, n); }
  static of(q) { return new KP([K.of(q)]); }
  static k(k) { return new KP([k]); }
  static pi(q = Q.ONE) { return new KP([K0, K.of(q)]); }
  add(b) { const n = Math.max(this.t.length, b.t.length), out = []; for (let i = 0; i < n; i++) out.push((this.t[i] || K0).add(b.t[i] || K0)); return new KP(out); }
  sub(b) { return this.add(b.neg()); }
  neg() { return new KP(this.t.map((k) => k.neg())); }
  scale(q) { return new KP(this.t.map((k) => k.scale(q))); }
  mul(b) {
    if (this.isZero() || b.isZero()) return ZERO;
    const out = Array.from({ length: this.t.length + b.t.length - 1 }, () => K0);
    for (let i = 0; i < this.t.length; i++) for (let j = 0; j < b.t.length; j++) out[i + j] = out[i + j].add(this.t[i].mul(b.t[j]));
    return new KP(out);
  }
  isZero() { return this.t.length === 0; }
  eq(b) { return this.sub(b).isZero(); }
  isRational() { return this.t.length === 0 || (this.t.length === 1 && this.t[0].isRational()); }
  rational() { return this.t.length ? this.t[0].c[0] : Q.ZERO; }   // only when isRational()
  toNumber() { return this.t.reduce((s, k, p) => s + k.toNumber() * Math.PI ** p, 0); }
  // exact components, for the independent check: [[p, [a, b, c, d]], ...] as strings "n/d"
  toJSON() { return this.t.map((k, p) => [p, k.c.map((q) => q.toInput())]).filter(([, c]) => c.some((s) => s !== '0')); }
  text() { return kpText(this); }
}
export const ZERO = new KP([]), ONEP = KP.of(1);

// ---------------------------------------------------------------- printing: 16π/3 − 8√3π/3, (1 − √2/2)π, π²/8
const MINUS = '−';
function termText(q, rad, p) {   // q·√rad·π^p as a term with its sign separate; returns [sign, text]
  const sign = q.sign() < 0 ? -1 : 1, a = q.abs(), n = a.n.toString(), d = a.d.toString();
  const sym = (rad === 1 ? '' : `√${rad}`) + (p === 0 ? '' : p === 1 ? 'π' : `π${p === 2 ? '²' : p === 3 ? '³' : `^${p}`}`);
  const top = sym ? (n === '1' ? sym : `${n}${sym}`) : n;
  return [sign, d === '1' ? top : `${top}/${d}`];
}
export function kpText(x) {
  if (x.isZero()) return '0';
  const parts = [];
  for (let p = x.t.length - 1; p >= 0; p--) for (let i = 0; i < 4; i++) if (!x.t[p].c[i].isZero()) parts.push(termText(x.t[p].c[i], RADS[i], p));
  return parts.map(([s, t], i) => (i === 0 ? (s < 0 ? MINUS : '') + t : ` ${s < 0 ? MINUS : '+'} ${t}`)).join('');
}
// spoken form for screen readers: "16 pi over 3 minus 8 root 3 pi over 3"
export function kpSpoken(x) {
  return kpText(x).replace(/√(\d+)/g, ' root $1 ').replace(/π²/g, ' pi squared ').replace(/π/g, ' pi ').replace(/\//g, ' over ').replace(/−/g, ' minus ').replace(/\+/g, ' plus ').replace(/\s+/g, ' ').trim();
}

// ---------------------------------------------------------------- exact cos and sin of kπ/12
const H = Q.of(1, 2), QR = Q.of(1, 4);
const COS0to6 = [K1, new K([Q.ZERO, QR, Q.ZERO, QR]), K.root(3, H), K.root(2, H), K.of(H), new K([Q.ZERO, QR.neg(), Q.ZERO, QR]), K0];
export function cosK(k) {   // cos(kπ/12), k an integer
  k = ((k % 24) + 24) % 24;
  if (k > 12) k = 24 - k;
  return k <= 6 ? COS0to6[k] : COS0to6[12 - k].neg();
}
export const sinK = (k) => cosK(6 - k);
// An angle typed as an exact expression: is it a multiple of π/12? Returns the integer k (the angle is kπ/12) or null.
// Read from the expression's structure, so it is exact: 0, π, 2π/3, −π/4 (the sym form: a number, the constant π,
// or a number times π).
export function angleTwelfths(node) {
  let q = null;
  if (node.t === 'n') q = node.q.isZero() ? Q.ZERO : null;
  else if (node.t === 'c' && node.name === 'pi') q = Q.ONE;
  else if (node.t === 'mul' && node.a.length === 2 && node.a[0].t === 'n' && node.a[1].t === 'c' && node.a[1].name === 'pi') q = node.a[0].q;
  if (q === null) return null;
  const t = q.mul(12);
  return t.isInteger() ? Number(t.n) : null;
}

// ---------------------------------------------------------------- polynomials
// terms: Map from "e0,e1,…" to a nonzero KP; vars: the variable names (fixed for a computation).
export class Poly {
  constructor(vars, terms = new Map()) { this.vars = vars; this.terms = terms; }
  static zero(vars) { return new Poly(vars); }
  static constant(vars, c) { const p = new Poly(vars); if (!c.isZero()) p.terms.set(vars.map(() => 0).join(','), c); return p; }
  static variable(vars, name) { const i = vars.indexOf(name); if (i < 0) throw new Error(`no variable ${name}`); const p = new Poly(vars); p.terms.set(vars.map((_, j) => (j === i ? 1 : 0)).join(','), ONEP); return p; }
  static monomial(vars, exps, c = ONEP) { const p = new Poly(vars); if (!c.isZero()) p.terms.set(exps.join(','), c); return p; }
  isZero() { return this.terms.size === 0; }
  degreeIn(i) { let d = 0; for (const k of this.terms.keys()) d = Math.max(d, +k.split(',')[i]); return d; }
  constantValue() { if (this.terms.size === 0) return ZERO; if (this.terms.size === 1) { const [[k, c]] = this.terms; if (k.split(',').every((e) => e === '0')) return c; } return null; }
  add(b) { const out = new Map(this.terms); for (const [k, c] of b.terms) { const s = (out.get(k) || ZERO).add(c); if (s.isZero()) out.delete(k); else out.set(k, s); } return new Poly(this.vars, out); }
  neg() { return new Poly(this.vars, new Map([...this.terms].map(([k, c]) => [k, c.neg()]))); }
  sub(b) { return this.add(b.neg()); }
  scale(c) { if (c.isZero()) return Poly.zero(this.vars); return new Poly(this.vars, new Map([...this.terms].map(([k, v]) => [k, v.mul(c)]))); }
  mul(b) {
    const out = new Map();
    for (const [ka, ca] of this.terms) {
      const ea = ka.split(',').map(Number);
      for (const [kb, cb] of b.terms) {
        const k = kb.split(',').map((e, i) => +e + ea[i]).join(','), s = (out.get(k) || ZERO).add(ca.mul(cb));
        if (s.isZero()) out.delete(k); else out.set(k, s);
      }
    }
    if (out.size > LIMIT_TERMS) throw new PolyError('The polynomial grew too large to integrate exactly.');
    return new Poly(this.vars, out);
  }
  pow(n) { let r = Poly.constant(this.vars, ONEP), b = this; while (n > 0) { if (n & 1) r = r.mul(b); n >>= 1; if (n) b = b.mul(b); } return r; }
  // the antiderivative in variable i
  antiderivative(i) {
    const out = new Map();
    for (const [k, c] of this.terms) { const e = k.split(',').map(Number); e[i] += 1; out.set(e.join(','), c.scale(Q.of(1, e[i]))); }
    return new Poly(this.vars, out);
  }
  // substitute polynomial q for variable i
  subst(i, q) {
    let out = Poly.zero(this.vars); const powers = [Poly.constant(this.vars, ONEP)];
    for (const [k, c] of this.terms) {
      const e = k.split(',').map(Number), n = e[i]; e[i] = 0;
      while (powers.length <= n) powers.push(powers[powers.length - 1].mul(q));
      out = out.add(powers[n].mul(Poly.monomial(this.vars, e, c)));
    }
    return out;
  }
  // ∫_lo^hi p d(var i), lo and hi polynomials free of var i (oriented: hi < lo gives the negative)
  definite(i, lo, hi) { const A = this.antiderivative(i); return A.subst(i, hi).sub(A.subst(i, lo)); }
  // ∫_α^β over an angle whose cosine and sine are the variables ic and is, α = aπ/12 and β = bπ/12
  angle(ic, is, a, b) {
    let out = Poly.zero(this.vars);
    for (const [k, c] of this.terms) {
      const e = k.split(',').map(Number), m = e[ic], n = e[is]; e[ic] = 0; e[is] = 0;
      out = out.add(Poly.monomial(this.vars, e, c.mul(trigDefinite(m, n, a, b))));
    }
    return out;
  }
  // the value at a point with exact coordinates (Q or KP), exactly
  evalAt(xs) {
    const X = xs.map((v) => (v instanceof KP ? v : KP.of(v))), powers = X.map(() => [ONEP]);
    const pw = (i, e) => { const P = powers[i]; while (P.length <= e) P.push(P[P.length - 1].mul(X[i])); return P[e]; };
    let s = ZERO;
    for (const [k, c] of this.terms) { let t = c; k.split(',').forEach((e, i) => { if (+e) t = t.mul(pw(i, +e)); }); s = s.add(t); }
    return s;
  }
  evalFloat(x) { let s = 0; for (const [k, c] of this.terms) { let t = c.toNumber(); k.split(',').forEach((e, i) => { if (+e) t *= x[i] ** +e; }); s += t; } return s; }
}
export class PolyError extends Error {}
const LIMIT_TERMS = 6000;

// ---------------------------------------------------------------- ∫ cos^m θ sin^n θ dθ, exactly
// The reduction formulas (by parts):
//   ∫ sinⁿ cosᵐ = −sinⁿ⁻¹ cosᵐ⁺¹/(m + n) + (n − 1)/(m + n) ∫ sinⁿ⁻² cosᵐ      (n ≥ 1)
//   ∫ cosᵐ        = cosᵐ⁻¹ sin/m + (m − 1)/m ∫ cosᵐ⁻²                            (m ≥ 1, n = 0)
// An antiderivative is a list of terms: [q, 'theta'] (q·θ) or [q, p, r] (q·cosᵖ θ·sinʳ θ).
const ANTI = new Map();
function anti(m, n) {
  const key = `${m},${n}`;
  if (ANTI.has(key)) return ANTI.get(key);
  let out;
  if (m === 0 && n === 0) out = [[Q.ONE, 'theta']];
  else if (n >= 1) {
    const s = m + n;
    out = [[Q.of(-1, s), m + 1, n - 1]];
    if (n >= 2) for (const [q, ...rest] of anti(m, n - 2)) out.push([q.mul(Q.of(n - 1, s)), ...rest]);
  } else {
    out = [[Q.of(1, m), m - 1, 1]];
    if (m >= 2) for (const [q, ...rest] of anti(m - 2, 0)) out.push([q.mul(Q.of(m - 1, m)), ...rest]);
  }
  ANTI.set(key, out);
  return out;
}
const kpow = (k, p) => { let r = K1; for (let i = 0; i < p; i++) r = r.mul(k); return r; };
const TRIG = new Map();
export function trigDefinite(m, n, a, b) {   // ∫_{aπ/12}^{bπ/12} cos^m sin^n
  const key = `${m},${n},${a},${b}`;
  if (TRIG.has(key)) return TRIG.get(key);
  let v = ZERO;
  for (const [q, p, r] of anti(m, n)) {
    if (p === 'theta') v = v.add(KP.pi(q.mul(Q.of(b - a, 12))));
    else v = v.add(KP.k(kpow(cosK(b), p).mul(kpow(sinK(b), r)).sub(kpow(cosK(a), p).mul(kpow(sinK(a), r))).scale(q)));
  }
  TRIG.set(key, v);
  return v;
}

// ---------------------------------------------------------------- typed expressions → polynomials
// fromSym(expr, map, vars): map sends each typed variable name to a Poly (x → r·c in polar), or to
// { angle: [ic, is] } for an angle variable (θ in a bound such as r ≤ 1 + cos θ). Returns { poly } or { reason }.
export function fromSym(expr, map, vars) {
  try { return { poly: conv(expr, map, vars) }; }
  catch (e) {
    if (e instanceof NotPoly || e instanceof PolyError) return { reason: e.message };
    // 3C.1: a number too large for exact arithmetic (10^150) is integrated numerically, not an error
    if (e instanceof LimitError) return { reason: `its numbers are too large for exact arithmetic (${e.message.toLowerCase()})` };
    throw e;
  }
}
class NotPoly extends Error {}
function conv(x, map, vars) {
  switch (x.t) {
    case 'n': return Poly.constant(vars, KP.of(x.q));
    case 'c': if (x.name === 'pi') return Poly.constant(vars, KP.pi()); throw new NotPoly('it contains the constant e');
    case 'v': { const m = map[x.name]; if (!m) throw new NotPoly(`it contains ${x.name}`); if (!(m instanceof Poly)) throw new NotPoly(`the angle ${x.name} appears outside a sine or cosine`); return m; }
    case 'add': return x.a.reduce((s, y) => s.add(conv(y, map, vars)), Poly.zero(vars));
    case 'mul': return x.a.reduce((s, y) => s.mul(conv(y, map, vars)), Poly.constant(vars, ONEP));
    case 'pow': {
      if (x.e.t !== 'n') throw new NotPoly('it has a variable exponent');
      const q = x.e.q;
      if (q.isInteger() && q.sign() >= 0 && q.n <= 40n) return conv(x.b, map, vars).pow(Number(q.n));
      if (x.b.t === 'n' && q.eq(Q.of(1, 2))) { const k = sqrtK(x.b.q); if (k) return Poly.constant(vars, KP.k(k)); }
      if (x.b.t === 'n' && q.eq(Q.of(-1, 2))) { const k = sqrtK(x.b.q); if (k) return Poly.constant(vars, KP.k(k.inv())); }
      if (x.b.t === 'n' && q.isInteger()) return Poly.constant(vars, KP.of(x.b.q.pow(Number(q.n))));
      throw new NotPoly(q.isInteger() ? 'it divides by an expression' : 'it has a root of an expression');
    }
    case 'fn': {
      if (x.f === 'cos' || x.f === 'sin') {
        const t = trigArg(x.x, map);
        if (t) return multiple(x.f, t.k, t.angle, vars);
      }
      throw new NotPoly(`it contains ${x.f}`);
    }
  }
  throw new NotPoly('it could not be read as a polynomial');
}
function trigArg(arg, map) {   // k·θ for a whole number k and an angle variable θ
  const ang = (n) => map[n] && !(map[n] instanceof Poly) ? map[n].angle : null;
  if (arg.t === 'v' && ang(arg.name)) return { k: 1, angle: ang(arg.name) };
  if (arg.t === 'mul' && arg.a.length === 2 && arg.a[0].t === 'n' && arg.a[0].q.isInteger() && arg.a[1].t === 'v' && ang(arg.a[1].name)) {
    const k = Number(arg.a[0].q.n); if (Math.abs(k) <= 12) return { k, angle: ang(arg.a[1].name) };
  }
  return null;
}
// cos kθ and sin kθ as polynomials in c = cos θ and s = sin θ: (c + i s)^k, expanded exactly
function multiple(f, k, [ic, is], vars) {
  const neg = k < 0; k = Math.abs(k);
  const c = Poly.variable(vars, vars[ic]), s = Poly.variable(vars, vars[is]);
  let re = Poly.constant(vars, ONEP), im = Poly.zero(vars);
  for (let j = 0; j < k; j++) { const r2 = re.mul(c).sub(im.mul(s)), i2 = re.mul(s).add(im.mul(c)); re = r2; im = i2; }
  if (f === 'cos') return re;
  return neg ? im.neg() : im;
}
// √q in K for a rational q ≥ 0 whose square-free part is 1, 2, 3 or 6; otherwise null
function sqrtK(q) {
  if (q.sign() < 0) return null;
  if (q.isZero()) return K0;
  let m = q.n * q.d, sq = 1n, rad = 1n;   // √(n/d) = √(n·d)/d
  for (let p = 2n; p * p <= m && p < 10000n; p++) while (m % p === 0n) { m /= p; if (m % p === 0n) { m /= p; sq *= p; } else rad *= p; }
  if (m > 1n) { if (m > 10n ** 8n) return null; rad *= m; }
  if (![1n, 2n, 3n, 6n].includes(rad)) return null;
  return K.root(Number(rad), Q.of(sq, q.d));
}

// ---------------------------------------------------------------- integrals over standard shapes
// Each takes a Poly in the shape's coordinates (vars: [x, y] or [x, y, z]) with rational vertices and returns a KP.
const qv = (v) => v.map((x) => Q.of(x));
// ∫ over the box Π [lo_i, hi_i] (oriented in each coordinate)
export function box(p, bounds) {
  let cur = p;
  for (let i = 0; i < bounds.length; i++) cur = cur.definite(i, Poly.constant(p.vars, KP.of(Q.of(bounds[i][0]))), Poly.constant(p.vars, KP.of(Q.of(bounds[i][1]))));
  return cur.constantValue();
}
const factorial = (n) => { let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; };
// ∫ over the simplex with the given d + 1 vertices (a triangle in the plane, a tetrahedron in space), unsigned:
// with x = v0 + A u, ∫_T p = |det A| ∫_{standard simplex} p(v0 + A u) du, and over the standard simplex
// ∫ u1^a1 ⋯ ud^ad = a1! ⋯ ad! / (a1 + ⋯ + ad + d)!.
export function simplex(p, verts, { signed = false } = {}) {
  const d = p.vars.length, V = verts.map(qv), A = [];
  for (let i = 0; i < d; i++) A.push(V.slice(1).map((v) => v[i].sub(V[0][i])));   // A[i][j] = (v_{j+1} − v0)_i
  const det = d === 2 ? A[0][0].mul(A[1][1]).sub(A[0][1].mul(A[1][0]))
    : A[0][0].mul(A[1][1].mul(A[2][2]).sub(A[1][2].mul(A[2][1]))).sub(A[0][1].mul(A[1][0].mul(A[2][2]).sub(A[1][2].mul(A[2][0])))).add(A[0][2].mul(A[1][0].mul(A[2][1]).sub(A[1][1].mul(A[2][0]))));
  const uv = p.vars.map((_, j) => `u${j}`), U = (j) => Poly.variable(uv, uv[j]);
  let q = Poly.constant(uv, ZERO); const imgs = [];
  for (let i = 0; i < d; i++) { let e = Poly.constant(uv, KP.of(V[0][i])); for (let j = 0; j < d; j++) e = e.add(U(j).scale(KP.of(A[i][j]))); imgs.push(e); }
  for (const [k, c] of p.terms) { let t = Poly.constant(uv, c); k.split(',').forEach((e, i) => { if (+e) t = t.mul(imgs[i].pow(+e)); }); q = q.add(t); }
  let s = ZERO;
  for (const [k, c] of q.terms) { const e = k.split(',').map(Number); const num = e.reduce((r, a) => r * factorial(a), 1n); s = s.add(c.scale(Q.of(num, factorial(e.reduce((x, y) => x + y, 0) + d)))); }
  return s.scale(signed ? det : det.abs());
}
// ∫ over a simple polygon (vertices in order, either direction): a fan of signed triangles from the first vertex.
// The indicator of the polygon is the signed sum of the triangles' indicators except on a set of zero area, so the
// integrals agree; the sign of the total area fixes the orientation.
export function polygon(p, verts) {
  let s = ZERO, area = Q.ZERO;
  for (let i = 1; i + 1 < verts.length; i++) {
    const T = [verts[0], verts[i], verts[i + 1]];
    s = s.add(simplex(p, T, { signed: true }));
    const [a, b, c] = T.map(qv); area = area.add(b[0].sub(a[0]).mul(c[1].sub(a[1])).sub(b[1].sub(a[1]).mul(c[0].sub(a[0]))));
  }
  return area.sign() < 0 ? s.neg() : s;
}
// ∫ over a polytope given by its boundary triangles, all oriented with outward normals (counter-clockwise seen from
// outside): the signed tetrahedra from the first vertex of the first face to each face.
export function polytope(p, faces) {
  const o = faces[0][0]; let s = ZERO;
  for (const f of faces) s = s.add(simplex(p, [o, f[0], f[1], f[2]], { signed: true }));
  return s;
}

// ---------------------------------------------------------------- iterated integrals
// steps, innermost first: { var: name, lo: Poly, hi: Poly } for an ordinary variable (bounds free of it and of every
// inner variable), or { angle: [ic, is], lo: k, hi: k } for an angle from kπ/12 to kπ/12. Returns a KP, or a Poly in
// the variables left over when the steps do not use them all.
export function iterated(p, steps) {
  let cur = p;
  for (const st of steps) {
    if (st.angle) cur = cur.angle(st.angle[0], st.angle[1], st.lo, st.hi);
    else cur = cur.definite(p.vars.indexOf(st.var), st.lo, st.hi);
  }
  const c = cur.constantValue();
  return c === null ? cur : c;
}

// ---------------------------------------------------------------- exact ratios, for centres of mass
// a / b exactly when b is a single power of π with a coefficient in K (π/2, 16π/3 − 8√3π/3, 1/3): returns
// { text, value }, writing negative powers of π as a denominator (4/(3π)); null otherwise.
export function ratio(a, b) {
  const nz = b.t.map((k, p) => [k, p]).filter(([k]) => !k.isZero());
  if (nz.length !== 1) return null;
  const [c, k] = nz[0], inv = c.inv(), terms = [];
  a.t.forEach((x, p) => { if (!x.isZero()) terms.push([x.mul(inv), p - k]); });
  if (!terms.length) return { text: '0', value: 0 };
  const value = terms.reduce((s, [x, p]) => s + x.toNumber() * Math.PI ** p, 0);
  const one = (x, p) => {   // x·π^p for one K coefficient x
    const pos = new KP(p >= 0 ? [...Array(p).fill(K0), x] : [x]);
    if (p >= 0) return kpText(pos);
    const t = kpText(pos), pi = p === -1 ? 'π' : `π${p === -2 ? '²' : `^${-p}`}`;
    const m = /^(−?)(\d+)\/(\d+)$/.exec(t);
    if (m) return `${m[1]}${m[2]}/(${m[3]}${pi})`;
    if (/^−?\d+$/.test(t)) return `${t}/${pi}`;
    return `(${t})/${pi}`;
  };
  const parts = terms.map(([x, p]) => one(x, p));
  return { text: parts.map((t, i) => (i === 0 ? t : t.startsWith(MINUS) ? ` − ${t.slice(1)}` : ` + ${t}`)).join(''), value };
}

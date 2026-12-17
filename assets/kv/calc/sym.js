// Symbolic expressions for Calculo 3D (Milestone 3A.0): derivatives, domains, a conservative simplifier, exact values
// and printing. Deliberately limited: it is not a computer algebra system and must not become one (3A.0 brief, Part
// 3C). It differentiates every function the expression reader accepts that is smooth where it is defined, keeps track
// of where an expression is defined, and simplifies only by rules that are true wherever the original expression is
// defined. Integration, solving and limits are not here.
//
// Expressions are plain frozen objects:
//   { t: 'n', q }            a rational number (q: Q from ../la/rational.js)
//   { t: 'c', name }         the constants pi and e
//   { t: 'v', name }         a variable
//   { t: 'add', a: [...] }   a sum of two or more terms
//   { t: 'mul', a: [...] }   a product of two or more factors (a numeric coefficient, if any, first)
//   { t: 'pow', b, e }       b^e; √u is u^(1/2), ∛u is u^(1/3) (real cube root, defined for negative u)
//   { t: 'fn', f, x }        sin cos tan asin acos atan exp ln log10 abs
//
// Domains. fromText() records, from the expression as typed, every condition it needs to be defined: a denominator
// ≠ 0, an even root's argument ≥ 0, a logarithm's argument > 0, |u| ≤ 1 for asin and acos, cos u ≠ 0 for tan, and a
// positive base for a power with a variable exponent. Simplifying x²/x to x does not lose "x ≠ 0": the conditions
// travel with the expression, and every value, derivative and drawing checks them.
import { Q, LimitError } from '../la/rational.js';
import { parseTree, ExprError } from '../learn/expr.js';

export class SymError extends Error {}
export const LIMITS = { nodes: 4000, powerExponent: 64 };

// ---------------------------------------------------------------- constructors (canonical, never raw)
const Z = Object.freeze({ t: 'n', q: Q.ZERO }), ONE = Object.freeze({ t: 'n', q: Q.ONE }), NEG1 = Object.freeze({ t: 'n', q: Q.MINUS_ONE });
const HALF = Q.of(1, 2);
export const num = (q) => (q.isZero() ? Z : q.isOne() ? ONE : Object.freeze({ t: 'n', q }));
export const int = (k) => num(Q.of(k));
export const variable = (name) => Object.freeze({ t: 'v', name });
export const constant = (name) => Object.freeze({ t: 'c', name });
const monomial = (f) => f.t === 'v' || f.t === 'c' || (f.t === 'pow' && (f.b.t === 'v' || f.b.t === 'c') && f.e.t === 'n');
const isNum = (x, q) => x.t === 'n' && (q === undefined || x.q.eq(q));
const isZero = (x) => x.t === 'n' && x.q.isZero();
const isOne = (x) => x.t === 'n' && x.q.isOne();

let budget = 0;
const spend = (n = 1) => { budget += n; if (budget > LIMITS.nodes * 20) throw new SymError('This expression grew too large to work with symbolically.'); };

// ---------------------------------------------------------------- keys and ordering
export function key(x) {
  switch (x.t) {
    case 'n': return x.q.toInput();
    case 'c': return x.name;
    case 'v': return x.name;
    case 'add': return `(+ ${x.a.map(key).join(' ')})`;
    case 'mul': return `(* ${x.a.map(key).join(' ')})`;
    case 'pow': return `(^ ${key(x.b)} ${key(x.e)})`;
    case 'fn': return `(${x.f} ${key(x.x)})`;
  }
  throw new SymError('bad node');
}
const RANK = { n: 0, c: 1, v: 2, pow: 3, mul: 4, add: 5, fn: 6 };
function cmp(a, b) {   // factors: numbers, constants, variables, powers, then functions; stable by key
  const va = a.t === 'pow' && a.e.t !== 'n', vb = b.t === 'pow' && b.e.t !== 'n';
  if (va !== vb) return va ? 1 : -1;
  const ba = baseOf(a), bb = baseOf(b);
  if (ba !== a || bb !== b) { const c = cmp(ba, bb); if (c) return c; }
  const r = RANK[a.t] - RANK[b.t]; if (r) return r;
  const ka = key(a), kb = key(b); return ka < kb ? -1 : ka > kb ? 1 : 0;
}
const baseOf = (x) => (x.t === 'pow' && x.e.t === 'n' ? x.b : x);
function degree(x) {   // for ordering terms: total degree in the variables, approximately
  if (x.t === 'v') return 1;
  if (x.t === 'pow' && x.e.t === 'n') return degree(x.b) * x.e.q.toNumber();
  if (x.t === 'mul') return x.a.reduce((s, f) => s + degree(f), 0);
  if (x.t === 'fn') return 0.5;
  return 0;
}
const VAR_ORDER = ['x', 'y', 'z', 't', 's', 'u', 'v', 'r', 'theta', 'phi', 'rho'];
function exponents(x, out = new Map()) {   // variable -> exponent for a monomial-like term
  if (x.t === 'v') out.set(x.name, (out.get(x.name) || 0) + 1);
  else if (x.t === 'pow' && x.b.t === 'v' && x.e.t === 'n') out.set(x.b.name, (out.get(x.b.name) || 0) + x.e.q.toNumber());
  else if (x.t === 'mul') x.a.forEach((f) => exponents(f, out));
  return out;
}
const vrank = (v) => { const i = VAR_ORDER.indexOf(v); return i < 0 ? 100 + v.charCodeAt(0) : i; };
function termOrder(a, b) {
  const da = degree(a), db = degree(b); if (da !== db) return db - da;
  const ea = exponents(stripCoeff(a)[1]), eb = exponents(stripCoeff(b)[1]);
  const vars = [...new Set([...ea.keys(), ...eb.keys()])].sort((p, q) => vrank(p) - vrank(q));
  for (const v of vars) { const d = (eb.get(v) || 0) - (ea.get(v) || 0); if (d) return d; }
  const ka = key(stripCoeff(a)[1]), kb = key(stripCoeff(b)[1]); return ka < kb ? -1 : ka > kb ? 1 : 0;
}

// ---------------------------------------------------------------- simplifying constructors
function stripCoeff(x) {   // x = c · rest
  if (x.t === 'n') return [x.q, ONE];
  if (x.t === 'mul' && x.a[0].t === 'n') return [x.a[0].q, x.a.length === 2 ? x.a[1] : Object.freeze({ t: 'mul', a: Object.freeze(x.a.slice(1)) })];
  return [Q.ONE, x];
}
export function add(...terms) {
  spend(terms.length);
  const flat = [];
  for (const t of terms) if (t.t === 'add') flat.push(...t.a); else flat.push(t);
  let c = Q.ZERO; const like = new Map();
  for (const t of flat) {
    if (t.t === 'n') { c = c.add(t.q); continue; }
    const [k, rest] = stripCoeff(t), kk = key(rest);
    const e = like.get(kk); if (e) e[0] = e[0].add(k); else like.set(kk, [k, rest]);
  }
  // k·sin²(u) + k·cos²(u) = k for every real u (the only trigonometric identity applied: it is needed for exact
  // speeds and curvatures of curves such as the helix)
  for (const [ks, [cs, rs]] of like) {
    if (rs.t !== 'pow' || !isNum(rs.e, Q.of(2)) || rs.b.t !== 'fn' || rs.b.f !== 'sin') continue;
    const kc = key(pow(fn('cos', rs.b.x), int(2))), other = like.get(kc);
    if (other && other[0].eq(cs) && !cs.isZero()) { c = c.add(cs); like.delete(ks); like.delete(kc); }
  }
  const out = [];
  for (const [k, rest] of like.values()) if (!k.isZero()) out.push(k.isOne() ? rest : mul(num(k), rest));
  out.sort(termOrder);
  if (!c.isZero()) out.push(num(c));
  if (!out.length) return Z;
  if (out.length === 1) return out[0];
  return Object.freeze({ t: 'add', a: Object.freeze(out) });
}
export function mul(...factors) {
  spend(factors.length);
  const flat = [];
  for (const f of factors) if (f.t === 'mul') flat.push(...f.a); else flat.push(f);
  let c = Q.ONE; const powers = new Map();   // base key -> [base, exponent]
  for (const f of flat) {
    if (f.t === 'n') { c = c.mul(f.q); continue; }
    const [b, e] = f.t === 'pow' ? [f.b, f.e] : [f, ONE];
    const k = key(b), p = powers.get(k);
    // x^a · x^b = x^(a+b) for rational a, b: true wherever both factors are defined (the conditions of the original
    // stay recorded, so x^(1/2) · x^(−1/2) = 1 still carries x > 0).
    if (p && p[1].t === 'n' && e.t === 'n') p[1] = num(p[1].q.add(e.q));
    else if (p) { powers.set(k + '#' + powers.size, [b, e]); }
    else powers.set(k, [b, e]);
  }
  if (c.isZero()) return Z;
  const out = [];
  for (const [b, e] of powers.values()) { const p = pow(b, e); if (p.t === 'n') c = c.mul(p.q); else if (p.t === 'mul') { for (const g of p.a) { if (g.t === 'n') c = c.mul(g.q); else out.push(g); } } else out.push(p); }
  if (c.isZero()) return Z;
  out.sort(cmp);
  // c · m · (a + b + …) with m a monomial: distribute, so x²·(y²/x² + 1) reads y² + x² (x ≠ 0 stays recorded)
  const inv = out.filter((f) => f.t === 'pow' && f.b.t === 'add' && isNum(f.e, Q.MINUS_ONE));
  const monoInv = out.filter((f) => f.t === 'pow' && monomial(f) && f.e.q.isInteger() && f.e.q.sign() < 0);
  if (inv.length === 1 && monoInv.length) {
    const rest = out.filter((f) => f !== inv[0] && !monoInv.includes(f));
    const denom = mul(...monoInv.map((f) => pow(f.b, num(f.e.q.neg()))), inv[0].b);
    if (denom.t === 'add' || denom.t !== 'mul') return mul(num(c), ...rest, pow(denom, NEG1));
  }
  const sums = out.filter((f) => f.t === 'add');
  if (sums.length === 1 && sums[0].a.length <= 8 && out.every((f) => f.t === 'add' || monomial(f))) {
    const others = out.filter((f) => f.t !== 'add');
    return add(...sums[0].a.map((t) => mul(num(c), ...others, t)));
  }
  if (!c.isOne()) out.unshift(num(c));
  if (!out.length) return num(c);
  if (out.length === 1) return out[0];
  return Object.freeze({ t: 'mul', a: Object.freeze(out) });
}
export const neg = (x) => mul(NEG1, x);
export const sub = (a, b) => add(a, neg(b));
export const div = (a, b) => mul(a, pow(b, NEG1));

function qpow(q, k) {   // q^k for an integer k, with the size limits of rational.js
  if (Math.abs(k) > LIMITS.powerExponent) throw new LimitError('power too large');
  if (k < 0 && q.isZero()) throw new RangeError('Division by zero');
  let r = Q.ONE; for (let i = 0; i < Math.abs(k); i++) r = r.mul(q);
  return k < 0 ? Q.ONE.div(r) : r;
}
// the integer k-th root of a non-negative BigInt, or null if it is not a perfect k-th power
function iroot(n, k) {
  if (n < 0n) return null; if (n < 2n) return n;
  let x = BigInt(Math.round(Number(n) ** (1 / k)));
  for (const d of [-1n, 0n, 1n]) { const y = x + d; if (y >= 0n && y ** BigInt(k) === n) return y; }
  return null;
}
export function pow(b, e) {
  spend();
  if (isZero(e)) return ONE;                     // the condition b ≠ 0 for 0^0 is recorded by domain()
  if (isOne(e)) return b;
  if (b.t === 'c' && b.name === 'e') return fn('exp', e);
  if (b.t === 'n' && e.t === 'n') {
    const r = numPow(b.q, e.q); if (r) return r;
  }
  if (b.t === 'pow' && e.t === 'n' && e.q.isInteger()) return pow(b.b, mul(b.e, e));      // (u^a)^n = u^(an), n whole
  if (b.t === 'mul' && e.t === 'n' && e.q.isInteger()) return mul(...b.a.map((f) => pow(f, e)));   // (uv)^n = u^n v^n
  if (b.t === 'fn' && b.f === 'exp') return fn('exp', mul(b.x, e));                        // (e^u)^v = e^(uv)
  return Object.freeze({ t: 'pow', b, e });
}
// q^(m/n) exactly when it is rational or a simple radical; null leaves it symbolic.
function numPow(q, p) {
  try {
    if (p.isInteger()) return num(qpow(q, Number(p.n)));
    const m = Number(p.n), n = Number(p.d);
    if (n > 12 || Math.abs(m) > LIMITS.powerExponent) return null;
    if (q.n < 0n && n % 2 === 0) return null;      // not real: left alone, and the domain check reports it
    if (q.isZero()) return m > 0 ? Z : null;       // 0 to a negative power: left alone for the domain check
    if (n === 2 && Math.abs(m) > 1) {              // q^(m/2) = q^((m−1)/2) · √q: 5^(3/2) = 5√5
      const r = numPow(q, Q.of(1, 2)); return mul(num(qpow(q, (m - 1) / 2)), r || Object.freeze({ t: 'pow', b: num(q), e: num(HALF) }));
    }
    const sgn = q.n < 0n && n % 2 === 1 ? -1n : 1n, an = q.n < 0n ? -q.n : q.n;
    const rn = iroot(an, n), rd = iroot(q.d, n);
    if (rn != null && rd != null) return num(qpow(new Q(sgn * rn, rd), m));
    // pull perfect n-th powers out of the numerator and denominator: √8 = 2√2, √(1/2) = √2/2
    if (n === 2 && m === 1 && an < 10n ** 12n && q.d < 10n ** 12n) {
      const sq = (x) => { let out = 1n, rest = x; for (let f = 2n; f * f <= rest; f++) while (rest % (f * f) === 0n) { rest /= f * f; out *= f; } return [out, rest]; };
      const [on, rn2] = sq(an * q.d);                 // √(a/d) = √(a·d)/d
      if (on === 1n && q.d === 1n) return null;
      return mul(num(new Q(on, q.d)), Object.freeze({ t: 'pow', b: num(new Q(rn2)), e: num(HALF) }));
    }
    return null;
  } catch (err) { if (err instanceof LimitError || err instanceof RangeError) return null; throw err; }
}

// Exact values of the elementary functions at special arguments (multiples of π/6 and π/4, 0, 1).
const R2 = () => pow(int(2), num(HALF)), R3 = () => pow(int(3), num(HALF));
function piMultiple(x) {   // x = (a/b)·π -> a/b as Q, else null
  if (x.t === 'c' && x.name === 'pi') return Q.ONE;
  if (x.t === 'mul' && x.a.length === 2 && x.a[0].t === 'n' && x.a[1].t === 'c' && x.a[1].name === 'pi') return x.a[0].q;
  if (isZero(x)) return Q.ZERO;
  return null;
}
function trigExact(f, x) {
  const k = piMultiple(x); if (!k) return null;
  // reduce k·π to [0, 2) in units of π; exact table in sixths and quarters
  const twoN = (k.n % (2n * k.d) + 2n * k.d) % (2n * k.d), r = new Q(twoN, k.d);   // r in [0, 2)
  const sixths = r.mul(Q.of(6)), quarters = r.mul(Q.of(4));
  const S6 = [Z, num(HALF), null, ONE, null, num(HALF), Z, num(HALF.neg()), null, NEG1, null, num(HALF.neg())];   // sin(kπ/6), k = 0..11
  const S6r3 = { 2: 1, 4: 1, 8: -1, 10: -1 };   // sin(π/3) = √3/2, etc.
  let sin = null, cos = null;
  if (sixths.isInteger()) {
    const i = Number(sixths.n), j = (i + 3) % 12;
    sin = S6[i] ?? mul(num(Q.of(S6r3[i], 2)), R3()); cos = S6[j] ?? mul(num(Q.of(S6r3[j], 2)), R3());
  } else if (quarters.isInteger()) {   // odd multiples of π/4
    const i = Number(quarters.n), s = [1, 1, -1, -1][(i - 1) / 2], c = [1, -1, -1, 1][(i - 1) / 2];
    sin = mul(num(Q.of(s, 2)), R2()); cos = mul(num(Q.of(c, 2)), R2());
  }
  if (!sin) return null;
  if (f === 'sin') return sin; if (f === 'cos') return cos;
  if (f === 'tan') return isZero(cos) ? null : div(sin, cos);
  return null;
}
export function fn(f, x) {
  spend();
  if (f === 'sin' || f === 'cos' || f === 'tan') { const v = trigExact(f, x); if (v) return v; }
  if (f === 'sin' || f === 'tan' || f === 'asin' || f === 'atan') { const [c, rest] = stripCoeff(x); if (c.sign() < 0) return neg(fn(f, mul(num(c.neg()), rest))); }   // odd functions
  if (f === 'cos') { const [c, rest] = stripCoeff(x); if (c.sign() < 0) return fn(f, mul(num(c.neg()), rest)); }   // even
  if (f === 'exp') { if (isZero(x)) return ONE; if (x.t === 'fn' && x.f === 'ln') return x.x; }   // e^(ln u) = u for u > 0 (recorded)
  if (f === 'ln') {
    if (isOne(x)) return Z; if (x.t === 'c' && x.name === 'e') return ONE;
    if (x.t === 'fn' && x.f === 'exp') return x.x;                          // ln(e^u) = u for every real u
    if (x.t === 'pow' && x.b.t === 'c' && x.b.name === 'e') return x.e;
  }
  if (f === 'log10' && isOne(x)) return Z;
  if ((f === 'asin' || f === 'atan') && isZero(x)) return Z;
  if (f === 'acos' && isOne(x)) return Z;
  if (f === 'abs') { if (x.t === 'n') return num(x.q.abs()); if (x.t === 'c') return x; if (x.t === 'fn' && x.f === 'abs') return x; }
  return Object.freeze({ t: 'fn', f, x });
}

// ---------------------------------------------------------------- reading typed expressions
// fromText(src, variables) -> { expr, conditions, variables }   (throws SymError with a message for the learner)
const UNSUPPORTED = { floor: 'jumps', ceil: 'jumps', round: 'jumps', sign: 'jumps', min: 'corners', max: 'corners', atan2: 'a branch cut' };
export function fromText(src, variables = ['x', 'y']) {
  let tree;
  try { tree = parseTree(src, { variables }); } catch (e) { if (e instanceof ExprError) throw new SymError(e.message); throw e; }
  budget = 0;
  const conditions = [];
  const expr = fromTree(tree, conditions);
  if (size(expr) > LIMITS.nodes) throw new SymError('This expression is too long to work with symbolically.');
  return { expr, conditions: mergeConditions(dedupe(conditions)), variables: variables.slice(), tree, source: src };
}
function fromTree(n, conds) {
  switch (n.k) {
    case 'num': return num(Q.parse(n.s ?? String(n.v)));
    case 'const': return constant(n.name);
    case 'var': return variable(n.name);
    case 'neg': return neg(fromTree(n.a, conds));
    case 'bin': {
      const a = fromTree(n.a, conds), b = fromTree(n.b, conds);
      if (n.op === '+') return add(a, b);
      if (n.op === '-') return sub(a, b);
      if (n.op === '*') return mul(a, b);
      if (n.op === '/') { conds.push(cond('!=0', b, 'division')); return div(a, b); }
      if (n.op === '^') { powConditions(a, b, conds); return pow(a, b); }
    }
    // falls through for an unknown operator
    case 'call': {
      const args = n.args.map((x) => fromTree(x, conds)), x = args[0];
      if (UNSUPPORTED[n.f]) throw new SymError(`${n.f} has ${UNSUPPORTED[n.f]}, so it is not available in Calculo 3D expressions.`);
      switch (n.f) {
        case 'sqrt': conds.push(cond('>=0', x, 'square root')); return pow(x, num(HALF));
        case 'cbrt': return pow(x, num(Q.of(1, 3)));
        case 'ln': conds.push(cond('>0', x, 'logarithm')); return fn('ln', x);
        case 'log': conds.push(cond('>0', x, 'logarithm')); return fn('log10', x);
        case 'asin': case 'acos': conds.push(cond('[-1,1]', x, n.f === 'asin' ? 'inverse sine' : 'inverse cosine')); return fn(n.f, x);
        case 'tan': conds.push(cond('!=0', fn('cos', x), 'tangent')); return fn('tan', x);
        case 'sin': case 'cos': case 'atan': case 'exp': case 'abs': return fn(n.f, x);
        case 'hypot': return pow(add(pow(x, int(2)), pow(args[1], int(2))), num(HALF));
        case 'sind': case 'cosd': return fn(n.f.slice(0, 3), mul(div(constant('pi'), int(180)), x));
        case 'tand': { const a = mul(div(constant('pi'), int(180)), x); conds.push(cond('!=0', fn('cos', a), 'tangent')); return fn('tan', a); }
        default: throw new SymError(`${n.f} is not available in Calculo 3D expressions.`);
      }
    }
  }
  throw new SymError('This expression could not be read.');
}
function powConditions(b, e, conds) {
  if (e.t === 'n') {
    if (e.q.isZero()) conds.push(cond('!=0', b, '0 to the power 0'));
    if (e.q.sign() < 0) conds.push(cond('!=0', b, 'division'));
    if (!e.q.isInteger() && e.q.d % 2n === 0n) conds.push(cond('>=0', b, 'even root'));
  } else if (!(b.t === 'c' || (b.t === 'n' && b.q.sign() > 0))) {
    conds.push(cond('>0', b, 'power with a variable exponent'));   // real powers u^v are defined for u > 0
  }
}
const cond = (rel, expr, why) => ({ rel, expr, why });
function dedupe(list) {
  const seen = new Map();
  for (const c of list) {
    if (c.expr.t === 'n' || c.expr.t === 'c') { if (!holdsConst(c)) throw new SymError(`This expression is not defined anywhere (${c.why} of a constant).`); continue; }
    seen.set(c.rel + key(c.expr), c);
  }
  return [...seen.values()];
}
function holdsConst(c) { const v = toFloat(c.expr, {}); return check(c.rel, v) === true; }

// The domain conditions of any expression (used for derivatives, whose own form can add conditions: d/dx √x has x^(−1/2)).
export function domain(x, out = []) {
  if (x.t === 'pow') {
    powConditions(x.b, x.e, out);
    domain(x.b, out); domain(x.e, out);
  } else if (x.t === 'fn') {
    if (x.f === 'ln' || x.f === 'log10') out.push(cond('>0', x.x, 'logarithm'));
    if (x.f === 'asin' || x.f === 'acos') out.push(cond('[-1,1]', x.x, x.f === 'asin' ? 'inverse sine' : 'inverse cosine'));
    if (x.f === 'tan') out.push(cond('!=0', fn('cos', x.x), 'tangent'));
    domain(x.x, out);
  } else if (x.t === 'add' || x.t === 'mul') x.a.forEach((y) => domain(y, out));
  return out;
}
// Conditions on the same expression are combined (u ≥ 0 and u ≠ 0 is u > 0); a condition that always holds
// (x² + y² ≥ 0) is dropped; u ≠ 0 for |u| or uⁿ is stated as u ≠ 0.
export function mergeConditions(...lists) {
  const by = new Map();
  for (const l of lists) for (let c of l) {
    c = tidy(c); if (!c) continue;
    if (c.expr.t === 'n' || c.expr.t === 'c') { by.set('const' + c.rel + key(c.expr), { expr: c.expr, rels: new Map([[c.rel, c.why]]) }); continue; }
    const k = key(c.expr), e = by.get(k);
    if (!e) by.set(k, { expr: c.expr, rels: new Map([[c.rel, c.why]]) }); else if (!e.rels.has(c.rel)) e.rels.set(c.rel, c.why);
  }
  const out = [];
  for (const { expr, rels } of by.values()) {
    const why = (...r) => [...new Set(r.map((x) => rels.get(x)).filter(Boolean))].join(', ');
    if (rels.has('>0') || (rels.has('>=0') && rels.has('!=0'))) out.push(cond('>0', expr, why('>0', '>=0', '!=0')));
    else for (const [rel, w] of rels) out.push(cond(rel, expr, w));
  }
  return out;
}
function tidy(c) {
  let { rel, expr } = c;
  // A condition on a constant either always holds (dropped) or never holds: then it is kept, so every value of the
  // formula is refused (the torsion of a straight line, where r′ × r″ = 0).
  if (expr.t === 'n' || expr.t === 'c') return holdsConst(c) ? null : c;
  if (rel === '!=0') {
    while (expr.t === 'fn' && expr.f === 'abs') expr = expr.x;
    while (expr.t === 'pow' && expr.e.t === 'n' && expr.e.q.sign() > 0) expr = expr.b;
  }
  const s = provableSign(expr);
  if (s === 2 && (rel === '>=0' || rel === '!=0' || rel === '>0')) return null;   // strictly positive everywhere
  if (s >= 1 && rel === '>=0') return null;                                       // never negative
  return { ...c, rel, expr };
}
// 2: positive wherever defined; 1: never negative; 0: unknown. Sums and products of even powers, |u|, e^u and
// positive constants.
function provableSign(x) {
  if (x.t === 'n') return x.q.sign() > 0 ? 2 : x.q.isZero() ? 1 : 0;
  if (x.t === 'c') return 2;
  if (x.t === 'fn' && x.f === 'exp') return 2;
  if (x.t === 'fn' && x.f === 'abs') return 1;
  if (x.t === 'pow' && x.e.t === 'n' && x.e.q.isInteger() && x.e.q.n % 2n === 0n) return provableSign(x.b) === 2 ? 2 : 1;
  if (x.t === 'pow' && x.e.t === 'n' && !x.e.q.isInteger() && x.e.q.d % 2n === 0n) return 1;
  if (x.t === 'pow') return provableSign(x.b) === 2 ? 2 : 0;
  if (x.t === 'mul') { const s = x.a.map(provableSign); return s.every((v) => v === 2) ? 2 : s.every((v) => v >= 1) ? 1 : 0; }
  if (x.t === 'add') { const s = x.a.map(provableSign); return s.every((v) => v >= 1) ? (s.some((v) => v === 2) ? 2 : 1) : 0; }
  return 0;
}

export function size(x) { if (x.t === 'add' || x.t === 'mul') return 1 + x.a.reduce((s, y) => s + size(y), 0); if (x.t === 'pow') return 1 + size(x.b) + size(x.e); if (x.t === 'fn') return 1 + size(x.x); return 1; }
export function freeOf(x, v) { if (x.t === 'v') return x.name !== v; if (x.t === 'add' || x.t === 'mul') return x.a.every((y) => freeOf(y, v)); if (x.t === 'pow') return freeOf(x.b, v) && freeOf(x.e, v); if (x.t === 'fn') return freeOf(x.x, v); return true; }

// ---------------------------------------------------------------- derivatives
export function diff(x, v) {
  spend();
  switch (x.t) {
    case 'n': case 'c': return Z;
    case 'v': return x.name === v ? ONE : Z;
    case 'add': return add(...x.a.map((t) => diff(t, v)));
    case 'mul': return add(...x.a.map((f, i) => mul(diff(f, v), ...x.a.filter((_, j) => j !== i))));
    case 'pow': {
      const db = diff(x.b, v), de = diff(x.e, v);
      if (isZero(de)) return mul(x.e, pow(x.b, sub(x.e, ONE)), db);                       // (u^c)' = c u^(c−1) u'
      if (freeOf(x.b, v)) return mul(x, fn('ln', x.b), de);                               // (c^u)' = c^u ln c · u'
      return mul(x, add(mul(de, fn('ln', x.b)), mul(x.e, db, pow(x.b, NEG1))));          // u^w (w' ln u + w u'/u)
    }
    case 'fn': {
      const u = x.x, du = diff(u, v);
      if (isZero(du)) return Z;
      switch (x.f) {
        case 'sin': return mul(fn('cos', u), du);
        case 'cos': return neg(mul(fn('sin', u), du));
        case 'tan': return mul(pow(fn('cos', u), int(-2)), du);
        case 'exp': return mul(x, du);
        case 'ln': return mul(du, pow(u, NEG1));
        case 'log10': return mul(du, pow(mul(u, fn('ln', int(10))), NEG1));
        case 'asin': return mul(du, pow(sub(ONE, pow(u, int(2))), num(HALF.neg())));
        case 'acos': return neg(mul(du, pow(sub(ONE, pow(u, int(2))), num(HALF.neg()))));
        case 'atan': return mul(du, pow(add(ONE, pow(u, int(2))), NEG1));
        case 'abs': return mul(du, u, pow(x, NEG1));                                       // |u|' = u u'/|u|, u ≠ 0
      }
    }
  }
  throw new SymError('Cannot differentiate this expression.');
}
// The derivative with its domain: where the formula holds. A point outside it is not a claim that f has no derivative
// there: |x|^(3/2) has derivative 0 at 0, but the formula (3/2)x/√|x| does not apply at 0.
// Why a simplified formula may be used wherever it is defined: the simplifier only applies identities that hold
// where both sides are defined, so the formula equals f′ near the point; and if f is continuous at a point and f′
// has a limit L there, then f′ exists at the point and equals L (by the mean value theorem). The formula is an
// elementary function, continuous where it is defined, so its value there is f′ (one-sided on the domain's edge).
// Example: d/dx |x|³ simplifies to 3x|x|, which gives the correct f′(0) = 0.
export function derivative(F, v) {
  budget = 0;
  const d = diff(F.expr, v);
  if (size(d) > LIMITS.nodes) throw new SymError('The derivative is too long to show.');
  return { expr: d, conditions: mergeConditions(F.conditions, domain(d)), variables: F.variables, formulaOnly: true };
}
export const gradient = (F) => F.variables.map((v) => derivative(F, v));
export const hessian = (F) => F.variables.map((a) => F.variables.map((b) => derivative(derivative(F, a), b)));

// ---------------------------------------------------------------- substitution and evaluation
export function subst(x, values) {   // values: { name: expr }
  switch (x.t) {
    case 'v': return Object.prototype.hasOwnProperty.call(values, x.name) ? values[x.name] : x;
    case 'add': return add(...x.a.map((y) => subst(y, values)));
    case 'mul': return mul(...x.a.map((y) => subst(y, values)));
    case 'pow': return pow(subst(x.b, values), subst(x.e, values));
    case 'fn': return fn(x.f, subst(x.x, values));
    default: return x;
  }
}
const FN = { sin: Math.sin, cos: Math.cos, tan: Math.tan, asin: Math.asin, acos: Math.acos, atan: Math.atan, exp: Math.exp, ln: Math.log, log10: Math.log10, abs: Math.abs };
// Real powers, including odd roots of negative numbers (Math.pow(−8, 1/3) is NaN; the real cube root is −2).
function realPow(b, e, eq) {
  if (b < 0 && eq && !eq.isInteger()) { if (eq.d % 2n === 1n) { const r = Math.pow(-b, e); return eq.n % 2n === 0n ? r : -r; } return NaN; }
  return Math.pow(b, e);
}
export function toFloat(x, scope) {
  switch (x.t) {
    case 'n': return x.q.toNumber();
    case 'c': return x.name === 'pi' ? Math.PI : Math.E;
    case 'v': { const v = scope[x.name]; return typeof v === 'number' ? v : NaN; }
    case 'add': { let s = 0; for (const y of x.a) s += toFloat(y, scope); return s; }
    case 'mul': { let s = 1; for (const y of x.a) s *= toFloat(y, scope); return s; }
    case 'pow': return realPow(toFloat(x.b, scope), toFloat(x.e, scope), x.e.t === 'n' ? x.e.q : null);
    case 'fn': return FN[x.f](toFloat(x.x, scope));
  }
  return NaN;
}
// A fast evaluator for drawing: closures, no eval. Undefined points (outside the conditions, or not finite) are NaN.
export function compileFloat(F, order = F.variables) {
  const idx = Object.fromEntries(order.map((v, i) => [v, i]));
  const build = (x) => {
    switch (x.t) {
      case 'n': { const c = x.q.toNumber(); return () => c; }
      case 'c': { const c = x.name === 'pi' ? Math.PI : Math.E; return () => c; }
      case 'v': { const i = idx[x.name]; if (i === undefined) throw new SymError(`Unknown variable ${x.name}`); return (p) => p[i]; }
      case 'add': { const fs = x.a.map(build); return (p) => { let s = 0; for (const f of fs) s += f(p); return s; }; }
      case 'mul': { const fs = x.a.map(build); return (p) => { let s = 1; for (const f of fs) s *= f(p); return s; }; }
      case 'pow': {
        const b = build(x.b);
        if (x.e.t === 'n') { const e = x.e.q.toNumber(), eq = x.e.q; if (eq.eq(Q.of(2))) return (p) => { const v = b(p); return v * v; }; return (p) => realPow(b(p), e, eq); }
        const e = build(x.e); return (p) => realPow(b(p), e(p), null);
      }
      case 'fn': { const g = FN[x.f], a = build(x.x); return (p) => g(a(p)); }
    }
    throw new SymError('bad node');
  };
  const f = build(F.expr), cs = (F.conditions || []).map((c) => [c.rel, build(c.expr)]);
  return (p) => {
    for (const [rel, g] of cs) if (check(rel, g(p)) !== true) return NaN;
    const v = f(p); return Number.isFinite(v) ? v : NaN;
  };
}
// A condition at a floating-point value: true, false, or null when it is too close to the boundary to decide.
function check(rel, v, tol = 0) {
  if (!Number.isFinite(v)) return false;
  switch (rel) {
    case '>0': return v > tol ? true : v < -tol || v === 0 ? false : null;
    case '>=0': return v >= -tol ? (v < 0 ? null : true) : false;
    case '!=0': return Math.abs(v) > tol ? true : v === 0 ? false : null;
    case '[-1,1]': return Math.abs(v) <= 1 ? (Math.abs(v) > 1 - tol ? null : true) : Math.abs(v) - 1 <= tol ? null : false;
  }
  return false;
}
export { check as checkCondition };

// ---------------------------------------------------------------- printing
const SUP = { 0: '⁰', 1: '¹', 2: '²', 3: '³', 4: '⁴', 5: '⁵', 6: '⁶', 7: '⁷', 8: '⁸', 9: '⁹', '-': '⁻' };
const FNAME = { sin: 'sin', cos: 'cos', tan: 'tan', asin: 'arcsin', acos: 'arccos', atan: 'arctan', exp: 'exp', ln: 'ln', log10: 'log', abs: 'abs' };
const VNAME = { theta: 'θ', phi: 'φ', rho: 'ρ', pi: 'π' };
// Split a product into numerator and denominator factors (negative rational exponents go below the line).
function fraction(x) {
  const [c, rest] = stripCoeff(x), top = [], bottom = [];
  for (const f of rest.t === 'mul' ? rest.a : isOne(rest) ? [] : [rest]) {
    if (f.t === 'pow' && f.e.t === 'n' && f.e.q.sign() < 0) bottom.push(pow(f.b, num(f.e.q.neg()))); else top.push(f);
  }
  return { c, top, bottom };
}
// pretty(x): Unicode for reading (3x²y − sin(x)/2, √(x² + y²)); text(x): an input the reader accepts back.
export function pretty(x) { return pp(x, 0); }
function pp(x, prec) {   // prec: 0 sum, 1 product, 2 power base
  switch (x.t) {
    case 'n': { const s = x.q.toString(); return (prec >= 1 && (x.q.sign() < 0 || !x.q.isInteger())) ? `(${s})` : s; }
    case 'c': return x.name === 'pi' ? 'π' : 'e';
    case 'v': return VNAME[x.name] || x.name;
    case 'add': {
      let s = '';
      const terms = x.a.slice(), firstPos = terms.findIndex((t) => stripCoeff(t)[0].sign() > 0);
      if (firstPos > 0) terms.unshift(...terms.splice(firstPos, 1));
      terms.forEach((t, i) => { const [c] = stripCoeff(t); const negT = c.sign() < 0; const body = pp(negT ? neg(t) : t, 0.5); s += i === 0 ? (negT ? '−' + body : body) : (negT ? ' − ' : ' + ') + body; });
      return prec > 0.5 ? `(${s})` : s;
    }
    case 'mul': {
      const { c, top, bottom } = fraction(x);
      const sign = c.sign() < 0 ? '−' : '', ac = c.abs();
      const cn = new Q(ac.n), cd = new Q(ac.d);
      // juxtaposed factors: "·" before a digit or bracket and after a bare radical (√x·z, never √xz, which reads as √(xz))
      const joinF = (fs, coef) => { const parts = fs.map((f) => pp(f, 1)); let s = coef && !coef.isOne() ? coef.toString() : ''; for (const p of parts) s += s && (/^[\d(]/.test(p) || /\d$/.test(s) && /^\d/.test(p) || /[√∛][a-zA-Zα-ω0-9]+$/.test(s)) ? '·' + p : (s && /^[a-zA-Zα-ω√]/.test(p) && /[a-zA-Zα-ωπ)²³⁴]$/.test(s) && p.length > 1 && !/^[a-zα-ω][²³⁴⁵-⁹]*$/.test(p) ? ' ' + p : p); return s || '1'; };
      let s;
      if (!bottom.length && cd.isOne()) s = sign + joinF(top, ac);
      else {
        const num_ = joinF(top, cn), den = joinF(bottom, cd);
        const single = (fs, c) => fs.length + (c.isOne() ? 0 : 1) <= 1;
        const isSum = (t) => / [+−] /.test(t.replace(/\([^()]*\)/g, ''));
        const wrapTop = (t) => (isSum(t) ? `(${t})` : t);
        const wrapBot = (t) => (single(bottom, cd) && !isSum(t) && !/·/.test(t) ? t : /^\(.*\)$/.test(t) && single(bottom, cd) ? t : `(${t})`);
        s = `${sign}${wrapTop(num_)}/${wrapBot(den)}`;
      }
      return prec > 1 ? `(${s})` : s;
    }
    case 'pow': {
      if (x.e.t === 'n' && x.e.q.eq(HALF)) return `√${x.b.t === 'v' || x.b.t === 'n' && x.b.q.isInteger() && x.b.q.sign() > 0 ? pp(x.b, 2) : `(${pp(x.b, 0)})`}`;
      if (x.e.t === 'n' && x.e.q.eq(Q.of(1, 3))) return `∛${x.b.t === 'v' ? pp(x.b, 2) : `(${pp(x.b, 0)})`}`;
      if (x.e.t === 'n' && x.e.q.sign() < 0) { const d = pow(x.b, num(x.e.q.neg())), ds = pp(d, 1); return prec > 1 ? `(1/${ds})` : `1/${ds}`; }
      const base = x.b.t === 'fn' ? `(${pp(x.b, 0)})` : pp(x.b, 2);
      if (x.e.t === 'n' && x.e.q.isInteger()) return base + String(x.e.q.n).split('').map((d) => SUP[d]).join('');
      return `${base}^${x.e.t === 'n' || x.e.t === 'v' || x.e.t === 'c' ? pp(x.e, 2) : `(${pp(x.e, 0)})`}`;
    }
    case 'fn': {
      if (x.f === 'abs') return `|${pp(x.x, 0)}|`;
      if (x.f === 'exp') return `e^${x.x.t === 'v' || x.x.t === 'n' && x.x.q.isInteger() && x.x.q.sign() >= 0 ? pp(x.x, 2) : `(${pp(x.x, 0)})`}`;
      return `${FNAME[x.f]}(${pp(x.x, 0)})`;
    }
  }
  return '?';
}
export function text(x) {
  switch (x.t) {
    case 'n': return x.q.sign() < 0 || !x.q.isInteger() ? `(${x.q.toInput()})` : x.q.toInput();
    case 'c': return x.name;
    case 'v': return x.name;
    case 'add': return `(${x.a.map(text).join(' + ')})`;
    case 'mul': return `(${x.a.map(text).join('*')})`;
    case 'pow': return `(${text(x.b)})^(${text(x.e)})`;
    case 'fn': return `${{ log10: 'log', exp: 'exp' }[x.f] || x.f}(${text(x.x)})`;
  }
  return '';
}
// Words for screen readers: "3 x squared y minus the sine of x, over 2".
const ORD = { 2: 'squared', 3: 'cubed' };
export function spoken(x) {
  switch (x.t) {
    case 'n': { const q = x.q; return q.isInteger() ? (q.sign() < 0 ? 'minus ' + q.abs().toString() : q.toString()) : `${q.sign() < 0 ? 'minus ' : ''}${q.abs().n} over ${q.d}`; }
    case 'c': return x.name === 'pi' ? 'pi' : 'e';
    case 'v': return { theta: 'theta', phi: 'phi', rho: 'rho' }[x.name] || x.name;
    case 'add': return x.a.map((t, i) => { const [c] = stripCoeff(t); const n = c.sign() < 0; const s = spoken(n ? neg(t) : t); return i === 0 ? (n ? 'minus ' + s : s) : (n ? ' minus ' : ' plus ') + s; }).join('');
    case 'mul': {
      const { c, top, bottom } = fraction(x), ac = c.abs();
      const head = (c.sign() < 0 ? 'minus ' : '') + [new Q(ac.n).isOne() && top.length ? '' : String(ac.n), ...top.map((f) => (f.t === 'add' ? `the quantity ${spoken(f)},` : spoken(f)))].filter(Boolean).join(' ');
      if (!bottom.length && ac.d === 1n) return head;
      const den = [ac.d === 1n ? '' : String(ac.d), ...bottom.map((f) => (f.t === 'add' ? `the quantity ${spoken(f)}` : spoken(f)))].filter(Boolean).join(' ');
      return `${head || '1'}, over ${den}`;
    }
    case 'pow': {
      if (x.e.t === 'n' && x.e.q.eq(HALF)) return `the square root of ${spoken(x.b)}`;
      if (x.e.t === 'n' && x.e.q.eq(Q.of(1, 3))) return `the cube root of ${spoken(x.b)}`;
      if (x.e.t === 'n' && x.e.q.sign() < 0) return `1 over ${spoken(pow(x.b, num(x.e.q.neg())))}`;
      const b = x.b.t === 'add' ? `the quantity ${spoken(x.b)},` : spoken(x.b);
      if (x.e.t === 'n' && ORD[String(x.e.q.n)] && x.e.q.isInteger()) return `${b} ${ORD[String(x.e.q.n)]}`;
      return `${b} to the power ${spoken(x.e)}`;
    }
    case 'fn': return x.f === 'abs' ? `the absolute value of ${spoken(x.x)}` : x.f === 'exp' ? `e to the power ${spoken(x.x)}` : `${{ sin: 'the sine', cos: 'the cosine', tan: 'the tangent', asin: 'the inverse sine', acos: 'the inverse cosine', atan: 'the inverse tangent', ln: 'the natural log', log10: 'the log base 10' }[x.f]} of ${spoken(x.x)}`;
  }
  return '';
}
export function describeCondition(c) {
  const e = pretty(c.expr);
  return { '>0': `${e} > 0`, '>=0': `${e} ≥ 0`, '!=0': `${e} ≠ 0`, '[-1,1]': `−1 ≤ ${e} ≤ 1` }[c.rel] + ` (${c.why})`;
}

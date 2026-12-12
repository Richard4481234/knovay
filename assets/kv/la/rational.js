// Exact rational numbers for the Knovay linear algebra lab.
//
// A Q is an immutable fraction n/d of BigInts with d > 0 and gcd(|n|, d) = 1, so equal numbers have equal parts.
// Everything a learner types that is rational (3, −2/5, 0.125, 1.5e3, (1/3 + 1/6)*2) is read exactly; anything
// else (sqrt(2), cos(30°), pi) is not a Q and is handled by the caller as an approximation.
//
// Limits keep a page responsive with hostile or accidental input: typed numbers may have at most 30 digits in each
// part and exponents up to ±30, and no value inside a computation may grow past 4096 bits in its numerator or
// denominator (a LimitError says so instead of freezing the tab).

export class LimitError extends Error {}
export class ParseError extends Error {}
export const LIMITS = { inputDigits: 30, exponent: 30, bits: 4096, exprLength: 120, exprDepth: 12, power: 12 };

const abs = (x) => (x < 0n ? -x : x);
function gcd(a, b) { a = abs(a); b = abs(b); while (b) [a, b] = [b, a % b]; return a; }
const bits = (x) => (x === 0n ? 0 : abs(x).toString(2).length);
// x · 2^e without overflow or underflow in the intermediate power (2^e alone may not be a double, x · 2^e may be).
function ldexp(x, e) {
  while (e > 1000) { x *= 2 ** 1000; e -= 1000; if (!Number.isFinite(x)) return x; }
  while (e < -1000) { x *= 2 ** -1000; e += 1000; if (x === 0) return x; }
  return x * 2 ** e;
}
// Size check on every result, done by comparison (cheap) rather than by counting bits.
let limitBits = -1, limitValue = 0n;
function tooBig(x) {
  if (limitBits !== LIMITS.bits) { limitBits = LIMITS.bits; limitValue = 1n << BigInt(LIMITS.bits); }
  return abs(x) >= limitValue;
}

export class Q {
  constructor(n, d = 1n) {
    if (typeof n !== 'bigint' || typeof d !== 'bigint') throw new TypeError('Q needs BigInt parts');
    if (d === 0n) throw new RangeError('Division by zero');
    if (d < 0n) { n = -n; d = -d; }
    const g = gcd(n, d);
    if (g > 1n) { n /= g; d /= g; }
    if (tooBig(n) || tooBig(d)) throw new LimitError(`A number grew past ${LIMITS.bits} bits; the exact result is too large to show.`);
    this.n = n; this.d = d;
    Object.freeze(this);
  }
  static of(x, d) {
    if (x instanceof Q) return x;
    if (typeof x === 'bigint') return new Q(x, d === undefined ? 1n : BigInt(d));
    if (typeof x === 'number') {
      if (!Number.isInteger(x)) throw new TypeError('Q.of takes integers; use Q.parse("0.25") for decimals');
      return new Q(BigInt(x), d === undefined ? 1n : BigInt(d));
    }
    if (typeof x === 'string') return Q.parse(x);
    throw new TypeError('Not a rational number');
  }
  static parse(text) { const r = parseRational(text); if (!r.ok) throw new ParseError(r.error); return r.value; }
  add(b) { b = Q.of(b); return new Q(this.n * b.d + b.n * this.d, this.d * b.d); }
  sub(b) { b = Q.of(b); return new Q(this.n * b.d - b.n * this.d, this.d * b.d); }
  mul(b) { b = Q.of(b); return new Q(this.n * b.n, this.d * b.d); }
  div(b) { b = Q.of(b); if (b.n === 0n) throw new RangeError('Division by zero'); return new Q(this.n * b.d, this.d * b.n); }
  neg() { return new Q(-this.n, this.d); }
  inv() { return Q.ONE.div(this); }
  pow(k) {
    if (!Number.isInteger(k) || Math.abs(k) > LIMITS.power) throw new LimitError(`Powers are limited to whole numbers up to ${LIMITS.power}`);
    let r = Q.ONE; for (let i = 0; i < Math.abs(k); i++) r = r.mul(this);
    return k < 0 ? r.inv() : r;
  }
  isZero() { return this.n === 0n; }
  isOne() { return this.n === 1n && this.d === 1n; }
  isInteger() { return this.d === 1n; }
  sign() { return this.n > 0n ? 1 : this.n < 0n ? -1 : 0; }
  cmp(b) { b = Q.of(b); const x = this.n * b.d - b.n * this.d; return x > 0n ? 1 : x < 0n ? -1 : 0; }
  eq(b) { b = Q.of(b); return this.n === b.n && this.d === b.d; }
  abs() { return this.n < 0n ? this.neg() : this; }
  // The double nearest n/d, correctly rounded (round half to even), also in the subnormal range (release review).
  // Numerator and denominator may each be far outside the range of doubles while the ratio is not (no
  // Infinity / Infinity). A ratio too large for a double gives ±Infinity. Below the smallest normal double
  // (2⁻¹⁰²² ≈ 2.2 × 10⁻³⁰⁸) the result is a subnormal, a multiple of 2⁻¹⁰⁷⁴ ≈ 4.9 × 10⁻³²⁴; a positive value rounds to
  // 0 only when it is at most half of 2⁻¹⁰⁷⁴ (exactly half is a tie and goes to the even 0), and anything between half
  // and 2⁻¹⁰⁷⁴ rounds up to 2⁻¹⁰⁷⁴. Callers that draw must check Number.isFinite and say so.
  toNumber() {
    const n = this.n, d = this.d;
    if (n === 0n) return 0;
    const neg = n < 0n, an = neg ? -n : n;
    const bn = bits(an), bd = bits(d);
    if (bn <= 53 && bd <= 53) return Number(n) / Number(d);   // both exact as doubles: one correctly rounded division
    let x;
    if (bn - bd < -1020) {
      // possibly subnormal: count in units of 2⁻¹⁰⁷⁴ exactly, round half to even by hand
      let q = (an << 1074n) / d;
      const r = (an << 1074n) - q * d;
      if (2n * r > d || (2n * r === d && (q & 1n))) q += 1n;
      if (q < (1n << 52n)) { x = Number(q) * 2 ** -1074; return neg ? -x : x; }   // exact: a subnormal (or 2⁻¹⁰²²)
    }
    // normal range: 64 or 65 significant bits of the quotient plus a sticky bit, so Number() rounds once, correctly;
    // scaling by a power of two is then exact (or overflows to ∞)
    const k = 64 - (bn - bd);
    const num = k >= 0 ? an << BigInt(k) : an, den = k >= 0 ? d : d << BigInt(-k);
    let q = num / den;
    if (num - q * den !== 0n) q |= 1n;
    x = ldexp(Number(q), -k);
    return neg ? -x : x;
  }
  // "−3/4", "5", "−12": U+2212 minus sign, as on the rest of Knovay.
  toString() { return (this.n < 0n ? '−' : '') + abs(this.n).toString() + (this.d === 1n ? '' : '/' + this.d.toString()); }
  // Plain ASCII, for inputs and copy-paste: "-3/4".
  toInput() { return (this.n < 0n ? '-' : '') + abs(this.n).toString() + (this.d === 1n ? '' : '/' + this.d.toString()); }
  // A terminating decimal if the denominator is 2^a·5^b (exact), else null.
  toExactDecimal() {
    let d = this.d, k2 = 0, k5 = 0;
    while (d % 2n === 0n) { d /= 2n; k2++; }
    while (d % 5n === 0n) { d /= 5n; k5++; }
    if (d !== 1n) return null;
    const k = Math.max(k2, k5);
    if (k > 12) return null;
    const scaled = abs(this.n) * 10n ** BigInt(k) / this.d;
    let s = scaled.toString().padStart(k + 1, '0');
    if (k) s = s.slice(0, -k) + '.' + s.slice(-k);
    return (this.n < 0n ? '−' : '') + s;
  }
}
Q.ZERO = new Q(0n); Q.ONE = new Q(1n); Q.MINUS_ONE = new Q(-1n);

// ------------------------------------------------------------------ reading what a learner types

const DIGITS = /^\d+$/;
function decimalToQ(sign, intPart, frac, exp) {
  const digits = (intPart + frac).replace(/^0+(?=\d)/, '');
  if ((intPart + frac).length > LIMITS.inputDigits) throw new ParseError(`Use at most ${LIMITS.inputDigits} digits`);
  let e = exp ? parseInt(exp, 10) : 0;
  if (Math.abs(e) > LIMITS.exponent) throw new ParseError(`Exponents are limited to ±${LIMITS.exponent}`);
  e -= frac.length;
  let n = BigInt(digits || '0') * (sign === '-' ? -1n : 1n), d = 1n;
  if (e >= 0) n *= 10n ** BigInt(e); else d = 10n ** BigInt(-e);
  return new Q(n, d);
}
const norm = (text) => String(text).trim().replace(/[−–]/g, '-').replace(/\s+/g, ' ');

// A single rational literal: 7, -7, +7, 3/4, -3/4, 3/-4, 0.125, .5, -2.5e3.
export function parseRational(text) {
  if (typeof text !== 'string' && typeof text !== 'number') return { ok: false, error: 'Type a number' };
  const s = norm(text);
  if (!s) return { ok: false, error: 'Type a number' };
  if (s.length > 80) return { ok: false, error: 'That is too long for one number' };
  try {
    let m = /^([+-]?)(\d+)\s*\/\s*([+-]?)(\d+)$/.exec(s);
    if (m) {
      if (m[2].length > LIMITS.inputDigits || m[4].length > LIMITS.inputDigits) return { ok: false, error: `Use at most ${LIMITS.inputDigits} digits` };
      if (/^0+$/.test(m[4])) return { ok: false, error: 'A fraction cannot have 0 below the line' };
      const sign = (m[1] === '-') !== (m[3] === '-') ? -1n : 1n;
      return { ok: true, value: new Q(sign * BigInt(m[2]), BigInt(m[4])) };
    }
    m = /^([+-]?)(\d*)(?:\.(\d*))?(?:[eE]([+-]?\d+))?$/.exec(s);
    if (m && (m[2] || m[3]) && (m[2] + (m[3] || '')).length && DIGITS.test(m[2] + (m[3] || ''))) return { ok: true, value: decimalToQ(m[1], m[2], m[3] || '', m[4]) };
  } catch (e) {
    if (e instanceof ParseError || e instanceof LimitError) return { ok: false, error: e.message };
    throw e;
  }
  return { ok: false, error: 'Not a number' };
}

// Rational arithmetic expressions, read exactly: numbers, + − × ÷ (or * /), ^ with whole-number exponents, and
// parentheses, as in "(1/3 + 1/6)*2" or "-3/4". Returns { ok, value: Q } when the expression is rational;
// { ok: false, inexact: true } when it uses a function or constant (sqrt, cos, pi…), so the caller may fall back to
// an approximation; { ok: false, error } when it is not an expression at all.
export function parseExact(text) {
  if (typeof text !== 'string') return { ok: false, error: 'Type a number' };
  const s = norm(text).replace(/[×·]/g, '*').replace(/÷/g, '/').replace(/²/g, '^2').replace(/³/g, '^3');
  if (!s) return { ok: false, error: 'Type a number' };
  if (s.length > LIMITS.exprLength) return { ok: false, error: `That is too long (at most ${LIMITS.exprLength} characters)` };
  const single = parseRational(s);
  if (single.ok) return single;
  const toks = [];
  for (let i = 0; i < s.length;) {
    const c = s[i];
    if (c === ' ') { i++; continue; }
    const m = /^(\d+\.?\d*|\.\d+)([eE][+-]?\d+)?/.exec(s.slice(i));
    if (m) { toks.push({ t: 'num', v: m[0] }); i += m[0].length; continue; }
    if (/[A-Za-z_√π°]/.test(c)) return { ok: false, inexact: true };
    if ('+-*/^()'.includes(c)) { toks.push({ t: c }); i++; continue; }
    return { ok: false, error: `Unexpected "${c}"` };
  }
  let i = 0;
  const peek = () => toks[i], next = () => toks[i++];
  const fail = (msg) => { throw new ParseError(msg); };
  function expr(depth) {
    if (depth > LIMITS.exprDepth) fail('Too deeply nested');
    let v = term(depth);
    while (peek() && (peek().t === '+' || peek().t === '-')) { const op = next().t; const w = term(depth); v = op === '+' ? v.add(w) : v.sub(w); }
    return v;
  }
  function term(depth) {
    let v = unary(depth);
    for (;;) {
      const k = peek();
      if (k && (k.t === '*' || k.t === '/')) { next(); const w = unary(depth); if (k.t === '/' && w.isZero()) fail('Division by zero'); v = k.t === '*' ? v.mul(w) : v.div(w); continue; }
      if (k && (k.t === 'num' || k.t === '(')) { v = v.mul(unary(depth)); continue; }   // implicit: 2(3+1)
      return v;
    }
  }
  function unary(depth) {
    const k = peek();
    if (k && k.t === '-') { next(); return unary(depth + 1).neg(); }
    if (k && k.t === '+') { next(); return unary(depth + 1); }
    return power(depth);
  }
  function power(depth) {
    const base = atom(depth);
    if (peek() && peek().t === '^') {
      next();
      const e = unary(depth + 1);
      if (!e.isInteger()) fail('Only whole-number powers are exact');
      if (abs(e.n) > BigInt(LIMITS.power)) fail(`Powers are limited to ${LIMITS.power}`);
      if (base.isZero() && e.n < 0n) fail('Division by zero');
      return base.pow(Number(e.n));
    }
    return base;
  }
  function atom(depth) {
    const k = next();
    if (!k) fail('Unfinished expression');
    if (k.t === 'num') { const r = parseRational(k.v); if (!r.ok) fail(r.error); return r.value; }
    if (k.t === '(') { const v = expr(depth + 1); const c = next(); if (!c || c.t !== ')') fail('Missing ")"'); return v; }
    fail(`Unexpected "${k.t}"`);
  }
  try {
    const v = expr(0);
    if (i !== toks.length) fail('Unexpected symbols at the end');
    return { ok: true, value: v };
  } catch (e) {
    if (e instanceof ParseError || e instanceof LimitError) return { ok: false, error: e.message };
    if (e instanceof RangeError) return { ok: false, error: 'Division by zero' };
    throw e;
  }
}

// Values of expressions at points, as result kinds (result.js), for Calculo 3D (Milestone 3A.0).
//
//   valueAt(F, { x: '1/2', y: 2 })       F from sym.fromText (or a derivative from sym.derivative)
// Coordinates given exactly (whole numbers, Q, or text such as "1/2", "0.3", "pi/4", "sqrt(2)") are evaluated exactly:
// the result is a fraction or an exact expression (√2/2, sin(1), e²), with its decimal approximation alongside for
// drawing. A floating-point coordinate (a dragged point, 0.3000000000000000444) gives an approximation.
//
// Before a value is reported, the point is checked against everything the expression needs to be defined. A failure
// is undefined, or indeterminate when the failing operation has the form 0/0 or 0^0 at the point (the page can then
// say that a limit is a separate question). A sign that floating point cannot decide (a denominator of about 10⁻¹⁷
// that might be exactly zero, such as sin²(1) + cos²(1) − 1) is unresolved: never treated as zero or as non-zero.
import { Q, LimitError } from '../la/rational.js';
import * as S from './sym.js';
import { exact, approx, undef, indeterminate, unresolved } from './result.js';
import { compileEnclosure, domainDecider } from './enclose.js';

class Fail extends Error { constructor(result) { super(result.reason || result.kind); this.result = result; } }
const fail = (r) => { throw new Fail(r); };
const TINY = 1e-9;   // a constant expression whose floating-point value is smaller than this (relative) is not trusted

// The sign of a constant expression: 1, −1, 0 (exactly), or null when floating point cannot be trusted to decide.
// 3B.1: the test |v| > 10⁻⁹·max(1, scale) cannot decide any constant smaller than 10⁻⁹ (10⁻¹⁴·√2, say). When it does
// not decide, an outward-rounded interval enclosure of the constant (enclose.js) decides it if the interval excludes
// 0; sin²(1) + cos²(1) − 1 and sin(π) still give an interval containing 0, so they stay undecided.
export function signOf(x) {
  if (x.t === 'n') return x.q.sign();
  const v = S.toFloat(x, {}), scale = magnitude(x);
  if (!Number.isFinite(v)) return null;
  if (Math.abs(v) > TINY * Math.max(1, scale)) return Math.sign(v);
  return enclosedSign(x);
}
function enclosedSign(x) {
  try { const E = compileEnclosure(x, [])([]); if (E && E[0] > 0) return 1; if (E && E[1] < 0) return -1; } catch (e) { /* not enclosable: undecided */ }
  return null;
}
function magnitude(x) {   // the size of the largest term, to judge cancellation
  if (x.t === 'add') return Math.max(...x.a.map((t) => Math.abs(S.toFloat(t, {}))));
  return Math.abs(S.toFloat(x, {}));
}

// A coordinate as an exact constant expression, or a float.
export function coordinate(c) {
  if (c instanceof Q) return { node: S.num(c) };
  if (typeof c === 'bigint') return { node: S.num(new Q(c)) };
  if (typeof c === 'number') {
    if (!Number.isFinite(c)) return { error: 'not a finite number' };
    return Number.isInteger(c) && Math.abs(c) <= Number.MAX_SAFE_INTEGER ? { node: S.num(Q.of(c)) } : { float: c };
  }
  if (typeof c === 'string') {
    try { const F = S.fromText(c, []); if (F.conditions.length) return { error: `${c} is not a defined number` }; return { node: F.expr }; }
    catch (e) { return { error: e.message }; }
  }
  return { error: 'not a number' };
}

export function valueAt(F, point) {
  const coords = {}, floats = {}; let allExact = true;
  for (const v of F.variables) {
    if (!(v in point)) return undef(`no value was given for ${v}`);
    const c = coordinate(point[v]);
    if (c.error) return undef(`${v}: ${c.error}`);
    if (c.node) { coords[v] = c.node; floats[v] = S.toFloat(c.node, {}); } else { allExact = false; floats[v] = c.float; }
  }
  if (allExact) {
    try { return exactValue(F, coords); }
    catch (e) {
      if (e instanceof Fail) return e.result;
      if (e instanceof LimitError || e instanceof S.SymError) return floatValue(F, floats, 'floating point (the exact value is too large to compute)');
      throw e;
    }
  }
  return floatValue(F, floats, 'floating point');
}

function exactValue(F, coords) {
  // The expression as typed (when there is one) is walked step by step, so the failing operation and its form are
  // known; otherwise (a derivative) the recorded conditions are checked, then the expression is evaluated.
  let R, edge = false;
  if (F.tree) R = walk(F.tree, coords);
  else {
    for (const c of F.conditions) {
      const v = S.subst(c.expr, coords), s = signOf(v);
      if (s === null) fail(unresolved(`the point is too close to where ${S.describeCondition(c)} fails to decide in floating point`));
      if (!holds(c.rel, s, v)) fail(undef(`${S.describeCondition(c)} fails here${F.formulaOnly ? ' (the formula does not apply at this point)' : ''}`));
      if (c.rel === '>=0' && s === 0) edge = true;
      if (c.rel === '[-1,1]' && signOf(S.sub(S.int(1), S.fn('abs', v))) === 0) edge = true;
    }
    R = S.subst(F.expr, coords);
  }
  const value = S.toFloat(R, {});
  if (!Number.isFinite(value)) return unresolved('the value is too large to represent in floating point');
  // On the edge of the domain (√x at 0), a derivative formula's value is a one-sided derivative: said with the value.
  return exact(value, S.pretty(R), { spoken: S.spoken(R), rational: R.t === 'n' ? R.q : null, node: R, ...(edge && F.formulaOnly ? { oneSided: true } : {}) });
}
function holds(rel, s, v) {
  if (rel === '>0') return s > 0;
  if (rel === '>=0') return s >= 0;
  if (rel === '!=0') return s !== 0;
  if (rel === '[-1,1]') { const a = signOf(S.sub(S.int(1), S.fn('abs', v))); if (a === null) fail(unresolved('the point is too close to the edge of the domain of the inverse sine or cosine to decide in floating point')); return a >= 0; }
  return false;
}

function walk(n, coords) {
  switch (n.k) {
    case 'num': return S.num(Q.parse(n.s ?? String(n.v)));
    case 'const': return S.constant(n.name);
    case 'var': return coords[n.name];
    case 'neg': return S.neg(walk(n.a, coords));
    case 'bin': {
      const a = walk(n.a, coords), b = walk(n.b, coords);
      if (n.op === '+') return S.add(a, b);
      if (n.op === '-') return S.sub(a, b);
      if (n.op === '*') return S.mul(a, b);
      if (n.op === '/') { divisible(a, b); return S.div(a, b); }
      return power(a, b);
    }
    case 'call': {
      const args = n.args.map((x) => walk(x, coords)), x = args[0];
      switch (n.f) {
        case 'sqrt': { const s = signOf(x); if (s === null) fail(unresolved('the square root’s argument is too close to 0 to decide its sign in floating point')); if (s < 0) fail(undef('the square root of a negative number is not a real number')); return S.pow(x, S.num(Q.of(1, 2))); }
        case 'cbrt': return S.pow(x, S.num(Q.of(1, 3)));
        case 'ln': case 'log': { const s = signOf(x); if (s === null) fail(unresolved('the logarithm’s argument is too close to 0 to decide in floating point')); if (s === 0) fail(undef('the logarithm of 0 is not defined')); if (s < 0) fail(undef('the logarithm of a negative number is not a real number')); return S.fn(n.f === 'ln' ? 'ln' : 'log10', x); }
        case 'asin': case 'acos': { holds('[-1,1]', 1, x) || fail(undef(`the inverse ${n.f === 'asin' ? 'sine' : 'cosine'} is defined only for values from −1 to 1`)); return S.fn(n.f, x); }
        case 'tan': case 'tand': { const a = n.f === 'tand' ? S.mul(S.div(S.constant('pi'), S.int(180)), x) : x; const s = signOf(S.fn('cos', a)); if (s === null) fail(unresolved('the tangent is too close to an asymptote to decide in floating point')); if (s === 0) fail(undef('the tangent is not defined where the cosine is 0')); return S.fn('tan', a); }
        case 'sin': case 'cos': case 'atan': case 'exp': case 'abs': return S.fn(n.f, x);
        case 'sind': case 'cosd': return S.fn(n.f.slice(0, 3), S.mul(S.div(S.constant('pi'), S.int(180)), x));
        case 'hypot': return S.pow(S.add(S.pow(x, S.int(2)), S.pow(args[1], S.int(2))), S.num(Q.of(1, 2)));
        default: fail(undef(`${n.f} is not available here`));
      }
    }
  }
  fail(undef('this expression could not be evaluated'));
}
function divisible(a, b) {
  const sb = signOf(b);
  if (sb === null) fail(unresolved('the denominator is too close to 0 to decide in floating point whether it is 0'));
  if (sb !== 0) return;
  const sa = signOf(a);
  if (sa === 0) fail(indeterminate('0/0', 'numerator and denominator are both 0 here'));
  if (sa === null) fail(unresolved('the denominator is 0 and the numerator is too close to 0 to decide'));
  fail(undef('division by zero'));
}
function power(a, b) {
  if (b.t === 'n') {
    const sa = signOf(a), e = b.q;
    if (sa === null && (e.sign() <= 0 || e.d % 2n === 0n)) fail(unresolved('the base is too close to 0 to decide in floating point'));
    if (sa === 0 && e.isZero()) fail(indeterminate('0^0', '0 to the power 0'));
    if (sa === 0 && e.sign() < 0) fail(undef('0 to a negative power is division by zero'));
    if (sa < 0 && e.d % 2n === 0n) fail(undef('an even root of a negative number is not a real number'));
    return S.pow(a, b);
  }
  const sa = signOf(a);
  if (sa === null) fail(unresolved('the base is too close to 0 to decide in floating point'));
  if (sa <= 0 && !(a.t === 'c')) fail(undef('a power with a variable exponent is defined here only for a positive base'));
  return S.pow(a, b);
}

function pointInside(c, floats) {
  const vars = Object.keys(floats);
  try { return domainDecider([c], vars, { depth: 0 })(vars.map((k) => [floats[k], floats[k]])) === 'inside'; } catch (e) { return false; }
}
function floatValue(F, floats, method) {
  let enclosed = false;
  for (const c of F.conditions) {
    const v = S.toFloat(c.expr, floats);
    let ok = S.checkCondition(c.rel, v, 1e-12 * Math.max(1, Math.abs(v)));
    // 3B.1: a nonzero value below 10⁻¹² is not decided by that tolerance (a denominator 10⁻¹⁴·x, say); an interval
    // enclosure at the point decides it where rounding cannot change its sign (conditions against 0 only: the
    // [−1, 1] test keeps its own margin at ±1). The value is then reported only if an enclosure of it is narrow
    // (below), because near the edge of the domain floating point can lose digits: 1/(x − 0.1) at x = 0.1000000000001
    // keeps its sign but not its value.
    if (ok === null && c.rel !== '[-1,1]' && v !== 0) { ok = pointInside(c, floats) ? true : null; enclosed = enclosed || ok === true; }
    // A floating-point value exactly on the boundary proves nothing: the point is only approximately known.
    if (ok === null || (ok === false && Number.isFinite(v) && (v === 0 || (c.rel === '[-1,1]' && Math.abs(v) - 1 <= 1e-12)))) return unresolved(`the point is too close to where ${S.describeCondition(c)} fails to decide in floating point`);
    if (ok === false) return undef(`${S.describeCondition(c)} fails here`);
  }
  const value = S.toFloat(F.expr, floats);
  if (!Number.isFinite(value)) return unresolved('the value overflowed or could not be computed in floating point');
  if (enclosed && !narrow(F, floats)) return unresolved('the point is too close to where the expression is undefined to compute its value accurately in floating point');
  return approx(value, method);
}
function narrow(F, floats) {
  const vars = Object.keys(floats);
  try { const E = compileEnclosure(F.expr, vars)(vars.map((k) => [floats[k], floats[k]])); return !!E && E[1] - E[0] <= 1e-9 * Math.max(Math.abs(E[0]), Math.abs(E[1])); } catch (e) { return false; }
}

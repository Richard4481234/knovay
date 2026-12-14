// Cartesian, cylindrical and spherical coordinates, exactly where possible (Milestone 3A, explorer A8).
//
// Conventions (docs/m3/05-vector-calculus-principles.md §5.1), stated on the page in words:
//   cylindrical (r, θ, z):  x = r cos θ, y = r sin θ, r ≥ 0, θ in [0, 2π)
//   spherical (ρ, θ, φ):    x = ρ sin φ cos θ, y = ρ sin φ sin θ, z = ρ cos φ, ρ ≥ 0, φ in [0, π] measured down
//                           from the positive z-axis (many physics books call this angle θ and swap the letters)
// Every value is an exact expression (sym.js nodes): √2, 2π/3, arctan(2), arccos(1/3). Angles that are multiples of
// π/6 or π/4 are recognised and written that way, but only after the identity is checked exactly (x − r cos θ and
// y − r sin θ simplify to 0); otherwise the angle is the exact inverse-trigonometric expression. θ is undefined on the
// z-axis (r = 0) and φ as well at the origin (ρ = 0): those are reported as undefined, never printed as 0.
import { Q } from '../la/rational.js';
import * as S from './sym.js';
import { coordinate, signOf } from './evaluate.js';

const pi = () => coordinate('pi').node;
const half = S.num(Q.of(1, 2));
const sq = (a) => S.mul(a, a);
const sqrt = (a) => S.pow(a, half);
const isZero = (a) => a.t === 'n' && a.q.isZero();
const f = (a) => S.toFloat(a, {});
// exactly equal: the difference simplifies to 0 (a difference that only looks like 0 numerically does not count)
export const same = (a, b) => isZero(S.sub(a, b));
const sign = (a) => (a.t === 'n' ? a.q.sign() : signOf(a));

// An exact angle k·π/12 (only multiples of π/6 or π/4, the table the page promises) whose cosine and sine times the
// radius give back (x, y) exactly; null if there is none.
function specialAngle(cosTimesR, sinTimesR, R, lo = 0, hi = 24) {
  const a = Math.atan2(f(sinTimesR), f(cosTimesR)), k0 = Math.round(((a + 2 * Math.PI) % (2 * Math.PI)) / (Math.PI / 12));
  for (const k of [k0, k0 - 1, k0 + 1].map((k) => ((k % 24) + 24) % 24)) {
    if (k < lo || k > hi || (k % 2 && k % 3)) continue;
    const t = S.mul(S.num(Q.of(k, 12)), pi());
    if (same(S.mul(R, S.fn('cos', t)), cosTimesR) && same(S.mul(R, S.fn('sin', t)), sinTimesR)) return t;
  }
  return null;
}
// θ from (x, y) with r = √(x² + y²) > 0, in [0, 2π): a special angle, or arctan(y/x) shifted into the right quadrant.
function thetaOf(x, y, r) {
  const sp = specialAngle(x, y, r);
  if (sp) return { node: sp, special: true };
  const sx = sign(x), sy = sign(y);
  if (sx == null || sy == null) return { float: (Math.atan2(f(y), f(x)) + 2 * Math.PI) % (2 * Math.PI), note: 'the quadrant could not be decided exactly' };
  const at = S.fn('atan', S.div(y, x));
  if (sx > 0) return { node: sy >= 0 ? at : S.add(at, S.mul(S.num(Q.of(2)), pi())) };
  return { node: S.add(at, pi()) };   // x < 0 (x = 0 is a special angle, π/2 or 3π/2)
}
// φ from z and ρ > 0, in [0, π]: a special angle, or arccos(z/ρ).
function phiOf(z, rho, r) {
  const sp = specialAngle(z, r, rho, 0, 12);   // ρ cos φ = z, ρ sin φ = r with φ in [0, π]
  if (sp) return { node: sp, special: true };
  return { node: S.fn('acos', S.div(z, rho)) };
}

// π between two rationals 1/10⁶⁰ apart, to decide on which side of a multiple of 2π an angle a + bπ lies.
const PI_LO = new Q(3141592653589793238462643383279502884197169399375105820974944n, 10n ** 60n), PI_HI = PI_LO.add(new Q(1n, 10n ** 60n));
const floorQ = (q) => { const n = q.n / q.d; return q.n < 0n && n * q.d !== q.n ? n - 1n : n; };   // ⌊q⌋ as a BigInt
// t = a + bπ with rational a and b, or null (rational numbers, multiples of π, and sums of them).
function linearInPi(t) {
  let a = Q.ZERO, b = Q.ZERO;
  for (const term of t.t === 'add' ? t.a : [t]) {
    if (term.t === 'n') a = a.add(term.q);
    else if (term.t === 'c' && term.name === 'pi') b = b.add(Q.ONE);
    else if (term.t === 'mul' && term.a.length === 2 && term.a[0].t === 'n' && term.a[1].t === 'c' && term.a[1].name === 'pi') b = b.add(term.a[0].q);
    else return null;
  }
  return { a, b };
}

// Normalise θ to [0, 2π) by subtracting a whole number of turns k = ⌊θ/(2π)⌋. Correction (3B review, issue B): the
// earlier version added a fixed 10⁻¹² before the floor, which sent −10⁻¹² and 2π − 10⁻¹² to negative angles. Now:
//   • θ = a + bπ with rational a and b (every angle typed as numbers, π and fractions): k is decided exactly, with π
//     bounded between two rationals 10⁻⁶⁰ apart; the reduced value is computed from those bounds, so it is accurate
//     even for very large θ, where subtracting in floating point would lose every digit;
//   • any other expression: k from floating point, then checked by the exact sign test (signOf) on both ends and
//     corrected by a turn if needed; if the sign cannot be decided (θ within about 10⁻⁹ of a multiple of 2π), the
//     result says so (uncertain: true) rather than guessing silently.
// Returns { node, turns, value, exact, uncertain? }: node is the reduced angle as an exact expression, turns the k
// subtracted (a Number, or a BigInt when beyond 2⁵³), value its floating-point value.
export function normaliseTheta(t) {
  const L = linearInPi(t);
  if (L) {
    let k;
    if (L.a.isZero()) k = floorQ(L.b.div(2));
    else {
      // a/(2π) lies between a/(2·PI_HI) and a/(2·PI_LO) (in that order for a > 0)
      const u = L.a.div(PI_HI.mul(2)), v = L.a.div(PI_LO.mul(2)), half = L.b.div(2);
      const k1 = floorQ(u.add(half)), k2 = floorQ(v.add(half));
      if (k1 === k2) k = k1;
    }
    if (k !== undefined) {
      const b2 = L.b.sub(new Q(2n * k)), node = k === 0n ? t : S.add(S.num(L.a), S.mul(S.num(b2), pi()));
      const value = L.a.add(b2.mul(PI_LO.add(PI_HI).div(2))).toNumber();
      const turns = k >= BigInt(Number.MIN_SAFE_INTEGER) && k <= BigInt(Number.MAX_SAFE_INTEGER) ? Number(k) : k;
      return { node, turns, value, exact: true };
    }
  }
  const v = f(t);
  if (!Number.isFinite(v)) return { node: t, turns: 0, value: v, exact: false, uncertain: true };
  let k = Math.floor(v / (2 * Math.PI)), uncertain = false;
  const shifted = (j) => (j ? S.sub(t, S.mul(S.num(Q.of(2 * j)), pi())) : t);
  for (let tries = 0; tries < 2; tries++) {
    const lo = signOf(shifted(k)), hi = signOf(S.sub(S.mul(S.num(Q.of(2)), pi()), shifted(k)));
    if (lo === -1) { k -= 1; continue; }
    if (hi === -1 || hi === 0) { k += 1; continue; }
    if (lo === null || hi === null) uncertain = true;
    break;
  }
  const node = shifted(k);
  return { node, turns: k, value: f(node), exact: false, ...(uncertain ? { uncertain } : {}) };
}

const val = (node) => ({ node, value: f(node) });
// The notes about θ's reduction; θ's value from normaliseTheta (accurate for large θ, where f(node) is not).
function turnNotes(out, nt) {
  if (nt.turns) {
    const n = typeof nt.turns === 'bigint' ? (nt.turns < 0n ? -nt.turns : nt.turns) : Math.abs(nt.turns);
    out.notes.push(`θ was reduced by ${n} full turn${n == 1 ? '' : 's'} to lie in [0, 2π); the point is the same.`);
  }
  if (nt.uncertain) out.notes.push('θ is so close to a whole number of turns that which side of it the angle lies on could not be decided exactly; the reduced angle is a floating-point decision.');
  if (out.theta && out.theta.node === nt.node) out.theta.value = nt.value;
}
const undefinedAngle = (why) => ({ undefined: true, why });

export function fromCartesian([x, y, z]) {
  const r = sqrt(S.add(sq(x), sq(y))), rho = sqrt(S.add(sq(x), sq(y), sq(z)));
  const out = { cartesian: [x, y, z].map(val), r: val(r), z: val(z), rho: val(rho), notes: [] };
  if (isZero(r)) {
    out.theta = undefinedAngle(isZero(rho) ? 'at the origin every θ gives the same point' : 'on the z-axis every θ gives the same point');
    if (isZero(rho)) { out.phi = undefinedAngle('at the origin every φ gives the same point'); out.notes.push('At the origin ρ = 0, and θ and φ can be anything.'); }
    else { const up = sign(z) > 0; out.phi = { ...val(up ? S.num(Q.ZERO) : pi()), special: true }; out.notes.push(`On the z-axis r = 0 and θ can be anything; φ = ${up ? '0 (straight up)' : 'π (straight down)'}.`); }
    return out;
  }
  const th = thetaOf(x, y, r);
  out.theta = th.node ? { ...val(th.node), special: !!th.special } : { value: th.float, approx: true, why: th.note };
  const ph = phiOf(z, rho, r);
  out.phi = { ...val(ph.node), special: !!ph.special };
  return out;
}

export function checkCylindrical([r, t, z]) {
  const s = sign(r);
  if (s == null) return { error: 'the sign of r could not be decided exactly' };
  if (s < 0) return { error: 'r is a distance from the z-axis, so it cannot be negative. (−r, θ, z) is the point (r, θ + π, z).' };
  return null;
}
export function checkSpherical([rho, t, p]) {
  const s = sign(rho);
  if (s == null) return { error: 'the sign of ρ could not be decided exactly' };
  if (s < 0) return { error: 'ρ is a distance from the origin, so it cannot be negative.' };
  const lo = sign(p), hi = sign(S.sub(pi(), p));
  if (lo == null || hi == null) return { error: 'whether φ lies between 0 and π could not be decided exactly' };
  if (lo < 0 || hi < 0) return { error: 'φ is measured down from the positive z-axis, so it lies between 0 and π.' };
  return null;
}
export function fromCylindrical([r, t, z]) {
  const bad = checkCylindrical([r, t, z]); if (bad) return bad;
  const nt = normaliseTheta(t), x = S.mul(r, S.fn('cos', nt.node)), y = S.mul(r, S.fn('sin', nt.node)), fx = f(r) * Math.cos(nt.value), fy = f(r) * Math.sin(nt.value);
  const rho = sqrt(S.add(sq(r), sq(z)));
  const out = { cartesian: [{ node: x, value: fx }, { node: y, value: fy }, val(z)], r: val(r), z: val(z), rho: val(rho), notes: [], given: { system: 'cylindrical', turns: nt.turns } };
  if (isZero(r)) {
    out.theta = undefinedAngle(isZero(rho) ? 'at the origin every θ gives the same point' : 'on the z-axis every θ gives the same point');
    out.notes.push(`With r = 0 the point is on the z-axis, so the θ you gave does not matter: every θ names this point.`);
    out.phi = isZero(rho) ? undefinedAngle('at the origin every φ gives the same point') : { ...val(sign(z) > 0 ? S.num(Q.ZERO) : pi()), special: true };
  } else {
    out.theta = { ...val(nt.node), special: false, given: true };
    const ph = phiOf(z, rho, r); out.phi = { ...val(ph.node), special: !!ph.special };
  }
  turnNotes(out, nt);
  return out;
}
export function fromSpherical([rho, t, p]) {
  const bad = checkSpherical([rho, t, p]); if (bad) return bad;
  const nt = normaliseTheta(t), s = S.fn('sin', p), c = S.fn('cos', p);
  const x = S.mul(rho, s, S.fn('cos', nt.node)), y = S.mul(rho, s, S.fn('sin', nt.node)), z = S.mul(rho, c), r = S.mul(rho, s);
  const rs = f(r), out = { cartesian: [{ node: x, value: rs * Math.cos(nt.value) }, { node: y, value: rs * Math.sin(nt.value) }, val(z)], r: val(r), z: val(z), rho: val(rho), notes: [], given: { system: 'spherical', turns: nt.turns } };
  if (isZero(rho)) {
    out.theta = undefinedAngle('at the origin every θ gives the same point'); out.phi = undefinedAngle('at the origin every φ gives the same point');
    out.notes.push('With ρ = 0 the point is the origin, so the θ and φ you gave do not matter.');
  } else if (isZero(r)) {
    out.theta = undefinedAngle('on the z-axis every θ gives the same point'); out.phi = { ...val(p), special: false, given: true };
    out.notes.push(`With φ = ${sign(c) > 0 ? '0' : 'π'} the point is on the z-axis, so the θ you gave does not matter.`);
  } else { out.theta = { ...val(nt.node), special: false, given: true }; out.phi = { ...val(p), special: false, given: true }; }
  turnNotes(out, nt);
  return out;
}

// Converting back: the Cartesian point rebuilt from the cylindrical and from the spherical coordinates (exactly where
// the angles are exact), and whether each equals the original exactly, or only to floating-point accuracy.
export function reconstruct(out) {
  const [x, y, z] = out.cartesian.map((c) => c.node), res = {};
  const check = (P) => P.every((c, i) => same(c, [x, y, z][i])) ? 'exact' : P.every((c, i) => Math.abs(f(c) - f([x, y, z][i])) <= 1e-12 * Math.max(1, Math.abs(f([x, y, z][i])))) ? 'float' : 'mismatch';
  const X = [x, y, z].map(f), near = (P) => P.every((c, i) => Math.abs(c - X[i]) <= 1e-12 * Math.max(1, Math.abs(X[i]))) ? 'float' : 'mismatch';
  if (out.theta.undefined) res.cylindrical = 'exact';
  else if (!out.theta.node) res.cylindrical = near([out.r.value * Math.cos(out.theta.value), out.r.value * Math.sin(out.theta.value), out.z.value]);
  else res.cylindrical = check([S.mul(out.r.node, S.fn('cos', out.theta.node)), S.mul(out.r.node, S.fn('sin', out.theta.node)), out.z.node]);
  if (out.phi.undefined) res.spherical = 'exact';
  else if (out.theta.undefined) res.spherical = check([S.num(Q.ZERO), S.num(Q.ZERO), S.mul(out.rho.node, S.fn('cos', out.phi.node))]);
  else if (!out.theta.node) res.spherical = near([out.rho.value * Math.sin(out.phi.value) * Math.cos(out.theta.value), out.rho.value * Math.sin(out.phi.value) * Math.sin(out.theta.value), out.rho.value * Math.cos(out.phi.value)]);
  else res.spherical = check([S.mul(out.rho.node, S.fn('sin', out.phi.node), S.fn('cos', out.theta.node)), S.mul(out.rho.node, S.fn('sin', out.phi.node), S.fn('sin', out.theta.node)), S.mul(out.rho.node, S.fn('cos', out.phi.node))]);
  return res;
}

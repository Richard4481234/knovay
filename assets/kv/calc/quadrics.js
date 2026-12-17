// Quadric surfaces and their traces, exactly (Milestone 3A, explorer A3).
//
// Two families, both axis-aligned (rotated quadrics are out of scope):
//   centred:     s₁x²/a² + s₂y²/b² + s₃z²/c² = d,  signs sᵢ = ±1, d = 1 or 0, a, b, c > 0 rational
//   paraboloids: z/c = s₁x²/a² + s₂y²/b²
// Every one is written as αx² + βy² + γz² + δz = ε with rational coefficients. A trace is the intersection with a
// plane x = k, y = k or z = k; substituting the plane leaves a conic in the other two variables, whose type
// (ellipse, circle, hyperbola, parabola, two crossing lines, two parallel lines, one line, a point, or nothing) is
// decided exactly from the signs of rational numbers. Square roots in its standard form are simplified exactly
// (space.root). The drawing uses parametrizations of the surfaces (floating point), never implicit meshing.
import { Q } from '../la/rational.js';
import { root, rootText, rootValue } from './space.js';

const V = ['x', 'y', 'z'];
const q = (x) => Q.of(x);
export const SQUARE = { x: 'x²', y: 'y²', z: 'z²' };

export function quadric({ family = 'centred', signs = [1, 1, 1], d = 1, a = 1, b = 1, c = 1 }) {
  [a, b, c] = [a, b, c].map(q);
  if ([a, b, c].some((s) => s.sign() <= 0)) throw new RangeError('a, b and c must be positive');
  const inv2 = [a, b, c].map((s) => Q.ONE.div(s.mul(s)));
  let coef;
  if (family === 'paraboloid') coef = { quad: [inv2[0].mul(signs[0]), inv2[1].mul(signs[1]), Q.ZERO], lin: [Q.ZERO, Q.ZERO, Q.ONE.div(c).neg()], rhs: Q.ZERO };
  else coef = { quad: inv2.map((v, i) => v.mul(signs[i])), lin: [Q.ZERO, Q.ZERO, Q.ZERO], rhs: q(d) };
  return { family, signs: signs.slice(), d: family === 'paraboloid' ? 0 : d, scales: [a, b, c], coef, ...classify(family, signs, d, [a, b, c]) };
}

// The surface's type from the signs (and, for a sphere or circular forms, equal scales).
function classify(family, signs, d, scales) {
  const pos = signs.filter((s) => s > 0).length, odd = (want) => V[signs.findIndex((s) => s === want)];
  if (family === 'paraboloid') {
    if (signs[0] === signs[1]) return { type: 'elliptic-paraboloid', name: `elliptic paraboloid, opening ${signs[0] > 0 ? 'upward' : 'downward'} along the z-axis`, axis: 'z', opens: signs[0] };
    return { type: 'hyperbolic-paraboloid', name: 'hyperbolic paraboloid (a saddle)', axis: 'z' };
  }
  if (d === 0) {
    if (pos === 3 || pos === 0) return { type: 'point', name: 'a single point, the origin (every term has the same sign, so only 0 = 0 works)', axis: null };
    const axis = pos === 2 ? odd(-1) : odd(1);
    return { type: 'cone', name: `elliptic cone with its axis along the ${axis}-axis`, axis };
  }
  if (pos === 3) return { type: 'ellipsoid', name: scales[0].eq(scales[1]) && scales[1].eq(scales[2]) ? 'sphere' : 'ellipsoid', axis: null };
  if (pos === 2) { const axis = odd(-1); return { type: 'hyperboloid-1', name: `hyperboloid of one sheet with its axis along the ${axis}-axis`, axis }; }
  if (pos === 1) { const axis = odd(1); return { type: 'hyperboloid-2', name: `hyperboloid of two sheets with its axis along the ${axis}-axis`, axis }; }
  return { type: 'empty', name: 'no surface at all: the left side is never positive, so it never equals 1', axis: null };
}

// ---------------------------------------------------------------- equations as text
// a rational coefficient in front of a term: "x²", "−x²", "x²/4", "3x²/4", "−3z/2"
export function termText(cq, v, first) {
  const s = cq.sign(); if (s === 0) return '';
  const n = cq.abs().n, d = cq.abs().d, body = `${n === 1n ? '' : n}${v}${d === 1n ? '' : `/${d}`}`;
  return first ? (s < 0 ? `−${body}` : body) : (s < 0 ? ` − ${body}` : ` + ${body}`);
}
function lhsText(quad, lin, vars) {
  let out = '';
  vars.forEach((v) => { const i = V.indexOf(v); out += termText(quad[i], SQUARE[v], !out); out += termText(lin[i], v, !out); });
  return out || '0';
}
export function equationText(Qd) {
  const { coef, family } = Qd;
  if (family === 'paraboloid') return `${Qd.scales[2].isOne() ? 'z' : `z/${paren(Qd.scales[2])}`} = ${lhsText(coef.quad, [Q.ZERO, Q.ZERO, Q.ZERO], ['x', 'y'])}`;
  return `${lhsText(coef.quad, coef.lin, V)} = ${coef.rhs}`;
}

// ---------------------------------------------------------------- traces
// The trace in the plane `plane` = k: a conic in the two other variables (u, v), classified exactly.
export function trace(Qd, plane, k) {
  k = q(k);
  const i = V.indexOf(plane), [u, v] = V.filter((w) => w !== plane), iu = V.indexOf(u), iv = V.indexOf(v);
  const { quad, lin, rhs } = Qd.coef;
  // α_u u² + L_u u + α_v v² + L_v v = E,  E = ε − α_k k² − L_k k
  let E = rhs.sub(quad[i].mul(k).mul(k)).sub(lin[i].mul(k));
  const A = quad[iu], B = quad[iv], Lu = lin[iu], Lv = lin[iv];
  const eq = `${lhsText(quad, lin, [u, v]).replace(/^0$/, '0')} = ${E}`;
  const base = { plane, k, u, v, A, B, Lu, Lv, E, equation: eq };
  // (no quadric here has a variable with both a square and a linear term, so no square needs completing)
  const sA = A.sign(), sB = B.sign(), sE = E.sign();
  if (sA && sB) {
    if (sA === sB) {
      if (sE === 0) return { ...base, type: 'point', name: `a single point, (${u}, ${v}) = (0, 0)` };
      if (sE !== sA) return { ...base, type: 'empty', name: 'empty: the plane misses the surface' };
      const p = E.div(A), r = E.div(B), ru = root(p), rv = root(r);
      if (p.eq(r)) return { ...base, type: 'circle', name: `a circle of radius ${rootText(ru)}`, standard: `${SQUARE[u]} + ${SQUARE[v]} = ${p}`, semi: [ru, rv] };
      return { ...base, type: 'ellipse', name: `an ellipse with semi-axes ${rootText(ru)} along ${u} and ${rootText(rv)} along ${v}`, standard: `${over(SQUARE[u], p)} + ${over(SQUARE[v], r)} = 1`, semi: [ru, rv] };
    }
    if (sE === 0) {
      const m = root(A.div(B).neg());   // v = ±√(−A/B)·u
      return { ...base, type: 'two-lines', name: `two lines crossing at (0, 0): ${v} = ±${slopeText(m)}${u}`, slope: m };
    }
    // hyperbola: opens along the variable whose term has the sign of E
    const along = sA === sE ? u : v, other = along === u ? v : u, P = E.div(along === u ? A : B), R = E.div(along === u ? B : A).neg();
    const ra = root(P), rb = root(R);
    return { ...base, type: 'hyperbola', name: `a hyperbola opening along ${along} (vertices at ${along} = ±${rootText(ra)})`, standard: `${over(SQUARE[along], P)} − ${over(SQUARE[other], R)} = 1`, along, semi: along === u ? [ra, rb] : [rb, ra] };
  }
  if (sA || sB) {
    const sq = sA ? u : v, other = sq === u ? v : u, C = sA ? A : B, L = sq === u ? Lv : Lu;
    if (L.sign()) {   // C·sq² + L·other = E: a parabola, other = (E − C·sq²)/L
      const c0 = E.div(L), c2 = C.div(L).neg();
      return { ...base, type: 'parabola', name: `a parabola opening ${c2.sign() > 0 ? 'toward +' : 'toward −'}${other}`, standard: `${other} = ${termText(c2, SQUARE[sq], true)}${c0.isZero() ? '' : ` ${c0.sign() < 0 ? '−' : '+'} ${c0.abs()}`}`, vertex: c0, c2, sq, other };
    }
    const t = E.div(C);
    if (t.sign() < 0) return { ...base, type: 'empty', name: 'empty: the plane misses the surface' };
    if (t.isZero()) return { ...base, type: 'line', name: `one line, ${sq} = 0` };
    return { ...base, type: 'parallel-lines', name: `two parallel lines, ${sq} = ±${rootText(root(t))}`, offset: root(t), sq };
  }
  if (Lu.sign() || Lv.sign()) return { ...base, type: 'line', name: 'a line' };
  return sE === 0 ? { ...base, type: 'plane', name: 'the whole plane' } : { ...base, type: 'empty', name: 'empty: the plane misses the surface' };
}
const paren = (x) => (x.isInteger() ? x.toString() : `(${x})`);
const over = (t, x) => (x.isOne() ? t : `${t}/${paren(x)}`);
const slopeText = (m) => { const t = rootText(m); return t === '1' ? '' : /[/]/.test(t) ? `(${t})` : t; };

// Points of a trace's conic in its plane, (u, v) pairs, as polylines clipped to the window [−W, W]² (floats, for
// drawing on the surface and in the flat view).
export function tracePolylines(T, W, n = 160) {
  const out = [], inW = (p) => Math.abs(p[0]) <= W + 1e-9 && Math.abs(p[1]) <= W + 1e-9;
  const push = (f, t0, t1) => {
    let cur = [];
    for (let i = 0; i <= n; i++) {
      const p = f(t0 + (t1 - t0) * i / n);
      if (p.every(Number.isFinite) && inW(p)) cur.push(p); else { if (cur.length > 1) out.push(cur); cur = []; }
    }
    if (cur.length > 1) out.push(cur);
  };
  const L = W * 1.5;
  switch (T.type) {
    case 'circle': case 'ellipse': { const [p, r] = T.semi.map(rootValue); push((t) => [p * Math.cos(t), r * Math.sin(t)], 0, 2 * Math.PI); break; }
    case 'hyperbola': {
      const [p, r] = T.semi.map(rootValue), s = Math.asinh(L / Math.min(p, r)) + 0.1;
      for (const sg of [1, -1]) push((t) => (T.along === T.u ? [sg * p * Math.cosh(t), r * Math.sinh(t)] : [p * Math.sinh(t), sg * r * Math.cosh(t)]), -s, s);
      break;
    }
    case 'parabola': {
      const c0 = T.vertex.toNumber(), c2 = T.c2.toNumber(), f = (s) => [s, c0 + c2 * s * s];
      push((s) => (T.sq === T.u ? f(s) : f(s).reverse()), -L, L); break;
    }
    case 'two-lines': { const m = rootValue(T.slope); for (const sg of [1, -1]) push((s) => [s, sg * m * s], -L, L); break; }
    case 'parallel-lines': { const o = rootValue(T.offset); for (const sg of [1, -1]) push((s) => (T.sq === T.u ? [sg * o, s] : [s, sg * o]), -L, L); break; }
    case 'line': { if (T.Lu.sign() || T.Lv.sign()) { const Lu = T.Lu.toNumber(), Lv = T.Lv.toNumber(), E = T.E.toNumber(); push((s) => (Lv ? [s, (E - Lu * s) / Lv] : [E / Lu, s]), -L, L); } else push((s) => (T.sq === T.u ? [0, s] : [s, 0]), -L, L); break; }
    case 'point': out.push([[0, 0]]); break;
    default: break;
  }
  return out;
}
// Lift (u, v) points into space on the plane = k.
export function lift(T, pts) {
  const i = V.indexOf(T.plane), iu = V.indexOf(T.u), iv = V.indexOf(T.v), k = T.k.toNumber();
  return pts.map(([a, b]) => { const p = [0, 0, 0]; p[i] = k; p[iu] = a; p[iv] = b; return p; });
}

// ---------------------------------------------------------------- the surface, for drawing
// Parametrizations (floats) that satisfy the equation exactly in real arithmetic (tests check them symbolically):
// each returns { pieces: [{ f(u, v) → [x, y, z], u: [u0, u1], v: [v0, v1] }] } covering the window of half-size W.
export function parametrization(Qd, W) {
  const [a, b, c] = Qd.scales.map((s) => s.toNumber()), sc = [a, b, c], R = W * Math.sqrt(3) * 1.05;
  const frame = (axis) => { const k = V.indexOf(axis), [i, j] = [0, 1, 2].filter((x) => x !== k); return { i, j, k }; };
  const put = (F, pi, pj, pk) => { const p = [0, 0, 0]; p[F.i] = pi; p[F.j] = pj; p[F.k] = pk; return p; };
  switch (Qd.type) {
    case 'ellipsoid': return [{ f: (t, p) => [a * Math.sin(p) * Math.cos(t), b * Math.sin(p) * Math.sin(t), c * Math.cos(p)], u: [0, 2 * Math.PI], v: [0, Math.PI] }];
    case 'hyperboloid-1': { const F = frame(Qd.axis), smax = Math.asinh(R / sc[F.k]); return [{ f: (t, s) => put(F, sc[F.i] * Math.cosh(s) * Math.cos(t), sc[F.j] * Math.cosh(s) * Math.sin(t), sc[F.k] * Math.sinh(s)), u: [0, 2 * Math.PI], v: [-smax, smax] }]; }
    case 'hyperboloid-2': { const F = frame(Qd.axis), smax = Math.acosh(Math.max(1, R / sc[F.k])) + 0.01; return [1, -1].map((sg) => ({ f: (t, s) => put(F, sc[F.i] * Math.sinh(s) * Math.cos(t), sc[F.j] * Math.sinh(s) * Math.sin(t), sg * sc[F.k] * Math.cosh(s)), u: [0, 2 * Math.PI], v: [0, smax] })); }
    case 'cone': { const F = frame(Qd.axis), smax = R / Math.min(...sc); return [{ f: (t, s) => put(F, sc[F.i] * s * Math.cos(t), sc[F.j] * s * Math.sin(t), sc[F.k] * s), u: [0, 2 * Math.PI], v: [-smax, smax] }]; }
    case 'elliptic-paraboloid': { const s0 = Qd.signs[0], smax = Math.sqrt(R / c) * 1.02 + 0.01; return [{ f: (t, s) => [a * s * Math.cos(t), b * s * Math.sin(t), s0 * c * s * s], u: [0, 2 * Math.PI], v: [0, smax] }]; }
    case 'hyperbolic-paraboloid': { const [s1, s2] = Qd.signs; return [{ f: (x, y) => [x, y, c * (s1 * x * x / (a * a) + s2 * y * y / (b * b))], u: [-W, W], v: [-W, W] }]; }
    case 'point': return [];
    default: return [];
  }
}
// The left side minus the right side at a point (floats), for checking points and drawn vertices.
export function residual(Qd, p) {
  const { quad, lin, rhs } = Qd.coef;
  return quad.reduce((s, cq, i) => s + cq.toNumber() * p[i] * p[i] + lin[i].toNumber() * p[i], 0) - rhs.toNumber();
}

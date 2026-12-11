// The mathematics behind the three pilot lessons, as pure functions with no drawing and no page access.
// Each model states its assumptions; tests/unit/learn-models.test.mjs checks them against independent methods
// (coordinates, numerical integration of the equations of motion, exact antiderivatives).

import { Q } from '../la/rational.js';
import { EXACT, describe2x2 } from '../la/linalg.js';

const DEG = Math.PI / 180;

/* ---------------------------------------------------------------- triangle: sides a, b and the angle C between them */
// Law of cosines: c² = a² + b² − 2ab·cos C. When C = 90° the last term is 0: that is the Pythagorean theorem.
export function triangle({ a, b, C }) {
  const c = Math.sqrt(Math.max(0, a * a + b * b - 2 * a * b * Math.cos(C * DEG)));
  const A = Math.acos(clamp((b * b + c * c - a * a) / (2 * b * c), -1, 1)) / DEG;
  const B = 180 - A - C;
  return { a, b, C, c, A, B, a2: a * a, b2: b * b, c2: c * c, sum: a * a + b * b, gap: c * c - (a * a + b * b), area: 0.5 * a * b * Math.sin(C * DEG), right: Math.abs(C - 90) < 1e-9 };
}
// Vertex positions for drawing: C at the origin, side a along the x-axis, side b at angle C.
export function triangleVertices({ a, b, C }) {
  return { C: [0, 0], B: [a, 0], A: [b * Math.cos(C * DEG), b * Math.sin(C * DEG)] };
}

/* ---------------------------------------------------------------- projectile: ideal model */
// Assumptions: uniform gravity g, no air resistance, flat ground at height 0, launch from height h ≥ 0.
// x(t) = v cosθ t,  y(t) = h + v sinθ t − ½ g t²
export function projectile({ v, theta, g, h = 0 }) {
  const s = Math.sin(theta * DEG), c = Math.cos(theta * DEG);
  const vy = v * s, vx = v * c;
  const T = (vy + Math.sqrt(vy * vy + 2 * g * h)) / g;          // positive root of y(T) = 0
  const H = h + (vy * vy) / (2 * g);                            // highest point (reached at t = vy/g)
  const tTop = vy / g;
  const R = vx * T;
  return { v, theta, g, h, T, H, R, tTop, vx, vy };
}
export function projectilePoint({ v, theta, g, h = 0 }, t) {
  return [v * Math.cos(theta * DEG) * t, h + v * Math.sin(theta * DEG) * t - 0.5 * g * t * t];
}
export function projectilePath(p, steps = 64) {
  const { T } = projectile(p), pts = [];
  for (let i = 0; i <= steps; i++) pts.push(projectilePoint(p, (T * i) / steps));
  return pts;
}
// The angle that gives the longest range. On level ground (h = 0) it is exactly 45°; from a height h > 0 it is
// smaller: tan θ* = v / √(v² + 2gh).
export function bestAngle({ v, g, h = 0 }) {
  return Math.atan(v / Math.sqrt(v * v + 2 * g * h)) / DEG;
}

/* ---------------------------------------------------------------- Riemann sums */
// Functions with exact antiderivatives, so every error shown is exact (to floating-point rounding), not estimated.
// Shape notes are true on the stated interval and drive the lesson's explanations.
export const FUNCTIONS = {
  square: { label: 'x²', f: (x) => x * x, F: (x) => (x * x * x) / 3, a: 0, b: 2, exact: '8/3', shape: 'increasing, concave up' },
  sqrt: { label: '√x', f: (x) => Math.sqrt(x), F: (x) => (2 / 3) * Math.pow(x, 1.5), a: 0, b: 4, exact: '16/3', shape: 'increasing, concave down' },
  sine: { label: 'sin x', f: Math.sin, F: (x) => -Math.cos(x), a: 0, b: Math.PI, exact: '2', shape: 'rises then falls, concave down', bText: 'π' },
  exp: { label: 'eˣ', f: Math.exp, F: Math.exp, a: 0, b: 1, exact: 'e − 1', shape: 'increasing, concave up' },
  recip: { label: '1/x', f: (x) => 1 / x, F: Math.log, a: 1, b: 3, exact: 'ln 3', shape: 'decreasing, concave up' },
  cubic: { label: 'x³ − 3x + 3', f: (x) => x * x * x - 3 * x + 3, F: (x) => x ** 4 / 4 - 1.5 * x * x + 3 * x, a: -1, b: 2, exact: '33/4', shape: 'falls then rises; concave down for x < 0, up for x > 0' },
};
export const METHODS = { left: 'Left endpoints', right: 'Right endpoints', mid: 'Midpoints', trap: 'Trapezoids' };

export function riemann(fid, n, method, a, b) {
  const F = FUNCTIONS[fid]; if (!F) throw new Error('unknown function ' + fid);
  if (a == null) a = F.a; if (b == null) b = F.b;
  n = Math.max(1, Math.floor(n));
  const dx = (b - a) / n;
  let s = 0;
  for (let i = 0; i < n; i++) {
    const x0 = a + i * dx, x1 = x0 + dx;
    if (method === 'left') s += F.f(x0);
    else if (method === 'right') s += F.f(x1);
    else if (method === 'mid') s += F.f(x0 + dx / 2);
    else if (method === 'trap') s += (F.f(x0) + F.f(x1)) / 2;
    else throw new Error('unknown method ' + method);
  }
  const approx = s * dx, exact = F.F(b) - F.F(a);
  return { fid, n, method, a, b, dx, approx, exact, error: approx - exact, absError: Math.abs(approx - exact) };
}
// The shapes to draw: one per subinterval (a rectangle of the sampled height, or a trapezoid).
export function riemannShapes(fid, n, method, a, b) {
  const F = FUNCTIONS[fid]; if (a == null) a = F.a; if (b == null) b = F.b;
  const dx = (b - a) / n, out = [];
  for (let i = 0; i < n; i++) {
    const x0 = a + i * dx, x1 = x0 + dx;
    if (method === 'trap') out.push({ x0, x1, y0: F.f(x0), y1: F.f(x1) });
    else { const y = F.f(method === 'left' ? x0 : method === 'right' ? x1 : x0 + dx / 2); out.push({ x0, x1, y0: y, y1: y }); }
  }
  return out;
}
// How the error shrinks when n doubles: about 2 for left/right (error ∝ 1/n), about 4 for midpoint and trapezoid (∝ 1/n²).
export function errorRatio(fid, n, method) {
  const e1 = riemann(fid, n, method).absError, e2 = riemann(fid, 2 * n, method).absError;
  return e2 === 0 ? Infinity : e1 / e2;
}

function clamp(x, lo, hi) { return Math.min(hi, Math.max(lo, x)); }

// ---- 2×2 matrices (the linear algebra lesson): exact, through the linear algebra lab's engine ----
// Entries are read to the nearest tenth (the controls' step) and computed as exact fractions; the state reports
// plain numbers, as every lesson condition expects.
export function matrix2({ a, b, c, d }) {
  const t = (x) => Q.of(Math.round(x * 10), 10);
  const f = describe2x2(EXACT, [[t(a), t(b)], [t(c), t(d)]]);
  const det = f.det.toNumber();
  return { a: t(a).toNumber(), b: t(b).toNumber(), c: t(c).toNumber(), d: t(d).toNumber(), det, area: Math.abs(det), rank: f.rank, orient: f.orientation };
}

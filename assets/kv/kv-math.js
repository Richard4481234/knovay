/* Knovay math helpers used by the homepage figure. Pure functions, no DOM; tested in tests/unit/math.test.mjs.
   Works as a browser global (window.KvMath) and as a CommonJS module for the tests. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else root.KvMath = factory();
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  /* ---- Geometry: interior angles of a triangle ---- */
  // Angle at vertex i of triangle P (array of {x,y}), in radians, in [0, π].
  function triangleAngle(P, i) {
    var a = P[i], b = P[(i + 1) % 3], c = P[(i + 2) % 3];
    var ux = b.x - a.x, uy = b.y - a.y, vx = c.x - a.x, vy = c.y - a.y;
    var nu = Math.hypot(ux, uy), nv = Math.hypot(vx, vy);
    if (nu === 0 || nv === 0) return NaN; // degenerate: two corners coincide
    var d = (ux * vx + uy * vy) / (nu * nv);
    return Math.acos(Math.max(-1, Math.min(1, d)));
  }
  function triangleArea(P) {
    return Math.abs((P[1].x - P[0].x) * (P[2].y - P[0].y) - (P[2].x - P[0].x) * (P[1].y - P[0].y)) / 2;
  }
  // Round three angles (radians) to whole degrees that still total exactly 180,
  // giving the leftover degrees to the largest fractional parts (largest-remainder method).
  function wholeDegrees(rads) {
    var deg = rads.map(function (r) { return r * 180 / Math.PI; });
    var fl = deg.map(Math.floor);
    var left = 180 - fl[0] - fl[1] - fl[2];
    deg.map(function (d, i) { return [d - fl[i], i]; })
      .sort(function (p, q) { return q[0] - p[0] || p[1] - q[1]; })
      .slice(0, Math.max(0, left))
      .forEach(function (p) { fl[p[1]]++; });
    return fl;
  }

  /* ---- Calculus: Riemann sums of a cubic with an exact integral ---- */
  // f(x) = c3 x³ + c2 x² + c1 x + c0
  function cubic(c) { return function (x) { return ((c[3] * x + c[2]) * x + c[1]) * x + c[0]; }; }
  function cubicIntegral(c, a, b) {
    var F = function (x) { return c[3] * Math.pow(x, 4) / 4 + c[2] * Math.pow(x, 3) / 3 + c[1] * x * x / 2 + c[0] * x; };
    return F(b) - F(a);
  }
  // method: 'left' | 'right' | 'mid' | 'trap'. Returns { sum, rects:[{x0,x1,h}] }.
  function riemann(f, a, b, n, method) {
    if (!(n >= 1) || Math.floor(n) !== n) throw new RangeError('n must be a positive integer');
    if (!(b > a)) throw new RangeError('need a < b');
    var dx = (b - a) / n, sum = 0, rects = [];
    for (var k = 0; k < n; k++) {
      var x0 = a + k * dx, x1 = x0 + dx, h;
      if (method === 'left') h = f(x0);
      else if (method === 'right') h = f(x1);
      else if (method === 'mid') h = f(x0 + dx / 2);
      else if (method === 'trap') h = (f(x0) + f(x1)) / 2;
      else throw new RangeError('unknown method ' + method);
      sum += h * dx;
      rects.push({ x0: x0, x1: x1, h: h, hl: f(x0), hr: f(x1) });
    }
    return { sum: sum, rects: rects, dx: dx };
  }

  /* ---- Physics: ideal projectile launched from ground level (no air resistance) ---- */
  // v in m/s, angleDeg in degrees, g in m/s². Returns range, max height and flight time.
  function projectile(v, angleDeg, g) {
    if (!(g > 0)) throw new RangeError('g must be positive');
    if (!(v >= 0)) throw new RangeError('v must be non-negative');
    var t = angleDeg * Math.PI / 180, vx = v * Math.cos(t), vy = v * Math.sin(t);
    var T = 2 * vy / g;
    return { vx: vx, vy: vy, time: T, range: vx * T, height: vy * vy / (2 * g) };
  }
  function projectilePoint(v, angleDeg, g, time) {
    var t = angleDeg * Math.PI / 180;
    return { x: v * Math.cos(t) * time, y: v * Math.sin(t) * time - 0.5 * g * time * time };
  }

  /* ---- Formatting ---- */
  function fmt(x, digits) {
    if (!isFinite(x)) return '—';
    var s = x.toFixed(digits == null ? 2 : digits);
    return s.replace('-', '−');
  }

  return { triangleAngle: triangleAngle, triangleArea: triangleArea, wholeDegrees: wholeDegrees,
    cubic: cubic, cubicIntegral: cubicIntegral, riemann: riemann,
    projectile: projectile, projectilePoint: projectilePoint, fmt: fmt };
});

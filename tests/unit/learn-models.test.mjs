// Independent verification of the lesson models (assets/kv/learn/models.js). Each check uses a different method
// from the model itself: coordinates instead of the law of cosines, numerical integration of the equations of motion
// instead of closed forms, brute-force search instead of the optimum-angle formula, closed-form sums and Simpson's
// rule instead of the sum loop and the antiderivative. Random cases come from a fixed seed, so runs are repeatable.
// These are numerical checks of the implementation; they are not proofs of the theorems.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { triangle, triangleVertices, projectile, projectilePoint, bestAngle, FUNCTIONS, riemann, riemannShapes, errorRatio } from '../../assets/kv/learn/models.js';
import { rng } from '../../assets/kv/learn/check.js';

const R = rng(20261211);
const rand = (lo, hi) => lo + (hi - lo) * R();
const rel = (a, b) => Math.abs(a - b) / Math.max(1, Math.abs(b));

test('triangle: Pythagorean triples are exact; c from coordinates matches the law of cosines', () => {
  for (const [a, b, c] of [[3, 4, 5], [5, 12, 13], [8, 15, 17], [7, 24, 25], [20, 21, 29], [9, 40, 41], [12, 35, 37]]) {
    const t = triangle({ a, b, C: 90 });
    assert.ok(Math.abs(t.c - c) < 1e-12, `${a},${b}: ${t.c}`);
    assert.ok(Math.abs(t.gap) < 1e-9);
  }
  for (let i = 0; i < 2000; i++) {
    const a = rand(1, 12), b = rand(1, 12), C = rand(30, 150), t = triangle({ a, b, C });
    const V = triangleVertices({ a, b, C });
    assert.ok(rel(Math.hypot(V.A[0] - V.B[0], V.A[1] - V.B[1]), t.c) < 1e-12);   // c measured from coordinates
    assert.ok(Math.abs(t.A + t.B + t.C - 180) < 1e-9);                               // angle sum
    if (C > 90 + 1e-9) assert.ok(t.gap > 0); else if (C < 90 - 1e-9) assert.ok(t.gap < 0);   // sign of c² − (a² + b²)
    assert.ok(Math.abs(t.area - 0.5 * Math.abs(V.B[0] * V.A[1] - V.B[1] * V.A[0])) < 1e-9);   // shoelace area
  }
  for (let i = 0; i < 1000; i++) { const a = rand(1, 12), b = rand(1, 12); assert.ok(rel(triangle({ a, b, C: 90 }).c2, a * a + b * b) < 1e-12); }
});

// RK4 on x'' = 0, y'' = −g, with the landing time found by bisection on the integrated path.
function integrate({ v, theta, g, h }) {
  const th = (theta * Math.PI) / 180;
  let s = [0, h, v * Math.cos(th), v * Math.sin(th)], t = 0, top = h;
  const f = (u) => [u[2], u[3], 0, -g], dt = 1e-3;
  for (;;) {
    const k1 = f(s), k2 = f(s.map((x, i) => x + (dt / 2) * k1[i])), k3 = f(s.map((x, i) => x + (dt / 2) * k2[i])), k4 = f(s.map((x, i) => x + dt * k3[i]));
    const n = s.map((x, i) => x + (dt / 6) * (k1[i] + 2 * k2[i] + 2 * k3[i] + k4[i]));
    top = Math.max(top, n[1]);
    if (n[1] < 0 && t > 0) {   // landed inside this step: the motion is a parabola, so interpolate by bisection on y(t)
      let lo = 0, hi = dt; const y = (tau) => s[1] + s[3] * tau - 0.5 * g * tau * tau;
      for (let k = 0; k < 60; k++) { const m = (lo + hi) / 2; if (y(m) > 0) lo = m; else hi = m; }
      return { T: t + lo, R: s[0] + s[2] * lo, H: top };
    }
    s = n; t += dt;
    if (t > 1e4) throw new Error('no landing');
  }
}
test('projectile: closed forms agree with numerical integration of the equations of motion', () => {
  for (let i = 0; i < 300; i++) {
    const p = { v: rand(1, 50), theta: rand(5, 85), g: rand(1, 25), h: i % 3 ? 0 : rand(0, 30) };
    const m = projectile(p), n = integrate(p);
    assert.ok(rel(m.T, n.T) < 1e-6 && rel(m.R, n.R) < 1e-6 && rel(m.H, n.H) < 1e-5, JSON.stringify({ p, m, n }));
    const [x, y] = projectilePoint(p, m.T); assert.ok(Math.abs(y) < 1e-9 && rel(x, m.R) < 1e-12);
  }
});
test('projectile: 45° is best on level ground, lower from a height; complementary angles tie; R ∝ v², 1/g', () => {
  for (let i = 0; i < 60; i++) {
    const v = rand(2, 50), g = rand(1, 25), h = i < 20 ? 0 : rand(0.5, 30);
    let best = 0, bestR = -1;
    for (let th = 0; th <= 90; th += 0.001) { const r = projectile({ v, theta: th, g, h }).R; if (r > bestR) { bestR = r; best = th; } }   // brute force
    assert.ok(Math.abs(best - bestAngle({ v, g, h })) < 0.002, `${v},${g},${h}: ${best} vs ${bestAngle({ v, g, h })}`);
    if (h === 0) assert.ok(Math.abs(bestAngle({ v, g, h: 0 }) - 45) < 1e-12); else assert.ok(bestAngle({ v, g, h }) < 45);
  }
  for (let i = 0; i < 500; i++) {
    const v = rand(1, 50), g = rand(1, 25), th = rand(1, 89);
    assert.ok(rel(projectile({ v, theta: th, g }).R, projectile({ v, theta: 90 - th, g }).R) < 1e-12);
    assert.ok(rel(projectile({ v: 2 * v, theta: th, g }).R, 4 * projectile({ v, theta: th, g }).R) < 1e-12);
    assert.ok(rel(projectile({ v, theta: th, g: g / 6 }).R, 6 * projectile({ v, theta: th, g }).R) < 1e-12);
  }
});

// Simpson's rule with many panels: an exact-area check that does not use the antiderivatives in models.js.
const simpson = (f, a, b, n = 20000) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return (s * h) / 3; };
test('Riemann: exact areas agree with Simpson’s rule; sums agree with independent summation and closed forms', () => {
  for (const [id, F] of Object.entries(FUNCTIONS)) {
    const exact = riemann(id, 1, 'left').exact;
    // √x has an infinite slope at 0, where Simpson converges slowly: substitute x = u² (dx = 2u du) instead
    const check = id === 'sqrt' ? simpson((u) => 2 * u * u, 0, Math.sqrt(F.b)) : simpson(F.f, F.a, F.b);
    assert.ok(Math.abs(exact - check) < 1e-9, `${id}: ${exact} vs ${check}`);
  }
  // x² on [0, b]: the four sums have closed forms (sums of squares)
  for (const b of [2, 3, 4]) for (let n = 1; n <= 60; n++) {
    const d = b / n, L = d ** 3 * (n - 1) * n * (2 * n - 1) / 6, Rr = d ** 3 * n * (n + 1) * (2 * n + 1) / 6, M = d ** 3 * (4 * n ** 3 - n) / 12;
    const q = (m) => riemann('square', n, m, 0, b).approx;
    assert.ok(rel(q('left'), L) < 1e-12 && rel(q('right'), Rr) < 1e-12 && rel(q('mid'), M) < 1e-12 && rel(q('trap'), (L + Rr) / 2) < 1e-12);
  }
  // random functions, methods and n against an independent loop
  const ids = Object.keys(FUNCTIONS), ms = ['left', 'right', 'mid', 'trap'];
  for (let i = 0; i < 2000; i++) {
    const id = ids[Math.floor(R() * ids.length)], m = ms[Math.floor(R() * 4)], n = 1 + Math.floor(R() * 500), F = FUNCTIONS[id];
    const dx = (F.b - F.a) / n; let s = 0;
    for (let k = 0; k < n; k++) { const x0 = F.a + k * dx, x1 = x0 + dx; s += m === 'left' ? F.f(x0) : m === 'right' ? F.f(x1) : m === 'mid' ? F.f((x0 + x1) / 2) : (F.f(x0) + F.f(x1)) / 2; }
    assert.ok(rel(riemann(id, n, m).approx, s * dx) < 1e-11, `${id} ${m} ${n}`);
    // the drawn shapes add up to the same number, so picture and readout agree
    const shapes = riemannShapes(id, n, m); const area = shapes.reduce((t, r) => t + (r.x1 - r.x0) * (r.y0 + r.y1) / 2, 0);
    assert.ok(rel(area, riemann(id, n, m).approx) < 1e-11);
  }
});
test('Riemann: the bounds the lesson teaches hold, and the error orders are 1/n and 1/n²', () => {
  const inc = ['square', 'sqrt', 'exp'], dec = ['recip'], up = ['square', 'exp', 'recip'], down = ['sqrt', 'sine'];
  for (let n = 1; n <= 200; n++) {
    for (const id of inc) { const L = riemann(id, n, 'left'), Rr = riemann(id, n, 'right'); assert.ok(L.approx <= L.exact + 1e-12 && Rr.approx >= Rr.exact - 1e-12, id); }
    for (const id of dec) { const L = riemann(id, n, 'left'), Rr = riemann(id, n, 'right'); assert.ok(L.approx >= L.exact - 1e-12 && Rr.approx <= Rr.exact + 1e-12, id); }
    for (const id of up) { const T = riemann(id, n, 'trap'), M = riemann(id, n, 'mid'); assert.ok(T.approx >= T.exact - 1e-12 && M.approx <= M.exact + 1e-12, id); }
    for (const id of down) { const T = riemann(id, n, 'trap'), M = riemann(id, n, 'mid'); assert.ok(T.approx <= T.exact + 1e-12 && M.approx >= M.exact - 1e-12, id); }
  }
  for (const id of ['square', 'exp', 'recip']) {
    assert.ok(Math.abs(errorRatio(id, 64, 'left') - 2) < 0.05, `${id} left ${errorRatio(id, 64, 'left')}`);
    assert.ok(Math.abs(errorRatio(id, 64, 'mid') - 4) < 0.05 && Math.abs(errorRatio(id, 64, 'trap') - 4) < 0.05, id);
  }
  // facts quoted in the lesson text
  const sq = (n, m) => riemann('square', n, m);
  assert.equal(sq(4, 'left').approx, 1.75);
  assert.ok(sq(400, 'left').absError < 0.01 && sq(399, 'left').absError >= 0.01);
  assert.ok(sq(9, 'mid').absError < 0.01 && sq(8, 'mid').absError >= 0.01);
  assert.ok(sq(12, 'trap').absError < 0.01 && sq(11, 'trap').absError >= 0.01);
  assert.ok(Math.abs(sq(16, 'trap').absError - 0.005) < 0.0003);
  assert.ok(Math.abs(riemann('cubic', 1, 'left').exact - 33 / 4) < 1e-12);
});
test('Riemann: the exceptions the explanation states (equal end values; √x without a second derivative at 0)', () => {
  const ratio = (f, m, n = 64) => riemann(f, n, m).error / riemann(f, 2 * n, m).error;
  for (const f of ['sine', 'cubic']) {
    const F = FUNCTIONS[f];
    assert.ok(Math.abs(F.f(F.a) - F.f(F.b)) < 1e-12, `${f}: f(a) = f(b)`);
    for (const n of [3, 10, 57]) {                                  // then left = right = trapezoid exactly
      const L = riemann(f, n, 'left').approx, R = riemann(f, n, 'right').approx, T = riemann(f, n, 'trap').approx;
      assert.ok(Math.abs(L - R) < 1e-12 && Math.abs(L - T) < 1e-12, `${f} n=${n}`);
    }
    for (const m of ['left', 'right']) assert.ok(Math.abs(ratio(f, m) - 4) < 0.02, `${f} ${m}: ${ratio(f, m)}`);
  }
  for (const f of ['square', 'exp', 'recip']) for (const m of ['left', 'right']) assert.ok(Math.abs(ratio(f, m) - 2) < 0.05, `${f} ${m}`);
  for (const m of ['mid', 'trap']) {                                // √x: error ~ n^(-3/2), ratio 2^1.5 ≈ 2.83 for large n
    const r = ratio('sqrt', m, 512);
    assert.ok(Math.abs(r - 2 ** 1.5) < 0.05, `sqrt ${m}: ${r}`);
  }
  // The shapes FUNCTIONS states are true on their intervals (checked on a fine grid with finite differences).
  const d1 = (F, x) => (F.f(x + 1e-6) - F.f(x - 1e-6)) / 2e-6, d2 = (F, x) => (F.f(x + 1e-4) - 2 * F.f(x) + F.f(x - 1e-4)) / 1e-8;
  const grid = (F) => Array.from({ length: 199 }, (_, i) => F.a + ((F.b - F.a) * (i + 1)) / 200);
  const all = (F, pred) => grid(F).every((x) => pred(x));
  assert.ok(all(FUNCTIONS.square, (x) => d1(FUNCTIONS.square, x) > 0 && d2(FUNCTIONS.square, x) > 0));
  assert.ok(all(FUNCTIONS.sqrt, (x) => d1(FUNCTIONS.sqrt, x) > 0 && d2(FUNCTIONS.sqrt, x) < 0));
  assert.ok(all(FUNCTIONS.exp, (x) => d1(FUNCTIONS.exp, x) > 0 && d2(FUNCTIONS.exp, x) > 0));
  assert.ok(all(FUNCTIONS.recip, (x) => d1(FUNCTIONS.recip, x) < 0 && d2(FUNCTIONS.recip, x) > 0));
  assert.ok(all(FUNCTIONS.sine, (x) => d2(FUNCTIONS.sine, x) < 0));
  assert.ok(all(FUNCTIONS.cubic, (x) => Math.sign(d2(FUNCTIONS.cubic, x)) === Math.sign(x) || Math.abs(x) < 1e-3));
});

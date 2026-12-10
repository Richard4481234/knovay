// Mathematical tests for the homepage figure (assets/kv/kv-math.js).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const M = createRequire(import.meta.url)('../../assets/kv/kv-math.js');

// Small deterministic PRNG so property tests are reproducible.
function rng(seed) { return () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; }
const close = (a, b, tol, msg) => assert.ok(Math.abs(a - b) <= tol, `${msg || ''} expected ${b}, got ${a} (tol ${tol})`);

test('triangle: interior angles sum to π for 10,000 random triangles', () => {
  const r = rng(1);
  for (let k = 0; k < 10000; k++) {
    const P = [0, 1, 2].map(() => ({ x: r() * 500, y: r() * 300 }));
    if (M.triangleArea(P) < 1) continue;
    const s = M.triangleAngle(P, 0) + M.triangleAngle(P, 1) + M.triangleAngle(P, 2);
    close(s, Math.PI, 1e-9, 'angle sum');
  }
});
test('triangle: known shapes', () => {
  const eq = [{ x: 0, y: 0 }, { x: 2, y: 0 }, { x: 1, y: Math.sqrt(3) }];
  [0, 1, 2].forEach((i) => close(M.triangleAngle(eq, i), Math.PI / 3, 1e-12, 'equilateral'));
  const right = [{ x: 0, y: 0 }, { x: 3, y: 0 }, { x: 0, y: 4 }];
  close(M.triangleAngle(right, 0), Math.PI / 2, 1e-12, 'right angle');
  close(M.triangleArea(right), 6, 1e-12, '3-4-5 area');
});
test('triangle: degenerate corner gives NaN instead of a wrong angle', () => {
  assert.ok(Number.isNaN(M.triangleAngle([{ x: 1, y: 1 }, { x: 1, y: 1 }, { x: 5, y: 2 }], 0)));
});
test('wholeDegrees: always integers that total exactly 180, each within 1° of the true value', () => {
  const r = rng(7);
  for (let k = 0; k < 10000; k++) {
    const P = [0, 1, 2].map(() => ({ x: r() * 500, y: r() * 300 }));
    if (M.triangleArea(P) < 50) continue;
    const rads = [0, 1, 2].map((i) => M.triangleAngle(P, i)), d = M.wholeDegrees(rads);
    assert.equal(d[0] + d[1] + d[2], 180);
    d.forEach((v, i) => { assert.ok(Number.isInteger(v)); assert.ok(Math.abs(v - rads[i] * 180 / Math.PI) < 1 + 1e-9); });
  }
  assert.deepEqual(M.wholeDegrees([Math.PI / 3, Math.PI / 3, Math.PI / 3]), [60, 60, 60]);
});

const C = [1.5, 1.4, -0.9, 0.125], f = M.cubic(C); // f(x) = 0.125x³ − 0.9x² + 1.4x + 1.5
test('cubic used on the homepage: values and exact integral', () => {
  [1.5, 2.125, 1.7, 0.975, 0.7].forEach((y, x) => close(f(x), y, 1e-12, `f(${x})`));
  for (let x = 0; x <= 4; x += 0.01) assert.ok(f(x) > 0.6 && f(x) < 2.2, 'stays inside the drawn range');
  close(M.cubicIntegral(C, 0, 4), 6, 1e-12, '∫0^4 f');
  // Fundamental theorem check against a fine numerical integral.
  close(M.riemann(f, 0, 4, 20000, 'mid').sum, 6, 1e-7, 'fine midpoint');
});
test('Riemann sums: hand-computed values for n = 4', () => {
  close(M.riemann(f, 0, 4, 4, 'left').sum, 6.3, 1e-12, 'left');
  close(M.riemann(f, 0, 4, 4, 'right').sum, 5.5, 1e-12, 'right');
  close(M.riemann(f, 0, 4, 4, 'trap').sum, 5.9, 1e-12, 'trap = (L+R)/2');
});
test('Riemann sums: (2·midpoint + trapezoid)/3 is Simpson\'s rule, exact for cubics', () => {
  for (const n of [1, 2, 3, 8, 17]) {
    const s = (2 * M.riemann(f, 0, 4, n, 'mid').sum + M.riemann(f, 0, 4, n, 'trap').sum) / 3;
    close(s, 6, 1e-12, `n=${n}`);
  }
});
test('Riemann sums: trapezoid and midpoint are not exact for this function (f′(0) ≠ f′(4)), so the demo shows a real error', () => {
  assert.ok(Math.abs(M.riemann(f, 0, 4, 4, 'trap').sum - 6) > 0.05);
  assert.ok(Math.abs(M.riemann(f, 0, 4, 4, 'mid').sum - 6) > 0.02);
});
test('Riemann sums: left/right error shrinks like 1/n, midpoint like 1/n²', () => {
  const e = (n, m) => Math.abs(M.riemann(f, 0, 4, n, m).sum - 6);
  close(e(10, 'right') / e(20, 'right'), 2, 0.15, 'right ~1/n');
  close(e(10, 'mid') / e(20, 'mid'), 4, 0.1, 'mid ~1/n²');
});
test('Riemann sums: exact for a linear function with any method', () => {
  const g = M.cubic([3, 2, 0, 0]);
  for (const m of ['mid', 'trap']) close(M.riemann(g, -1, 5, 7, m).sum, M.cubicIntegral([3, 2, 0, 0], -1, 5), 1e-12, m);
});
test('Riemann sums: invalid input is rejected', () => {
  assert.throws(() => M.riemann(f, 0, 4, 0, 'left'), RangeError);
  assert.throws(() => M.riemann(f, 0, 4, 2.5, 'left'), RangeError);
  assert.throws(() => M.riemann(f, 4, 0, 4, 'left'), RangeError);
  assert.throws(() => M.riemann(f, 0, 4, 4, 'simpson'), RangeError);
});

test('projectile: closed forms R = v² sin 2θ / g, H = v² sin²θ / 2g, T = 2v sin θ / g', () => {
  const g = 9.81, v = 20, th = 45, p = M.projectile(v, th, g);
  close(p.range, v * v / g, 1e-9, 'R at 45°');
  close(p.height, v * v / (4 * g), 1e-9, 'H at 45°');
  close(p.time, 2 * v * Math.sin(Math.PI / 4) / g, 1e-12, 'T at 45°');
});
test('projectile: complementary angles give the same range; 45° is the maximum', () => {
  for (let th = 5; th <= 85; th++) {
    close(M.projectile(25, th, 9.81).range, M.projectile(25, 90 - th, 9.81).range, 1e-9, `θ=${th}`);
    assert.ok(M.projectile(25, th, 9.81).range <= M.projectile(25, 45, 9.81).range + 1e-9);
  }
});
test('projectile: the trajectory lands at the range after the flight time, apex at half time', () => {
  const v = 17, th = 62, g = 9.81, p = M.projectile(v, th, g);
  const end = M.projectilePoint(v, th, g, p.time); close(end.y, 0, 1e-9, 'lands'); close(end.x, p.range, 1e-9, 'range');
  close(M.projectilePoint(v, th, g, p.time / 2).y, p.height, 1e-9, 'apex');
});
test('projectile: energy is conserved along the path (ideal model)', () => {
  const v = 22, th = 35, g = 9.81, p = M.projectile(v, th, g);
  for (let k = 0; k <= 10; k++) {
    const t = p.time * k / 10, y = M.projectilePoint(v, th, g, t).y;
    const vy = p.vy - g * t, speed2 = p.vx * p.vx + vy * vy;
    close(speed2 / 2 + g * y, v * v / 2, 1e-9, `t=${t}`);
  }
});
test('projectile: zero speed, and invalid gravity or speed', () => {
  const p = M.projectile(0, 45, 9.81); assert.equal(p.range, 0); assert.equal(p.height, 0);
  assert.throws(() => M.projectile(10, 45, 0), RangeError);
  assert.throws(() => M.projectile(-1, 45, 9.81), RangeError);
});
test('fmt: real minus sign and dash for non-finite values', () => {
  assert.equal(M.fmt(-0.25, 2), '−0.25'); assert.equal(M.fmt(Infinity), '—'); assert.equal(M.fmt(6, 0), '6');
});

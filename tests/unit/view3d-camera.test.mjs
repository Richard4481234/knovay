// The 3D view's camera (assets/kv/view3d/camera.js): the same projection as Linearia's SVG view, WebGL's matrix in
// agreement with the screen projection used by labels and picking, and picking by ray.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CAMERAS, clampCamera, fit, viewMatrix, rayTriangle, rotation } from '../../assets/kv/view3d/camera.js';
import { readFragment, writeFragment, MAX_FRAGMENT } from '../../assets/kv/calc/link.js';

const B = { x: [-3, 3], y: [-3, 3], z: [-2, 2] };
test('the rotation is orthonormal and right-handed, and matches space3.js', () => {
  for (const c of [CAMERAS.default, CAMERAS.top, { yaw: 1.2, pitch: -0.3 }]) {
    const R = rotation(c), row = (i) => R.slice(3 * i, 3 * i + 3), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) assert.ok(Math.abs(dot(row(i), row(j)) - (i === j ? 1 : 0)) < 1e-12);
    const [a, b, z] = [row(0), row(1), row(2)];
    assert.ok(Math.abs(a[1] * b[2] - a[2] * b[1] - z[0]) < 1e-12, 'x × y = z');
    // space3.js: x1 = cy x − sy y; screen y = cp z − sp (sy x + cy y)
    const p = [0.3, -1.1, 0.7], cy = Math.cos(c.yaw), sy = Math.sin(c.yaw), cp = Math.cos(c.pitch), sp = Math.sin(c.pitch);
    assert.ok(Math.abs(dot(a, p) - (cy * p[0] - sy * p[1])) < 1e-12);
    assert.ok(Math.abs(dot(b, p) - (cp * p[2] - sp * (sy * p[0] + cy * p[1]))) < 1e-12);
  }
  const c = clampCamera({ yaw: 7, pitch: -3, zoom: 100 });
  assert.ok(Math.abs(c.yaw - (7 - 2 * Math.PI)) < 1e-12); assert.equal(c.pitch, -Math.PI / 2); assert.equal(c.zoom, 6);
});

test('the WebGL matrix and the screen projection agree; the fitted box never leaves the view', () => {
  const vm = viewMatrix(CAMERAS.default, fit(B), 600, 450), M = vm.mvp;
  for (const p of [[3, 3, 2], [-3, 3, -2], [0, 0, 0], [1.5, -2, 1]]) {
    const cx = M[0] * p[0] + M[4] * p[1] + M[8] * p[2] + M[12], cy = M[1] * p[0] + M[5] * p[1] + M[9] * p[2] + M[13], cz = M[2] * p[0] + M[6] * p[1] + M[10] * p[2] + M[14];
    const s = vm.toScreen(p);
    assert.ok(Math.abs((cx + 1) / 2 * 600 - s[0]) < 1e-3 && Math.abs((1 - cy) / 2 * 450 - s[1]) < 1e-3, 'clip x, y = screen (the matrix is 32-bit, as WebGL takes it)');
    assert.ok(Math.abs(cz) < 1, 'inside the depth range');
    assert.ok(s[0] >= 0 && s[0] <= 600 && s[1] >= 0 && s[1] <= 450, 'on screen');
  }
  for (const c of [CAMERAS.front, CAMERAS.side, CAMERAS.top, { yaw: 2.2, pitch: -1.1, zoom: 1 }]) {
    const v = viewMatrix(c, fit(B), 400, 400);
    for (const x of B.x) for (const y of B.y) for (const z of B.z) { const s = v.toScreen([x, y, z]); assert.ok(s[0] >= 0 && s[0] <= 400 && s[1] >= 0 && s[1] <= 400); }
  }
});

test('picking: a ray through a projected point hits it; screen drags move parallel to the screen', () => {
  const vm = viewMatrix({ yaw: 0.4, pitch: -0.7, zoom: 1.3 }, fit(B), 640, 480);
  const a = [0, 0, 0], b = [2, 0, 0], c = [0, 2, 0], target = [0.5, 0.6, 0], s = vm.toScreen(target), { origin: o, dir: d } = vm.ray(s[0], s[1]);
  const t = rayTriangle(o, d, a, b, c); assert.ok(t != null);
  assert.ok(Math.hypot(o[0] + d[0] * t - 0.5, o[1] + d[1] * t - 0.6, o[2] + d[2] * t) < 1e-9);
  assert.equal(rayTriangle(o, d, [5, 5, 0], [6, 5, 0], [5, 6, 0]), null);
  const w = vm.screenDelta(30, -20), s2 = vm.toScreen([0.5 + w[0], 0.6 + w[1], w[2]]);
  assert.ok(Math.abs(s2[0] - s[0] - 30) < 1e-9 && Math.abs(s2[1] - s[1] + 20) < 1e-9 && Math.abs(s2[2] - s[2]) < 1e-9);
});

test('shared links: valid fragments are read; invalid, hostile or oversized ones are refused with a message', () => {
  const ok = readFragment('#f=x%5E2%20-%20y%5E2&p=0.5,-1/2', { variables: ['x', 'y'] });
  assert.equal(ok.errors.length, 0); assert.equal(ok.f.source, 'x^2 - y^2'); assert.deepEqual(ok.p, ['0.5', '-1/2']);
  assert.equal(readFragment(writeFragment({ f: 'sin(x) cos(y)', p: ['1', '2'] }), { variables: ['x', 'y'] }).f.source, 'sin(x) cos(y)');
  const bad = ['#f=alert(1)', '#f=constructor', '#f=x.y', '#f=%E0%A4%A', '#f=' + '('.repeat(40) + 'x' + ')'.repeat(40), '#f=__proto__', '#p=1,2,3', '#p=1,abc', '#p=1e999,0', '#f=' + encodeURIComponent('x'.repeat(250)), '#f=z+1', '#' + 'a'.repeat(MAX_FRAGMENT + 1)];
  for (const h of bad) { const r = readFragment(h, { variables: ['x', 'y'] }); assert.ok(r.errors.length > 0 && !r.f, h.slice(0, 30)); }
  assert.deepEqual(readFragment('#__proto__=1&constructor=2', { variables: ['x'] }).errors, []);
  assert.equal(({}).f, undefined);
});

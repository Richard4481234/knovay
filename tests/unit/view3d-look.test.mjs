// 3B.1, the 3D surfaces' look (the owner found them "plastic"): a perceptual colour ramp whose lightness rises from low
// to high, mesh lines along the surface grid in a darker shade of the surface, and a matte light. Every backend draws
// the same colours and lines.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ramp, gridSurface, paramSurface } from '../../assets/kv/view3d/meshes.js';
import { shade, LIGHT } from '../../assets/kv/view3d/shaders.js';

const hex = (c) => '#' + c.map((x) => Math.round(x * 255).toString(16).padStart(2, '0')).join('');
const lum = ([r, g, b]) => { const f = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4); return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };

test('the ramp: navy at the bottom, Calculo green in the middle, gold at the top, lightness rising all the way', () => {
  assert.equal(hex(ramp(0)), '#1d3d6b'); assert.equal(hex(ramp(0.5)), '#249b78'); assert.equal(hex(ramp(1)), '#efc04f');
  let last = -1;
  for (let k = 0; k <= 100; k++) { const L = lum(ramp(k / 100)); assert.ok(L > last, `lightness rises at t = ${k / 100}`); last = L; }
  assert.deepEqual(ramp(NaN), ramp(0.5)); assert.deepEqual(ramp(-3), ramp(0)); assert.deepEqual(ramp(7), ramp(1));
});

function grid(nx, ny, f, drop = () => false) {
  const points = new Float64Array(nx * ny * 3), cells = new Uint8Array((nx - 1) * (ny - 1));
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const x = -1 + 2 * i / (nx - 1), y = -1 + 2 * j / (ny - 1), k = 3 * (j * nx + i); points[k] = x; points[k + 1] = y; points[k + 2] = f(x, y); }
  for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) cells[j * (nx - 1) + i] = drop(i, j) ? 0 : 1;
  return { nx, ny, points, cells };
}

test('a graph gets mesh lines on its grid, darker than the surface, only where cells are drawn', () => {
  const color = () => [0.5, 0.6, 0.7];
  const s = gridSurface(grid(49, 49, (x, y) => x * x - y * y), { color });
  assert.equal(s.mesh.kind, 'lines'); assert.equal(s.mesh.onSurface, true);
  const n = s.mesh.positions.length / 6;   // segments
  // about 12 lines each way (every 4th of 48 cells, plus the edges): 13 lines × 48 segments × 2 directions
  assert.equal(n, 13 * 48 * 2);
  for (let i = 0; i < s.mesh.colors.length; i += 3) assert.deepEqual([...s.mesh.colors.slice(i, i + 3)].map((x) => +x.toFixed(3)), [0.28, 0.336, 0.392]);
  // every line vertex is a vertex of the surface: the lines lie on it
  const keys = new Set(); for (let i = 0; i < s.positions.length; i += 3) keys.add(s.positions.slice(i, i + 3).join());
  for (let i = 0; i < s.mesh.positions.length; i += 3) assert.ok(keys.has(s.mesh.positions.slice(i, i + 3).join()));
  // a hole in the grid has no lines across it
  const h = gridSurface(grid(49, 49, (x, y) => x + y, (i, j) => i >= 20 && i < 28 && j >= 20 && j < 28), { color });
  for (let i = 0; i < h.mesh.positions.length; i += 6) {
    const mx = (h.mesh.positions[i] + h.mesh.positions[i + 3]) / 2, my = (h.mesh.positions[i + 1] + h.mesh.positions[i + 4]) / 2;
    assert.ok(!(mx > -1 + 2 * 20.5 / 48 && mx < -1 + 2 * 27.5 / 48 && my > -1 + 2 * 20.5 / 48 && my < -1 + 2 * 27.5 / 48), 'no line inside the hole');
  }
});

test('no mesh lines on see-through surfaces, or when a page turns them off', () => {
  assert.equal(gridSurface(grid(9, 9, () => 0), { opacity: 0.5 }).mesh, undefined);
  assert.equal(gridSurface(grid(9, 9, () => 0), { mesh: false }).mesh, undefined);
  assert.equal(paramSurface((u, v) => [u, v, 0], [0, 1], [0, 1], 8, 8, { opacity: 0.4 }).mesh, undefined);
});

test('a parametric surface gets mesh lines along u and v', () => {
  const s = paramSurface((t, p) => [Math.sin(p) * Math.cos(t), Math.sin(p) * Math.sin(t), Math.cos(p)], [0, 2 * Math.PI], [0, Math.PI], 48, 24);
  assert.ok(s.mesh && s.mesh.positions.length > 0);
  for (let i = 0; i < s.mesh.positions.length; i += 3) assert.ok(Math.abs(Math.hypot(s.mesh.positions[i], s.mesh.positions[i + 1], s.mesh.positions[i + 2]) - 1) < 1e-6, 'on the sphere');
});

test('the matte light: brighter and softer than before, darker toward the outline, the same on every backend', () => {
  const facing = shade([1, 1, 1], [0, 0, 1])[0], edge = shade([1, 1, 1], [1, 0, 0])[0];
  assert.ok(Math.abs(facing - (0.62 + 0.38 * LIGHT[2])) < 1e-12);
  assert.ok(Math.abs(edge - (0.62 + 0.38 * LIGHT[0]) * 0.78) < 1e-12);
  assert.ok(edge < facing && edge > 0.5);
});

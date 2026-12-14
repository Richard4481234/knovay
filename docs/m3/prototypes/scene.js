// Shared scene for the Milestone 3 rendering prototypes: the same mathematics for every renderer.
// Surface z = f(x, y) on a grid, a tangent plane that crosses it, and a 3D vector field of arrows.
export const SURFACES = {
  wave: { f: (x, y) => Math.sin(x) * Math.cos(y), fx: (x, y) => Math.cos(x) * Math.cos(y), fy: (x, y) => -Math.sin(x) * Math.sin(y) },
  saddle: { f: (x, y) => (x * x - y * y) / 3, fx: (x) => 2 * x / 3, fy: (x, y) => -2 * y / 3 },
};
export const FIELD = (x, y, z) => [-y + 0.2 * x, x + 0.2 * y, 0.3 * Math.sin(z)];   // a swirl with a slight source

// a grid of (N+1)² points over [-R, R]², with normals and a height colour
export function surfaceGrid(name, N, R = 3) {
  const S = SURFACES[name], pts = [], nrm = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
    const x = -R + (2 * R * i) / N, y = -R + (2 * R * j) / N, z = S.f(x, y);
    pts.push([x, y, z]);
    const nx = -S.fx(x, y), ny = -S.fy(x, y), l = Math.hypot(nx, ny, 1); nrm.push([nx / l, ny / l, 1 / l]);
  }
  const quads = [];
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * (N + 1) + i; quads.push([a, a + 1, a + N + 2, a + N + 1]); }
  return { pts, nrm, quads };
}
// the tangent plane at (x0, y0), as its own grid so the painter's algorithm gets a fair chance
export function tangentGrid(name, x0, y0, N, half = 2.2) {
  const S = SURFACES[name], z0 = S.f(x0, y0), a = S.fx(x0, y0), b = S.fy(x0, y0), pts = [], quads = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const x = x0 - half + (2 * half * i) / N, y = y0 - half + (2 * half * j) / N; pts.push([x, y, z0 + a * (x - x0) + b * (y - y0)]); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = j * (N + 1) + i; quads.push([q, q + 1, q + N + 2, q + N + 1]); }
  return { pts, quads };
}
export function fieldArrows(n, R = 2.4) {
  const out = [];
  for (let k = 0; k < n; k++) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const p = [-R + (2 * R * i) / (n - 1), -R + (2 * R * j) / (n - 1), -R + (2 * R * k) / (n - 1)], v = FIELD(...p), m = Math.hypot(...v) || 1;
    const s = 0.35 * (2 * R / (n - 1)) * Math.min(1.6, m) / m;   // length grows with |F|, capped
    out.push([p, v.map((c) => c * s), m]);
  }
  return out;
}
// orthographic camera: yaw about z, then pitch; returns [sx, sy, depth]
export function project([x, y, z], yaw, pitch) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const x1 = cy * x - sy * y, y1 = sy * x + cy * y;
  return [x1, cp * z - sp * y1, sp * z + cp * y1];
}
// height colour (a sequential ramp) and Lambert shading from a light in the camera's direction
export function shade(z, n, yaw, pitch, zr = 1) {
  const t = Math.max(0, Math.min(1, (z / zr + 1) / 2));
  const c0 = [36, 84, 140], c1 = [230, 170, 60];
  const L = project([0, 0, 1], -yaw, 0);   // light from above-front, fixed to the camera
  const lam = 0.45 + 0.55 * Math.abs(n[0] * 0.3 + n[1] * -0.4 + n[2] * 0.86);
  return c0.map((a, i) => Math.round((a + (c1[i] - a) * t) * lam));
}

// The camera of view3d: an orthographic view turned by yaw (about the vertical z-axis) and pitch, with the same
// conventions as Linearia's SVG view (assets/kv/la/space3.js), so a scene looks the same in either.
//
// World coordinates are the mathematics' own: x, y, z with z up (right-handed). The scene's box is centred and
// scaled to fit, then turned: view x is to the right, view y is up, view z points toward the viewer. Everything a
// backend, the overlay or picking needs comes from viewMatrix(), so the three always agree.

export const CAMERAS = {
  default: { yaw: -0.6, pitch: -0.45, zoom: 1, label: 'Reset view' },
  front: { yaw: 0, pitch: 0, zoom: 1, label: 'Front (x across, z up)' },
  side: { yaw: -Math.PI / 2, pitch: 0, zoom: 1, label: 'Side (y across, z up)' },
  top: { yaw: 0, pitch: -Math.PI / 2, zoom: 1, label: 'Top (looking down z, y up)' },
};
export const ZOOM = { min: 0.4, max: 6 };
const HALF_PI = Math.PI / 2;

export function clampCamera(c) {
  const yaw = Math.atan2(Math.sin(c.yaw), Math.cos(c.yaw));            // keep yaw in (−π, π]
  const pitch = Math.max(-HALF_PI, Math.min(HALF_PI, c.pitch));
  const zoom = Math.max(ZOOM.min, Math.min(ZOOM.max, c.zoom || 1));
  return { yaw, pitch, zoom };
}

// The rotation (rows: view x, view y, view z) for a camera.
export function rotation({ yaw, pitch }) {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  return [cy, -sy, 0, -sp * sy, -sp * cy, cp, -cp * sy, -cp * cy, -sp];
}

// Centre and scale for a box { x: [a, b], y: [c, d], z: [e, f] }: the box's half-diagonal maps to 1.
export function fit(bounds) {
  const c = ['x', 'y', 'z'].map((k) => (bounds[k][0] + bounds[k][1]) / 2);
  const r = Math.hypot(...['x', 'y', 'z'].map((k) => (bounds[k][1] - bounds[k][0]) / 2)) || 1;
  return { center: c, scale: 1 / r };
}

// Everything derived from a camera, a fitted box and the drawing size in CSS pixels.
//   toView(p)   world -> view coordinates (x right, y up, z toward the viewer; the box spans about [-1, 1])
//   toScreen(p) world -> [px, py, depth] in CSS pixels from the top left; depth grows away from the viewer
//   mvp         column-major 4x4 for WebGL: world -> clip space (orthographic, depth in [-1, 1])
//   rot         column-major 3x3 rotation, for normals in the shaders
//   ray(px, py) the world-space line through a screen point: { origin, dir } (dir points away from the viewer)
export function viewMatrix(cam, fitted, width, height) {
  const R = rotation(cam), { center: c, scale } = fitted, z = (cam.zoom || 1) * scale;
  const aspect = width / Math.max(1, height);
  // Half-extent of the visible view square: the box's half-diagonal is 1 after fitting, so nothing leaves the view at any angle.
  const half = 1.02, hx = aspect >= 1 ? half * aspect : half, hy = aspect >= 1 ? half : half / aspect;
  const depthRange = 4;   // the fitted box lies within |view z| <= zoom; 4 covers zoom up to the maximum with room
  const toView = (p) => {
    const x = (p[0] - c[0]) * z, y = (p[1] - c[1]) * z, w = (p[2] - c[2]) * z;
    return [R[0] * x + R[1] * y + R[2] * w, R[3] * x + R[4] * y + R[5] * w, R[6] * x + R[7] * y + R[8] * w];
  };
  const toScreen = (p) => { const v = toView(p); return [(v[0] / hx + 1) * 0.5 * width, (1 - v[1] / hy) * 0.5 * height, -v[2]]; };
  // clip = S · (R · z · (p − c)), S = diag(1/hx, 1/hy, −1/depthRange); written out column-major
  const sx = z / hx, sy = z / hy, sz = -z / (depthRange * ZOOM.max);
  const m = [
    R[0] * sx, R[3] * sy, R[6] * sz, 0,
    R[1] * sx, R[4] * sy, R[7] * sz, 0,
    R[2] * sx, R[5] * sy, R[8] * sz, 0,
    0, 0, 0, 1,
  ];
  // translation column: −M3 · c
  m[12] = -(m[0] * c[0] + m[4] * c[1] + m[8] * c[2]);
  m[13] = -(m[1] * c[0] + m[5] * c[1] + m[9] * c[2]);
  m[14] = -(m[2] * c[0] + m[6] * c[1] + m[10] * c[2]);
  const rot = [R[0], R[3], R[6], R[1], R[4], R[7], R[2], R[5], R[8]];
  // A screen point is the set of world points whose view x, y are fixed; the inverse of an orthonormal R is its
  // transpose.
  const ray = (px, py) => {
    const vx = (px / width * 2 - 1) * hx, vy = (1 - py / height * 2) * hy;
    const back = (vx_, vy_, vz_) => [
      (R[0] * vx_ + R[3] * vy_ + R[6] * vz_) / z + c[0],
      (R[1] * vx_ + R[4] * vy_ + R[7] * vz_) / z + c[1],
      (R[2] * vx_ + R[5] * vy_ + R[8] * vz_) / z + c[2]];
    const origin = back(vx, vy, depthRange * ZOOM.max), far = back(vx, vy, -depthRange * ZOOM.max);
    return { origin, dir: [far[0] - origin[0], far[1] - origin[1], far[2] - origin[2]] };
  };
  // Screen-space movement (dx, dy in CSS pixels) as a world vector parallel to the screen: for dragging points.
  const screenDelta = (dx, dy) => {
    const vx = dx / width * 2 * hx, vy = -dy / height * 2 * hy;
    return [(R[0] * vx + R[3] * vy) / z, (R[1] * vx + R[4] * vy) / z, (R[2] * vx + R[5] * vy) / z];
  };
  return { toView, toScreen, mvp: new Float32Array(m), rot: new Float32Array(rot), ray, screenDelta, width, height };
}

// Ray-triangle intersection (Möller–Trumbore); returns the ray parameter t >= 0 or null.
export function rayTriangle(o, d, a, b, c) {
  const e1 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], e2 = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
  const p = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]];
  const det = e1[0] * p[0] + e1[1] * p[1] + e1[2] * p[2];
  if (Math.abs(det) < 1e-14) return null;
  const inv = 1 / det, s = [o[0] - a[0], o[1] - a[1], o[2] - a[2]];
  const u = (s[0] * p[0] + s[1] * p[1] + s[2] * p[2]) * inv; if (u < 0 || u > 1) return null;
  const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]];
  const v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) * inv; if (v < 0 || u + v > 1) return null;
  const t = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) * inv;
  return t >= 0 ? t : null;
}

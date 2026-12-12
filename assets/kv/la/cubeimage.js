// The image of the unit cube under a 3 × 3 matrix with columns a₁, a₂, a₃ (floating point, for drawing only):
// rank 3 → the six faces of the box; rank 2 → the flat outline (a hexagon or parallelogram, the convex hull of the
// eight corners in their plane); rank 1 → a segment; rank 0 → the origin. The rank comes from the exact computation.
export const CUBE_FACES = [[[0, 0, 0], [1, 0, 0], [1, 1, 0], [0, 1, 0]], [[0, 0, 1], [1, 0, 1], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [1, 0, 0], [1, 0, 1], [0, 0, 1]], [[0, 1, 0], [1, 1, 0], [1, 1, 1], [0, 1, 1]], [[0, 0, 0], [0, 1, 0], [0, 1, 1], [0, 0, 1]], [[1, 0, 0], [1, 1, 0], [1, 1, 1], [1, 0, 1]]];
const CORNERS = [0, 1].flatMap((a) => [0, 1].flatMap((b) => [0, 1].map((c) => [a, b, c])));
const sub = (u, v) => u.map((x, i) => x - v[i]), dot = (u, v) => u.reduce((s, x, i) => s + x * v[i], 0), norm = (u) => Math.hypot(...u);
const cross = (u, v) => [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
export function cubeImage(cols, rank) {
  const corner = (p) => [0, 1, 2].map((i) => p[0] * cols[0][i] + p[1] * cols[1][i] + p[2] * cols[2][i]);
  if (rank === 3) return { kind: 'solid', faces: CUBE_FACES.map((f) => f.map(corner)) };
  if (rank === 0) return { kind: 'point' };
  const pts = CORNERS.map(corner);
  if (rank === 1) {
    const d = cols.reduce((best, c) => (norm(c) > norm(best) ? c : best), [0, 0, 0]), u = d.map((x) => x / norm(d));
    const t = pts.map((p) => dot(p, u));
    return { kind: 'segment', ends: [u.map((x) => x * Math.min(...t)), u.map((x) => x * Math.max(...t))] };
  }
  // rank 2: the plane through 0 spanned by the two most independent columns; hull of the corners in that plane
  let best = null;
  for (const [i, j] of [[0, 1], [0, 2], [1, 2]]) { const n = cross(cols[i], cols[j]); if (!best || norm(n) > norm(best)) best = n; }
  const n = best.map((x) => x / norm(best)), e1 = (() => { const c = cols.reduce((b, x) => (norm(x) > norm(b) ? x : b), [0, 0, 0]); return c.map((x) => x / norm(c)); })(), e2 = cross(n, e1);
  const flat = pts.map((p) => [dot(p, e1), dot(p, e2)]);
  const order = flat.map((p, i) => [p, i]).sort((a, b) => a[0][0] - b[0][0] || a[0][1] - b[0][1]);
  const turn = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const hull = (list) => { const h = []; for (const q of list) { while (h.length >= 2 && turn(h[h.length - 2][0], h[h.length - 1][0], q[0]) <= 1e-12) h.pop(); h.push(q); } return h; };
  const lower = hull(order), upper = hull([...order].reverse());
  const ring = [...lower.slice(0, -1), ...upper.slice(0, -1)].map(([, i]) => pts[i]);
  return { kind: 'flat', outline: ring, normal: n };
}

// Level surfaces f(x, y, z) = c by marching tetrahedra on a bounded grid (Milestone 3A, explorers A2 and A4).
//
// The box is divided into n³ cubes and each cube into six tetrahedra that share its main diagonal (the same split in
// every cube, so neighbouring cubes cut their common faces the same way and the surface has no cracks). Where f − c
// changes sign along an edge of a tetrahedron, the crossing is located on f itself with the same safeguarded solver as
// the contour lines (sample.crossing), not by straight-line interpolation alone; neighbouring tetrahedra share it.
//
// What the result is, and is not:
//   - a sampled approximation. A piece of the surface smaller than a cube, or one that crosses an edge twice, can be
//     missed; two pieces closer than a cube can be joined. The page says so, and never claims that every component
//     was found. The number of connected pieces reported is that of the drawn mesh.
//   - vertices are on the surface to the solver's tolerance (|f − c| ≤ 10⁻⁹·max(1, |c|)), or rejected: a sign change
//     that the solver can only narrow to a point where |f − c| stays large is a jump or a pole, not a crossing, and the
//     tetrahedron is left out (counted as unresolved).
//   - a tetrahedron with a corner where f is undefined (not a finite number) is left out (counted as excluded), so the
//     surface stops short of the edge of f's domain by up to one cube.
// Bounded: n ≤ MAX.n and at most MAX.triangles triangles (beyond that the result is cut off and says so). The work is a
// generator that yields its progress after each layer of cubes, so a worker can report it and the page can run it in
// slices when no worker is available.
import { crossing } from './sample.js';

export const MAX = { n: 64, triangles: 300000 };
// the six tetrahedra of a cube, by corner (corner i is at (i & 1, (i >> 1) & 1, (i >> 2) & 1)), sharing diagonal 0–7
const TETS = [[0, 1, 3, 7], [0, 3, 2, 7], [0, 2, 6, 7], [0, 6, 4, 7], [0, 4, 5, 7], [0, 5, 1, 7]];
const ACCEPT_JUMP = 1e-6;   // a 'bracket' acceptance with |f − c| above this (relative) is a jump, not a crossing

export function* marchingTetrahedra(f, bounds, n, c, { maxTriangles = MAX.triangles } = {}) {
  n = Math.max(2, Math.min(MAX.n, Math.floor(n)));
  const N = n + 1, [x0, x1] = bounds.x, [y0, y1] = bounds.y, [z0, z1] = bounds.z;
  const hx = (x1 - x0) / n, hy = (y1 - y0) / n, hz = (z1 - z0) / n;
  const P = (i, j, k) => [x0 + i * hx, y0 + j * hy, z0 + k * hz];
  const vals = new Float64Array(N * N * N);
  const stats = { n, cubes: n * n * n, evaluations: 0, excluded: 0, unresolved: 0, triangles: 0, vertices: 0, maxResidual: 0, truncated: false, components: 0, plateau: 0 };
  // 1. values at the grid points (half of the progress)
  for (let k = 0; k < N; k++) {
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const v = f(P(i, j, k)); vals[(k * N + j) * N + i] = Number.isFinite(v) ? v - c : NaN; }
    stats.evaluations += N * N;
    if (k % 4 === 3) yield 0.5 * (k + 1) / N;
  }
  // 2. the tetrahedra, layer by layer
  const pos = [], idx = [], edgeVertex = new Map(), F = (p) => f(p);
  const tF = 1e-9 * Math.max(1, Math.abs(c));
  const vertexOn = (a, b) => {
    const key = a < b ? a * N * N * N + b : b * N * N * N + a;
    if (edgeVertex.has(key)) return edgeVertex.get(key);
    const pa = gridPoint(a), pb = gridPoint(b);
    const r = crossing(F, pa, pb, vals[a], vals[b], c);
    stats.evaluations += r ? r.evaluations : 0;
    let id = -1;
    // a jump: the bracket closed but |f − c| there is still comparable to its size at the edge's ends (3B.1: compared with
    // 10⁻⁶·max(1, |c|), absolute, which missed small jumps of a small f and rejected crossings of a large one)
    if (r && !(r.accepted === 'bracket' && r.residual > ACCEPT_JUMP * Math.max(Math.abs(vals[a]), Math.abs(vals[b])))) {
      id = pos.length / 3; pos.push(r.p[0], r.p[1], r.p[2]);
      if (r.residual > stats.maxResidual) stats.maxResidual = r.residual;
    }
    edgeVertex.set(key, id);
    return id;
  };
  const gridPoint = (g) => { const i = g % N, j = ((g - i) / N) % N, k = (g - i - j * N) / (N * N); return P(i, j, k); };
  const corner = (i, j, k, m) => ((k + ((m >> 2) & 1)) * N + j + ((m >> 1) & 1)) * N + i + (m & 1);
  const tri = (a, b, d, below, above) => {
    if (a < 0 || b < 0 || d < 0) return false;
    // orient the normal toward increasing f: from a corner below c toward one above it
    const A = [pos[3 * a], pos[3 * a + 1], pos[3 * a + 2]], B = [pos[3 * b], pos[3 * b + 1], pos[3 * b + 2]], D = [pos[3 * d], pos[3 * d + 1], pos[3 * d + 2]];
    const u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [D[0] - A[0], D[1] - A[1], D[2] - A[2]];
    const nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const pa = gridPoint(below), pb = gridPoint(above), dir = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]];
    if (nn[0] * dir[0] + nn[1] * dir[1] + nn[2] * dir[2] < 0) idx.push(a, d, b); else idx.push(a, b, d);
    return true;
  };
  outer: for (let k = 0; k < n; k++) {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      const g = [0, 1, 2, 3, 4, 5, 6, 7].map((m) => corner(i, j, k, m));
      if (g.some((x) => Number.isNaN(vals[x]))) { stats.excluded++; continue; }
      if (g.every((x) => vals[x] === 0)) stats.plateau++;
      for (const t of TETS) {
        const v = t.map((m) => g[m]), up = v.filter((x) => vals[x] > 0), dn = v.filter((x) => !(vals[x] > 0));
        if (!up.length || !dn.length) continue;
        let ok = true;
        if (up.length === 1 || dn.length === 1) {
          const lone = up.length === 1 ? up[0] : dn[0], rest = up.length === 1 ? dn : up;
          const e = rest.map((r) => vertexOn(lone, r));
          ok = tri(e[0], e[1], e[2], dn[0], up[0]);
        } else {
          const [p, q] = up, [r, s] = dn, e1 = vertexOn(p, r), e2 = vertexOn(p, s), e3 = vertexOn(q, s), e4 = vertexOn(q, r);
          ok = tri(e1, e2, e3, r, p) && tri(e1, e3, e4, r, p);
        }
        if (!ok) stats.unresolved++;
        if (idx.length / 3 >= maxTriangles) { stats.truncated = true; break outer; }
      }
    }
    yield 0.5 + 0.5 * (k + 1) / n;
  }
  // 3. vertex normals (sum of face normals) and connected pieces (union–find over shared vertices)
  const nv = pos.length / 3, nrm = new Float32Array(nv * 3), parent = new Int32Array(nv).map((_, i) => i);
  const find = (x) => { while (parent[x] !== x) { parent[x] = parent[parent[x]]; x = parent[x]; } return x; };
  for (let t = 0; t < idx.length; t += 3) {
    const [a, b, d] = [idx[t], idx[t + 1], idx[t + 2]];
    const u = [pos[3 * b] - pos[3 * a], pos[3 * b + 1] - pos[3 * a + 1], pos[3 * b + 2] - pos[3 * a + 2]], v = [pos[3 * d] - pos[3 * a], pos[3 * d + 1] - pos[3 * a + 1], pos[3 * d + 2] - pos[3 * a + 2]];
    const nn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    for (const w of [a, b, d]) { nrm[3 * w] += nn[0]; nrm[3 * w + 1] += nn[1]; nrm[3 * w + 2] += nn[2]; }
    const ra = find(a); parent[find(b)] = ra; parent[find(d)] = ra;
  }
  const roots = new Set();
  for (let w = 0; w < nv; w++) {
    const L = Math.hypot(nrm[3 * w], nrm[3 * w + 1], nrm[3 * w + 2]) || 1; nrm[3 * w] /= L; nrm[3 * w + 1] /= L; nrm[3 * w + 2] /= L;
  }
  for (let t = 0; t < idx.length; t++) roots.add(find(idx[t]));
  stats.triangles = idx.length / 3; stats.vertices = nv; stats.components = roots.size;
  return { positions: new Float32Array(pos), normals: nrm, indices: new Uint32Array(idx), stats, tF };
}

// Run the generator to the end (tests, and small grids).
export function levelSurface(f, bounds, n, c, opts) {
  const g = marchingTetrahedra(f, bounds, n, c, opts); let r;
  do r = g.next(); while (!r.done);
  return r.value;
}

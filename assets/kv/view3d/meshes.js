// Geometry for view3d, built on the CPU so that every drawing backend (OGL, three.js, Canvas 2D) draws exactly the
// same triangles and lines. Two kinds of object come out of here:
//   triangles: { kind: 'triangles', positions: Float32Array (xyz), normals: Float32Array, colors: Float32Array (rgb),
//                indices: Uint32Array, opacity }
//   lines:     { kind: 'lines', positions: Float32Array (pairs of xyz), colors: Float32Array (rgb per vertex) }
// Nothing here decides where a function is defined or continuous: the sampled grid says which cells may be drawn
// (calc/sample.js), and only those are meshed. What that decision does and does not guarantee is set out at the top
// of sample.js.

// Knovay colours: navy (low), Calculo green (middle), gold (high). Height is also shown by shading and by the
// contour lines, never by colour alone.
const RAMP = [[0x12, 0x30, 0x5a], [0x0e, 0x8a, 0x67], [0xf2, 0xb6, 0x32]].map((c) => c.map((x) => x / 255));
export function ramp(t) {
  t = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0.5));
  const s = t * 2, i = Math.min(1, Math.floor(s)), f = s - i, a = RAMP[i], b = RAMP[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
export const hex = (h) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const n = Math.hypot(a[0], a[1], a[2]); return n > 0 ? [a[0] / n, a[1] / n, a[2] / n] : [0, 0, 1]; };

// A sampled grid surface: grid = { nx, ny, points (Float64Array, nx·ny·3, NaN where undefined),
// cells (Uint8Array, (nx−1)(ny−1), 1 where the cell may be drawn) }. color(p) gives rgb for a point.
export function gridSurface(grid, { color = (p) => ramp(0.5), opacity = 1, normals = null } = {}) {
  const { nx, ny, points, cells } = grid;
  const used = new Int32Array(nx * ny).fill(-1), pos = [], col = [], nrm = [], idx = [];
  const P = (i) => [points[3 * i], points[3 * i + 1], points[3 * i + 2]];
  const vert = (i) => {
    if (used[i] >= 0) return used[i];
    const p = P(i); used[i] = pos.length / 3; pos.push(p[0], p[1], p[2]); col.push(...color(p));
    nrm.push(...(normals ? normals(i, p) : vertexNormal(i)));
    return used[i];
  };
  function vertexNormal(i) {
    // average of the normals of the drawn cells around the vertex
    const ix = i % nx, iy = (i - ix) / nx; let n = [0, 0, 0];
    for (const [cx, cy] of [[ix - 1, iy - 1], [ix, iy - 1], [ix - 1, iy], [ix, iy]]) {
      if (cx < 0 || cy < 0 || cx >= nx - 1 || cy >= ny - 1 || !cells[cy * (nx - 1) + cx]) continue;
      const a = P(cy * nx + cx), b = P(cy * nx + cx + 1), c = P((cy + 1) * nx + cx);
      const f = cross(sub(b, a), sub(c, a)); n = [n[0] + f[0], n[1] + f[1], n[2] + f[2]];
    }
    return norm(n);
  }
  for (let cy = 0; cy < ny - 1; cy++) for (let cx = 0; cx < nx - 1; cx++) {
    if (!cells[cy * (nx - 1) + cx]) continue;
    const a = cy * nx + cx, b = a + 1, c = a + nx, d = c + 1;
    const va = vert(a), vb = vert(b), vc = vert(c), vd = vert(d);
    idx.push(va, vb, vd, va, vd, vc);
  }
  return triangles(pos, nrm, col, idx, opacity);
}

function triangles(pos, nrm, col, idx, opacity = 1) {
  return { kind: 'triangles', positions: new Float32Array(pos), normals: new Float32Array(nrm), colors: new Float32Array(col), indices: new Uint32Array(idx), opacity };
}

// A flat parallelogram: centre p, edge vectors u and v (full lengths), one colour.
export function patch(p, u, v, { color = [0.45, 0.62, 0.86], opacity = 0.7, n = 8 } = {}) {
  const pos = [], nrm = [], col = [], idx = [], nn = norm(cross(u, v));
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
    const a = i / n - 0.5, b = j / n - 0.5;
    pos.push(p[0] + a * u[0] + b * v[0], p[1] + a * u[1] + b * v[1], p[2] + a * u[2] + b * v[2]); nrm.push(...nn); col.push(...color);
  }
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * (n + 1) + i; idx.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1); }
  return triangles(pos, nrm, col, idx, opacity);
}

// Tubes along polylines (curves). pieces: arrays of [x, y, z]; a curve that is undefined or jumps somewhere comes
// as separate pieces and is drawn as separate tubes.
export function tubes(pieces, { radius = 0.03, sides = 8, color = hex('#c2410c'), colorAt = null } = {}) {
  const pos = [], nrm = [], col = [], idx = [];
  for (const pts of pieces) {
    if (pts.length < 2) continue;
    // parallel transport of a normal along the polyline, so the tube does not twist
    let prevT = norm(sub(pts[1], pts[0]));
    let N = norm(cross(prevT, Math.abs(prevT[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]));
    const base = pos.length / 3;
    for (let k = 0; k < pts.length; k++) {
      const T = norm(sub(pts[Math.min(k + 1, pts.length - 1)], pts[Math.max(k - 1, 0)]));
      const b = cross(prevT, T), bl = Math.hypot(...b);
      if (bl > 1e-9) {   // rotate N by the turn from prevT to T (Rodrigues)
        const ax = [b[0] / bl, b[1] / bl, b[2] / bl], ang = Math.atan2(bl, prevT[0] * T[0] + prevT[1] * T[1] + prevT[2] * T[2]);
        const c = Math.cos(ang), s = Math.sin(ang), d = ax[0] * N[0] + ax[1] * N[1] + ax[2] * N[2], x = cross(ax, N);
        N = norm([N[0] * c + x[0] * s + ax[0] * d * (1 - c), N[1] * c + x[1] * s + ax[1] * d * (1 - c), N[2] * c + x[2] * s + ax[2] * d * (1 - c)]);
      }
      prevT = T;
      const B = cross(T, N), rgb = colorAt ? colorAt(k / (pts.length - 1), pts[k]) : color;
      for (let s = 0; s < sides; s++) {
        const a = (s / sides) * Math.PI * 2, ca = Math.cos(a), sa = Math.sin(a);
        const dir = [N[0] * ca + B[0] * sa, N[1] * ca + B[1] * sa, N[2] * ca + B[2] * sa];
        pos.push(pts[k][0] + radius * dir[0], pts[k][1] + radius * dir[1], pts[k][2] + radius * dir[2]); nrm.push(...dir); col.push(...rgb);
      }
    }
    for (let k = 0; k < pts.length - 1; k++) for (let s = 0; s < sides; s++) {
      const a = base + k * sides + s, b = base + k * sides + ((s + 1) % sides), c = a + sides, d = b + sides;
      idx.push(a, b, d, a, d, c);
    }
  }
  return triangles(pos, nrm, col, idx, 1);
}

// Arrows from origins along vectors (already scaled to the lengths to draw). colors: one rgb per arrow, or one for all.
export function arrows(list, { shaft = 0.018, head = 0.06, headLength = 0.16, sides = 8, color = hex('#12305a'), colorOf = null } = {}) {
  const pos = [], nrm = [], col = [], idx = [];
  for (let i = 0; i < list.length; i++) {
    const { origin: o, vector: v } = list[i]; const L = Math.hypot(v[0], v[1], v[2]);
    if (!(L > 1e-9)) continue;
    const T = [v[0] / L, v[1] / L, v[2] / L], N = norm(cross(T, Math.abs(T[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), B = cross(T, N);
    const hl = Math.min(headLength, L * 0.45), sl = L - hl, rgb = colorOf ? colorOf(i) : color;
    const ring = (center, r, normalFor) => { const start = pos.length / 3; for (let s = 0; s < sides; s++) { const a = (s / sides) * Math.PI * 2, d = [N[0] * Math.cos(a) + B[0] * Math.sin(a), N[1] * Math.cos(a) + B[1] * Math.sin(a), N[2] * Math.cos(a) + B[2] * Math.sin(a)]; pos.push(center[0] + r * d[0], center[1] + r * d[1], center[2] + r * d[2]); nrm.push(...normalFor(d)); col.push(...rgb); } return start; };
    const at = (s) => [o[0] + T[0] * s, o[1] + T[1] * s, o[2] + T[2] * s];
    const r0 = ring(at(0), shaft, (d) => d), r1 = ring(at(sl), shaft, (d) => d);
    for (let s = 0; s < sides; s++) { const a = r0 + s, b = r0 + (s + 1) % sides, c = r1 + s, d = r1 + (s + 1) % sides; idx.push(a, b, d, a, d, c); }
    const coneN = (d) => norm([d[0] * 0.8 + T[0] * 0.6, d[1] * 0.8 + T[1] * 0.6, d[2] * 0.8 + T[2] * 0.6]);
    const r2 = ring(at(sl), head, coneN), tip = pos.length / 3; pos.push(...at(L)); nrm.push(...T); col.push(...rgb);
    for (let s = 0; s < sides; s++) idx.push(r2 + s, r2 + (s + 1) % sides, tip);
  }
  return triangles(pos, nrm, col, idx, 1);
}

// Straight segments: pairs [[a, b], ...] with one colour, or { color } per segment.
// Arrows as lines (for the Canvas 2D fallback, where many small cones and tubes are slow): a shaft and four short
// strokes forming the head. Same origins, directions, lengths and colours as arrows().
export function arrowLines(list, { headLength = 0.16, color = hex('#12305a'), colorOf = null } = {}) {
  const pairs = [];
  for (let i = 0; i < list.length; i++) {
    const { origin: o, vector: v } = list[i], L = Math.hypot(v[0], v[1], v[2]);
    if (!(L > 1e-9)) continue;
    const T = [v[0] / L, v[1] / L, v[2] / L], N = norm(cross(T, Math.abs(T[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), B = cross(T, N);
    const hl = Math.min(headLength, L * 0.45), tip = [o[0] + v[0], o[1] + v[1], o[2] + v[2]], c = colorOf ? colorOf(i) : color;
    pairs.push(Object.assign([o, tip], { color: c }));
    for (const d of [N, B, [-N[0], -N[1], -N[2]], [-B[0], -B[1], -B[2]]]) pairs.push(Object.assign([tip, [tip[0] - T[0] * hl + d[0] * hl * 0.4, tip[1] - T[1] * hl + d[1] * hl * 0.4, tip[2] - T[2] * hl + d[2] * hl * 0.4]], { color: c }));
  }
  return segments(pairs, { color });
}
export function segments(pairs, { color = [0.55, 0.6, 0.68] } = {}) {
  const pos = [], col = [];
  for (const s of pairs) { const [a, b] = s, c = s.color || color; pos.push(...a, ...b); col.push(...c, ...c); }
  return { kind: 'lines', positions: new Float32Array(pos), colors: new Float32Array(col) };
}
export function polylines(pieces, opts = {}) {
  const pairs = [];
  for (const pts of pieces) for (let k = 0; k + 1 < pts.length; k++) pairs.push([pts[k], pts[k + 1]]);
  return segments(pairs, opts);
}

// Axes through the origin (or the box's nearest point to it), each with its positive half darker than its negative
// half, plus the floor grid at the box's bottom. The axis names are drawn by the overlay as text.
export function axesAndFloor(bounds, { floor = true, step = 1 } = {}) {
  const pairs = [], pos = [0.1, 0.12, 0.16], neg = [0.62, 0.66, 0.72], grid = [0.86, 0.88, 0.91];
  const o = ['x', 'y', 'z'].map((k) => Math.max(bounds[k][0], Math.min(bounds[k][1], 0)));
  ['x', 'y', 'z'].forEach((k, i) => {
    const a = o.slice(), b = o.slice(), c = o.slice(); a[i] = bounds[k][0]; c[i] = bounds[k][1];
    if (b[i] > a[i]) pairs.push(Object.assign([a, b], { color: neg }));
    if (c[i] > b[i]) pairs.push(Object.assign([b, c], { color: pos }));
  });
  if (floor) {
    const z = bounds.z[0];
    for (let x = Math.ceil(bounds.x[0] / step) * step; x <= bounds.x[1] + 1e-9; x += step) pairs.push(Object.assign([[x, bounds.y[0], z], [x, bounds.y[1], z]], { color: grid }));
    for (let y = Math.ceil(bounds.y[0] / step) * step; y <= bounds.y[1] + 1e-9; y += step) pairs.push(Object.assign([[bounds.x[0], y, z], [bounds.x[1], y, z]], { color: grid }));
  }
  return segments(pairs);
}

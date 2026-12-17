// Geometry for view3d, built on the CPU so that every drawing backend (OGL, three.js, Canvas 2D) draws exactly the
// same triangles and lines. Two kinds of object come out of here:
//   triangles: { kind: 'triangles', positions: Float32Array (xyz), normals: Float32Array, colors: Float32Array (rgb),
//                indices: Uint32Array, opacity }
//   lines:     { kind: 'lines', positions: Float32Array (pairs of xyz), colors: Float32Array (rgb per vertex) }
// Nothing here decides where a function is defined or continuous: the sampled grid says which cells may be drawn
// (calc/sample.js), and only those are meshed. What that decision does and does not guarantee is set out at the top
// of sample.js.

// Knovay colours: navy (low), through teal and Calculo green, to gold (high). Height is also shown by shading and by
// the contour lines, never by colour alone. 3B.1 (the owner found the old surfaces "plastic"): the stops are blended in
// OKLab, a perceptual colour space, instead of straight RGB, so the ramp no longer passes through dark muddy olive; its
// lightness rises evenly from low to high, so height also reads in greyscale.
const RAMP_STOPS = ['#1d3d6b', '#1f7586', '#249b78', '#9fbf58', '#efc04f'];
const toLin = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4), toSrgb = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055);
function oklab(hexc) {
  const n = parseInt(hexc.slice(1), 16), [r, g, b] = [n >> 16 & 255, n >> 8 & 255, n & 255].map((x) => toLin(x / 255));
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b), m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b), q = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * q, 1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * q, 0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * q];
}
function fromOklab([L, A, B]) {
  const l = (L + 0.3963377774 * A + 0.2158037573 * B) ** 3, m = (L - 0.1055613458 * A - 0.0638541728 * B) ** 3, q = (L - 0.0894841775 * A - 1.2914855480 * B) ** 3;
  return [4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * q, -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * q, -0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * q].map((x) => Math.max(0, Math.min(1, toSrgb(Math.max(0, x)))));
}
const RAMP_N = 256, RAMP_LUT = (() => {
  const lab = RAMP_STOPS.map(oklab), out = [];
  for (let k = 0; k <= RAMP_N; k++) {
    const s = (k / RAMP_N) * (lab.length - 1), i = Math.min(lab.length - 2, Math.floor(s)), f = s - i, a = lab[i], b = lab[i + 1];
    out.push(fromOklab([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]));
  }
  return out;
})();
export function ramp(t) {
  t = Math.max(0, Math.min(1, Number.isFinite(t) ? t : 0.5));
  const s = t * RAMP_N, i = Math.min(RAMP_N - 1, Math.floor(s)), f = s - i, a = RAMP_LUT[i], b = RAMP_LUT[i + 1];
  return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f];
}
export const hex = (h) => { const n = parseInt(h.replace('#', ''), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm = (a) => { const n = Math.hypot(a[0], a[1], a[2]); return n > 0 ? [a[0] / n, a[1] / n, a[2] / n] : [0, 0, 1]; };

// Mesh lines (3B.1): thin lines along every k-th row and column of a surface's grid, in a darker shade of the surface's
// own colour, like the mesh on a printed figure. They show the shape as the view turns and replace the smooth
// "plastic" look. A segment is drawn only where a drawn cell touches it. The lines ride with the surface object
// (obj.mesh); the view adds them beside it, and WebGL draws the surface slightly behind its lines (polygon offset).
const MESH_TARGET = 12, MESH_SHADE = 0.56;
function meshLines(cols, rows, vertexOf, drawnLeft, drawnRight, colorOf) {
  const pos = [], col = [], ki = Math.max(1, Math.round((cols - 1) / MESH_TARGET)), kj = Math.max(1, Math.round((rows - 1) / MESH_TARGET));
  const seg = (a, b) => { const pa = vertexOf(a[0], a[1]), pb = vertexOf(b[0], b[1]); if (!pa || !pb) return; pos.push(...pa, ...pb); const ca = colorOf(pa), cb = colorOf(pb); col.push(...ca.map((x) => x * MESH_SHADE), ...cb.map((x) => x * MESH_SHADE)); };
  const lines = (n, k) => { const out = []; for (let i = 0; i < n; i += k) out.push(i); if (out[out.length - 1] !== n - 1) out.push(n - 1); return out; };
  for (const j of lines(rows, kj)) for (let i = 0; i + 1 < cols; i++) if (drawnLeft(i, j - 1) || drawnLeft(i, j)) seg([i, j], [i + 1, j]);
  for (const i of lines(cols, ki)) for (let j = 0; j + 1 < rows; j++) if (drawnRight(i - 1, j) || drawnRight(i, j)) seg([i, j], [i, j + 1]);
  return pos.length ? { kind: 'lines', positions: new Float32Array(pos), colors: new Float32Array(col), onSurface: true } : null;
}

// A sampled grid surface: grid = { nx, ny, points (Float64Array, nx·ny·3, NaN where undefined),
// cells (Uint8Array, (nx−1)(ny−1), 1 where the cell may be drawn) }. color(p) gives rgb for a point.
// clipZ: [zmin, zmax]. A cell left out only because it reaches beyond the z-window (kind CLIPPED, all four corners
// finite: it passed every domain and continuity test) is cut at the window's planes instead, so the surface ends in a
// clean edge at z = zmin or zmax rather than a ragged one. The cut follows the cell's two flat triangles.
export function gridSurface(grid, { color = (p) => ramp(0.5), opacity = 1, normals = null, clipZ = null, mesh = true } = {}) {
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
  if (clipZ && grid.kinds) {
    const [z0, z1] = clipZ;
    const cut = (poly, keep, zc) => {   // Sutherland–Hodgman against one plane z = zc
      const out = [];
      for (let k = 0; k < poly.length; k++) {
        const A = poly[k], B = poly[(k + 1) % poly.length], ka = keep(A[2]), kb = keep(B[2]);
        if (ka) out.push(A);
        if (ka !== kb) { const t = (zc - A[2]) / (B[2] - A[2]); out.push([A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, zc]); }
      }
      return out;
    };
    for (let cy = 0; cy < ny - 1; cy++) for (let cx = 0; cx < nx - 1; cx++) {
      const c = cy * (nx - 1) + cx; if (cells[c] || grid.kinds[c] !== 4) continue;
      const a = cy * nx + cx, b = a + 1, cc = a + nx, d = cc + 1;
      if (![a, b, cc, d].every((i) => Number.isFinite(points[3 * i + 2]))) continue;
      for (const tri of [[a, b, d], [a, d, cc]]) {
        let poly = tri.map(P);
        poly = cut(poly, (z) => z >= z0, z0); if (poly.length < 3) continue;
        poly = cut(poly, (z) => z <= z1, z1); if (poly.length < 3) continue;
        const fn = norm(cross(sub(poly[1], poly[0]), sub(poly[2], poly[0]))), up = fn[2] < 0 ? fn.map((x) => -x) : fn, base = pos.length / 3;
        for (const q of poly) { pos.push(q[0], q[1], q[2]); nrm.push(...up); col.push(...color(q)); }
        for (let k = 1; k + 1 < poly.length; k++) idx.push(base, base + k, base + k + 1);
      }
    }
  }
  const out = triangles(pos, nrm, col, idx, opacity);
  if (mesh && opacity >= 1 && idx.length) {
    const drawn = (cx, cy) => cx >= 0 && cy >= 0 && cx < nx - 1 && cy < ny - 1 && !!cells[cy * (nx - 1) + cx];
    out.mesh = meshLines(nx, ny, (i, j) => (used[j * nx + i] >= 0 ? P(j * nx + i) : null), drawn, drawn, color);
  }
  return out;
}

function triangles(pos, nrm, col, idx, opacity = 1) {
  return { kind: 'triangles', positions: new Float32Array(pos), normals: new Float32Array(nrm), colors: new Float32Array(col), indices: new Uint32Array(idx), opacity };
}

// A mesh given as positions, normals and indices (level surfaces from calc/isosurface.js), in one colour, or coloured
// per vertex by color(p).
export function indexedMesh(positions, normals, indices, { color = [0.45, 0.62, 0.86], opacity = 1, colorAt = null } = {}) {
  const n = positions.length / 3, col = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { const c = colorAt ? colorAt([positions[3 * i], positions[3 * i + 1], positions[3 * i + 2]]) : color; col[3 * i] = c[0]; col[3 * i + 1] = c[1]; col[3 * i + 2] = c[2]; }
  return { kind: 'triangles', positions: Float32Array.from(positions), normals: Float32Array.from(normals), colors: col, indices: Uint32Array.from(indices), opacity };
}

// A parametric surface p(u, v) on a grid of nu × nv cells, for surfaces drawn from exact parametrizations (quadrics,
// coordinate surfaces). A cell is left out when one of its corners is not a finite point or lies outside the box,
// so a surface is cut at the window (with a jagged edge up to one cell wide) and never drawn beyond it.
export function paramSurface(p, [u0, u1], [v0, v1], nu, nv, { box = null, color = [0.45, 0.62, 0.86], colorAt = null, opacity = 1, mesh = true } = {}) {
  const pts = [], ok = [];
  const inBox = (q) => !box || (q[0] >= box.x[0] - 1e-9 && q[0] <= box.x[1] + 1e-9 && q[1] >= box.y[0] - 1e-9 && q[1] <= box.y[1] + 1e-9 && q[2] >= box.z[0] - 1e-9 && q[2] <= box.z[1] + 1e-9);
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const q = p(u0 + (u1 - u0) * i / nu, v0 + (v1 - v0) * j / nv); pts.push(q); ok.push(q.every(Number.isFinite) && inBox(q)); }
  const used = new Int32Array(pts.length).fill(-1), pos = [], nrm = [], col = [], idx = [];
  const at = (i, j) => j * (nu + 1) + i;
  const normalAt = (i, j) => {
    const a = pts[at(Math.min(i + 1, nu), j)], b = pts[at(Math.max(i - 1, 0), j)], c = pts[at(i, Math.min(j + 1, nv))], d = pts[at(i, Math.max(j - 1, 0))];
    return norm(cross(sub(a, b), sub(c, d)));
  };
  const vert = (i, j) => { const k = at(i, j); if (used[k] >= 0) return used[k]; used[k] = pos.length / 3; const q = pts[k]; pos.push(q[0], q[1], q[2]); nrm.push(...normalAt(i, j)); col.push(...(colorAt ? colorAt(q) : color)); return used[k]; };
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    if (!(ok[at(i, j)] && ok[at(i + 1, j)] && ok[at(i, j + 1)] && ok[at(i + 1, j + 1)])) continue;
    const a = vert(i, j), b = vert(i + 1, j), c = vert(i, j + 1), d = vert(i + 1, j + 1);
    idx.push(a, b, d, a, d, c);
  }
  const out = triangles(pos, nrm, col, idx, opacity);
  if (mesh && opacity >= 1 && idx.length) {
    const drawn = (i, j) => i >= 0 && j >= 0 && i < nu && j < nv && ok[at(i, j)] && ok[at(i + 1, j)] && ok[at(i, j + 1)] && ok[at(i + 1, j + 1)];
    out.mesh = meshLines(nu + 1, nv + 1, (i, j) => (used[at(i, j)] >= 0 ? pts[at(i, j)] : null), drawn, drawn, (q) => (colorAt ? colorAt(q) : color));
  }
  return out;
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

// Columns (Milestone 3C): boxes standing on z = 0 (or hanging below it), for Riemann sums. list: [{ x: [x0, x1],
// y: [y0, y1], h }], coloured by colorOf(item); each box has its own flat faces and dark edges as mesh lines.
export function columns(list, { colorOf = () => [0.45, 0.62, 0.86], opacity = 1, edge = [0.1, 0.13, 0.2] } = {}) {
  const pos = [], nrm = [], col = [], idx = [], pairs = [];
  const quad = (a, b, c, d, n, k) => { const base = pos.length / 3; for (const q of [a, b, c, d]) { pos.push(...q); nrm.push(...n); col.push(...k); } idx.push(base, base + 1, base + 2, base, base + 2, base + 3); };
  for (const it of list) {
    const [x0, x1] = it.x, [y0, y1] = it.y, z0 = Math.min(0, it.h), z1 = Math.max(0, it.h), k = colorOf(it);
    if (!(Number.isFinite(z0) && Number.isFinite(z1))) continue;
    const P = (x, y, z) => [x, y, z];
    quad(P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1), [0, 0, 1], k);
    quad(P(x0, y0, z0), P(x0, y1, z0), P(x1, y1, z0), P(x1, y0, z0), [0, 0, -1], k);
    quad(P(x0, y0, z0), P(x1, y0, z0), P(x1, y0, z1), P(x0, y0, z1), [0, -1, 0], k);
    quad(P(x1, y1, z0), P(x0, y1, z0), P(x0, y1, z1), P(x1, y1, z1), [0, 1, 0], k);
    quad(P(x0, y1, z0), P(x0, y0, z0), P(x0, y0, z1), P(x0, y1, z1), [-1, 0, 0], k);
    quad(P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1), [1, 0, 0], k);
    const c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    for (let i = 0; i < 4; i++) { const [a, b] = [c[i], c[(i + 1) % 4]]; pairs.push([[...a, z1], [...b, z1]], [[...a, z0], [...b, z0]]); pairs.push([[...a, z0], [...a, z1]]); }
  }
  const out = triangles(pos, nrm, col, idx, opacity);
  if (pairs.length && opacity >= 1) out.mesh = segments(pairs, { color: edge });
  return out;
}

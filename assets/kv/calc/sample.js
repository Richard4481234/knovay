// Sampling functions for drawing, without joining what the mathematics separates (Milestone 3A.0).
//
// A sampled cell, segment or arrow is drawn only when the function is defined at its corners and, along each edge,
// behaves continuously. "Continuously" is tested, not assumed: an edge whose two values differ a lot is bisected,
// always following the half that changes more. For a continuous function the change shrinks by about half at every
// step; across a jump (floor x, a piecewise definition) it stays the same size, and across an asymptote (tan x,
// 1/x) it grows. Those edges, and any edge with an undefined point inside it, are not drawn, so no surface, contour
// or curve bridges a gap or a jump. This is a test on samples: a feature narrower than the finest bisection
// (1/64 of a grid step) can still be missed, and the pages say that the picture may miss narrow features.
//
// Functions are plain JS functions of an array point, returning NaN where undefined (sym.compileFloat does that).

const LEVELS = 6;

// Is f continuous along the segment a→b (as far as sampling can tell)? fa, fb: values at the ends. scale: the size
// of a change that matters in the picture. Returns true, or false for a jump, an asymptote or an undefined point.
export function continuousOn(f, a, b, fa, fb, scale) {
  let lo = a, hi = b, flo = fa, fhi = fb, d0 = Math.abs(fb - fa), d = d0;
  if (d0 <= 1e-3 * scale) return true;
  for (let k = 0; k < LEVELS; k++) {
    const m = lo.map((x, i) => (x + hi[i]) / 2), fm = f(m);
    if (!Number.isFinite(fm)) return false;
    const d1 = Math.abs(fm - flo), d2 = Math.abs(fhi - fm);
    if (d1 >= d2) { hi = m; fhi = fm; d = d1; } else { lo = m; flo = fm; d = d2; }
    if (d <= 1e-3 * scale) return true;
  }
  return d < 0.5 * d0 || d <= 2e-3 * scale;   // still more than half the original change after 64× refinement: a jump
}

// A grid over [x0, x1] × [y0, y1] for z = f(x, y).
//   n: cells per side. zWindow: [zmin, zmax]; a cell with a corner outside it is not drawn, and is counted in
//   clipped, so the page can say so.
// Returns { nx, ny, points (xyz, NaN where undefined), values, cells (1 = draw), clipped, undefinedCells, broken }.
export function sampleGraph(f, { x: [x0, x1], y: [y0, y1] }, n = 48, { zWindow = null } = {}) {
  const nx = n + 1, ny = n + 1, points = new Float64Array(nx * ny * 3), values = new Float64Array(nx * ny);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = x0 + (x1 - x0) * i / n, y = y0 + (y1 - y0) * j / n, z = f([x, y]), k = j * nx + i;
    values[k] = z; points[3 * k] = x; points[3 * k + 1] = y; points[3 * k + 2] = z;
  }
  const finite = [...values].filter(Number.isFinite);
  const scale = zWindow ? zWindow[1] - zWindow[0] : finite.length ? Math.max(1e-9, Math.max(...finite) - Math.min(...finite)) : 1;
  const cells = new Uint8Array(n * n); let clipped = 0, undefinedCells = 0, broken = 0;
  const edgeMemo = new Map();
  const edgeOK = (ka, kb) => {
    const key = ka < kb ? ka * 1e7 + kb : kb * 1e7 + ka;
    if (edgeMemo.has(key)) return edgeMemo.get(key);
    const pa = [points[3 * ka], points[3 * ka + 1]], pb = [points[3 * kb], points[3 * kb + 1]];
    const ok = continuousOn(f, pa, pb, values[ka], values[kb], scale); edgeMemo.set(key, ok); return ok;
  };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const a = j * nx + i, b = a + 1, c = a + nx, d = c + 1, vs = [values[a], values[b], values[c], values[d]];
    if (vs.some((v) => !Number.isFinite(v))) { undefinedCells++; continue; }
    if (zWindow && vs.some((v) => v < zWindow[0] || v > zWindow[1])) { clipped++; continue; }
    if (!(edgeOK(a, b) && edgeOK(c, d) && edgeOK(a, c) && edgeOK(b, d))) { broken++; continue; }
    // the cell's centre too: a hole or spike strictly inside a cell
    const fc = f([(points[3 * a] + points[3 * d]) / 2, (points[3 * a + 1] + points[3 * d + 1]) / 2]);
    if (!Number.isFinite(fc)) { undefinedCells++; continue; }
    cells[j * n + i] = 1;
  }
  return { nx, ny, points, values, cells, clipped, undefinedCells, broken, scale };
}

// Contour lines of a sampled graph at the given levels, by marching squares on the cells that are drawn. Each
// crossing is refined on its edge by bisection on f itself (not by linear interpolation alone), and an ambiguous
// (saddle) cell is resolved by the value of f at the cell's centre. Segments are [[x, y], [x, y]] per level.
export function contours(f, grid, levels) {
  const { nx, points, values, cells } = grid, n = nx - 1, out = levels.map(() => []);
  const P = (k) => [points[3 * k], points[3 * k + 1]];
  const cross = (ka, kb, c) => {
    let a = P(ka), b = P(kb), fa = values[ka] - c, fb = values[kb] - c;
    for (let it = 0; it < 40; it++) {
      const t = fa / (fa - fb), m = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], fm = f(m) - c;   // regula falsi step
      if (!Number.isFinite(fm) || Math.abs(fm) <= 1e-10 * Math.max(1, Math.abs(c))) return m;
      if ((fm < 0) === (fa < 0)) { a = m; fa = fm; } else { b = m; fb = fm; }
      if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 1e-12) return m;
    }
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  levels.forEach((c, li) => {
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      if (!cells[j * n + i]) continue;
      const k = [j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i];   // counter-clockwise
      const above = k.map((q) => values[q] >= c);
      const edges = [];
      for (let e = 0; e < 4; e++) { const p = k[e], q = k[(e + 1) % 4]; if (above[e] !== above[(e + 1) % 4]) edges.push([e, cross(p, q, c)]); }
      if (edges.length === 2) out[li].push([edges[0][1], edges[1][1]]);
      else if (edges.length === 4) {
        const centre = f([(points[3 * k[0]] + points[3 * k[2]]) / 2, (points[3 * k[0] + 1] + points[3 * k[2] + 1]) / 2]);
        // corners 0 and 2 on the same side; if the centre agrees with corner 0, the region joins 0 and 2 across the
        // centre, so the curves separate corners 1 and 3
        const join02 = (centre >= c) === above[0];
        const [e0, e1, e2, e3] = edges.map((x) => x[1]);
        if (join02) { out[li].push([e0, e1]); out[li].push([e2, e3]); } else { out[li].push([e3, e0]); out[li].push([e1, e2]); }
      }
    }
  });
  return out;
}
// Number of separate pieces of a set of segments (endpoints closer than tol are the same point).
export function pieces(segs, tol = 1e-7) {
  const parent = new Map(), find = (a) => { while (parent.get(a) !== a) { parent.set(a, parent.get(parent.get(a))); a = parent.get(a); } return a; };
  const id = (p) => { const k = `${Math.round(p[0] / tol)},${Math.round(p[1] / tol)}`; if (!parent.has(k)) parent.set(k, k); return k; };
  for (const [a, b] of segs) { const ra = find(id(a)), rb = find(id(b)); if (ra !== rb) parent.set(ra, rb); }
  return new Set([...parent.keys()].map(find)).size;
}

// A parametric curve r(t) (r returns [x, y, z] or NaN components where undefined), sampled adaptively: start with
// 64 pieces, split where the turn between chords exceeds 3° or a chord is longer than maxChord, up to maxPoints.
// The result is a list of pieces: a point where r is undefined, or a jump, starts a new piece.
export function sampleCurve(r, [a, b], { maxChord = 0.1, maxPoints = 4096, scale = 1, box = null } = {}) {
  const ok = (p) => p && p.every(Number.isFinite);
  let ts = []; for (let i = 0; i <= 64; i++) ts.push(a + (b - a) * i / 64);
  let pts = ts.map(r);
  for (let pass = 0; pass < 8 && ts.length < maxPoints; pass++) {
    const nts = [ts[0]], npts = [pts[0]]; let changed = false;
    for (let i = 1; i < ts.length; i++) {
      const p = pts[i - 1], q = pts[i], o = pts[i - 2], len = ok(p) && ok(q) ? Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) : 0;
      let split = ok(p) && ok(q) && len > maxChord;
      if (!split && o && ok(o) && ok(p) && ok(q)) {
        const u = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]];
        const cos = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / ((Math.hypot(...u) * Math.hypot(...v)) || 1);
        split = cos < Math.cos(3 * Math.PI / 180);
      }
      if (split && nts.length + (ts.length - i) < maxPoints) { const tm = (ts[i - 1] + ts[i]) / 2; nts.push(tm); npts.push(r(tm)); changed = true; }
      nts.push(ts[i]); npts.push(q);
    }
    ts = nts; pts = npts; if (!changed) break;
  }
  // Break at undefined points and at jumps (the halving test of continuousOn on each coordinate), and, given a box,
  // where the curve leaves it (cut at the box's edge, so a curve near an asymptote stops at the window).
  const inBox = (p) => !box || ['x', 'y', 'z'].every((k, i) => p[i] >= box[k][0] - 1e-9 && p[i] <= box[k][1] + 1e-9);
  const toEdge = (a, b) => {   // the point where the chord from a (inside) to b (outside) crosses the box
    let t = 1; ['x', 'y', 'z'].forEach((k, i) => { for (const lim of box[k]) { const d = b[i] - a[i]; if (d) { const s = (lim - a[i]) / d; if (s > 0 && s < t && (d > 0 ? b[i] > lim : b[i] < lim)) t = s; } } });
    return a.map((x, i) => x + (b[i] - x) * t);
  };
  const out = []; let cur = []; let outside = 0;
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i];
    if (!ok(p)) { if (cur.length > 1) out.push(cur); cur = []; continue; }
    if (cur.length) {
      const q = cur[cur.length - 1], t0 = ts[i - 1], t1 = ts[i];
      const jumpy = [0, 1, 2].some((c) => !continuousOn((t) => { const s = r(t[0]); return ok(s) ? s[c] : NaN; }, [t0], [t1], q[c], p[c], scale));
      if (jumpy) { if (cur.length > 1) out.push(cur); cur = []; }
    }
    if (!inBox(p)) {
      outside++;
      if (cur.length) { cur.push(toEdge(cur[cur.length - 1], p)); if (cur.length > 1) out.push(cur); cur = []; }
      continue;
    }
    if (!cur.length && i > 0 && ok(pts[i - 1]) && !inBox(pts[i - 1])) cur.push(toEdge(p, pts[i - 1]));
    cur.push(p);
  }
  if (cur.length > 1) out.push(cur);
  out.outside = outside;
  return out;
}

// A vector field on a grid of n³ points (or n² when nz = 1). F returns [P, Q, R] or NaN components where undefined.
// Lengths are scaled so that the longest arrow is about 0.9 of the grid spacing; scale says by how much, so the page
// can state it. Undefined points get no arrow.
export function sampleField(F, bounds, n = 7, { nz = n } = {}) {
  const pts = [], step = Math.min(...['x', 'y', 'z'].map((k) => (bounds[k][1] - bounds[k][0]) / (k === 'z' && nz === 1 ? 1 : n - 1)));
  const at = (k, i, m) => (m === 1 ? (bounds[k][0] + bounds[k][1]) / 2 : bounds[k][0] + (bounds[k][1] - bounds[k][0]) * i / (m - 1));
  let maxLen = 0, undefinedPoints = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < nz; k++) {
    const p = [at('x', i, n), at('y', j, n), at('z', k, nz)], v = F(p);
    if (!v || !v.every(Number.isFinite)) { undefinedPoints++; continue; }
    const L = Math.hypot(...v); maxLen = Math.max(maxLen, L); pts.push({ origin: p, value: v, length: L });
  }
  const scale = maxLen > 0 ? (0.9 * step) / maxLen : 1;
  return { arrows: pts.map((a) => ({ origin: a.origin, vector: a.value.map((c) => c * scale), length: a.length })), scale, maxLength: maxLen, undefinedPoints };
}

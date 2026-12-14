// view3d fallback backend: Canvas 2D, used when WebGL is unavailable, fails, or cannot be restored after a context
// loss. It draws the same triangles and lines as the WebGL backends, with the same lighting, but sorts whole
// primitives back to front (the painter's algorithm) instead of using a depth buffer. Where two surfaces cross, a
// triangle can be partly in front of and partly behind another, so crossings may be drawn inexactly; the core says
// so on the page. Numbers and descriptions never come from the picture, so they are unaffected.
//
// Version 2 (3A continuation, section 9), for speed: no closure or colour string per primitive per frame (colours are
// cached), primitives sorted through typed arrays, and consecutive primitives of the same style drawn as one path.
// Line objects may also carry:
//   overlay: true   drawn after everything else, in one path per colour, without depth sorting: cheap, but such lines
//                   show through surfaces in front of them. Pages that use it say so (contour lines).
//   width, halo     line width in CSS pixels; halo draws the line in short runs sorted by depth, each over a wider
//                   white stroke, so where a curve crosses itself the strand in front shows a gap in the one behind
//                   (as far as sorting runs by depth can tell).
import { shade } from './shaders.js';

export const NAME = 'canvas', VERSION = '2';

export function createBackend(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas 2D is not available');
  const items = new Map();
  let dpr = 1, W = 1, H = 1;
  const add = (id, obj) => { items.set(id, obj); };
  const remove = (id) => items.delete(id);
  const styles = new Map();   // colour key → CSS string, shared by every frame
  const style = (r, g, b, a) => {
    const R = Math.max(0, Math.min(255, Math.round(r * 255))), G = Math.max(0, Math.min(255, Math.round(g * 255))), B = Math.max(0, Math.min(255, Math.round(b * 255))), A = Math.round(a * 100);
    const key = ((R * 256 + G) * 256 + B) * 101 + A;
    let s = styles.get(key);
    if (!s) { if (styles.size > 50000) styles.clear(); s = A >= 100 ? `rgb(${R},${G},${B})` : `rgba(${R},${G},${B},${A / 100})`; styles.set(key, s); }
    return s;
  };
  // per-frame buffers, grown as needed
  let cap = 0, depth = null, ref = null, sty = [];
  const grow = (n) => { if (n <= cap) return; cap = Math.max(n, cap * 2, 1024); depth = new Float64Array(cap); ref = new Uint32Array(cap); sty.length = cap; };
  const screens = new Map();   // object → its projected vertices (reused between frames)

  let backing = 0;   // the pixel ratio the canvas's backing store has now
  function render(vm, order) {
    // while the view moves, half the pixel ratio (a quarter of the pixels to fill); full again when it settles
    const r = vm.moving && dpr > 1 ? dpr / 2 : dpr;
    if (r !== backing) { canvas.width = Math.round(W * r); canvas.height = Math.round(H * r); backing = r; }
    ctx.setTransform(r, 0, 0, r, 0, 0);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    const objs = [], overlays = [];
    let count = 0;
    for (const id of order) { const o = items.get(id); if (!o) continue; (o.kind === 'lines' && o.overlay ? overlays : objs).push(o); count += o.kind === 'triangles' ? o.indices.length / 3 : o.positions.length / 6; }
    grow(count);
    const R = vm.rot, toScreen = vm.toScreen;
    const project = (o) => {
      const P = o.positions, n = P.length / 3;
      let S = screens.get(o); if (!S || S.length !== n * 3) { S = new Float32Array(n * 3); screens.set(o, S); }
      for (let i = 0; i < n; i++) { const s = toScreen([P[3 * i], P[3 * i + 1], P[3 * i + 2]]); S[3 * i] = s[0]; S[3 * i + 1] = s[1]; S[3 * i + 2] = s[2]; }
      return S;
    };
    let k = 0; const onSurf = [];
    objs.forEach((o, oi) => {
      const S = project(o);
      if (o.kind === 'triangles') {
        const I = o.indices, N = o.normals, C = o.colors, a1 = o.opacity ?? 1;
        for (let t = 0; t < I.length; t += 3, k++) {
          const a = I[t], b = I[t + 1], c = I[t + 2];
          depth[k] = (S[3 * a + 2] + S[3 * b + 2] + S[3 * c + 2]) / 3; ref[k] = (oi << 22) | (t / 3);
          // vertex normals averaged, turned into view space (rot is column-major)
          const nx = N[3 * a] + N[3 * b] + N[3 * c], ny = N[3 * a + 1] + N[3 * b + 1] + N[3 * c + 1], nz = N[3 * a + 2] + N[3 * b + 2] + N[3 * c + 2];
          const v0 = R[0] * nx + R[3] * ny + R[6] * nz, v1 = R[1] * nx + R[4] * ny + R[7] * nz, v2 = R[2] * nx + R[5] * ny + R[8] * nz, vl = Math.hypot(v0, v1, v2) || 1;
          const rgb = shade([(C[3 * a] + C[3 * b] + C[3 * c]) / 3, (C[3 * a + 1] + C[3 * b + 1] + C[3 * c + 1]) / 3, (C[3 * a + 2] + C[3 * b + 2] + C[3 * c + 2]) / 3], [v0 / vl, v1 / vl, v2 / vl]);
          sty[k] = style(rgb[0], rgb[1], rgb[2], a1);
        }
      } else if (o.halo) {
        // runs of up to 8 connected segments (each starting where the last ended), sorted by their mean depth: each
        // run gets one white edge and one coloured line, so joints stay solid and crossings keep their order
        const C = o.colors, P = o.positions, n = P.length / 3, runs = (o._runs ||= []);
        if (!o._runsBuilt) {
          let start = 0;
          for (let i = 0; i + 1 < n; i += 2) {
            const seg = i / 2, cont = seg > start && P[3 * i] === P[3 * i - 3] && P[3 * i + 1] === P[3 * i - 2] && P[3 * i + 2] === P[3 * i - 1];
            if (!cont || seg - start >= 8) { if (seg > start) runs.push([start, seg]); start = seg; }
          }
          if (n >= 2) runs.push([start, n / 2]);
          o._runsBuilt = true;
        }
        runs.forEach(([a0, b0], ri) => {
          let d = 0; for (let e = a0; e < b0; e++) d += S[6 * e + 2] + S[6 * e + 5];
          depth[k] = d / (2 * (b0 - a0)); ref[k] = (oi << 22) | ri; sty[k] = style(C[6 * a0], C[6 * a0 + 1], C[6 * a0 + 2], 1); k++;
        });
      } else if (o.onSurface) {
        // a surface's mesh lines (3B.1): left out while the view moves (they are many short segments), and sorted a
        // little nearer than their own depth, so the surface they lie on is drawn before them
        if (vm.moving) return;
        const C = o.colors, n = o.positions.length / 3;
        for (let i = 0; i + 1 < n; i += 2, k++) { depth[k] = (S[3 * i + 2] + S[3 * i + 5]) / 2; ref[k] = (oi << 22) | (i / 2); sty[k] = style(C[3 * i], C[3 * i + 1], C[3 * i + 2], 1); onSurf.push(k); }
      } else {
        const C = o.colors, n = o.positions.length / 3;
        for (let i = 0; i + 1 < n; i += 2, k++) { depth[k] = (S[3 * i + 2] + S[3 * i + 5]) / 2; ref[k] = (oi << 22) | (i / 2); sty[k] = style(C[3 * i], C[3 * i + 1], C[3 * i + 2], 1); }
      }
    });
    if (onSurf.length) {
      let lo = Infinity, hi = -Infinity; for (let j = 0; j < k; j++) { if (depth[j] < lo) lo = depth[j]; if (depth[j] > hi) hi = depth[j]; }
      const bias = 0.015 * (hi - lo); for (const j of onSurf) depth[j] -= bias;
    }
    const idx = new Uint32Array(k); for (let i = 0; i < k; i++) idx[i] = i;
    idx.sort((p, q) => depth[q] - depth[p]);   // farthest first
    // draw in order, one path for each run of primitives of the same object and style
    let runObj = null, runStyle = null, open = false;
    const flush = () => {
      if (!open) return;
      if (runObj.kind === 'triangles') { ctx.fillStyle = runStyle; ctx.fill(); }
      else { ctx.strokeStyle = runStyle; ctx.lineWidth = runObj.width || 1; ctx.stroke(); }
      open = false;
    };
    for (let j = 0; j < k; j++) {
      const p = idx[j], o = objs[ref[p] >>> 22], e = ref[p] & 0x3fffff, S = screens.get(o), s = sty[p];
      if (o.kind === 'lines' && o.halo) {   // a run of the curve: white edge, then the line
        flush(); runObj = null;
        const [a0, b0] = o._runs[e];
        ctx.beginPath(); ctx.moveTo(S[6 * a0], S[6 * a0 + 1]); for (let q = a0; q < b0; q++) ctx.lineTo(S[6 * q + 3], S[6 * q + 4]);
        ctx.lineJoin = 'round'; ctx.lineCap = 'butt'; ctx.strokeStyle = '#fff'; ctx.lineWidth = (o.width || 1) + 3; ctx.stroke();
        ctx.lineCap = 'round'; ctx.strokeStyle = s; ctx.lineWidth = o.width || 1; ctx.stroke(); ctx.lineCap = 'butt'; ctx.lineJoin = 'miter';
        continue;
      }
      if (o !== runObj || s !== runStyle) { flush(); runObj = o; runStyle = s; ctx.beginPath(); open = true; }
      if (o.kind === 'triangles') {
        const I = o.indices, a = I[3 * e], b = I[3 * e + 1], c = I[3 * e + 2];
        if ((o.opacity ?? 1) >= 1) {   // opaque: each corner pushed 0.4 px out from the centre, to hide hairline seams without a second (stroke) pass
          const ax = S[3 * a], ay = S[3 * a + 1], bx = S[3 * b], by = S[3 * b + 1], qx = S[3 * c], qy = S[3 * c + 1];
          const cx = (ax + bx + qx) / 3, cy = (ay + by + qy) / 3;
          let dx = ax - cx, dy = ay - cy, d = 0.4 / (Math.sqrt(dx * dx + dy * dy) || 1); ctx.moveTo(ax + dx * d, ay + dy * d);
          dx = bx - cx; dy = by - cy; d = 0.4 / (Math.sqrt(dx * dx + dy * dy) || 1); ctx.lineTo(bx + dx * d, by + dy * d);
          dx = qx - cx; dy = qy - cy; d = 0.4 / (Math.sqrt(dx * dx + dy * dy) || 1); ctx.lineTo(qx + dx * d, qy + dy * d); ctx.closePath();
        } else { ctx.moveTo(S[3 * a], S[3 * a + 1]); ctx.lineTo(S[3 * b], S[3 * b + 1]); ctx.lineTo(S[3 * c], S[3 * c + 1]); ctx.closePath(); }
      } else { const i = 2 * e; ctx.moveTo(S[3 * i], S[3 * i + 1]); ctx.lineTo(S[3 * i + 3], S[3 * i + 4]); }
    }
    flush();
    // overlay lines: on top, one path per colour
    for (const o of overlays) {
      const S = project(o), C = o.colors, n = o.positions.length / 3, byStyle = new Map();
      for (let i = 0; i + 1 < n; i += 2) { const s = style(C[3 * i], C[3 * i + 1], C[3 * i + 2], 1); let l = byStyle.get(s); if (!l) byStyle.set(s, (l = [])); l.push(i); }
      ctx.lineWidth = o.width || 1;
      for (const [s, list] of byStyle) { ctx.beginPath(); for (const i of list) { ctx.moveTo(S[3 * i], S[3 * i + 1]); ctx.lineTo(S[3 * i + 3], S[3 * i + 4]); } ctx.strokeStyle = s; ctx.stroke(); }
    }
    const live = new Set(items.values()); for (const o of screens.keys()) if (!live.has(o)) screens.delete(o);
  }
  function resize(w, h, r) { W = w; H = h; dpr = r; canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); backing = r; }
  const dispose = () => { items.clear(); screens.clear(); styles.clear(); };
  const info = () => ({ webgl: 0, renderer: 'Canvas 2D' });
  return { name: NAME, version: VERSION, gl: null, add, remove, render, resize, dispose, info };
}

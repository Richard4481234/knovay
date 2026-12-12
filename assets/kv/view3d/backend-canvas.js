// view3d fallback backend: Canvas 2D, used when WebGL is unavailable, fails, or cannot be restored after a context
// loss. It draws the same triangles and lines as the WebGL backends, with the same lighting, but sorts whole
// triangles back to front (the painter's algorithm) instead of using a depth buffer. Where two surfaces cross, a
// triangle can be partly in front of and partly behind another, so crossings may be drawn inexactly; the core says
// so on the page. Numbers and descriptions never come from the picture, so they are unaffected.
import { shade } from './shaders.js';

export const NAME = 'canvas', VERSION = '1';

export function createBackend(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw new Error('Canvas 2D is not available');
  const items = new Map();
  let dpr = 1, W = 1, H = 1;
  const add = (id, obj) => items.set(id, obj);
  const remove = (id) => items.delete(id);
  const css = (c, a = 1) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;

  function render(vm, order) {
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
    const prims = [];   // [depth, draw]
    for (const id of order) {
      const o = items.get(id); if (!o) continue;
      const P = o.positions, n = P.length / 3, S = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const s = vm.toScreen([P[3 * i], P[3 * i + 1], P[3 * i + 2]]); S[3 * i] = s[0]; S[3 * i + 1] = s[1]; S[3 * i + 2] = s[2]; }
      if (o.kind === 'triangles') {
        const I = o.indices, N = o.normals, C = o.colors, R = vm.rot;
        for (let t = 0; t < I.length; t += 3) {
          const a = I[t], b = I[t + 1], c = I[t + 2];
          const depth = (S[3 * a + 2] + S[3 * b + 2] + S[3 * c + 2]) / 3;
          // vertex normals averaged, turned into view space (rot is column-major)
          const nx = N[3 * a] + N[3 * b] + N[3 * c], ny = N[3 * a + 1] + N[3 * b + 1] + N[3 * c + 1], nz = N[3 * a + 2] + N[3 * b + 2] + N[3 * c + 2];
          const v = [R[0] * nx + R[3] * ny + R[6] * nz, R[1] * nx + R[4] * ny + R[7] * nz, R[2] * nx + R[5] * ny + R[8] * nz], vl = Math.hypot(...v) || 1;
          const rgb = shade([(C[3 * a] + C[3 * b] + C[3 * c]) / 3, (C[3 * a + 1] + C[3 * b + 1] + C[3 * c + 1]) / 3, (C[3 * a + 2] + C[3 * b + 2] + C[3 * c + 2]) / 3], [v[0] / vl, v[1] / vl, v[2] / vl]);
          const fill = css(rgb, o.opacity);
          prims.push([depth, () => {
            ctx.beginPath(); ctx.moveTo(S[3 * a], S[3 * a + 1]); ctx.lineTo(S[3 * b], S[3 * b + 1]); ctx.lineTo(S[3 * c], S[3 * c + 1]); ctx.closePath();
            ctx.fillStyle = fill; ctx.fill();
            if (o.opacity >= 1) { ctx.strokeStyle = fill; ctx.lineWidth = 0.6; ctx.stroke(); }   // hide hairline seams between triangles
          }]);
        }
      } else {
        const C = o.colors;
        for (let i = 0; i + 1 < n; i += 2) {
          const depth = (S[3 * i + 2] + S[3 * i + 5]) / 2, col = css([C[3 * i], C[3 * i + 1], C[3 * i + 2]]);
          prims.push([depth, () => { ctx.beginPath(); ctx.moveTo(S[3 * i], S[3 * i + 1]); ctx.lineTo(S[3 * i + 3], S[3 * i + 4]); ctx.strokeStyle = col; ctx.lineWidth = 1; ctx.stroke(); }]);
        }
      }
    }
    prims.sort((p, q) => q[0] - p[0]);   // farthest first
    for (const [, draw] of prims) draw();
  }
  function resize(w, h, r) { W = w; H = h; dpr = r; canvas.width = Math.round(w * r); canvas.height = Math.round(h * r); }
  const dispose = () => items.clear();
  const info = () => ({ webgl: 0, renderer: 'Canvas 2D' });
  return { name: NAME, version: VERSION, gl: null, add, remove, render, resize, dispose, info };
}

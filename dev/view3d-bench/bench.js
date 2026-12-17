// view3d benchmark scenes and measurements (Milestone 3A.0, developer only). The same scenes, built on the CPU by the
// same code, are drawn by whichever backend the address names, so OGL and three.js do identical work. Driven by
// tools/perf/view3d-bench.js (Playwright), or by hand: open the page and call window.bench.* in the console.
import { createView3d } from '/assets/kv/view3d/view3d.js';
import * as M from '/assets/kv/view3d/meshes.js';
import * as S from '/assets/kv/calc/sym.js';
import { sampleGraph, sampleField, sampleCurve } from '/assets/kv/calc/sample.js';

const T0 = performance.now();
const q = new URLSearchParams(location.search), backend = q.get('backend') || 'ogl', scene = q.get('scene') || 'intersect', n = +(q.get('n') || 64);
const B = { x: [-2, 2], y: [-2, 2], z: [-2, 2] };
const f = S.compileFloat(S.fromText('(x^2 - y^2)/3', ['x', 'y']));

function build(view) {
  if (scene === 'intersect' || scene === 'labels') {
    const g = sampleGraph(f, B, n, { zWindow: B.z });
    view.set('surface', M.gridSurface(g, { color: (p) => M.ramp((p[2] + 2) / 4) }), { pickable: true });
    view.set('plane', M.patch([0.6, 0.5, f([0.6, 0.5])], [2.4, 0, 2.4 * 0.4], [0, 2.4, -2.4 / 3], { opacity: 0.7, n: 16 }));
  }
  if (scene === 'labels') {
    const L = []; for (let i = 0; i < 40; i++) { const a = i / 40 * 2 * Math.PI; L.push({ position: [1.6 * Math.cos(a), 1.6 * Math.sin(a), 0.5], text: `P${i}` }); }
    view.labels(L);
    view.handles([0, 1, 2, 3, 4].map((k) => ({ id: `h${k}`, label: `Point ${k}`, position: [k * 0.5 - 1, 0.3, f([k * 0.5 - 1, 0.3])], onMove: (p) => [p[0], p[1], f(p)] })));
  }
  if (scene === 'field') {
    const F = (p) => [-p[1] + 0.2 * p[0], p[0] + 0.2 * p[1], 0.3 * Math.sin(p[2])];
    const s = sampleField(F, B, n > 16 ? 10 : n);
    view.set('field', M.arrows(s.arrows));
  }
  if (scene === 'curves') {
    const tre = sampleCurve((t) => [(2 + Math.cos(3 * t)) * Math.cos(2 * t) * 0.6, (2 + Math.cos(3 * t)) * Math.sin(2 * t) * 0.6, Math.sin(3 * t) * 0.6], [0, 2 * Math.PI], { maxChord: 0.02, maxPoints: 4096 });
    const hel = sampleCurve((t) => [Math.cos(t) * 1.5, Math.sin(t) * 1.5, t / 6 - 1.5], [0, 6 * Math.PI], { maxChord: 0.02, maxPoints: 4096 });
    view.set('tubes', M.tubes([...tre, ...hel], { radius: 0.03, sides: 10 }));
  }
}

const view = await createView3d(document.getElementById('v'), { backend, bounds: B, label: `Benchmark: ${scene}` });
const counts = {};
const origSet = view.set; view.set = (id, obj, o) => { counts[id] = obj.indices ? obj.indices.length / 3 : 0; return origSet(id, obj, o); };
build(view);
await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
const firstFrame = performance.now() - T0;
const percentile = (a, p) => { const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };

window.bench = {
  ready: true, firstFrame, info: () => ({ ...view.info(), triangles: Object.values(counts).reduce((a, b) => a + b, 0), scene, n }),
  // One full turn in `frames` animation frames: main-thread time in the view's render, and the interval between frames.
  async rotate(frames = 90) {
    const js = [], iv = []; let last = performance.now();
    for (let k = 0; k < frames; k++) {
      await new Promise((r) => requestAnimationFrame(r));
      const now = performance.now(); iv.push(now - last); last = now;
      view.setCamera({ yaw: -0.6 + (2 * Math.PI * k) / frames, pitch: -0.45 }, true); view.renderNow(); js.push(view.stats.lastMs);
    }
    return { js, iv: iv.slice(2) };
  },
  // Picking: CPU ray against every triangle of the pickable objects, the same for every backend.
  pick(times = 30) { const out = []; for (let k = 0; k < times; k++) { const t = performance.now(); view.pick(100 + (k * 13) % 400, 80 + (k * 7) % 300); out.push(performance.now() - t); } return out; },
  // Dragging a point: the page's constraint, the view's update and one frame, per move.
  async drag(times = 30) {
    const h = document.querySelector('.v3d-handle'); if (!h) return [];
    const out = []; h.focus();
    for (let k = 0; k < times; k++) { const t = performance.now(); h.dispatchEvent(new KeyboardEvent('keydown', { key: k % 2 ? 'ArrowLeft' : 'ArrowRight', bubbles: true })); view.renderNow(); out.push(performance.now() - t); await new Promise((r) => requestAnimationFrame(r)); }
    return out;
  },
  camera(times = 60) { const out = []; for (let k = 0; k < times; k++) { const t = performance.now(); view.setCamera(k % 3 === 0 ? { zoom: 1.4 } : k % 3 === 1 ? { zoom: 0.8 } : { yaw: -0.6, pitch: -0.45, zoom: 1 }, true); view.renderNow(); out.push(performance.now() - t); } return out; },
  // Context loss: from the loss to the first frame drawn after the restore.
  async contextLoss() {
    const c = document.querySelector('.v3d-canvas'), gl = c.getContext('webgl2') || c.getContext('webgl'), ext = gl && gl.getExtension('WEBGL_lose_context');
    if (!ext) return null;
    const r0 = view.stats.restores, f0 = view.stats.frames, t = performance.now();
    ext.loseContext(); await new Promise((r) => setTimeout(r, 50)); ext.restoreContext();
    while (view.stats.restores === r0 || view.stats.frames === f0) { await new Promise((r) => setTimeout(r, 10)); if (performance.now() - t > 8000) return null; }
    return performance.now() - t - 50;
  },
  // Creating and destroying a view with this scene, repeatedly: time per cycle.
  async lifecycle(times = 10) {
    const out = [];
    for (let k = 0; k < times; k++) {
      const t = performance.now(), d = document.createElement('div'); d.style.width = '320px'; document.body.append(d);
      const v = await createView3d(d, { backend, bounds: B }); build(v); v.renderNow(); v.destroy(); d.remove(); out.push(performance.now() - t);
    }
    return out;
  },
  percentile,
};
document.getElementById('out').textContent = JSON.stringify({ ...window.bench.info(), firstFrameMs: Math.round(firstFrame) });

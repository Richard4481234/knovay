// Level surfaces in the background (Milestone 3A): marching tetrahedra (calc/isosurface.js) in a worker, so the page
// stays responsive. One job at a time; the page cancels a job by ending this worker and starting a new one, so a
// result for an old input can never arrive late. Progress is reported about every 5%; errors come back as messages.
import * as S from '../calc/sym.js';
import { marchingTetrahedra } from '../calc/isosurface.js';

self.onmessage = (e) => {
  const { id, src, bounds, n, level, maxTriangles } = e.data || {};
  try {
    const F = S.fromText(String(src), ['x', 'y', 'z']), f = S.compileFloat(F), t0 = performance.now();
    const g = marchingTetrahedra(f, bounds, n, level, { maxTriangles });
    let r, last = 0;
    while (!(r = g.next()).done) if (r.value - last >= 0.05) { last = r.value; self.postMessage({ id, progress: r.value }); }
    const out = r.value;
    self.postMessage({ id, done: true, ms: performance.now() - t0, positions: out.positions, normals: out.normals, indices: out.indices, stats: out.stats }, [out.positions.buffer, out.normals.buffer, out.indices.buffer]);
  } catch (err) {
    self.postMessage({ id, error: String((err && err.message) || err) });
  }
};

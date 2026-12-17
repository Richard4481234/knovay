// Contour lines in the background (Milestone 3B, performance): the grid of f(x, y) and its level curves at many heights
// (calc/sample.js: marching squares with every crossing located on f itself), computed in a worker so that A4's page
// stays responsive while the full set of grey levels is traced. The page keeps one worker and ignores results for
// anything but its newest request; the highlighted level, a single curve, is still traced on the page itself.
import * as S from '../calc/sym.js';
import { sampleGraph, contours } from '../calc/sample.js';

self.onmessage = (e) => {
  const { id, src, bounds, n, zWindow, levels } = e.data || {};
  try {
    const F = S.fromText(String(src), ['x', 'y']), f = S.compileFloat(F), t0 = performance.now();
    const grid = sampleGraph(f, bounds, n, { zWindow, domain: F }), all = contours(f, grid, levels);
    const segs = all.map((list) => { const a = new Float64Array(list.length * 4); list.forEach(([p, q], i) => { a[4 * i] = p[0]; a[4 * i + 1] = p[1]; a[4 * i + 2] = q[0]; a[4 * i + 3] = q[1]; }); return a; });
    self.postMessage({ id, done: true, ms: performance.now() - t0, segs, stats: all.stats }, segs.map((a) => a.buffer));
  } catch (err) {
    self.postMessage({ id, error: String((err && err.message) || err) });
  }
};

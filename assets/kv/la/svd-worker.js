// A Web Worker for the low-rank explorer: computes the SVD of an image-sized matrix off the main thread, so the page
// stays responsive, and reports progress after each sweep. Nothing leaves the browser: the matrix comes from the page
// and the answer goes back to it. The page can stop it at any time (worker.terminate()).
import { svd } from './numeric.js';

self.onmessage = (e) => {
  const { id, rows } = e.data;
  try {
    const t0 = performance.now();
    const d = svd(rows, { onSweep: (k) => self.postMessage({ id, progress: k }) });
    self.postMessage({ id, done: true, U: d.U, S: d.S, V: d.V, rank: d.rank, tol: d.tol, sweeps: d.sweeps, converged: d.converged, maxSweeps: d.maxSweeps, finite: d.finite, ms: performance.now() - t0 });
  } catch (err) {
    self.postMessage({ id, error: String(err && err.message || err) });
  }
};

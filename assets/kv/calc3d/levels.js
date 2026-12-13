// Running level-surface jobs for a page (Milestone 3A): marching tetrahedra in a worker (level-worker.js), one job at
// a time. A new job, or Cancel, ends the running worker outright, so a result for an old input can never overwrite a
// newer one; every message also carries its job number and old ones are ignored. A job that runs past the time limit
// is stopped and reported. Where no worker can run (an older browser, or one that refuses module workers), the same
// generator runs on the page in slices of about 8 ms with a coarser grid (at most 32 cubes a side), and the page
// says so.
import * as S from '../calc/sym.js';
import { marchingTetrahedra, MAX } from '../calc/isosurface.js';

export const HERE_MAX_N = 32, TIME_LIMIT_MS = 30000;

export function levelRunner({ onProgress = () => {}, onDone = () => {}, onError = () => {} } = {}) {
  let worker = null, job = 0, timer = null, stopSlices = null;
  const spawn = () => { try { worker = new Worker(new URL('./level-worker.js', import.meta.url), { type: 'module' }); } catch (e) { worker = null; } };
  function cancel() {
    job++; clearTimeout(timer); timer = null;
    if (worker) { worker.terminate(); worker = null; }
    if (stopSlices) { stopSlices(); stopSlices = null; }
  }
  function run(req) {
    cancel();
    const id = ++job, t0 = performance.now();
    spawn();
    if (!worker) return runHere(req, id, t0);
    worker.onmessage = (e) => {
      const d = e.data; if (!d || d.id !== id || id !== job) return;
      if (d.error) { cancel(); onError(d.error); }
      else if (d.done) { clearTimeout(timer); worker.terminate(); worker = null; onDone({ ...d, n: Math.min(req.n, MAX.n), wall: performance.now() - t0 }); }
      else if (d.progress != null) onProgress(d.progress);
    };
    worker.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); if (id !== job) return; worker = null; runHere(req, id, t0); };
    worker.postMessage({ id, ...req });
    timer = setTimeout(() => { if (id === job) { cancel(); onError(`it took longer than ${TIME_LIMIT_MS / 1000} seconds, so it was stopped. A coarser grid is faster.`); } }, TIME_LIMIT_MS);
  }
  function runHere(req, id, t0) {
    let f, g;
    try { f = S.compileFloat(S.fromText(req.src, ['x', 'y', 'z'])); g = marchingTetrahedra(f, req.bounds, Math.min(req.n, HERE_MAX_N), req.level, { maxTriangles: req.maxTriangles }); }
    catch (e) { onError(String((e && e.message) || e)); return; }
    let stopped = false; stopSlices = () => { stopped = true; };
    const slice = () => {
      if (stopped || id !== job) return;
      const t = performance.now(); let r;
      try { do r = g.next(); while (!r.done && performance.now() - t < 8); } catch (e) { onError(String((e && e.message) || e)); return; }
      if (r.done) { stopSlices = null; onDone({ ...r.value, n: Math.min(req.n, HERE_MAX_N), here: true, wall: performance.now() - t0 }); }
      else if (performance.now() - t0 > TIME_LIMIT_MS) { stopSlices = null; onError(`it took longer than ${TIME_LIMIT_MS / 1000} seconds, so it was stopped. A coarser grid is faster.`); }
      else { onProgress(r.value); setTimeout(slice, 0); }
    };
    setTimeout(slice, 0);
  }
  return { run, cancel, get busy() { return !!(worker || stopSlices); } };
}

// The 3C explorers' calculations in a worker: runs integral-jobs.js and posts progress at most every 100 ms.
//
// 4A.0: the loop now yields to the event loop every 50 ms. It used to run the whole generator inside one
// message handler, which meant the worker could not read its messages until the calculation had finished, so
// a request to stop could not be heard and the only way to free the worker was to terminate it. Yielding lets
// a cancel message arrive mid-calculation, so an obsolete job is usually dropped in a few tens of milliseconds
// and the same worker takes the next one. jobs.js still terminates the worker if a single step runs long
// enough that even this cannot answer.
//
// Nothing about the mathematics changes: the same generator, the same steps, in the same order.
import { runIntegralJob } from './integral-jobs.js';

let current = null;          // { id, it, lastProgress }
const cancelled = new Set(); // ids asked to stop, so a late start for one is dropped too

self.onmessage = (e) => {
  const d = e.data || {};
  if (d.cancel !== undefined) {
    cancelled.add(d.cancel);
    if (current && current.id === d.cancel) {
      const { id } = current;
      current = null;
      // Tell the page it is free, so it need not terminate this worker to start the next calculation.
      self.postMessage({ id, cancelled: true });
    }
    return;
  }
  const { id, job } = d;
  if (id === undefined) return;
  cancelled.delete(id);
  try {
    current = { id, it: runIntegralJob(job), lastProgress: performance.now() };
  } catch (err) {
    current = null;
    self.postMessage({ id, error: String((err && err.message) || err) });
    return;
  }
  step(id);
};

function step(id) {
  const c = current;
  if (!c || c.id !== id) return;
  const sliceStart = performance.now();
  try {
    for (;;) {
      if (!current || current.id !== id || cancelled.has(id)) return; // dropped while running
      const s = c.it.next();
      if (s.done) { current = null; self.postMessage({ id, result: s.value }); return; }
      const now = performance.now();
      if (now - c.lastProgress > 100) { c.lastProgress = now; self.postMessage({ id, progress: s.value }); }
      // Hand the event loop back so a cancel message can be read, then carry on where this left off.
      if (now - sliceStart > 50) { setTimeout(() => step(id), 0); return; }
    }
  } catch (err) {
    current = null;
    self.postMessage({ id, error: String((err && err.message) || err) });
  }
}

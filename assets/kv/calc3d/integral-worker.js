// The 3C explorers' integrals in a worker (Milestone 3C): runs integral-jobs.js and posts progress at most every
// 100 ms. The page keeps one worker; Cancel ends it (jobs.js).
import { runIntegralJob } from './integral-jobs.js';

self.onmessage = (e) => {
  const { id, job } = e.data || {};
  try {
    const it = runIntegralJob(job);
    let t = performance.now();
    for (;;) {
      const s = it.next();
      if (s.done) { self.postMessage({ id, result: s.value }); return; }
      const now = performance.now();
      if (now - t > 100) { t = now; self.postMessage({ id, progress: s.value }); }
    }
  } catch (err) {
    self.postMessage({ id, error: String((err && err.message) || err) });
  }
};

// B6's region search and B7's Lagrange solving in the background (Milestone 3B.1, performance): the computations of
// optkit.js run here so that the pages stay responsive; a page keeps one worker, and ignores every result but the one
// for its newest request. Without workers, the page runs the same function itself (jobs.js).
import { runOptJob } from './optkit.js';

self.onmessage = (e) => {
  // 4A.0: jobs.js asks a busy worker to stop before it considers terminating it. This worker computes in
  // one uninterruptible call and so cannot honour that, but it must not mistake the request for a job:
  // reading it as one made it compute on undefined, throw, and post an error that cleared the real job,
  // leaving the page saying "Calculating…" for ever.
  if (e.data && e.data.cancel !== undefined) return;
  const { id, job } = e.data || {};
  try { self.postMessage({ id, result: runOptJob(job) }); }
  catch (err) { self.postMessage({ id, error: String((err && err.message) || err) }); }
};

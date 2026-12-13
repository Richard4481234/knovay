// B6's region search and B7's Lagrange solving in the background (Milestone 3B.1, performance): the computations of
// optkit.js run here so that the pages stay responsive; a page keeps one worker, and ignores every result but the one
// for its newest request. Without workers, the page runs the same function itself (jobs.js).
import { runOptJob } from './optkit.js';

self.onmessage = (e) => {
  const { id, job } = e.data || {};
  try { self.postMessage({ id, result: runOptJob(job) }); }
  catch (err) { self.postMessage({ id, error: String((err && err.message) || err) }); }
};

// The grey level curves of the explorers' contour maps in the background (Milestone 3B.1, performance): the grid of
// f on the map's window and its level curves at the requested heights (calc/sample.js), computed here so that the
// page's first frame and its input do not wait for them. diffkit.js (SvgMap.levels) keeps the result and redraws.
import { runMapJob } from './diffkit.js';

self.onmessage = (e) => {
  // 4A.0: jobs.js asks a busy worker to stop before it considers terminating it. This worker computes in
  // one uninterruptible call and so cannot honour that, but it must not mistake the request for a job:
  // reading it as one made it compute on undefined, throw, and post an error that cleared the real job,
  // leaving the page saying "Calculating…" for ever.
  if (e.data && e.data.cancel !== undefined) return;
  const { id, job } = e.data || {};
  try { self.postMessage({ id, result: runMapJob(job) }); }
  catch (err) { self.postMessage({ id, error: String((err && err.message) || err) }); }
};

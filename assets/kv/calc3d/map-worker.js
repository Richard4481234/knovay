// The grey level curves of the explorers' contour maps in the background (Milestone 3B.1, performance): the grid of
// f on the map's window and its level curves at the requested heights (calc/sample.js), computed here so that the
// page's first frame and its input do not wait for them. diffkit.js (SvgMap.levels) keeps the result and redraws.
import { runMapJob } from './diffkit.js';

self.onmessage = (e) => {
  const { id, job } = e.data || {};
  try { self.postMessage({ id, result: runMapJob(job) }); }
  catch (err) { self.postMessage({ id, error: String((err && err.message) || err) }); }
};

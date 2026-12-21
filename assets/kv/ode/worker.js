import { compute } from './geometry.js';

let active;
self.onmessage = ({ data: { id, job, cancel } }) => {
  if (cancel !== undefined) {
    if (active === cancel) {
      active = undefined;
      self.postMessage({ id: cancel, cancelled: true });
    }
    return;
  }
  active = id;
  const steps = compute(job);
  function slice() {
    if (active !== id) return;
    const start = performance.now();
    try {
      do {
        const out = steps.next();
        if (out.done) {
          active = undefined;
          self.postMessage({ id, result: out.value });
          return;
        }
      } while (performance.now()-start < 14);
      setTimeout(slice,0);
    } catch (e) {
      active = undefined;
      self.postMessage({ id, error: String(e.message || e) });
    }
  }
  slice();
};

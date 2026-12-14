// A background job runner (Milestone 3B.1): one module worker, one request in flight, the newest request wins (an
// older one still running is left to finish and its result is dropped; a waiting one is replaced). Where workers are
// unavailable or the worker fails, the same function runs on the page after the current frame, with the same rule:
// only the newest request's result is delivered, so a page never shows a result for inputs it no longer has.
// Milestone 3C adds progress and cancelling, for long computations (triple integrals): a worker may post
// { id, progress } messages, passed to onProgress for the newest request only; on the page, runHere may return an
// iterator (a generator), which then runs in slices of under 40 ms with its yielded values as progress. cancel() drops
// the request in flight and any waiting one, and ends the worker; the next request starts a new one.
export function jobRunner(url, runHere, { onDone = () => {}, onError = () => {}, onProgress = () => {} } = {}) {
  let worker = null, dead = typeof Worker === 'undefined', latest = 0, inflight = null, pending = null;
  const slice = (it, r) => {
    const t0 = (typeof performance !== 'undefined' ? performance : Date).now();
    try {
      for (;;) {
        if (r.id !== latest) return;
        const s = it.next();
        if (s.done) { onDone(s.value, { ...r, here: true }); return; }
        if ((typeof performance !== 'undefined' ? performance : Date).now() - t0 > 40) { onProgress(s.value, r); setTimeout(() => slice(it, r), 0); return; }
      }
    } catch (e) { if (r.id === latest) onError(String((e && e.message) || e), r); }
  };
  const here = (r) => setTimeout(() => {
    if (r.id !== latest) return;
    let out; try { out = runHere(r.job); } catch (e) { if (r.id === latest) onError(String((e && e.message) || e), r); return; }
    if (out && typeof out.next === 'function') { slice(out, r); return; }
    if (r.id === latest) onDone(out, { ...r, here: true });
  }, 0);
  const send = (r) => { inflight = r; worker.postMessage({ id: r.id, job: r.job }); };
  const spawn = () => {
    try { worker = new Worker(url, { type: 'module' }); }
    catch (e) { dead = true; worker = null; return; }
    worker.onmessage = (e) => {
      const d = e.data;
      if (d && d.progress !== undefined) { if (inflight && d.id === inflight.id && d.id === latest) onProgress(d.progress, inflight); return; }
      const r = inflight; inflight = null;
      if (pending) { const p = pending; pending = null; send(p); }
      if (!d || !r || d.id !== r.id || d.id !== latest) return;
      if (d.error) onError(d.error, r); else onDone(d.result, r);
    };
    worker.onerror = (e) => { if (e && e.preventDefault) e.preventDefault(); dead = true; worker = null; const r = pending || inflight; pending = inflight = null; if (r) here(r); };
  };
  return {
    request(job) {
      const r = { job, id: ++latest };
      if (!dead && !worker) spawn();
      if (dead) { here(r); return r.id; }
      if (inflight) pending = r; else send(r);
      return r.id;
    },
    cancel() {
      latest++; pending = null;
      if (inflight && worker) { worker.terminate(); worker = null; }
      inflight = null;
    },
    get busy() { return !!inflight || !!pending; },
    get latest() { return latest; },
    get usingWorker() { return !dead; },
    dispose() { if (worker) worker.terminate(); worker = null; },
  };
}

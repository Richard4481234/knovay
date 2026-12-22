// A background job runner: one module worker, the newest request wins.
//
// Milestone 3B.1 introduced it; 3C added progress and cancelling. 4A.0 measured what the original rule cost. It
// was "an older request still running is left to finish and its result is dropped", which is correct — a stale
// answer never reaches the page — but it meant the newest request waited behind work whose answer was already
// being thrown away. Superseding a heavy surface integral with a trivial one left the page saying
// "Calculating…" for a measured 29.7 seconds, all of it spent on an answer nobody would see.
//
// 4A.0's correction: the runner now detaches from obsolete work instead of waiting for it.
//
//   - A burst of requests is coalesced, so dragging a slider does not start a calculation per pixel.
//   - When a request supersedes one in flight, the worker is asked to stop (a worker deep in a numerical loop
//     cannot answer, so this is best-effort), and if it has not stopped within a short deadline it is
//     terminated and a fresh one is started for the new request.
//   - The deadline bounds how long the newest request waits. It does not bound how long a calculation takes:
//     nothing here makes the mathematics faster or less accurate, and no tolerance or budget was changed.
//
// What is preserved exactly: only the newest request's result, progress or error is ever delivered. A
// superseded job that finishes anyway is dropped, a terminated worker's error is never reported as the current
// calculation's error, and progress belongs to the request that produced it.
//
// Where workers are unavailable or the worker fails, the same function runs on the page after the current
// frame, under the same rule; a generator returned by runHere is run in slices of under 40 ms, checking before
// each slice whether it is still the newest request.

/** The five states a request passes through. A page may show each differently. */
export const JOB_STATES = ['pending', 'calculating', 'cancelled', 'completed', 'failed'];

export function jobRunner(url, runHere, {
  onDone = () => {}, onError = () => {}, onProgress = () => {}, onState = () => {},
  // A burst within this window becomes one request. Short enough not to be felt, long enough to swallow the
  // stream of events a dragged slider produces.
  coalesceMs = 50,
  // How long an obsolete job is given to stop by itself before its worker is terminated. Measured on the
  // heaviest surface in the lab, a worker inside one numerical step does not answer within 200 ms, while
  // starting a fresh worker costs about 100 ms - so waiting longer buys nothing and costs responsiveness. The
  // deadline is short enough to keep the whole detach inside the 500 ms target and long enough that a lighter
  // job, which can answer, is dropped without any worker being terminated at all.
  detachMs = 120,
  // A job is only worth terminating if it has actually been running a while. Terminating one that started a
  // moment ago costs a worker restart to save almost nothing, and during rapid interaction that is pure churn:
  // measured at nine workers started for ten quick changes before this was added. A short job is waited out
  // instead, which is both cheaper and simpler.
  graceMs = 500,
  // Prefer an 800 ms gap while edits continue. A quiet period must not
  // strand a final request behind that throttle or the young-worker grace.
  // Leave room inside 500 ms for the event loop and worker creation.
  maxWaitMs = 375,
  minTerminateGapMs = 800,
} = {}) {
  let worker = null;
  let dead = typeof Worker === 'undefined';
  let latest = 0;
  let inflight = null;
  let pending = null;
  let coalesceTimer = 0;
  let detachTimer = 0;
  let spawns = 0;
  let terminations = 0;
  let sent = 0;
  let lastTerminate = -Infinity;
  let lastRequestAt = -Infinity;
  let local = null, localTimer = 0;
  const now = () => (typeof performance !== 'undefined' ? performance : Date).now();
  const state = (s, r) => { try { onState(s, r); } catch (e) { /* a page's own handler must not break the runner */ } };

  // The no-worker path is busy from scheduling until completion. All timers
  // belong to one request, including the continuation of a sliced generator.
  function stopLocal() {
    clearTimeout(localTimer);
    const previous = local;
    local = null;
    if (previous) state('cancelled', previous);
  }

  function here(r) {
    local = r;
    let it;
    const current = () => local === r && r.id === latest;
    function step() {
      if (!current()) return;
      try {
        if (!it) {
          state('calculating', r);
          if (!current()) return;
          const out = runHere(r.job);
          if (!out || typeof out.next !== 'function') { finish(out); return; }
          it = out;
        }
        const start = now();
        while (current()) {
          const s = it.next();
          if (!current()) return;
          if (s.done) { finish(s.value); return; }
          if (now() - start >= 40) {
            onProgress(s.value, r);
            if (current()) localTimer = setTimeout(step, 0);
            return;
          }
        }
      } catch (e) {
        if (!current()) return;
        local = null;
        state('failed', r);
        if (r.id === latest) onError(String(e?.message || e), r);
      }
    }
    function finish(value) {
      if (!current()) return;
      local = null;
      state('completed', r);
      if (r.id === latest) onDone(value, { ...r, here: true });
    }
    localTimer = setTimeout(step, 0);
  }

  function send(r) {
    inflight = r;
    r.startedAt = now();
    state('calculating', r);
    if (inflight !== r) return;
    try { worker.postMessage({ id: r.id, job: r.job }); sent += 1; }
    catch { fallback(); }
  }

  /**
   * Drop this worker without letting anything from it reach the page afterwards. Its handlers are detached
   * before it is terminated, so an error raised by the termination itself is never reported as the current
   * calculation's error.
   */
  const killWorker = () => {
    const w = worker;
    worker = null;
    if (!w) return;
    w.onmessage = null;
    w.onerror = null;
    try { w.terminate(); } catch (e) { /* already gone */ }
    terminations += 1;
    lastTerminate = now();
  };

  function fallback() {
    dead = true;
    killWorker();
    clearTimeout(coalesceTimer);
    clearTimeout(detachTimer);
    const r = pending || inflight;
    const obsolete = pending && inflight;
    pending = inflight = null;
    if (obsolete) state('cancelled', obsolete);
    if (r && r.id === latest) here(r);
  }

  const spawn = () => {
    try { worker = new Worker(url, { type: 'module' }); spawns += 1; } catch (e) { dead = true; worker = null; return; }
    const owner = worker;
    worker.onmessage = (e) => {
      const d = e.data, r = inflight;
      // Validate ownership before touching the active request or its deadline.
      // A late completion after a cancellation acknowledgement belongs to neither.
      if (owner !== worker || !r || !d || d.id !== r.id) return;
      if (d.progress !== undefined) {
        if (r.id === latest) onProgress(d.progress, r);
        return;
      }
      inflight = null;
      clearTimeout(detachTimer);
      if (d.cancelled || r.id !== latest) {
        state('cancelled', r);
        if (pending) startPending();
        return;
      }
      state(d.error ? 'failed' : 'completed', r);
      if (r.id !== latest) return;
      if (d.error) onError(d.error, r); else onDone(d.result, r);
    };
    worker.onerror = (e) => {
      e?.preventDefault?.();
      if (owner === worker) fallback();
    };
  };

  function startPending() {
    if (!pending) return;
    const p = pending;
    pending = null;
    if (dead) { here(p); return; }
    if (!worker) spawn();
    if (dead || !worker) { here(p); return; }
    send(p);
  }

  /**
   * Let go of the job in flight so the newest one can start.
   * The worker is asked to stop first, which it can honour only if it is between pieces of work; a worker
   * inside a numerical loop cannot read its messages. The deadline is what makes this bounded: if the job has
   * not ended by then, its worker is terminated and a fresh one serves the new request.
   */
  function abandonInflight() {
    if (!inflight) { startPending(); return; }
    if (worker) { try { worker.postMessage({ cancel: inflight.id }); } catch (e) { /* best effort */ } }
    clearTimeout(detachTimer);
    // Give the worker detachMs to answer; and never terminate a job younger than graceMs, because a short one
    // will finish by itself sooner than a replacement worker could start.
    const age = now() - inflight.startedAt;
    const sinceTerminate = now() - lastTerminate;
    const preferred = Math.max(detachMs, graceMs - age, minTerminateGapMs - sinceTerminate);
    const remaining = Math.max(0, maxWaitMs - (now() - lastRequestAt));
    const wait = Math.min(preferred, remaining);
    detachTimer = setTimeout(() => {
      if (!inflight) { startPending(); return; } // it stopped on its own
      const abandoned = inflight;
      inflight = null;
      killWorker();
      state('cancelled', abandoned);
      startPending();
    }, wait);
  }

  const kick = () => {
    if (!pending) return;
    if (inflight) abandonInflight(); else startPending();
  };

  return {
    request(job) {
      const r = { job, id: ++latest };
      stopLocal();
      if (pending) state('cancelled', pending);
      lastRequestAt = now();
      pending = r;
      state('pending', r);
      clearTimeout(coalesceTimer);
      // Nothing running: start after the current tick. That still collapses a burst made in one go into a
      // single calculation, because each request replaces the waiting one, but it adds no delay a learner
      // could feel - making every calculation wait out the full window would charge the common case of one
      // change for a benefit only a burst receives.
      // Something running: wait the full window, so a stream of changes becomes one calculation and only the
      // last of them can cause a worker to be let go.
      coalesceTimer = setTimeout(kick, inflight ? coalesceMs : 0);
      return r.id;
    },
    cancel() {
      latest += 1;
      clearTimeout(coalesceTimer);
      clearTimeout(detachTimer);
      const stopped = inflight;
      const queued = pending;
      pending = null;
      stopLocal();
      if (inflight && worker) killWorker();
      inflight = null;
      if (stopped) state('cancelled', stopped);
      if (queued) state('cancelled', queued);
    },
    get busy() { return !!inflight || !!pending || !!local; },
    get latest() { return latest; },
    get usingWorker() { return !dead; },
    // For the regression tests: that rapid interaction neither churns through workers nor computes every
    // intermediate value. `sent` counts jobs that actually reached a worker, which is what coalescing reduces;
    // `latest` counts requests made, which it does not.
    get spawns() { return spawns; },
    get terminations() { return terminations; },
    get sent() { return sent; },
    dispose() {
      this.cancel();
      killWorker();
    },
  };
}

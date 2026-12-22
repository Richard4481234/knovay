// The browser half of the device-check engine: it measures a page in an iframe.
//
// Extracted from dev/device-test/3d/device-check-3d.js with its 3C.2, 3C.3, 3C.4, 3D.2 and 3D.3 corrections
// intact, and widened to cover the 3C route as well as the 3D route. The pure parts live in engine.js so they
// can be tested without a browser.

import { r0, sleep, coveredMs, urlOf, TARGET } from './engine.js';

// The readouts a Calculo 3D page shows its answers in: the union of the 3C and 3D kits' lists, so that one
// engine can tell "this example has finished" on either route. Enough of them that two different examples
// cannot leave the same text behind.
export const RESULTS = [
  '#c3-int', '#c3-left', '#c3-right', '#c3-A', '#c3-B', '#c3-area', '#c3-stretch', '#c3-curl', '#c3-div', '#c3-point',
  '#c3-M', '#c3-fint', '#c3-sign',
];

export const snapshot = (doc) => ({
  hash: doc.defaultView.location.hash,
  result: RESULTS.map((s) => (doc.querySelector(s) || {}).textContent || '').join('|'),
});

export const viewOf = (w) => w.kvView3d || null;
export const busy = (doc) => doc.documentElement.hasAttribute('data-c3-busy');

export async function until(test, ms) {
  const t = performance.now();
  for (;;) {
    let v = null;
    try { v = test(); } catch (e) { v = null; }
    if (v) return performance.now() - t;
    if (performance.now() - t > ms) return null;
    await sleep(16);
  }
}

/** Wait until no calculation is running. A typed change debounces for 350-400 ms, so wait that out first. */
export async function idle(doc, ms = 60000, after = 40) { await sleep(after); return until(() => !busy(doc), ms); }

export function overflowOf(doc) {
  const de = doc.documentElement;
  const W = de.clientWidth;
  const wide = [];
  if (de.scrollWidth <= W + 1) return { fits: true, wide };
  for (const el of doc.body.querySelectorAll('*')) {
    const rect = el.getBoundingClientRect();
    if (rect.right > W + 1 && rect.width > 0 && getComputedStyle(el).position !== 'fixed') {
      wide.push(`${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}`);
      if (wide.length > 4) break;
    }
  }
  return { fits: false, width: de.scrollWidth, window: W, wide };
}

/** When a page can first be said to have shown something. */
export const shownOf = (p, w, doc) => {
  if (p.kind === 'activity') return () => { const el = doc.querySelector('.kl-sim'); return !!el && el.offsetParent !== null; };
  const flatShown = () => RESULTS.some((s) => ((doc.querySelector(s) || {}).textContent || '').trim())
    || [...doc.querySelectorAll('#c3-map, #c3-dom, #c3-img, .c3-figure svg')].some((el) => el.childElementCount > 0);
  // A page with a 3D view has shown something once it has drawn a frame; one without has shown something once
  // its drawing or its readouts carry content. Which it is, is read off the page rather than off the route.
  return () => { const v = viewOf(w); return v ? v.stats.frames > 0 : flatShown(); };
};

/** Whether this page really has a 3D view, once it has loaded. */
export const hasView = (w) => !!viewOf(w);

/**
 * Watches for periods when this tab could not be drawn, so a measurement taken during one is never reported as
 * the page's own. Three signals: the page's visibility, a timer that should fire every 250 ms, and whether the
 * frame being measured is actually on screen (the claude.ai copy scrolls it out of view).
 */
export function makeWatcher({ frameEl, boxEl } = {}) {
  const spans = [];
  let lastTick = performance.now();
  let hiddenSince = typeof document !== 'undefined' && document.hidden ? performance.now() : null;
  let outSince = null;

  const timer = setInterval(() => {
    const now = performance.now();
    if (now - lastTick > 900) spans.push([lastTick, now]);
    lastTick = now;
  }, 250);

  const onVisibility = () => {
    if (document.hidden) hiddenSince = performance.now();
    else if (hiddenSince != null) { spans.push([hiddenSince, performance.now()]); hiddenSince = null; }
  };
  document.addEventListener('visibilitychange', onVisibility);

  let observer = null;
  if (frameEl) {
    try {
      observer = new IntersectionObserver((es) => {
        const e = es[es.length - 1];
        const out = !e.isIntersecting && boxEl && !boxEl.hidden;
        if (out && outSince == null) outSince = performance.now();
        else if (!out && outSince != null) { spans.push([outSince, performance.now()]); outSince = null; }
      });
      observer.observe(frameEl);
    } catch (e) { /* the two signals above remain */ }
  }

  return {
    spans,
    /** How much of [a, b] this tab could not be drawn for. */
    during(a, b) {
      const open = [
        ...(hiddenSince != null ? [[hiddenSince, b]] : []),
        ...(outSince != null ? [[outSince, b]] : []),
      ];
      return coveredMs([...spans, ...open], a, b);
    },
    note(a, b) { spans.push([a, b]); },
    stop() {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', onVisibility);
      if (observer) observer.disconnect();
    },
  };
}

/** Long tasks, where the browser reports them (Safari and Firefox do not). */
export function makeTaskLog() {
  const supported = (() => { try { return PerformanceObserver.supportedEntryTypes.includes('longtask'); } catch (e) { return false; } })();
  const tasks = [];
  if (supported) {
    try { new PerformanceObserver((l) => { for (const e of l.getEntries()) tasks.push([e.startTime, e.duration]); }).observe({ type: 'longtask' }); } catch (e) { /* not available */ }
  }
  return {
    supported,
    tasks,
    since(t) {
      if (!supported) return null;
      const L = tasks.filter(([s]) => s >= t);
      return { count: L.length, longest: r0(Math.max(0, ...L.map(([, d]) => d))), blocking: r0(L.reduce((s, [, d]) => s + Math.max(0, d - 50), 0)) };
    },
  };
}

export function load(frameEl, url) {
  return new Promise((resolve) => {
    const t0 = performance.now();
    const done = setTimeout(() => resolve({ t0, timeout: true }), 45000);
    frameEl.onload = () => { clearTimeout(done); resolve({ t0, loadMs: performance.now() - t0 }); };
    frameEl.src = url;
  });
}

/** Turn and zoom the view, one step per frame: frame rate, and JavaScript per frame. */
export async function turnAndZoom(w, { watcher, taskLog }) {
  const v = viewOf(w);
  if (!v) return null;
  const js = [];
  const off = v.on('render', (ms) => js.push(ms));
  const t0 = performance.now();
  const t = taskLog.tasks.length;
  const at = [t0];
  const step = () => new Promise((r) => w.requestAnimationFrame(() => { at.push(performance.now()); r(); }));
  const cam = { ...v.camera };
  for (let k = 0; k < 120; k += 1) { v.setCamera({ yaw: v.camera.yaw + 0.03 }, true); await step(); }
  for (let k = 0; k < 40; k += 1) { v.setCamera({ zoom: v.camera.zoom * (k < 20 ? 1.02 : 1 / 1.02) }, true); await step(); }
  const secs = (performance.now() - t0) / 1000;
  off();
  try { v.setCamera(cam, true); } catch (e) { /* keep going */ }
  const s = [...js].sort((a, b) => a - b);
  const q = (p) => (s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1) : null);
  const gaps = at.slice(1).map((x, i) => [at[i], x]);
  const g = gaps.map(([a, b]) => b - a).sort((a, b) => a - b);
  const med = g[Math.floor(g.length / 2)];
  const long = gaps.filter(([a, b]) => b - a >= 250);
  // A pause of 0.4 s or more with no long task in it was not the page's work: the browser held its frames back.
  for (const [a, b] of long) {
    if (b - a >= 400 && taskLog.supported && !taskLog.tasks.some(([st, d]) => st < b && st + d > a)) watcher.note(a, b);
  }
  return {
    fps: +(160 / secs).toFixed(1),
    smooth: +(1000 / med).toFixed(1),
    pauses: long.length,
    pausedMs: r0(long.reduce((sum, [a, b]) => sum + b - a, 0)),
    jsMedian: q(0.5),
    jsP95: q(0.95),
    longTasks: taskLog.supported ? taskLog.tasks.length - t : null,
  };
}

export async function graphicsReset(w, doc, { watcher }) {
  const v = viewOf(w);
  if (!v || v.isFallback) return { status: 'n/a' };
  const c = doc.querySelector('.v3d-canvas');
  const g = c && (c.getContext('webgl2') || c.getContext('webgl'));
  const ext = g && g.getExtension('WEBGL_lose_context');
  if (!ext) return { status: 'n/a', note: 'this browser cannot simulate a reset' };
  const before = v.stats.restores || 0;
  const f1 = v.stats.frames;
  const t0 = performance.now();
  ext.loseContext();
  await sleep(60);
  ext.restoreContext();
  const ms = await until(() => (v.stats.restores || 0) > before && v.stats.frames > f1, 8000);
  // Coming back needs a frame, and a page that is not being drawn cannot produce one, so a failure here while the
  // page was held back says nothing about the page.
  const held = watcher.during(t0, performance.now());
  if (ms == null && held > 300) {
    return { status: 'not valid', note: `the page was hidden, out of view or held back for ${(held / 1000).toFixed(1)} s of this test, and a view that is not being drawn cannot come back; check it again with the tab in front` };
  }
  return ms == null ? { status: 'fail', note: 'the view did not come back within 8 s' } : { status: ms <= TARGET.restoreMs ? 'pass' : 'slow', ms: r0(ms) };
}

/** One step of a guided activity's simulation, and how long the readouts take to follow. */
export async function activityStep(w, doc) {
  const sim = doc.querySelector('.kl-sim');
  if (!sim) return { found: false };
  const read = () => `${[...sim.querySelectorAll('tbody tr:not([hidden]) td')].map((td) => td.textContent).join('|')}||${(sim.querySelector('.kl-sim-caption') || {}).textContent || ''}`;
  const boxes = [...sim.querySelectorAll('[data-ctl] input[type=number], [data-ctl] input[type=range]')];
  const controls = sim.querySelectorAll('[data-ctl]').length;
  const rows = sim.querySelectorAll('tbody tr:not([hidden])').length;
  const box = boxes.find((b) => !b.disabled);
  if (!box) return { found: true, controls, rows, stepMs: null, locked: boxes.length > 0 };
  const before = read();
  const t = performance.now();
  const step = Number(box.step) || 0.1;
  const max = Number(box.max);
  const next = Number(box.value) + step;
  box.value = String(Number.isFinite(max) && next > max ? Number(box.value) - step : next);
  box.dispatchEvent(new w.Event('input', { bubbles: true }));
  box.dispatchEvent(new w.Event('change', { bubbles: true }));
  const moved = await until(() => read() !== before, 5000);
  return { found: true, controls, rows, stepMs: moved == null ? null : r0(performance.now() - t), control: box.closest('[data-ctl]').dataset.ctl };
}

/**
 * Measure one page. `ctx` carries the frame, the watcher, the task log and the base paths.
 * The returned record always says how long the tab could not be drawn for, so the caller can mark it invalid.
 */
export async function checkPage(p, ctx, opts = {}) {
  const t0 = performance.now();
  let r;
  try { r = await checkPageInner(p, ctx, opts); } catch (e) { r = { page: p.id, title: p.title, canvas: !!opts.canvas, error: `the check failed: ${e.message}` }; }
  r.hiddenMs = ctx.watcher.during(t0, performance.now());
  r.measuredAt = new Date().toISOString();
  return r;
}

async function checkPageInner(p, ctx, { canvas = false } = {}) {
  const { frameEl, watcher, taskLog, base, copy = false } = ctx;
  const url = urlOf(p, base, { canvas, copy });
  const r = { page: p.id, title: p.title, milestone: p.milestone, url, canvas };
  const errs = [];
  const watch = (w) => {
    try {
      w.addEventListener('error', (e) => errs.push(String(e.message || e)));
      w.addEventListener('unhandledrejection', (e) => errs.push(String((e.reason && e.reason.message) || e.reason)));
    } catch (e) { /* cross-origin */ }
  };

  const tStart = performance.now();
  const L = await load(frameEl, url);
  const w = frameEl.contentWindow;
  const doc = frameEl.contentDocument;
  if (L.timeout) return { ...r, error: 'the page did not finish loading within 45 s' };
  if (!doc) return { ...r, error: 'the page opened, but the check is not allowed to look inside it here' };
  watch(w);

  const shown = shownOf(p, w, doc);
  const first = await until(shown, 30000);
  r.firstPictureMs = first == null ? null : r0(L.loadMs + first);
  r.loadTimedOut = (await idle(doc, 60000, 450)) == null;
  r.loadTasks = taskLog.since(tStart);
  const v = viewOf(w);
  const geometry = watchGeometry(v);
  r.hasView = !!v;
  r.drawnWith = p.kind === 'activity' ? 'a guided activity (its simulation draws in SVG)'
    : !v ? 'a flat drawing (SVG), with no 3D view'
      : v ? (v.isFallback ? 'Canvas (simpler drawing)' : `WebGL (${v.backend})`) : 'no 3D view found';

  if (canvas) {
    r.turn = await turnAndZoom(w, ctx);
    r.meshes = meshComplexity(v, geometry);
    r.errors = errs.slice(0, 5);
    return r;
  }

  r.turn = (!v || p.kind === 'activity') ? null : await turnAndZoom(w, ctx);

  if (p.kind === 'activity') {
    r.activity = await activityStep(w, doc);
    r.fit = overflowOf(doc);
    r.errors = errs.slice(0, 5);
    r.memoryMB = w.performance && w.performance.memory ? r0(w.performance.memory.usedJSHeapSize / 1048576) : null;
    return r;
  }

  const chips = [...doc.querySelectorAll('#c3-presets .la-chip')];
  const ex = [];
  for (const c of chips) {
    await sleep(250);
    const f0 = v ? v.stats.frames : 0;
    const before = snapshot(doc);
    const t = performance.now();
    const tt = performance.now();
    c.click();
    // The two measurements run together: waiting for the tap first would add its whole timeout to the
    // calculation's time and report seconds where the page took a fifth of a second.
    const tapP = until(() => (v ? v.stats.frames > f0 : snapshot(doc).result !== before.result), 2500);
    const calc = await idle(doc);
    const calcMs = calc == null ? null : r0(performance.now() - t);
    const tap = await tapP;
    ex.push({ name: c.textContent.trim(), tapMs: r0(tap), calcMs, tasks: taskLog.since(tt) });
  }
  r.examples = ex;
  const taps = ex.map((e) => e.tapMs).filter((x) => x != null);
  const calcs = ex.map((e) => e.calcMs).filter((x) => x != null);
  r.tapMedianMs = taps.length ? taps.sort((a, b) => a - b)[Math.floor(taps.length / 2)] : null;
  r.calcMaxMs = calcs.length ? Math.max(...calcs) : null;
  r.slowestExample = calcs.length ? ex.find((e) => e.calcMs === r.calcMaxMs).name : null;

  if (chips.length > 1) {
    const t = performance.now();
    const tt = performance.now();
    for (const c of chips) { c.click(); await sleep(40); }
    const settled = await idle(doc);
    const settledMs = settled == null ? null : r0(performance.now() - t);
    const rapid = snapshot(doc);
    chips[chips.length - 1].click();
    const replay = await idle(doc);
    const slow = snapshot(doc);
    r.rapid = {
      settledMs, timedOut: settled == null || replay == null,
      showsLast: settled != null && replay != null && rapid.hash === slow.hash && rapid.result === slow.result,
      tasks: taskLog.since(tt),
    };
  }

  if (p.cancel) r.cancel = await cancelCheck(doc, p.id);

  await sleep(300);
  r.fit = overflowOf(doc);
  r.meshes = meshComplexity(v, geometry);
  r.reset = (!v || p.kind === 'activity') ? { status: 'n/a' } : await graphicsReset(w, doc, ctx);

  const mem = () => (w.performance && w.performance.memory ? r0(w.performance.memory.usedJSHeapSize / 1048576) : null);
  r.memoryMB = mem();
  const L2 = await load(frameEl, url);
  const w2 = frameEl.contentWindow;
  const doc2 = frameEl.contentDocument;
  if (!L2.timeout && doc2) {
    watch(w2);
    const first2 = await until(shownOf(p, w2, doc2), 30000);
    r.secondVisitMs = first2 == null ? null : r0(L2.loadMs + first2);
  }
  r.errors = errs.slice(0, 5);
  return r;
}

/**
 * Watch how much geometry a page actually builds.
 *
 * 3D shipped with the Canvas fallback building six times the geometry it should, because the page asked the
 * drawing profile for a key that does not exist and silently got its own default instead. The view's own stats
 * cannot show this: they count frames, not vertices, and the profile only says what the page was *meant* to
 * use. The only way to see it is to watch what the page hands the view, which is what this does.
 *
 * Call it once after the view exists; read the counter after the page has drawn its examples.
 */
export function watchGeometry(v) {
  const seen = { calls: 0, maxVertices: 0, totalVertices: 0 };
  if (!v || typeof v.set !== 'function') return seen;
  const orig = v.set.bind(v);
  try {
    v.set = (oid, obj, opts) => {
      const n = obj && obj.positions ? obj.positions.length / 3 : 0;
      seen.calls += 1;
      seen.totalVertices += n;
      if (n > seen.maxVertices) seen.maxVertices = n;
      return orig(oid, obj, opts);
    };
  } catch (e) { /* the view is frozen here: the counter stays at zero and is reported as unknown */ }
  return seen;
}

/** What the view says it is drawing with, beside what the page actually built. */
export function meshComplexity(v, seen) {
  if (!v) return null;
  return {
    fallback: !!v.isFallback,
    backend: v.backend || null,
    profileSurface: v.detail && v.detail.surface != null ? v.detail.surface : null,
    profileLines: v.detail ? !!v.detail.lines : null,
    builtCalls: seen ? seen.calls : null,
    builtMaxVertices: seen ? seen.maxVertices : null,
    builtTotalVertices: seen ? seen.totalVertices : null,
  };
}

/** A long calculation, cancelled: it must stop at once and never report back. */
export async function cancelCheck(doc, page) {
  const volume = page === 'C1';
  const f = doc.querySelector(volume ? '#c3-f' : '#c3-x');
  const cancelBtn = doc.querySelector('#c3-cancel');
  const statusEl = doc.querySelector('#c3-status');
  if (!f || !cancelBtn || !statusEl || !doc.querySelector('#c3-int')) {
    return { status: 'fail', note: 'required cancellation controls are missing' };
  }
  f.value = volume ? 'sin(150*x*y+0.35)*cos(170*y+0.25)' : 'sin(60*u)*cos(60*v)';
  f.dispatchEvent(new Event('change', { bubbles: true }));
  const started = await until(() => busy(doc) && !cancelBtn.hidden && !cancelBtn.disabled, 5000);
  if (started == null || !busy(doc)) return { status: 'not valid', note: 'no running calculation to cancel' };
  // Give the runner a turn to start the request. Never click a hidden button on a completed job.
  await sleep(60);
  if (!busy(doc) || cancelBtn.hidden || cancelBtn.disabled) return { status: 'not valid', note: 'finished before Cancel' };
  const t = performance.now();
  cancelBtn.click();
  const stop = await until(() => !busy(doc) && /Cancelled/.test(statusEl.textContent), 3000);
  await sleep(2500);
  const still = /Cancelled/.test(statusEl.textContent) && /Cancelled/.test((doc.querySelector('#c3-int') || {}).textContent || '');
  return { status: stop != null && still ? (stop <= TARGET.cancelMs ? 'pass' : 'slow') : 'fail', ms: r0(stop), stayedCancelled: still };
}

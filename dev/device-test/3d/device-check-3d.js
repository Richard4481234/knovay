// Calculo 3D device check for Milestone 3D: the eight vector-calculus explorers (D1–D8) and the three guided
// activities. Developer only: dev/ is
// never deployed. Open it on a real phone, tablet, Chromebook or laptop, from a copy of the release candidate served to
// that device (docs/m3/3c1/07-device-testing.md) or from the private claude.ai copy. It
//   • describes the device (browser, system, screen, touch, 3D graphics, background calculations);
//   • opens the eleven pages one by one in a frame and measures, on this device: the first picture, a second visit, the
//     long tasks (where the browser reports them), turning and zooming the 3D view (frames per second and JavaScript
//     per frame), every example (the time to the next picture and to the end of its calculation), a long calculation
//     cancelled (C1), all examples tapped in quick succession (the page must end showing the last one), whether the
//     page fits the screen, whether the 3D view comes back after a simulated graphics reset, errors the page reported
//     while it was checked, and, if asked, the same pages drawn with the simpler Canvas drawing;
//   • asks the tester to try each page by hand, and records the answers;
//   • gives a diagnostic summary to copy and a JSON file to download.
// It reports what it measured and nothing else: a check that could not run says so. Nothing is sent anywhere.
// The device description is the same as in ../device-check.js (3B.1), copied here so that the 3B.1 check is unchanged.
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r0 = (x) => (x == null ? null : Math.round(x));
const VERSION = '3D.3';
const TARGET = { firstMs: 3000, tapMs: 200, restoreMs: 1500, fps: 30, cancelMs: 500 };

// ---------------------------------------------------------------- the testing route
const ROUTE = [
  { id: 'D1', slug: 'vector-fields', title: 'Vector fields, divergence and curl', kind: 'explorer', tries: ['Turn the 3D view with one finger and pinch to zoom.', 'Tap \u201cSingular vortex\u201d and read what the page says about its curl and where it is defined.', 'Tap a point of the field to probe it: the Jacobian and its two parts appear.'] },
  { id: 'D2', slug: 'line-integrals', title: 'Line integrals and work', kind: 'explorer', tries: ['Tap \u201cReverse the path\u201d: the work changes sign and the arc length does not.', 'Tap \u201cTwice as fast\u201d: neither integral changes.'] },
  { id: 'D3', slug: 'conservative-fields', title: 'Conservative fields and potentials', kind: 'explorer', flat: true, tries: ['Tap \u201cThe vortex\u201d: the two paths give different answers and the red dot marks what is missing.', 'Type a potential of your own and see whether the page verifies it.'] },
  { id: 'D4', slug: 'greens-theorem', title: 'Green\u2019s theorem', kind: 'explorer', flat: true, tries: ['Tap \u201cThe vortex inside a disc\u201d and read why the two sides are not compared.', 'Move the work slider to its lowest setting and watch an answer become an estimate or unresolved.'] },
  { id: 'D5', slug: 'parametric-surfaces', title: 'Parametric surfaces', kind: 'explorer', tries: ['Tap \u201cA sphere\u201d, then set the point to u = 0: the page says the parameterization is singular there and the surface is not.', 'Make the patch smaller and watch the measurement and the prediction come together.'] },
  { id: 'D6', slug: 'surface-integrals', title: 'Surface integrals and flux', kind: 'explorer', cancel: true, tries: ['Tick \u201cTurn the surface the other way out\u201d: the flux changes sign and the scalar integral does not.', 'Tap \u201cA field that cancels\u201d and find the red half of the sphere.'] },
  { id: 'D7', slug: 'stokes-theorem', title: 'Stokes\u2019 theorem', kind: 'explorer', tries: ['Choose each of the first four surfaces in turn: the flux of the curl does not move.', 'Choose \u201cA whole sphere\u201d and read why there is nothing to travel along.'] },
  { id: 'D8', slug: 'divergence-theorem', title: 'The divergence theorem', kind: 'explorer', tries: ['Choose \u201cA cylinder\u201d and read which pieces had to be turned over to face out.', 'Change the solid\u2019s size: both sides follow it.'] },
  { id: 'A1', slug: 'where-does-the-fluid-go', title: 'Where does the fluid go? (activity)', kind: 'activity', tries: ['Move the square about the field and watch the flux and the circulation follow.', 'Answer one practice question and check that it is marked.'] },
  { id: 'A2', slug: 'does-the-path-matter', title: 'Does the path matter? (activity)', kind: 'activity', tries: ['Try all three routes with the vortex and find the difference of 2\u03c0.', 'Record three rows in the table.'] },
  { id: 'A3', slug: 'the-boundary-tells-the-story', title: 'The boundary tells the story (activity)', kind: 'activity', tries: ['Move the bulge k and watch the flux of the curl stay where it is.', 'Switch to the closed surface and read a volume off the flux.'] },
];
// A copy of the pages published beside this one as a claude.ai page (tools/perf/device-check-artifact.mjs, KIT=3c)
// sets window.KV_DEVICE_CHECK_COPY = { lab, learn, config }: see ../device-check.js.
const COPY = window.KV_DEVICE_CHECK_COPY || null;
let BASE = null;
async function findBase() {
  if (COPY) return { lab: COPY.lab, learn: COPY.learn, config: COPY.config };
  for (const b of [{ lab: '/calculo-3d/', learn: '/learn/', config: 'release candidate (served locally)' }]) {
    try { const r = await fetch(`${b.lab}vector-fields/`, { method: 'HEAD', cache: 'no-store' }); if (r.ok) return b; } catch (e) { /* not here */ }
  }
  return null;
}
// an explorer lives under the lab, a guided activity under /learn/ (the 3C route had no activities in it)
// an explorer lives under the lab, a guided activity under /learn/ and is opened at the stage that holds its
// simulation (the 3C route had no activities in it)
const urlOf = (p, canvas) => `${p.kind === 'activity' ? BASE.learn : BASE.lab}${p.slug}/${COPY ? 'index.html' : ''}${canvas ? '?renderer=canvas' : ''}${p.kind === 'activity' ? '#explore' : ''}`;

// ---------------------------------------------------------------- the device (as in ../device-check.js)
function browserOf(ua) {
  const m = (re) => { const x = ua.match(re); return x ? x[1] : null; };
  let b = 'unknown browser';
  if (m(/EdgA?\/([\d.]+)/)) b = `Edge ${m(/EdgA?\/(\d+)/)}`;
  else if (m(/SamsungBrowser\/([\d.]+)/)) b = `Samsung Internet ${m(/SamsungBrowser\/(\d+)/)}`;
  else if (m(/OPR\/([\d.]+)/)) b = `Opera ${m(/OPR\/(\d+)/)}`;
  else if (m(/CriOS\/([\d.]+)/)) b = `Chrome ${m(/CriOS\/(\d+)/)} (iOS)`;
  else if (m(/FxiOS\/([\d.]+)/)) b = `Firefox ${m(/FxiOS\/(\d+)/)} (iOS)`;
  else if (m(/Firefox\/([\d.]+)/)) b = `Firefox ${m(/Firefox\/(\d+)/)}`;
  else if (m(/Chrome\/([\d.]+)/)) b = `Chrome ${m(/Chrome\/(\d+)/)}`;
  else if (m(/Version\/([\d.]+).*Safari/)) b = `Safari ${m(/Version\/([\d.]+)/)}`;
  let os = 'unknown system';
  if (/iPhone/.test(ua)) os = `iOS ${(m(/OS (\d+[_\d]*)/) || '').replace(/_/g, '.')}`;
  else if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) os = 'iPadOS';
  else if (/Android/.test(ua)) os = `Android ${m(/Android ([\d.]+)/) || ''}`.trim();
  else if (/CrOS/.test(ua)) os = 'ChromeOS';
  else if (/Windows/.test(ua)) os = 'Windows';
  else if (/Macintosh/.test(ua)) os = 'macOS';
  else if (/Linux/.test(ua)) os = 'Linux';
  return { browser: b, system: os };
}
function webglFacts() {
  const out = {};
  for (const kind of ['webgl2', 'webgl']) {
    try {
      const c = document.createElement('canvas'), gl = c.getContext(kind);
      if (!gl) { out[kind] = 'not available'; continue; }
      const d = gl.getExtension('WEBGL_debug_renderer_info');
      out[kind] = String(d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER));
      const l = gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext();
    } catch (e) { out[kind] = `error: ${e.message}`; }
  }
  return out;
}
function graphicsOf(w) {
  const vals = [w.webgl2, w.webgl];
  if (vals.every((v) => v === 'not available')) return { status: 'no WebGL', text: 'No WebGL: Calculo 3D uses its simpler Canvas drawing here' };
  const name = vals.find((v) => v !== 'not available' && !v.startsWith('error:')) || '';
  if (!name) return { status: 'WebGL failed', text: `WebGL failed to start (${vals.find((v) => v.startsWith('error:')).slice(7)}): the simpler Canvas drawing is used` };
  if (/swiftshader|llvmpipe|softpipe|basic render|software|warp/i.test(name)) return { status: 'software', text: `WebGL in software, without the graphics hardware (${name}): slower than usual` };
  if (/^(webkit webgl|mozilla|apple gpu)$/i.test(name.trim())) return { status: 'hardware (likely)', text: `WebGL; the browser hides the graphics hardware’s name (${name})` };
  return { status: 'hardware', text: `WebGL with graphics hardware: ${name}` };
}
async function workersOf() {
  if (typeof Worker === 'undefined') return 'not available: integrals are computed on the page itself (slower to respond)';
  try {
    const url = URL.createObjectURL(new Blob(['postMessage(1)'], { type: 'text/javascript' }));
    const ok = await new Promise((res) => { const w = new Worker(url, { type: 'module' }); const t = setTimeout(() => { w.terminate(); res(false); }, 3000); w.onmessage = () => { clearTimeout(t); w.terminate(); res(true); }; w.onerror = () => { clearTimeout(t); res(false); }; });
    return ok ? 'available: integrals are computed in the background' : 'could not start: integrals are computed on the page itself';
  } catch (e) { return 'could not start: integrals are computed on the page itself'; }
}
const ua = navigator.userAgent, bo = browserOf(ua), gl = webglFacts(), gr = graphicsOf(gl);
const LONGTASKS = (() => { try { return PerformanceObserver.supportedEntryTypes.includes('longtask'); } catch (e) { return false; } })();
const device = {
  browser: bo.browser, system: bo.system, screen: `${screen.width} × ${screen.height}`, window: `${innerWidth} × ${innerHeight}`, pixelRatio: devicePixelRatio,
  input: matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse or trackpad', orientation: innerWidth > innerHeight ? 'landscape' : 'portrait',
  graphics: gr.text, graphicsStatus: gr.status, webgl2: gl.webgl2, webgl: gl.webgl, workers: 'checking…',
  cpuThreads: navigator.hardwareConcurrency || 'not reported', memoryGB: navigator.deviceMemory || 'not reported',
  longTasks: LONGTASKS ? 'reported by this browser' : 'not reported by this browser (Safari and Firefox do not)',
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, darkMode: matchMedia('(prefers-color-scheme: dark)').matches,
  site: location.host || 'a local file', userAgent: ua,
};
const LABEL = { browser: 'Browser', system: 'System', screen: 'Screen (CSS pixels)', window: 'Browser window', pixelRatio: 'Pixel ratio', input: 'Input', orientation: 'Orientation now', graphics: '3D graphics', graphicsStatus: 'Graphics (short)', webgl2: 'WebGL 2', webgl: 'WebGL 1', workers: 'Background calculations', cpuThreads: 'Processor threads', memoryGB: 'Memory (GB, approximate)', longTasks: 'Long tasks', reducedMotion: 'Reduce motion', darkMode: 'Dark mode', site: 'Opened from', userAgent: 'User agent' };
function showDevice() { $('#device').innerHTML = Object.entries(device).map(([k, v]) => `<tr><th scope="row">${esc(LABEL[k] || k)}</th><td>${esc(v)}</td></tr>`).join(''); }
if (gr.status === 'no WebGL') $('#no-webgl').hidden = false;
showDevice();
workersOf().then((w) => { device.workers = w; showDevice(); summary(); });

const turns = [];
let lastO = device.orientation;
addEventListener('resize', () => {
  const o = innerWidth > innerHeight ? 'landscape' : 'portrait';
  if (o === lastO) return; lastO = o;
  setTimeout(() => { turns.push({ to: o, window: `${innerWidth} × ${innerHeight}`, fits: document.documentElement.scrollWidth <= innerWidth + 1, at: new Date().toISOString() }); summary(); }, 400);
});

// ---------------------------------------------------------------- measuring
// 3C.2: when this tab is hidden (another tab in front, the window minimized or covered), browsers stop drawing and slow
// timers to about once a second, so frame rates, first pictures and "settled" times measured then are not the page's.
// Such periods are recorded in two ways: the page's visibility, and a timer that should fire every 250 ms (a gap of
// 0.9 s or more means the browser held it back, or the page could not respond). A page checked during one is marked in
// the table and the summary.
const hiddenSpans = [];
let lastTick = performance.now();
setInterval(() => { const now = performance.now(); if (now - lastTick > 900) hiddenSpans.push([lastTick, now]); lastTick = now; }, 250);
let hiddenSince = document.hidden ? performance.now() : null;
document.addEventListener('visibilitychange', () => {
  if (document.hidden) hiddenSince = performance.now();
  else if (hiddenSince != null) { hiddenSpans.push([hiddenSince, performance.now()]); hiddenSince = null; }
});
// 3C.3: a browser also stops drawing a frame that is out of view when the page around it comes from another site, as
// the claude.ai copy of this check does: scrolling down to read the table stops the page being checked, while this
// page's timers keep running, so neither test above sees it. The frame is therefore kept in view during the checks
// (fixed to the bottom of the window, see .running in index.html), and any time it is out of view is recorded too.
let outSince = null;
try {
  new IntersectionObserver((es) => {
    const e = es[es.length - 1], box = $('#frame-box'), out = !e.isIntersecting && box && !box.hidden;
    if (out && outSince == null) outSince = performance.now();
    else if (!out && outSince != null) { hiddenSpans.push([outSince, performance.now()]); outSince = null; }
  }).observe($('#frame'));
} catch (e) { /* not available: the two tests above remain */ }
// the time in [a, b] covered by any recorded span (the spans can overlap: merged first)
const hiddenDuring = (a, b) => {
  const spans = [...hiddenSpans, ...(hiddenSince != null ? [[hiddenSince, b]] : []), ...(outSince != null ? [[outSince, b]] : [])].map(([x, y]) => [Math.max(x, a), Math.min(y, b)]).filter(([x, y]) => y > x).sort((u, v) => u[0] - v[0]);
  let total = 0, end = -Infinity;
  for (const [x, y] of spans) { if (y <= end) continue; total += y - Math.max(x, end); end = y; }
  return r0(total);
};
// Long tasks of a same-origin frame are reported to this page too (where the browser reports long tasks at all)
const tasks = [];
if (LONGTASKS) { try { new PerformanceObserver((l) => { for (const e of l.getEntries()) tasks.push([e.startTime, e.duration]); }).observe({ type: 'longtask' }); } catch (e) { /* not available */ } }
const tasksSince = (t) => { const L = tasks.filter(([s]) => s >= t); return LONGTASKS ? { count: L.length, longest: r0(Math.max(0, ...L.map(([, d]) => d))), blocking: r0(L.reduce((s, [, d]) => s + Math.max(0, d - 50), 0)) } : null; };
const frameEl = () => $('#frame');
function load(url) {
  return new Promise((resolve) => {
    const f = frameEl(), t0 = performance.now();
    const done = setTimeout(() => resolve({ t0, timeout: true }), 45000);
    f.onload = () => { clearTimeout(done); resolve({ t0, loadMs: performance.now() - t0 }); };
    f.src = url;
  });
}
async function until(test, ms) { const t = performance.now(); for (;;) { let v = null; try { v = test(); } catch (e) { v = null; } if (v) return performance.now() - t; if (performance.now() - t > ms) return null; await sleep(16); } }
const viewOf = (w) => w.kvView3d || null;
const busy = (doc) => doc.documentElement.hasAttribute('data-c3-busy');
// until no calculation is running. A tap on an example starts its calculation at once; a typed change starts it after the
// inputs' debounce (350–400 ms), so the check waits that long first (after = 450)
async function idle(doc, ms = 60000, after = 40) { await sleep(after); return until(() => !busy(doc), ms); }
function overflowOf(doc) {
  const de = doc.documentElement, W = de.clientWidth, wide = [];
  if (de.scrollWidth <= W + 1) return { fits: true, wide };
  for (const el of doc.body.querySelectorAll('*')) { const r = el.getBoundingClientRect(); if (r.right > W + 1 && r.width > 0 && getComputedStyle(el).position !== 'fixed') { wide.push(`${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}`); if (wide.length > 4) break; } }
  return { fits: false, width: de.scrollWidth, window: W, wide };
}
async function graphicsReset(w, doc) {
  const v = viewOf(w); if (!v || v.isFallback) return { status: 'n/a' };
  const c = doc.querySelector('.v3d-canvas'), g = c && (c.getContext('webgl2') || c.getContext('webgl')), ext = g && g.getExtension('WEBGL_lose_context');
  if (!ext) return { status: 'n/a', note: 'this browser cannot simulate a reset' };
  const before = v.stats.restores || 0, f1 = v.stats.frames, t0 = performance.now();
  ext.loseContext(); await sleep(60); ext.restoreContext();
  const ms = await until(() => (v.stats.restores || 0) > before && v.stats.frames > f1, 8000);
  // 3D.3: coming back needs a frame, and a hidden or out-of-view page is not drawn at all, so a failure here while
  // the page was held back says nothing about the page. Report that rather than a verdict that cannot be trusted.
  const held = hiddenDuring(t0, performance.now());
  if (ms == null && held > 300) return { status: 'not valid', note: `the page was hidden, out of view or held back for ${(held / 1000).toFixed(1)} s of this test, and a view that is not being drawn cannot come back; check it again with the tab in front` };
  return ms == null ? { status: 'fail', note: 'the view did not come back within 8 s' } : { status: ms <= TARGET.restoreMs ? 'pass' : 'slow', ms: r0(ms) };
}
// turning (120 small steps) and zooming (40) the view, one step per frame: frames per second and JavaScript per frame.
// 3C.3: the time between frames is recorded as well. "fps" is the overall rate, as before; "smooth" is the rate at the
// median time between frames, which a pause does not change; "pauses" are gaps of a quarter of a second or more. A
// pause of 0.4 s or more with no long task in it was not the page's work (the page was idle): the browser held its
// frames back, so it is recorded like a hidden tab and the page is marked.
async function turnAndZoom(w) {
  const v = viewOf(w); if (!v) return null;
  const js = [], off = v.on('render', (ms) => js.push(ms)), t0 = performance.now(), t = tasks.length, at = [t0];
  const step = () => new Promise((r) => w.requestAnimationFrame(() => { at.push(performance.now()); r(); }));
  const cam = { ...v.camera };
  for (let k = 0; k < 120; k++) { v.setCamera({ yaw: v.camera.yaw + 0.03 }, true); await step(); }
  for (let k = 0; k < 40; k++) { v.setCamera({ zoom: v.camera.zoom * (k < 20 ? 1.02 : 1 / 1.02) }, true); await step(); }
  const secs = (performance.now() - t0) / 1000; off(); try { v.setCamera(cam, true); } catch (e) { /* keep going */ }
  const s = [...js].sort((a, b) => a - b), q = (p) => (s.length ? +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1) : null);
  const gaps = at.slice(1).map((x, i) => [at[i], x]), g = gaps.map(([a, b]) => b - a).sort((a, b) => a - b), med = g[Math.floor(g.length / 2)];
  const long = gaps.filter(([a, b]) => b - a >= 250);
  for (const [a, b] of long) if (b - a >= 400 && LONGTASKS && !tasks.some(([st, d]) => st < b && st + d > a)) hiddenSpans.push([a, b]);
  return { fps: +(160 / secs).toFixed(1), smooth: +(1000 / med).toFixed(1), pauses: long.length, pausedMs: r0(long.reduce((sum, [a, b]) => sum + b - a, 0)), jsMedian: q(0.5), jsP95: q(0.95), longTasks: LONGTASKS ? tasks.length - t : null };
}
// the readouts a 3D page shows its answers in: enough of them that two different examples cannot leave the same text
const RESULTS = ['#c3-int', '#c3-left', '#c3-right', '#c3-A', '#c3-B', '#c3-area', '#c3-stretch', '#c3-curl', '#c3-div', '#c3-point'];
function snapshot(doc) { return { hash: doc.defaultView.location.hash, result: RESULTS.map((s) => (doc.querySelector(s) || {}).textContent || '').join('|') }; }
// when a page can first be said to have shown something: a frame for a 3D view, a filled readout or a drawn map for a
// flat page, and the simulation itself for a guided activity
const shownOf = (p, w, doc) => {
  if (p.kind === 'activity') return () => { const el = doc.querySelector('.kl-sim'); return !!el && el.offsetParent !== null; };
  if (p.flat) return () => RESULTS.some((s) => ((doc.querySelector(s) || {}).textContent || '').trim()) || ((doc.querySelector('#c3-map') || {}).childElementCount > 0);
  return () => { const v = viewOf(w); return !!v && v.stats.frames > 0; };
};
// one step of a guided activity's simulation: find the first number control, press the right-arrow key on it, and
// measure how long the readouts take to follow. The lesson is opened at its Explore stage, where the simulation is.
async function activityStep(w, doc) {
  const sim = doc.querySelector('.kl-sim');
  if (!sim) return { found: false };
  // the caption under the figure names the values, so it moves whenever a control does, even when an activity is
  // built so that its answers do not move: that is the point of the third one
  const read = () => [...sim.querySelectorAll('tbody tr:not([hidden]) td')].map((td) => td.textContent).join('|')
    + '||' + ((sim.querySelector('.kl-sim-caption') || {}).textContent || '');
  const boxes = [...sim.querySelectorAll('[data-ctl] input[type=number], [data-ctl] input[type=range]')];
  const controls = sim.querySelectorAll('[data-ctl]').length, rows = sim.querySelectorAll('tbody tr:not([hidden])').length;
  const box = boxes.find((b) => !b.disabled);
  if (!box) return { found: true, controls, rows, stepMs: null, locked: boxes.length > 0 };
  const before = read(), t = performance.now();
  const step = Number(box.step) || 0.1, max = Number(box.max);
  const next = Number(box.value) + step;
  box.value = String(Number.isFinite(max) && next > max ? Number(box.value) - step : next);
  box.dispatchEvent(new w.Event('input', { bubbles: true }));
  box.dispatchEvent(new w.Event('change', { bubbles: true }));
  const moved = await until(() => read() !== before, 5000);
  return { found: true, controls, rows, stepMs: moved == null ? null : r0(performance.now() - t), control: box.closest('[data-ctl]').dataset.ctl };
}
async function checkPage(p, opts = {}) {
  const t0 = performance.now(), r = await checkPageInner(p, opts);
  r.hiddenMs = hiddenDuring(t0, performance.now());
  return r;
}
async function checkPageInner(p, { canvas = false } = {}) {
  const r = { page: p.id, title: p.title, url: urlOf(p, canvas), canvas };
  const errs = [];
  const watch = (w) => { try { w.addEventListener('error', (e) => errs.push(String(e.message || e))); w.addEventListener('unhandledrejection', (e) => errs.push(String(e.reason && e.reason.message || e.reason))); } catch (e) { /* cross-origin */ } };
  // first visit
  const tStart = performance.now(), L = await load(r.url), w = frameEl().contentWindow, doc = frameEl().contentDocument;
  if (L.timeout) return { ...r, error: 'the page did not finish loading within 45 s' };
  if (!doc) return { ...r, error: 'the page opened, but the check is not allowed to look inside it here' };
  watch(w);
  const shown = shownOf(p, w, doc);
  const first = await until(shown, 30000);
  r.firstPictureMs = first == null ? null : r0(L.loadMs + first);
  await idle(doc, 60000, 450);
  r.loadTasks = tasksSince(tStart);
  const v = viewOf(w);
  r.drawnWith = p.kind === 'activity' ? 'a guided activity (its simulation draws in SVG)'
    : p.flat ? 'a flat map (SVG)' : v ? (v.isFallback ? 'Canvas (simpler drawing)' : `WebGL (${v.backend})`) : 'no 3D view found';
  if (canvas) {   // the fallback: the first picture and turning only
    r.turn = await turnAndZoom(w); r.errors = errs.slice(0, 5); return r;
  }
  r.turn = (p.flat || p.kind === 'activity') ? null : await turnAndZoom(w);
  // a guided activity has no examples: what is measured instead is its simulation — that it is there, and how long
  // it takes to answer one step of one of its controls
  if (p.kind === 'activity') {
    r.activity = await activityStep(w, doc);
    r.fit = overflowOf(doc);
    r.errors = errs.slice(0, 5);
    r.memoryMB = w.performance && w.performance.memory ? r0(w.performance.memory.usedJSHeapSize / 1048576) : null;
    return r;
  }
  // every example: the time to the next picture (or readout) and to the end of its calculation
  const chips = [...doc.querySelectorAll('#c3-presets .la-chip')], ex = [];
  for (const c of chips) {
    await sleep(250);
    const f0 = v ? v.stats.frames : 0, before = snapshot(doc), t = performance.now(), tt = performance.now();
    c.click();
    // 3D.2: the two measurements run together. On a page with no 3D view the tap is noticed by a readout changing,
    // and two examples can leave the same text there; waiting for that first would add its whole timeout to the
    // calculation's time and report seconds where the page took a fifth of a second.
    const tapP = until(() => (v ? v.stats.frames > f0 : snapshot(doc).result !== before.result), 2500);
    const calc = await idle(doc);
    const calcMs = calc == null ? null : r0(performance.now() - t);
    const tap = await tapP;
    ex.push({ name: c.textContent.trim(), tapMs: r0(tap), calcMs, tasks: tasksSince(tt) });
  }
  r.examples = ex;
  const taps = ex.map((e) => e.tapMs).filter((x) => x != null), calcs = ex.map((e) => e.calcMs).filter((x) => x != null);
  r.tapMedianMs = taps.length ? taps.sort((a, b) => a - b)[Math.floor(taps.length / 2)] : null;
  r.calcMaxMs = calcs.length ? Math.max(...calcs) : null;
  r.slowestExample = calcs.length ? ex.find((e) => e.calcMs === r.calcMaxMs).name : null;
  // all examples tapped in quick succession: the page must end showing the last one
  if (chips.length > 1) {
    const t = performance.now(), tt = performance.now();
    for (const c of chips) { c.click(); await sleep(40); }
    const settled = await idle(doc);
    const rapid = snapshot(doc);
    chips[chips.length - 1].click(); await idle(doc);
    const slow = snapshot(doc);
    r.rapid = { settledMs: settled == null ? null : r0(performance.now() - t), showsLast: rapid.hash === slow.hash && rapid.result === slow.result, tasks: tasksSince(tt) };
  }
  // a long calculation cancelled (D6): it must stop at once and never report back
  if (p.cancel) {
    const f = doc.querySelector('#c3-x');
    f.value = 'sin(60*u)*cos(60*v)'; f.dispatchEvent(new Event('change', { bubbles: true }));
    const started = await until(() => busy(doc), 5000);
    if (started == null) r.cancel = { status: 'n/a', note: 'the calculation finished before it could be cancelled' };
    else {
      await sleep(400); const t = performance.now(); doc.querySelector('#c3-cancel').click();
      const stop = await until(() => !busy(doc) && /Cancelled/.test(doc.querySelector('#c3-status').textContent), 3000);
      await sleep(2500);
      const still = /Cancelled/.test(doc.querySelector('#c3-status').textContent) && /Cancelled/.test(doc.querySelector('#c3-int').textContent);
      r.cancel = { status: stop != null && still ? (stop <= TARGET.cancelMs ? 'pass' : 'slow') : 'fail', ms: r0(stop), stayedCancelled: still };
    }
  }
  await sleep(300);
  r.fit = overflowOf(doc);
  r.reset = (p.flat || p.kind === 'activity') ? { status: 'n/a' } : await graphicsReset(w, doc);
  // a second visit (from the browser's cache): the first picture again, and memory if the browser reports it
  const mem = () => (w.performance && w.performance.memory ? r0(w.performance.memory.usedJSHeapSize / 1048576) : null);
  r.memoryMB = mem();
  const L2 = await load(r.url), w2 = frameEl().contentWindow, doc2 = frameEl().contentDocument;
  if (!L2.timeout && doc2) {
    watch(w2);
    const first2 = await until(shownOf(p, w2, doc2), 30000);
    r.secondVisitMs = first2 == null ? null : r0(L2.loadMs + first2);
  }
  r.errors = errs.slice(0, 5);
  return r;
}
const results = [];
const cls = (ok) => (ok === true ? 'pass' : ok === false ? 'fail' : 'info');
const cell = (text, ok) => `<td class="${cls(ok)}">${esc(text)}</td>`;
// times are found by checking every 16 ms or so, so a smaller one is shown as “under 16 ms”
const ms = (x) => (x == null ? '—' : x < 16 ? 'under 16 ms' : `${x} ms`);
function render() {
  $('#auto').innerHTML = results.map((r) => {
    if (r.error) return `<tr><th scope="row">${esc(r.page)}${r.canvas ? ' (Canvas)' : ''}</th><td colspan="9" class="fail">${esc(r.error)}</td></tr>`;
    const t = r.turn, hid = r.hiddenMs > 0 ? `<br><span class="fail">checked while this tab was hidden, out of view or held back for ${(r.hiddenMs / 1000).toFixed(1)} s: not valid</span>` : '';
    return `<tr><th scope="row">${esc(r.page)}${r.canvas ? ' (Canvas)' : ''}${hid}</th><td>${esc(r.drawnWith)}</td>${cell(ms(r.firstPictureMs), r.firstPictureMs == null ? false : r.firstPictureMs <= TARGET.firstMs)}`
      + `${cell(t ? `${t.fps} fps, ${t.jsMedian} ms JS${t.pauses ? ` (frames stopped for ${(t.pausedMs / 1000).toFixed(1)} s; ${t.smooth} fps otherwise)` : ''}` : '—', t ? t.fps >= TARGET.fps : null)}`
      + `${cell(r.canvas ? '—' : ms(r.tapMedianMs), r.tapMedianMs == null ? null : r.tapMedianMs <= TARGET.tapMs)}`
      + `${cell(r.canvas ? '—' : r.calcMaxMs == null ? '—' : `${r.calcMaxMs} ms (${r.slowestExample})`, null)}`
      + `${cell(r.rapid ? (r.rapid.showsLast ? `yes, ${r.rapid.settledMs} ms` : 'NO') : '—', r.rapid ? r.rapid.showsLast : null)}`
      + `${cell(r.cancel ? `${r.cancel.status}${r.cancel.ms != null ? `, ${ms(r.cancel.ms)}` : ''}` : '—', r.cancel ? r.cancel.status === 'pass' : null)}`
      + `${cell(r.fit ? (r.fit.fits ? 'yes' : `no (${r.fit.width} px)`) : '—', r.fit ? r.fit.fits : null)}`
      + `${cell(r.reset ? `${r.reset.status}${r.reset.ms ? `, ${r.reset.ms} ms` : ''}` : '—', r.reset && r.reset.status !== 'n/a' ? r.reset.status === 'pass' : null)}`
      + `${cell(r.errors && r.errors.length ? r.errors.length : 'none', !(r.errors && r.errors.length))}</tr>`;
  }).join('');
}
$('#run').addEventListener('click', async () => {
  const btn = $('#run'), status = $('#auto-status'); btn.disabled = true; results.length = 0; render();
  BASE = BASE || await findBase();
  if (!BASE) { status.textContent = 'The Calculo 3D pages were not found here, so the automatic checks cannot run. Open this page from a copy of the release candidate that includes them (see the testing instructions).'; btn.disabled = false; return; }
  $('#frame-box').hidden = false; $('#frame-box').classList.add('running'); document.body.classList.add('checking');
  // some pages only: ?only=C6,C7, or #only-c6-c7 (the claude.ai copy passes only a plain #name to the page)
  const fromHash = /^#only-([a-z0-9-]+)$/i.exec(location.hash);
  const only = new URLSearchParams(location.search).get('only') || (fromHash ? fromHash[1].toUpperCase().split('-').join(',') : null);
  const list = ROUTE.filter((p) => !only || only.split(',').includes(p.id));
  const fallback = $('#with-canvas').checked ? list.filter((p) => !p.flat) : [];
  const all = [...list.map((p) => [p, false]), ...fallback.map((p) => [p, true])];
  for (let i = 0; i < all.length; i++) {
    const [p, canvas] = all[i];
    status.textContent = `Checking ${i + 1} of ${all.length}: ${p.id} ${p.title}${canvas ? ', simpler drawing' : ''}…`;
    try { results.push(await checkPage(p, { canvas })); } catch (e) { results.push({ page: p.id, title: p.title, canvas, error: `the check failed: ${e.message}` }); }
    render(); save(); summary();
  }
  frameEl().src = 'about:blank'; $('#frame-box').hidden = true; $('#frame-box').classList.remove('running'); document.body.classList.remove('checking');
  const hidden = results.filter((r) => r.hiddenMs > 0).map((r) => `${r.page}${r.canvas ? ' (Canvas)' : ''}`);
  status.textContent = `Done: ${all.length} checks (${BASE.config}).${hidden.length ? ` This tab was hidden, out of view or held back during ${hidden.join(', ')}: please run those again with the tab in front (add #only-${[...new Set(hidden.map((h) => h.split(' ')[0].toLowerCase()))].join('-')} to this page's address, then reload it).` : ''} Now try the pages yourself (step 4).`; btn.disabled = false;
});

// ---------------------------------------------------------------- by hand
const COMMON = [
  ['touch', 'Turning the 3D views with one finger and zooming with two fingers (or the + and − buttons) works smoothly'],
  ['buttons', 'Buttons, sliders, the examples and the text boxes are easy to tap, and nothing needs a mouse'],
  ['read', 'All text, results and explanations are readable without zooming, and nothing is cut off at the right edge'],
  ['zoom', 'Zooming the browser in (pinch, or Ctrl/Cmd and +) to twice the size keeps everything readable without scrolling sideways'],
  ['rotate', 'Turning the device between portrait and landscape keeps every page usable'],
  ['away', 'Switching to another app or tab for a minute and coming back leaves the 3D views drawn correctly'],
  ['calc', 'On D6, D7 and D8, “Calculating…” is replaced by the results within a few seconds, and the page scrolls and responds meanwhile'],
  ['cancel', 'On D5 to D8, when a calculation takes long enough for a Cancel button to appear, pressing it stops it at once and the page says it was cancelled (answer Works if it is always too quick for the button to appear)'],
  ['rapid', 'Tapping several examples quickly one after another ends with the last one shown, with its own results'],
  ['heat', 'After all this, the device is not uncomfortably hot and the pages still respond'],
];
async function showRoute() {
  BASE = BASE || await findBase();
  $('#route').innerHTML = ROUTE.map((p) => `<li><b>${esc(p.id)}: ${BASE && !COPY ? `<a href="${esc(urlOf(p))}" target="_blank" rel="noopener">${esc(p.title)}</a>` : esc(p.title)}</b>${BASE && COPY ? ` <button type="button" class="secondary" data-try="${esc(p.id)}" aria-expanded="false">Open it here</button>` : ''}<ul>${p.tries.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></li>`).join('');
  $('#checks').innerHTML = [...ROUTE.map((p) => [`page-${p.id}`, `${p.id}: ${p.title} worked as described`]), ...COMMON].map(([id, text]) => `<fieldset class="check"><legend>${esc(text)}</legend>${['Works', 'Problem', 'Not tried'].map((a) => `<label><input type="radio" name="${id}" value="${a}"> ${a}</label>`).join('')}<label class="note">Notes <input type="text" name="${id}-note"></label></fieldset>`).join('');
  restore();
}
let tryBox = null;
function tryHere(btn) {
  const p = ROUTE.find((q) => q.id === btn.dataset.try), li = btn.closest('li');
  if (!tryBox) {
    tryBox = document.createElement('div'); tryBox.className = 'try-box';
    tryBox.innerHTML = '<iframe title="A page of the testing route"></iframe><p><button type="button" class="secondary">Close the page</button></p>';
    tryBox.querySelector('button').addEventListener('click', () => closeTry(true));
  }
  const open = tryBox.parentNode === li; closeTry(false); if (open) return;
  li.append(tryBox); tryBox.querySelector('iframe').src = urlOf(p); btn.textContent = 'Close it';
  btn.setAttribute('aria-expanded', 'true'); tryBox.querySelector('iframe').title = `${p.id}: ${p.title}`;
  li.scrollIntoView({ block: 'start', behavior: 'auto' });
}
function closeTry(focus) {
  if (!tryBox || !tryBox.parentNode) return;
  const btn = tryBox.parentNode.querySelector('[data-try]'); tryBox.querySelector('iframe').src = 'about:blank'; tryBox.remove();
  if (btn) { btn.textContent = 'Open it here'; btn.setAttribute('aria-expanded', 'false'); if (focus) btn.focus(); }
}
$('#route').addEventListener('click', (e) => { const b = e.target.closest('[data-try]'); if (b) tryHere(b); });
// 4A.0: this kit was copied from the 3C kit and kept its storage key, so running one silently overwrote the
// other's saved results. Only accept fallback data identified as 3D by its pages.
const KEY = 'kv-device-check-3d1';
const LEGACY_KEY = 'kv-device-check-3c1';
function save() { try { localStorage.setItem(KEY, JSON.stringify({ results, form: Object.fromEntries(new FormData($('#sheet'))) })); } catch (e) { /* storage may be unavailable */ } }
function restore() {
  try {
    const own = localStorage.getItem(KEY);
    const d = JSON.parse(own || localStorage.getItem(LEGACY_KEY) || 'null'); if (!d) return;
    const ids = [...(d.results || []).map((r) => r.page), ...Object.keys(d.form || {})
      .filter((k) => k.startsWith('page-')).map((k) => k.split('-')[1])];
    if (!own && (!ids.length || !ids.every((id) => ROUTE.some((p) => p.id === id)))) return;
    if (!results.length) { results.push(...(d.results || [])); render(); }
    for (const [k, v] of Object.entries(d.form || {})) { const el = document.querySelector(`[name="${k}"][value="${CSS.escape(v)}"]`) || document.querySelector(`[name="${k}"]:not([type=radio])`); if (el) { if (el.type === 'radio') el.checked = true; else el.value = v; } }
  } catch (e) { /* nothing saved */ }
}
$('#sheet').addEventListener('change', () => { save(); summary(); });
$('#sheet').addEventListener('input', () => { save(); summary(); });
$('#sheet').addEventListener('submit', (e) => e.preventDefault());

// ---------------------------------------------------------------- results
function report() {
  const form = Object.fromEntries(new FormData($('#sheet')));
  const checks = [...ROUTE.map((p) => [`page-${p.id}`, `${p.id}: ${p.title}`]), ...COMMON].map(([id, text]) => ({ id, text, answer: form[id] || 'not answered', note: form[`${id}-note`] || '' }));
  return { kind: 'Calculo 3D device check', version: VERSION, when: new Date().toISOString(), deviceName: form.device || '', site: BASE ? BASE.config : 'not found', device, automatic: results, orientationChanges: turns, checks, other: form.other || '' };
}
const lt = (t) => (t ? `${t.count} long task${t.count === 1 ? '' : 's'}, longest ${t.longest} ms, blocking ${t.blocking} ms` : 'long tasks not reported');
function summary() {
  const R = report(), L = [`Calculo 3D device check (${VERSION}), ${new Date().toLocaleString()}`, `Device: ${R.deviceName || '(not named)'}`, `Pages: ${R.site}`, ''];
  for (const k of ['browser', 'system', 'screen', 'window', 'pixelRatio', 'input', 'graphics', 'workers', 'cpuThreads', 'memoryGB', 'longTasks']) L.push(`${LABEL[k]}: ${device[k]}`);
  L.push('', 'Automatic checks:');
  if (!results.length) L.push('  not run');
  for (const r of results) {
    if (r.error) { L.push(`  ${r.page}${r.canvas ? ' (Canvas)' : ''}: ${r.error}`); continue; }
    if (r.hiddenMs > 0) L.push(`  ${r.page}${r.canvas ? ' (Canvas)' : ''}: CHECKED WHILE THIS TAB WAS HIDDEN, OUT OF VIEW OR HELD BACK for ${(r.hiddenMs / 1000).toFixed(1)} s (another tab or window in front, the page being checked scrolled out of view, or the browser slowed it): its timings, frame rate and rapid-tap result are not valid; check it again with the tab in front (#only-${r.page.toLowerCase()} at the end of this page's address)`);
    L.push(`  ${r.page}${r.canvas ? ' (Canvas)' : ''}: ${r.drawnWith}; first picture ${ms(r.firstPictureMs)}${r.secondVisitMs != null ? `, second visit ${ms(r.secondVisitMs)}` : ''}; at load: ${lt(r.loadTasks)}`);
    if (r.turn) L.push(`    turning and zooming: ${r.turn.fps} frames/s, JavaScript ${r.turn.jsMedian} ms per frame (95%: ${r.turn.jsP95} ms)${r.turn.longTasks != null ? `, ${r.turn.longTasks} long tasks` : ''}${r.turn.pauses ? `; frames stopped ${r.turn.pauses} time${r.turn.pauses > 1 ? 's' : ''} (${(r.turn.pausedMs / 1000).toFixed(1)} s in all), ${r.turn.smooth} frames/s otherwise` : ''}`);
    if (r.examples) L.push(`    examples: picture after a tap ${ms(r.tapMedianMs)} (median); slowest calculation ${ms(r.calcMaxMs)}${r.slowestExample ? ` (${r.slowestExample})` : ''}; longest task during an example ${LONGTASKS ? `${Math.max(0, ...r.examples.map((e) => (e.tasks ? e.tasks.longest : 0)))} ms` : 'not reported'}`);
    if (r.activity) L.push(`    the activity: ${r.activity.found ? `its simulation is there, with ${r.activity.controls} control${r.activity.controls === 1 ? '' : 's'} and ${r.activity.rows} readout${r.activity.rows === 1 ? '' : 's'}; ${r.activity.locked ? 'every control is set by the lesson at this step' : r.activity.stepMs == null ? `one step of ${r.activity.control ? `\u201c${r.activity.control}\u201d` : 'a control'} CHANGED NOTHING on the page` : `one step of ${r.activity.control ? `\u201c${r.activity.control}\u201d` : 'a control'} answered in ${ms(r.activity.stepMs)}`}` : 'ITS SIMULATION WAS NOT FOUND on the page'}`);
    if (r.rapid) L.push(`    rapid taps: ${r.rapid.showsLast ? 'ends showing the last example' : 'DOES NOT end showing the last example'}, settled in ${ms(r.rapid.settledMs)}; ${lt(r.rapid.tasks)}`);
    if (r.cancel) L.push(`    cancel: ${r.cancel.status}${r.cancel.ms != null ? `, stopped in ${ms(r.cancel.ms)}` : ''}${r.cancel.stayedCancelled === false ? ', but a result appeared afterwards' : ''}${r.cancel.note ? ` (${r.cancel.note})` : ''}`);
    L.push(`    fits the screen: ${r.fit ? (r.fit.fits ? 'yes' : `no (${r.fit.width} px wide in ${r.fit.window}: ${r.fit.wide.join(', ')})`) : '—'}; graphics reset: ${r.reset ? `${r.reset.status}${r.reset.ms ? ` (${r.reset.ms} ms)` : ''}` : '—'}${r.memoryMB != null ? `; memory ${r.memoryMB} MB` : ''}; errors: ${r.errors && r.errors.length ? r.errors.join(' | ') : 'none seen'}`);
  }
  L.push('', `Turned between portrait and landscape: ${turns.length ? turns.map((t) => `${t.to} (${t.fits ? 'fits' : 'too wide'})`).join(', ') : 'not while this page was open'}`, '', 'Tried by hand:');
  for (const c of R.checks) L.push(`  ${c.answer}: ${c.text}${c.note ? ` (${c.note})` : ''}`);
  L.push('', `Other notes: ${R.other || '—'}`);
  $('#out').value = L.join('\n');
  return R;
}
$('#copy').addEventListener('click', async () => {
  summary();
  try { await navigator.clipboard.writeText($('#out').value); $('#copied').textContent = 'Copied. Paste it into a message.'; }
  catch (e) { $('#out').focus(); $('#out').select(); $('#copied').textContent = 'Copying was refused here: the text is selected, so copy it by hand.'; }
});
const saver = window.claude && typeof window.claude.use === 'function' ? Promise.resolve(window.claude.use('downloads')).catch(() => null) : null;
$('#download').addEventListener('click', async () => {
  const R = summary(), name = `calculo3d-3c1-device-check-${(R.deviceName || 'device').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'device'}.json`;
  if (saver) {
    const d = await Promise.race([saver, sleep(2000).then(() => null)]);
    if (d) {
      try { await d.save({ filename: name, data: JSON.stringify(R, null, 2) }); $('#copied').textContent = `Saved ${name}.`; }
      catch (e) { $('#copied').textContent = e && e.code === 'declined' ? 'The file was not saved.' : 'Saving the file did not work here: use Copy the results instead.'; }
      return;
    }
    $('#out').value = JSON.stringify(R, null, 2); $('#out').focus(); $('#out').select();
    $('#copied').textContent = 'Files cannot be saved from this page here. The file’s text is now in the box below and selected: copy it and send it instead.';
    return;
  }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(R, null, 2)], { type: 'application/json' })); a.download = name;
  document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
  $('#copied').textContent = `Downloaded ${name}.`;
});
await showRoute();
summary();

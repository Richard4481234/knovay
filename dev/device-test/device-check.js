// Calculo 3D device check (Milestone 3B.1, developer only: dev/ is never deployed). Open it on a real phone, tablet,
// Chromebook or laptop, from a copy of the site served to that device (see docs/m3/3b1/06-device-testing.md). It
//   • describes the device: browser, system, screen, touch, 3D graphics (WebGL, hardware or software), and whether
//     background calculations (workers) are available;
//   • opens the eight pages of the testing route one by one in a frame and measures, on this device: the time to the
//     first 3D picture, the time from a tap on an example to the next picture, how long B6's and B7's calculations
//     take, whether anything is wider than the screen, whether the 3D view comes back after a simulated graphics reset,
//     and (activities) whether answering a question gives feedback;
//   • asks the tester to try each page by hand, and records the answers;
//   • gives a summary to copy and a JSON file to download.
// It reports what it measured and nothing else: a check that could not run says so. Nothing is sent anywhere.
const $ = (s) => document.querySelector(s);
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const r0 = (x) => (x == null ? null : Math.round(x));
const VERSION = '3B.1';
const TARGET = { firstMs: 3000, tapMs: 200, restoreMs: 1500 };

// ---------------------------------------------------------------- the testing route
const ROUTE = [
  { id: 'A4', slug: 'contour-maps', title: 'Contour maps and level surfaces', kind: 'explorer', tries: ['Turn the 3D view with one finger and pinch to zoom.', 'Move the “level” slider: the orange curve should follow at once.', 'Switch to “Level surfaces (3D)” and back.'] },
  { id: 'B3', slug: 'gradient-directional', title: 'The gradient and directional derivatives', kind: 'explorer', tries: ['Drag the point on the map: the arrows and numbers should follow your finger.', 'Change the direction (angle) and read D_u f.'] },
  { id: 'B5', slug: 'hessian-critical-points', title: 'The Hessian and critical points', kind: 'explorer', tries: ['Tap each example: the critical points appear on the map.', 'Move the k slider in the family example.'] },
  { id: 'B6', slug: 'extreme-values', title: 'Extreme values on a region', kind: 'explorer', calc: '#c3-cands', tries: ['Tap each example; while it says “Calculating…”, the page should still scroll and respond.', 'Type a function of your own, for example x*y - x, and press Enter.'] },
  { id: 'B7', slug: 'lagrange-multipliers', title: 'Lagrange multipliers', kind: 'explorer', calc: '#c3-sols', tries: ['Move the point along the constraint with the slider.', 'Type your own constraint, for example x^2 + 2*y^2 with c = 3, and wait for the solutions.'] },
  { id: 'Uphill', slug: 'walk-uphill-fastest', title: 'Walk uphill fastest', kind: 'activity', tries: ['Work through the first two steps: answer, then use the simulation.'] },
  { id: 'Saddle', slug: 'is-it-a-saddle', title: 'Is it a saddle?', kind: 'activity', tries: ['Answer the first question, then try the slider in the simulation.'] },
  { id: 'Box', slug: 'best-box-on-a-budget', title: 'The best box on a budget', kind: 'activity', tries: ['Change the box’s sides and watch the volume.'] },
];
// A copy of the pages published beside this one as a claude.ai page (tools/perf/device-check-artifact.mjs) sets
// window.KV_DEVICE_CHECK_COPY = { lab, learn, config }: relative folders, pages opened by their index.html, the pages
// tried by hand in a frame on this page (a new tab cannot open them there), and the results file saved through the
// page's host when it allows that.
const COPY = window.KV_DEVICE_CHECK_COPY || null;
let BASE = null;   // where the pages live in this copy of the site: the public beta or the private preview
async function findBase() {
  if (COPY) return { lab: COPY.lab, learn: COPY.learn, config: COPY.config };
  for (const b of [{ lab: '/calculo-3d/', learn: '/learn/', config: 'public beta' }, { lab: '/dev/calculo-3d/', learn: '/dev/learn/', config: 'private preview' }]) {
    try { const r = await fetch(b.lab, { method: 'HEAD', cache: 'no-store' }); if (r.ok) return b; } catch (e) { /* not here */ }
  }
  return null;
}
const urlOf = (p) => (p.kind === 'activity' ? `${BASE.learn}${p.slug}/` : `${BASE.lab}${p.slug}/`) + (COPY ? 'index.html' : '');

// ---------------------------------------------------------------- the device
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
// what draws, said with its uncertainty: a browser may hide its graphics card's name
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
  if (typeof Worker === 'undefined') return 'not available: calculations run on the page itself (slower to respond)';
  try {
    const url = URL.createObjectURL(new Blob(['postMessage(1)'], { type: 'text/javascript' }));
    const ok = await new Promise((res) => { const w = new Worker(url, { type: 'module' }); const t = setTimeout(() => { w.terminate(); res(false); }, 3000); w.onmessage = () => { clearTimeout(t); w.terminate(); res(true); }; w.onerror = () => { clearTimeout(t); res(false); }; });
    return ok ? 'available: B6’s and B7’s calculations run in the background' : 'could not start: calculations run on the page itself';
  } catch (e) { return 'could not start: calculations run on the page itself'; }
}
const ua = navigator.userAgent, bo = browserOf(ua), gl = webglFacts(), gr = graphicsOf(gl);
const device = {
  browser: bo.browser, system: bo.system, screen: `${screen.width} × ${screen.height}`, window: `${innerWidth} × ${innerHeight}`, pixelRatio: devicePixelRatio,
  input: matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse or trackpad', orientation: innerWidth > innerHeight ? 'landscape' : 'portrait',
  graphics: gr.text, graphicsStatus: gr.status, webgl2: gl.webgl2, webgl: gl.webgl, workers: 'checking…',
  cpuThreads: navigator.hardwareConcurrency || 'not reported', memoryGB: navigator.deviceMemory || 'not reported',
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches, darkMode: matchMedia('(prefers-color-scheme: dark)').matches,
  site: location.host || 'a local file', userAgent: ua,
};
const LABEL = { browser: 'Browser', system: 'System', screen: 'Screen (CSS pixels)', window: 'Browser window', pixelRatio: 'Pixel ratio', input: 'Input', orientation: 'Orientation now', graphics: '3D graphics', graphicsStatus: 'Graphics, in short', webgl2: 'WebGL 2', webgl: 'WebGL 1', workers: 'Background calculations', cpuThreads: 'Processor threads', memoryGB: 'Memory (GB)', reducedMotion: 'Reduced motion', darkMode: 'Dark mode', site: 'Opened from', userAgent: 'User agent' };
function showDevice() { $('#device').innerHTML = Object.entries(device).map(([k, v]) => `<tr><th scope="row">${esc(LABEL[k] || k)}</th><td>${esc(v)}</td></tr>`).join(''); }
if (gr.status === 'no WebGL') $('#no-webgl').hidden = false;
showDevice();
workersOf().then((w) => { device.workers = w; showDevice(); summary(); });

// orientation: every change seen while this page is open, and whether the page then still fits the screen
const turns = [];
let lastO = device.orientation;
addEventListener('resize', () => {
  const o = innerWidth > innerHeight ? 'landscape' : 'portrait';
  if (o === lastO) return; lastO = o;
  setTimeout(() => { turns.push({ to: o, window: `${innerWidth} × ${innerHeight}`, fits: document.documentElement.scrollWidth <= innerWidth + 1, at: new Date().toISOString() }); summary(); }, 400);
});

// ---------------------------------------------------------------- automatic checks
const results = [];
const frameEl = () => $('#frame');
function load(url) {
  return new Promise((resolve) => {
    const f = frameEl(), t0 = performance.now(), errors = [];
    const done = setTimeout(() => resolve({ t0, errors, timeout: true }), 30000);
    f.onload = () => { clearTimeout(done); resolve({ t0, errors, loadMs: performance.now() - t0 }); };
    f.src = url;
  });
}
async function until(test, ms) { const t = performance.now(); for (;;) { let v = null; try { v = test(); } catch (e) { v = null; } if (v) return performance.now() - t; if (performance.now() - t > ms) return null; await sleep(16); } }
// the 3D view of a page: explorers publish theirs as window.kvView3d; elsewhere, the first .v3d canvas
const viewOf = (w) => w.kvView3d || null;
function overflowOf(doc) {
  const de = doc.documentElement, W = de.clientWidth, wide = [];
  if (de.scrollWidth <= W + 1) return { fits: true, wide };
  for (const el of doc.body.querySelectorAll('*')) { const r = el.getBoundingClientRect(); if (r.right > W + 1 && r.width > 0 && getComputedStyle(el).position !== 'fixed') { wide.push(`${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : el.classList[0] ? `.${el.classList[0]}` : ''} (${Math.round(r.right)} px)`); if (wide.length >= 3) break; } }
  return { fits: false, width: de.scrollWidth, window: W, wide };
}
async function graphicsReset(w, doc) {
  const v = viewOf(w); if (!v || v.isFallback) return { status: 'n/a' };
  const c = doc.querySelector('.v3d-canvas'), g = c && (c.getContext('webgl2') || c.getContext('webgl')), ext = g && g.getExtension('WEBGL_lose_context');
  if (!ext) return { status: 'n/a', note: 'this browser cannot simulate a reset' };
  const r0f = v.stats.restores || 0, f1 = v.stats.frames;
  ext.loseContext(); await sleep(60); ext.restoreContext();
  // from the restore until the view has been rebuilt and has drawn again
  const ms = await until(() => (v.stats.restores || 0) > r0f && v.stats.frames > f1, 8000);
  return ms == null ? { status: 'fail', note: 'the view did not come back within 8 s' } : { status: ms <= TARGET.restoreMs ? 'pass' : 'slow', ms };
}
async function checkExplorer(p) {
  const L = await load(urlOf(p)), w = frameEl().contentWindow, doc = frameEl().contentDocument;
  const r = { page: p.id, title: p.title, url: urlOf(p) };
  if (L.timeout) return { ...r, error: 'the page did not finish loading within 30 s' };
  if (!doc) return { ...r, error: 'the page opened, but the check is not allowed to look inside it here' };
  const first = await until(() => viewOf(w) && viewOf(w).stats.frames > 0, 20000);
  r.firstPictureMs = first == null ? null : r0(L.loadMs + first);
  const v = viewOf(w); r.drawnWith = v ? (v.isFallback ? 'Canvas (simpler drawing)' : `WebGL (${v.info().backend})`) : 'no 3D view found';
  if (p.calc) r.calcMs = r0(await until(() => doc.querySelector(p.calc).getAttribute('aria-busy') === 'false', 20000));
  // a tap on another example: the time until the view draws again
  const chips = doc.querySelectorAll('#c3-presets .la-chip');
  if (chips.length > 1 && v) {
    await sleep(300);
    const f0 = viewOf(w).stats.frames, t = performance.now(); chips[1].click();
    const d = await until(() => viewOf(w) && viewOf(w).stats.frames > f0, 5000);
    r.tapMs = d == null ? null : r0(d);
    if (p.calc) { const c = await until(() => doc.querySelector(p.calc).getAttribute('aria-busy') === 'false', 20000); r.calcAfterTapMs = c == null ? null : r0(c); }
  }
  await sleep(300);
  r.fit = overflowOf(doc);
  r.reset = await graphicsReset(w, doc);
  r.responds = r.tapMs != null ? 'yes' : chips.length > 1 ? 'no' : 'n/a';
  return r;
}
async function checkActivity(p) {
  const L = await load(urlOf(p)), doc = frameEl().contentDocument;
  const r = { page: p.id, title: p.title, url: urlOf(p) };
  if (L.timeout) return { ...r, error: 'the page did not finish loading within 30 s' };
  if (!doc) return { ...r, error: 'the page opened, but the check is not allowed to look inside it here' };
  const sim = await until(() => doc.querySelector('.kl-sim .v3d-stage, .kl-sim svg, .kl-sim canvas'), 15000);
  r.firstPictureMs = sim == null ? null : r0(L.loadMs + sim);
  r.drawnWith = sim == null ? 'no simulation found' : doc.querySelector('.kl-sim .v3d-stage') ? 'a 3D view' : 'a 2D drawing';
  // answering the first question: is there feedback?
  const choice = doc.querySelector('.kl-choice input');
  if (choice) {
    const fb = () => [...doc.querySelectorAll('.kl-feedback')].map((e) => e.textContent).join('|');
    const box = choice.closest('.kl-stage') || choice.closest('section') || doc;
    const before = fb(), t = performance.now(); choice.click(); const btn = [...box.querySelectorAll('button')].find((b) => /save|check|submit|answer/i.test(b.textContent)); if (btn) btn.click();
    const d = await until(() => fb() !== before, 3000);
    r.responds = d == null ? 'no feedback seen (it may need a button the check could not find: please try by hand)' : 'yes';
    r.tapMs = d == null ? null : r0(performance.now() - t);
  } else r.responds = 'no question found';
  await sleep(300);
  r.fit = overflowOf(doc);
  r.reset = { status: 'n/a', note: 'try by hand: switch apps and come back' };
  return r;
}
const cls = (ok) => (ok === true ? 'pass' : ok === false ? 'fail' : 'info');
const cell = (text, ok) => `<td class="${cls(ok)}">${esc(text)}</td>`;
function render() {
  $('#auto').innerHTML = results.map((r) => r.error ? `<tr><th scope="row">${esc(r.page)}</th><td colspan="7" class="fail">${esc(r.error)}</td></tr>` : `<tr><th scope="row">${esc(r.page)}</th><td>${esc(r.drawnWith)}</td>${cell(r.firstPictureMs == null ? 'not seen' : `${(r.firstPictureMs / 1000).toFixed(1)} s`, r.firstPictureMs == null ? false : r.firstPictureMs <= TARGET.firstMs)}${cell(r.tapMs == null ? '—' : `${r.tapMs} ms`, r.tapMs == null ? null : r.tapMs <= TARGET.tapMs)}${cell(r.calcMs == null ? '—' : `${r.calcMs} ms`, null)}${cell(r.fit.fits ? 'yes' : `no: ${r.fit.wide.join(', ') || `${r.fit.width} px wide`}`, r.fit.fits)}${cell(r.reset.status === 'n/a' ? '—' : r.reset.status === 'fail' ? 'did not come back' : `${r0(r.reset.ms)} ms`, r.reset.status === 'n/a' ? null : r.reset.status === 'pass')}${cell(r.responds, r.responds === 'yes' ? true : r.responds === 'n/a' ? null : false)}</tr>`).join('');
}
$('#run').addEventListener('click', async () => {
  const btn = $('#run'), status = $('#auto-status'); btn.disabled = true; results.length = 0; render();
  BASE = BASE || await findBase();
  if (!BASE) { status.textContent = 'The Calculo 3D pages were not found on this site, so the automatic checks cannot run here. Open this page from a copy of the site that includes them (see the testing instructions).'; btn.disabled = false; return; }
  $('#frame-box').hidden = false;
  const only = new URLSearchParams(location.search).get('only');
  const list = ROUTE.filter((p) => !only || only.split(',').includes(p.id));
  for (let i = 0; i < list.length; i++) {
    status.textContent = `Checking ${i + 1} of ${list.length}: ${list[i].title}…`;
    try { results.push(await (list[i].kind === 'activity' ? checkActivity(list[i]) : checkExplorer(list[i]))); } catch (e) { results.push({ page: list[i].id, title: list[i].title, error: `the check failed: ${e.message}` }); }
    render(); save(); summary();
  }
  frameEl().src = 'about:blank'; $('#frame-box').hidden = true;
  status.textContent = `Done: ${results.length} pages checked (${BASE.config}). Now try them yourself (step 4).`; btn.disabled = false;
});

// ---------------------------------------------------------------- by hand
const COMMON = [
  ['touch', 'Turning the 3D views with one finger and zooming with two fingers (or the + and − buttons) works smoothly'],
  ['buttons', 'Buttons, sliders and the examples are easy to tap, and nothing needs a mouse'],
  ['read', 'All text is readable without zooming, and nothing is cut off at the right edge'],
  ['rotate', 'Turning the device between portrait and landscape keeps every page usable'],
  ['away', 'Switching to another app or tab for a minute and coming back leaves the 3D view drawn correctly'],
  ['calc', 'On B6 and B7, “Calculating…” is replaced by the results within a few seconds, and the page responds meanwhile'],
  ['heat', 'After all this, the device is not uncomfortably hot and the pages still respond'],
];
async function showRoute() {
  BASE = BASE || await findBase();
  $('#route').innerHTML = ROUTE.map((p) => `<li><b>${esc(p.id)}: ${BASE && !COPY ? `<a href="${esc(urlOf(p))}" target="_blank" rel="noopener">${esc(p.title)}</a>` : esc(p.title)}</b>${BASE && COPY ? ` <button type="button" class="secondary" data-try="${esc(p.id)}">Open it here</button>` : ''}<ul>${p.tries.map((t) => `<li>${esc(t)}</li>`).join('')}</ul></li>`).join('');
  $('#checks').innerHTML = [...ROUTE.map((p) => [`page-${p.id}`, `${p.id}: ${p.title} worked as described`]), ...COMMON].map(([id, text]) => `<fieldset class="check"><legend>${esc(text)}</legend>${['Works', 'Problem', 'Not tried'].map((o) => `<label><input type="radio" name="${id}" value="${o}"> ${o}</label>`).join('')}<label class="note">Notes&nbsp;<input type="text" name="${id}-note"></label></fieldset>`).join('');
  restore();
}
// in a copy (COPY): each page is tried in a frame under its item, opened and closed with the item's button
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
const KEY = 'kv-device-check-3b1';
function save() { try { localStorage.setItem(KEY, JSON.stringify({ results, form: Object.fromEntries(new FormData($('#sheet'))) })); } catch (e) { /* storage may be unavailable */ } }
function restore() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (!d) return;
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
  return { kind: 'Calculo 3D device check', version: VERSION, when: new Date().toISOString(), deviceName: form.device || '', site: BASE ? BASE.config : 'not found', device, automatic: results, orientationChanges: turns, checks, other: form.other || '', note: 'Measured on this device by this page; nothing was sent anywhere by the page.' };
}
function summary() {
  const R = report(), L = [`Calculo 3D device check (${VERSION}), ${new Date().toLocaleString()}`, `Device: ${R.deviceName || '(not named)'}`, `Pages: ${R.site}`, ''];
  for (const k of ['browser', 'system', 'screen', 'window', 'pixelRatio', 'input', 'graphics', 'workers']) L.push(`${LABEL[k]}: ${device[k]}`);
  L.push('', 'Automatic checks:');
  if (!results.length) L.push('  not run');
  for (const r of results) L.push(r.error ? `  ${r.page}: ${r.error}` : `  ${r.page}: ${r.drawnWith}; first picture ${r.firstPictureMs == null ? 'not seen' : `${r.firstPictureMs} ms`}; tap ${r.tapMs == null ? '—' : `${r.tapMs} ms`}${r.calcMs != null ? `; calculation ${r.calcMs} ms` : ''}; fits the screen: ${r.fit.fits ? 'yes' : `no (${r.fit.wide.join(', ')})`}; graphics reset: ${r.reset.status === 'n/a' ? '—' : r.reset.status === 'fail' ? 'did not come back' : `${r0(r.reset.ms)} ms`}; responds: ${r.responds}`);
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
// a page on claude.ai cannot download by itself: it asks its host (the downloads capability), which may say no
const saver = window.claude && typeof window.claude.use === 'function' ? Promise.resolve(window.claude.use('downloads')).catch(() => null) : null;
$('#download').addEventListener('click', async () => {
  const R = summary(), name = `calculo3d-device-check-${(R.deviceName || 'device').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'device'}.json`;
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

// The 4A.0 testing dashboard: everything outstanding from Milestones 3C and 3D in one page.
//
// What it is for: the human testing that no automated suite can do has been outstanding since 3C, and was
// outstanding again at the end of 3D. It was spread over two kits, two worksheets and a checklist, with no record
// of what had already been answered. This page gathers all of it, remembers what has been done, and never asks
// for a test that has already given a valid result.
//
// Three rules it keeps, from the 4A.0 authorization:
//   - Original measurements are preserved. A new run never silently replaces a valid result with an invalid one.
//   - valid, invalid, failed, passed and untested stay distinct everywhere, including in the exports.
//   - Nothing is ever filled in on the tester's behalf. An unanswered question exports as untested.

import {
  ROUTE, byHandQuestions, urlOf, grade, retain, legacyAnswers, STATUS, STATUS_ORDER,
} from '../lib/engine.js';
import { checkPage, makeWatcher, makeTaskLog } from '../lib/runner.js';

const $ = (s) => document.querySelector(s);
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ms = (n) => (n == null ? '—' : `${n} ms`);

// ---------------------------------------------------------------- the device
function browserOf(ua) {
  const m = (re) => (ua.match(re) || [])[1] || '';
  let b = 'unknown browser';
  if (/Edg\//.test(ua)) b = `Edge ${m(/Edg\/(\d+)/)}`;
  else if (/CriOS\//.test(ua)) b = `Chrome ${m(/CriOS\/(\d+)/)} (iOS)`;
  else if (/FxiOS\//.test(ua)) b = `Firefox ${m(/FxiOS\/(\d+)/)} (iOS)`;
  else if (/Firefox\//.test(ua)) b = `Firefox ${m(/Firefox\/(\d+)/)}`;
  else if (/Chrome\//.test(ua)) b = `Chrome ${m(/Chrome\/(\d+)/)}`;
  else if (/Version\/[\d.]+.*Safari/.test(ua)) b = `Safari ${m(/Version\/([\d.]+)/)}`;
  let os = 'unknown system';
  if (/iPhone/.test(ua)) os = `iOS ${(m(/OS (\d+[_\d]*)/) || '').replace(/_/g, '.')}`;
  else if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) os = 'iPadOS';
  else if (/Android/.test(ua)) os = `Android ${m(/Android ([\d.]+)/)}`.trim();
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
      const c = document.createElement('canvas');
      const gl = c.getContext(kind);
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
  if (/^(webkit webgl|mozilla|apple gpu)$/i.test(name.trim())) return { status: 'hardware (likely)', text: `WebGL; the browser hides the graphics hardware's name (${name})` };
  return { status: 'hardware', text: `WebGL with graphics hardware: ${name}` };
}

const ua = navigator.userAgent;
const bo = browserOf(ua);
const glFacts = webglFacts();
const gr = graphicsOf(glFacts);
const taskLog = makeTaskLog();

const device = {
  browser: bo.browser, system: bo.system, screen: `${screen.width} × ${screen.height}`,
  window: `${innerWidth} × ${innerHeight}`, pixelRatio: devicePixelRatio,
  input: matchMedia('(pointer: coarse)').matches ? 'touch' : 'mouse or trackpad',
  orientation: innerWidth > innerHeight ? 'landscape' : 'portrait',
  graphics: gr.text, graphicsStatus: gr.status, webgl2: glFacts.webgl2, webgl: glFacts.webgl,
  cpuThreads: navigator.hardwareConcurrency || 'not reported',
  memoryGB: navigator.deviceMemory || 'not reported',
  longTasks: taskLog.supported ? 'reported by this browser' : 'not reported by this browser (Safari and Firefox do not)',
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  darkMode: matchMedia('(prefers-color-scheme: dark)').matches,
  site: location.host || 'a local file', userAgent: ua,
};
const LABEL = {
  browser: 'Browser', system: 'System', screen: 'Screen (CSS pixels)', window: 'Browser window',
  pixelRatio: 'Pixel ratio', input: 'Input', orientation: 'Orientation now', graphics: '3D graphics',
  graphicsStatus: 'Graphics (short)', webgl2: 'WebGL 2', webgl: 'WebGL 1', cpuThreads: 'Processor threads',
  memoryGB: 'Memory (GB, approximate)', longTasks: 'Long tasks', reducedMotion: 'Reduce motion',
  darkMode: 'Dark mode', site: 'Opened from', userAgent: 'User agent',
};
$('#device').innerHTML = Object.entries(device)
  .map(([k, v]) => `<tr><th scope="row">${esc(LABEL[k] || k)}</th><td>${esc(v)}</td></tr>`).join('');
if (gr.status === 'no WebGL') $('#no-webgl').hidden = false;

// ---------------------------------------------------------------- store
// Its own key. The 3D kit shipped storing under the 3C kit's key, so running either destroyed the other's saved
// answers; that is fixed, and nothing here writes to either of the old keys.
const KEY = 'kv-knovay-4a0';
const LEGACY = ['kv-device-check-3d1', 'kv-device-check-3c1', 'kv-device-check-3b1'];

const state = { results: [], answers: {}, sr: {}, worksheet: {}, imported: [] };

let storageReadable = true;
function warnStorage() {
  const el = $('#save-warning');
  el.hidden = false;
  el.textContent = 'Changes could not be saved in this browser. Export the JSON before leaving or reloading.';
}
function answersNow() {
  const data = Object.fromEntries(new FormData($('#byhand')));
  // A temporary missing worksheet must never erase a saved review.
  if (!WORKSHEET.pages.length) {
    for (const [k, v] of Object.entries(state.answers)) if (/^(ws-|closing-)/.test(k)) data[k] = v;
  }
  return data;
}
function save() {
  if (!ready) return;
  state.answers = answersNow();
  state.includeCanvas = wantsCanvas();
  state.sr = Object.fromEntries(new FormData($('#sr')));
  state.device = Object.fromEntries(new FormData($('#sheet')));
  if (!storageReadable) return;
  try {
    localStorage.setItem(KEY, JSON.stringify(state));
    $('#save-warning').hidden = true;
  } catch { warnStorage(); }
}

function restoreForm(form, values) {
  for (const [k, v] of Object.entries(values || {})) {
    const el = form.querySelector(`[name="${CSS.escape(k)}"][value="${CSS.escape(v)}"]`)
      || form.querySelector(`[name="${CSS.escape(k)}"]:not([type=radio])`);
    if (!el) continue;
    if (el.type === 'radio') el.checked = true; else el.value = v;
  }
}

/** Read anything an earlier kit saved on this device, so no measurement already taken is lost. */
function importLegacy() {
  state.imported = [];
  for (const key of LEGACY) {
    let d;
    try { d = JSON.parse(localStorage.getItem(key) || 'null'); } catch { continue; }
    if (!d || key === 'kv-device-check-3b1') continue;
    const rows = Array.isArray(d.results) ? d.results : [];
    const taken = rows.filter((r) => ROUTE.some((p) => p.id === r.page)
      && !state.results.some((s) => s.page === r.page && !!s.canvas === !!r.canvas));
    state.results.push(...taken.map((r) => ({ ...r, from: key })));
    const values = legacyAnswers(key, d.form || {}, rows);
    const fields = Object.keys(values).filter((k) => !(k in state.answers));
    for (const k of fields) state.answers[k] = values[k];
    state.imported.push({ key, fields, answers: fields.length, results: taken.length });
  }
  state.importVersion = 1;
}

function load() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (d) {
      if (!Array.isArray(d.results) || ('answers' in d && (!d.answers || typeof d.answers !== 'object'))) throw Error('invalid storage');
      Object.assign(state, d);
    }
  } catch {
    storageReadable = false;
    warnStorage();
  }
  if (!state.importVersion) importLegacy();
  if (state.includeCanvas === false) $('#with-canvas').checked = false;
}

export const stateOf = (row) => grade(row).status;

const answerState = (v) => (v === 'Works' ? STATUS.passed : v === 'Problem' ? STATUS.failed : STATUS.untested);

// ---------------------------------------------------------------- base paths
const COPY = window.KV_DEVICE_CHECK_COPY || null;
let BASE = null;
async function findBase() {
  if (COPY) return { lab: COPY.lab, learn: COPY.learn, config: COPY.config, copy: true };
  for (const b of [{ lab: '/calculo-3d/', learn: '/learn/', config: 'served from this site' }]) {
    try {
      const r = await fetch(`${b.lab}vector-fields/`, { method: 'HEAD', cache: 'no-store' });
      if (r.ok) return { ...b, copy: false };
    } catch (e) { /* not here */ }
  }
  return null;
}

// ---------------------------------------------------------------- the benchmark table
const resultFor = (id, canvas) => state.results.find((r) => r.page === id && !!r.canvas === !!canvas);
const wantsCanvas = () => $('#with-canvas').checked;
const canDraw = (p, primary) => p.kind === 'explorer' && !p.flat && primary?.hasView === true;
// Show an existing Canvas result even when the user disables further Canvas runs.
const variants = (p) => (p.kind === 'explorer' && !p.flat && (resultFor(p.id, true) || (wantsCanvas() && canDraw(p, resultFor(p.id, false)))))
  ? [false, true] : [false];

function renderResults() {
  const rows = [];
  for (const p of ROUTE) {
    for (const canvas of variants(p)) {
      const r = resultFor(p.id, canvas);
      const { status: st, failed } = grade(r);
      const label = `${p.id}${canvas ? ' (Canvas)' : ''}`;
      if (!r) {
        rows.push(`<tr><th scope="row">${esc(label)}</th><td class="state untested">untested</td>`
          + `<td colspan="7" class="state untested">not measured on this device</td>`
          + `<td><button type="button" class="tiny secondary" data-one="${esc(p.id)}" data-canvas="${canvas}">Run it</button></td></tr>`);
        continue;
      }
      if (r.error) {
        rows.push(`<tr><th scope="row">${esc(label)}</th><td class="state ${st}">${st}</td>`
          + `<td colspan="7">${esc(r.error)}</td>`
          + `<td><button type="button" class="tiny secondary" data-one="${esc(p.id)}" data-canvas="${canvas}">Again</button></td></tr>`);
        continue;
      }
      const hid = r.hiddenMs > 300
        ? `<br><span class="measurement-note">measured while this tab was hidden or out of view for ${(r.hiddenMs / 1000).toFixed(1)} s</span>` : '';
      rows.push(`<tr><th scope="row">${esc(label)}${hid}</th>`
        + `<td><span class="state ${st}">${st}</span>${failed.length ? `<br>${esc(failed.join(', '))}` : ''}</td>`
        + `<td>${esc(r.drawnWith || '—')}</td>`
        + `<td>${esc(ms(r.firstPictureMs))}</td>`
        + `<td>${r.turn ? esc(`${r.turn.smooth} fps`) : '—'}</td>`
        + `<td>${r.calcMaxMs != null ? esc(`${ms(r.calcMaxMs)}${r.slowestExample ? ` (${r.slowestExample})` : ''}`) : '—'}</td>`
        + `<td>${r.fit ? (r.fit.fits ? 'yes' : esc(`no: ${r.fit.width} > ${r.fit.window}`)) : '—'}</td>`
        + `<td>${r.cancel ? esc(`${r.cancel.status}${r.cancel.ms != null ? `, ${r.cancel.ms} ms` : ''}`) : '—'}</td>`
        + `<td>${r.reset ? esc(`${r.reset.status}${r.reset.ms ? `, ${r.reset.ms} ms` : ''}`) : '—'}</td>`
        + `<td><button type="button" class="tiny secondary" data-one="${esc(p.id)}" data-canvas="${canvas}">Again</button></td></tr>`);
    }
  }
  $('#results').innerHTML = rows.join('');
}

// ---------------------------------------------------------------- the tally
function tally() {
  const counts = Object.fromEntries(STATUS_ORDER.map((s) => [s, 0]));
  const add = (s) => { counts[s] += 1; };

  for (const p of ROUTE) for (const canvas of variants(p)) add(stateOf(resultFor(p.id, canvas)));
  const answers = new FormData($('#byhand'));
  for (const q of byHandQuestions()) add(answerState(answers.get(q.id)));
  const srAnswers = new FormData($('#sr'));
  for (const i of SR_ITEMS) add(answerState(srAnswers.get(i.id)));
  for (const page of WORKSHEET.pages) {
    for (let i = 0; i < page.steps.length; i += 1) add(answerState(answers.get(`ws-${page.id}-${i}`)));
  }

  $('#tally').innerHTML = STATUS_ORDER
    .map((s) => `<li><b class="state ${s}">${counts[s]}</b><span>${s}</span></li>`).join('');

  for (const [i, heading] of [...document.querySelectorAll('#questions h3 .lede')].entries()) {
    const subset = byHandQuestions().filter((q) => q.milestone === ['3C', '3D'][i]);
    const open = subset.filter((q) => answerState(answers.get(q.id)) === STATUS.untested).length;
    heading.textContent = `(${subset.length} questions, ${open} still open)`;
  }
  const outstanding = counts.untested + counts.invalid + counts.failed;
  const total = STATUS_ORDER.reduce((n, s) => n + counts[s], 0);
  $('#stand').textContent = outstanding === 0
    ? `All ${total} checks on this device have a valid result. Export them and send them to me.`
    : `${counts.untested} of ${total} checks have never been done on this device`
      + `${counts.invalid ? `, ${counts.invalid} were measured in conditions that make them meaningless` : ''}`
      + `${counts.failed ? `, and ${counts.failed} found a problem` : ''}.`;
  const closing = [...document.querySelectorAll('#closing input')];
  const open = closing.filter((el) => !el.value.trim()).length;
  if (open) $('#stand').textContent = (outstanding ? $('#stand').textContent + ' ' : 'All scored checks passed. ')
    + `${open} closing question${open === 1 ? ' remains' : 's remain'} unanswered.`;
  if (!WORKSHEET.pages.length) $('#stand').textContent = 'Review incomplete. Worksheet could not load. Export existing answers before reloading.';
  return counts;
}

// ---------------------------------------------------------------- running
let stopping = false;

let ready = false, running = false;
async function run(jobs, { canvasToo = false, retry = false } = {}) {
  if (!ready || running) return;
  running = true;
  $('#with-canvas').disabled = true;
  let watcher;
  try {
    await measure(jobs, canvasToo, retry, (w) => { watcher = w; });
  } catch (e) {
    $('#status').textContent = `Check interrupted. ${e.message} Your earlier results are still available.`;
  } finally {
    watcher?.stop();
    $('#frame').src = 'about:blank';
    $('#frame-box').hidden = true;
    $('#frame-box').classList.remove('running');
    $('#stop').hidden = true;
    document.body.classList.remove('checking');
    $('#with-canvas').disabled = false;
    running = false;
  }
}

async function measure(jobs, canvasToo, retry, watch) {
  BASE = BASE || await findBase();
  if (!BASE) { $('#status').textContent = 'The Calculo 3D pages could not be found from here.'; return; }
  const frameEl = $('#frame');
  const watcher = makeWatcher({ frameEl, boxEl: $('#frame-box') });
  watch(watcher);
  const ctx = { frameEl, watcher, taskLog, base: BASE, copy: !!BASE.copy };

  document.body.classList.add('checking');
  $('#frame-box').hidden = false;
  $('#frame-box').classList.add('running');
  $('#stop').hidden = false;
  stopping = false;

  // The Canvas pass is only meaningful for a page that has a 3D view to switch. Whether it has one is known
  // for certain only after it has been measured once, so the pass is added then, not guessed at from the route:
  // the first device run wasted a measurement on C6, which has no 3D view, and reported the result as a
  // failure.

  let done = 0;
  for (const job of jobs) {
    if (stopping) break;
    $('#status').textContent = `Measuring ${job.p.id}${job.canvas ? ' (Canvas)' : ''} — ${done + 1} of ${jobs.length} so far. Please keep this tab in front.`;
    const r = await checkPage(job.p, ctx, { canvas: job.canvas });
    record(r);
    done += 1;
    if (canvasToo && !job.canvas && canDraw(job.p, r)
      && (!retry || needsAttempt(resultFor(job.p.id, true)))) {
      jobs.push({ p: job.p, canvas: true });
    }
    renderResults(); tally(); save();
  }

  const invalid = state.results.filter((r) => stateOf(r) === STATUS.invalid).map((r) => `${r.page}${r.canvas ? ' (Canvas)' : ''}`);
  $('#status').textContent = `${stopping ? 'Stopped' : 'Done'}: ${done} of ${jobs.length} measured.`
    + (invalid.length ? ` ${invalid.join(', ')} need another run. Check the Cancel and graphics results and keep this tab in front.` : '');
}

/**
 * Keep a measurement, without losing a good one.
 * A fresh invalid result never replaces a valid one already recorded: the earlier measurement is the better
 * evidence, and the authorization requires the original to be preserved.
 */
function record(r) {
  const i = state.results.findIndex((s) => s.page === r.page && !!s.canvas === !!r.canvas);
  if (i < 0) { state.results.push(r); return; }
  state.results[i] = retain(state.results[i], r);
}
const needsAttempt = (r) => ![STATUS.passed, STATUS.skipped].includes(stateOf(r));
const primaryJob = (p) => ({ p, canvas: false });
function outstandingJobs() {
  const jobs = [];
  for (const p of ROUTE) {
    const primary = resultFor(p.id, false);
    if (needsAttempt(primary)) jobs.push(primaryJob(p));
    else if (wantsCanvas() && variants(p).includes(true) && needsAttempt(resultFor(p.id, true))) {
      jobs.push({ p, canvas: true });
    }
  }
  return jobs;
}

$('#with-canvas').addEventListener('change', () => { renderResults(); tally(); save(); });
$('#run-outstanding').addEventListener('click', () => {
  const jobs = outstandingJobs();
  if (!jobs.length) {
    $('#status').textContent = wantsCanvas() ? 'All selected benchmarks passed.' : 'Primary benchmarks passed. Canvas retries are off.';
    return;
  }
  run(jobs, { canvasToo: wantsCanvas(), retry: true });
});
$('#run-all').addEventListener('click', () => run(ROUTE.map(primaryJob), { canvasToo: wantsCanvas() }));
$('#stop').addEventListener('click', () => { stopping = true; $('#stop').disabled = true; setTimeout(() => { $('#stop').disabled = false; }, 2000); });
$('#results').addEventListener('click', (e) => {
  const b = e.target.closest('[data-one]');
  if (!b) return;
  const p = ROUTE.find((q) => q.id === b.dataset.one);
  if (p) {
    const canvas = b.dataset.canvas === 'true';
    run([{ p, canvas }], { canvasToo: !canvas && wantsCanvas() });
  }
});

// ---------------------------------------------------------------- by-hand questions
const radios = (name, cur) => ['Works', 'Problem', 'Not tried']
  .map((a) => `<label><input type="radio" name="${esc(name)}" value="${a}"${cur === a ? ' checked' : ''}> ${a}</label>`).join('');

function renderQuestions() {
  const groups = [['3C', 'Milestone 3C — multiple integrals'], ['3D', 'Milestone 3D — vector calculus']];
  const qs = byHandQuestions();
  $('#questions').innerHTML = groups.map(([mstone, title]) => {
    const mine = qs.filter((q) => q.milestone === mstone);
    const open = mine.filter((q) => !state.answers[q.id] || state.answers[q.id] === 'Not tried').length;
    return `<h3>${esc(title)} <span class="lede">(${mine.length} questions, ${open} still open)</span></h3>`
      + mine.map((q) => {
        const page = q.page ? ROUTE.find((p) => p.id === q.page) : null;
        const link = page && BASE ? ` <a href="${esc(urlOf(page, BASE, { copy: !!BASE.copy }))}" target="_blank" rel="noopener">open it</a>` : '';
        return `<fieldset class="q"><legend>${esc(q.text)}${link}</legend>${radios(q.id, state.answers[q.id])}`
          + `<label class="note">Notes <input type="text" name="${esc(q.id)}-note" value="${esc(state.answers[`${q.id}-note`] || '')}"></label></fieldset>`;
      }).join('');
  }).join('');
}

// ---------------------------------------------------------------- the worksheet
let WORKSHEET = { pages: [], questions: [] };

function renderWorksheet() {
  $('#worksheet').innerHTML = WORKSHEET.pages.map((page) => {
    const p = ROUTE.find((q) => q.id === page.id);
    const link = p && BASE ? ` — <a href="${esc(urlOf(p, BASE, { copy: !!BASE.copy }))}" target="_blank" rel="noopener">open it</a>` : '';
    const steps = page.steps.map((s, i) => `<fieldset class="q"><legend><b>Do:</b> ${esc(s.do)}<br><b>It should show:</b> ${esc(s.expect)}</legend>`
      + `${radios(`ws-${page.id}-${i}`, state.answers[`ws-${page.id}-${i}`])}`
      + `<label class="note">Notes <input type="text" name="ws-${page.id}-${i}-note" value="${esc(state.answers[`ws-${page.id}-${i}-note`] || '')}"></label></fieldset>`).join('');
    const working = page.working
      ? `<details><summary>Show the working for ${esc(page.id)}</summary><p class="working">${esc(page.working)}</p></details>` : '';
    return `<h3>${esc(page.id)} ${esc(page.title)}${link}</h3>${steps}${working}`;
  }).join('');

  $('#closing').innerHTML = WORKSHEET.questions.filter((q) => q.items.length).map((q) => `<h3>${esc(q.title)} (${esc(q.milestone)})</h3>`
    + q.items.map((item, i) => `<fieldset class="q"><legend>${esc(item)}</legend>`
      + `<label class="note">Your answer <input type="text" name="closing-${esc(q.milestone)}-${i}" value="${esc(state.answers[`closing-${q.milestone}-${i}`] || '')}"></label></fieldset>`).join('')).join('');
}

// ---------------------------------------------------------------- screen reader
// Representative, and described as such. A full audit is a different piece of work and is not claimed here.
const SR_ITEMS = [
  { id: 'sr-nav', text: 'The homepage and the Calculo 3D hub can be navigated by headings, and the headings describe what follows' },
  { id: 'sr-explorer', text: 'On one explorer (D1 or C1), every control can be reached by keyboard alone, in an order that makes sense' },
  { id: 'sr-focus', text: 'The focused control is always visible, and focus never disappears or gets stuck' },
  { id: 'sr-readout', text: 'When a result changes, the screen reader announces the new value rather than staying silent' },
  { id: 'sr-figure', text: 'Each 3D view and each map has a description that says what it shows, not just "canvas" or "image"' },
  { id: 'sr-maths', text: 'Mathematical expressions are read in a way that can be understood, or have a readable description beside them' },
  { id: 'sr-busy', text: 'While a calculation runs, the page says so, and says when it has finished' },
  { id: 'sr-activity', text: 'One guided activity (A1, A2 or A3) can be worked through to its end' },
];

function renderSR() {
  $('#sr-items').innerHTML = SR_ITEMS.map((i) => `<fieldset class="q"><legend>${esc(i.text)}</legend>`
    + `${radios(i.id, state.sr[i.id])}`
    + `<label class="note">Which reader, and notes <input type="text" name="${esc(i.id)}-note" value="${esc(state.sr[`${i.id}-note`] || '')}"></label></fieldset>`).join('');
}

// ---------------------------------------------------------------- export
function report() {
  const answers = answersNow();
  const srAnswers = Object.fromEntries(new FormData($('#sr')));
  const counts = tally();
  return {
    kit: '4A.0 testing dashboard',
    at: new Date().toISOString(),
    deviceName: (new FormData($('#sheet')).get('device') || '').toString(),
    device,
    base: BASE ? BASE.config : 'not found',
    tally: counts,
    legend: {
      passed: 'measured or answered, and met what was asked',
      failed: 'measured or answered, and did not',
      invalid: 'measured, but in conditions that make the measurement meaningless; not a verdict either way',
      untested: 'never done on this device',
      skipped: 'not applicable on this device',
    },
    benchmarks: ROUTE.flatMap((p) => variants(p)
      .map((canvas) => ({ p, canvas, r: resultFor(p.id, canvas) }))
      .map(({ p, canvas, r }) => ({
        page: p.id, title: p.title, milestone: p.milestone, canvas,
        state: stateOf(r), measurement: r ? { ...r, failed: grade(r).failed } : null,
      }))),
    byHand: byHandQuestions().map((q) => ({
      id: q.id, milestone: q.milestone, question: q.text,
      answer: answers[q.id] || null, state: answerState(answers[q.id]), note: answers[`${q.id}-note`] || null,
    })),
    worksheet: WORKSHEET.pages.map((page) => ({
      page: page.id, title: page.title,
      steps: page.steps.map((s, i) => ({
        do: s.do, expect: s.expect,
        answer: answers[`ws-${page.id}-${i}`] || null, state: answerState(answers[`ws-${page.id}-${i}`]),
        note: answers[`ws-${page.id}-${i}-note`] || null,
      })),
    })),
    closingQuestions: WORKSHEET.questions.flatMap((q) => q.items.map((item, i) => ({
      milestone: q.milestone, question: item, answer: answers[`closing-${q.milestone}-${i}`] || null,
    }))),
    screenReader: SR_ITEMS.map((i) => ({
      id: i.id, item: i.text, answer: srAnswers[i.id] || null, state: answerState(srAnswers[i.id]),
      note: srAnswers[`${i.id}-note`] || null,
    })),
    // Preserve historical misrouted Canvas rows without treating a flat drawing as a 3D test.
    archivedMeasurements: state.results.filter((r) => r.canvas && ROUTE.some((p) => p.id === r.page && (p.flat || p.kind !== 'explorer'))),
    importedFrom: state.imported,
    worksheetLoaded: WORKSHEET.pages.length > 0,
    ...(!WORKSHEET.pages.length && { savedWorksheet: Object.fromEntries(Object.entries(answers).filter(([k]) => /^(ws-|closing-)/.test(k))) }),
    caveats: [
      'Nothing in this report was filled in on the tester\'s behalf. Anything marked untested was never done.',
      'A result marked invalid is not a pass and not a failure: the page was not in a state where the thing being measured could happen.',
      'The screen-reader section is a representative pass, not a full accessibility audit.',
    ],
  };
}

function asText(R) {
  const L = [];
  L.push(`Knovay testing dashboard — ${R.deviceName || 'unnamed device'}`);
  L.push(`${R.at} · ${R.device.browser} on ${R.device.system} · ${R.device.screen} · ${R.device.graphics}`);
  L.push('');
  L.push(`Tally: ${STATUS_ORDER.map((s) => `${R.tally[s]} ${s}`).join(', ')}`);
  L.push('');
  L.push('AUTOMATIC BENCHMARKS');
  for (const b of R.benchmarks) {
    const r = b.measurement;
    L.push(`  ${b.page}${b.canvas ? ' (Canvas)' : ''}: ${b.state.toUpperCase()}`
      + (r ? ` — first picture ${ms(r.firstPictureMs)}${r.turn ? `, ${r.turn.smooth} fps` : ''}${r.fit && !r.fit.fits ? `, DOES NOT FIT (${r.fit.width} > ${r.fit.window})` : ''}${r.failed && r.failed.length ? `, problems: ${r.failed.join(', ')}` : ''}` : ''));
    if (r?.cancel) L.push(`      Cancel ${r.cancel.status} ${r.cancel.note || ms(r.cancel.ms)}`);
    if (r?.reset) L.push(`      Reset ${r.reset.status} ${r.reset.note || ms(r.reset.ms)}`);
    if (r && r.hiddenMs > 300) L.push(`      measured while the tab was hidden or out of view for ${(r.hiddenMs / 1000).toFixed(1)} s: not valid`);
    if (r && r.errors && r.errors.length) for (const e of r.errors) L.push(`      script error: ${e}`);
  }
  L.push('');
  L.push('QUESTIONS ONLY A PERSON CAN ANSWER');
  for (const q of R.byHand) L.push(`  [${(q.answer || 'Not tried').padEnd(9)}] ${q.id}: ${q.question}${q.note ? ` — ${q.note}` : ''}`);
  L.push('');
  L.push('MATHEMATICAL REVIEW');
  if (!R.worksheetLoaded) L.push('Worksheet unavailable. Saved fields follow.', JSON.stringify(R.savedWorksheet));
  for (const p of R.worksheet) {
    L.push(`  ${p.page} ${p.title}`);
    for (const s of p.steps) L.push(`    [${(s.answer || 'Not tried').padEnd(9)}] ${s.do} -> ${s.expect}${s.note ? ` — ${s.note}` : ''}`);
  }
  if (R.closingQuestions.length) {
    L.push('');
    L.push('THE QUESTIONS I MOST WANTED ANSWERED');
    for (const q of R.closingQuestions) L.push(`  ${q.question}\n    ${q.answer || '(not answered)'}`);
  }
  L.push('');
  L.push('SCREEN READER (a representative pass, not a full audit)');
  for (const i of R.screenReader) L.push(`  [${(i.answer || 'Not tried').padEnd(9)}] ${i.item}${i.note ? ` — ${i.note}` : ''}`);
  L.push('');
  for (const c of R.caveats) L.push(`NOTE: ${c}`);
  return L.join('\n');
}

async function deliver(name, data) {
  const d = window.KV_DEVICE_CHECK_COPY;
  if (d && d.save) {
    try { await d.save({ filename: name, data }); $('#copied').textContent = `Saved ${name}.`; return; }
    catch (e) { /* fall through to the textarea */ }
  }
  try {
    const blob = new Blob([data], { type: 'text/plain' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 4000);
    $('#copied').textContent = `Saved ${name}.`;
  } catch (e) {
    $('#out').value = data; $('#out').focus(); $('#out').select();
    $('#copied').textContent = 'Could not save a file here: the results are in the box below, ready to copy.';
  }
}

const stamp = () => (new FormData($('#sheet')).get('device') || 'device').toString().replace(/[^\w-]+/g, '-').slice(0, 30);
$('#save-json').addEventListener('click', () => deliver(`knovay-testing-${stamp()}.json`, JSON.stringify(report(), null, 2)));
$('#save-text').addEventListener('click', () => deliver(`knovay-testing-${stamp()}.txt`, asText(report())));
$('#copy').addEventListener('click', async () => {
  const text = asText(report());
  $('#out').value = text;
  try { await navigator.clipboard.writeText(text); $('#copied').textContent = 'Copied.'; }
  catch (e) { $('#out').focus(); $('#out').select(); $('#copied').textContent = 'Select the text below and copy it.'; }
});

// ---------------------------------------------------------------- start
for (const form of ['#byhand', '#sr', '#sheet']) {
  $(form).addEventListener('change', () => { save(); tally(); });
  $(form).addEventListener('input', () => { save(); tally(); });
  $(form).addEventListener('submit', (e) => e.preventDefault());
}

(async function start() {
  load();
  try {
    const res = await fetch(new URL('./worksheet.json', import.meta.url));
    if (res.ok) WORKSHEET = await res.json();
  } catch (e) { /* the worksheet section stays empty and says so */ }
  BASE = await findBase();
  renderQuestions(); renderWorksheet(); renderSR(); renderResults();
  restoreForm($('#byhand'), state.answers);
  restoreForm($('#sr'), state.sr);
  restoreForm($('#sheet'), state.device);
  if (!WORKSHEET.pages.length) $('#worksheet').innerHTML = '<p class="note-box warn">The worksheet data did not load, so this section is empty. The worksheets themselves are in <code>docs/m3/3c/07</code> and <code>docs/m3/3d/16</code>.</p>';
  ready = true;
  tally();
  if (state.imported.length) {
    const n = state.imported.reduce((s, i) => s + i.results, 0);
    const fields = state.imported.reduce((s, i) => s + i.answers, 0);
    $('#status').textContent = `Earlier kits supplied ${n} measurements and ${fields} identifiable answer or note fields. Unattributed answers stay in their original kit.`;
  }
}());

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
  ROUTE, ROUTE_3C, ROUTE_3D, byHandQuestions, urlOf, isValid, worstOf, STATUS, STATUS_ORDER, TARGET,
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

function save() {
  try {
    state.answers = Object.fromEntries(new FormData($('#byhand')));
    state.sr = Object.fromEntries(new FormData($('#sr')));
    state.device = Object.fromEntries(new FormData($('#sheet')));
    localStorage.setItem(KEY, JSON.stringify(state));
  } catch (e) { /* storage may be unavailable */ }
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
  for (const key of LEGACY) {
    let d = null;
    try { d = JSON.parse(localStorage.getItem(key) || 'null'); } catch (e) { d = null; }
    if (!d) continue;
    const taken = (d.results || []).filter((r) => !state.results.some((s) => s.page === r.page && !!s.canvas === !!r.canvas));
    if (taken.length) state.results.push(...taken.map((r) => ({ ...r, from: key })));
    if (d.form) state.imported.push({ key, answers: Object.keys(d.form).length, results: taken.length });
  }
}

function load() {
  let d = null;
  try { d = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { d = null; }
  if (d) Object.assign(state, d);
  if (!state.results.length) importLegacy();
}

// ---------------------------------------------------------------- judging a result
/**
 * Turn a measurement into one of the five states.
 * A measurement taken while the tab could not be drawn is invalid: not a pass, and never a failure, because the
 * page was never given the chance to do the thing being measured.
 */
export function stateOf(r) {
  if (!r) return STATUS.untested;
  if (r.hiddenMs > 300) return STATUS.invalid;
  if (r.error) return STATUS.failed;
  const bad = [];
  if (r.firstPictureMs == null || r.firstPictureMs > TARGET.firstPictureMs) bad.push('first picture');
  if (r.turn && r.turn.smooth != null && r.turn.smooth < TARGET.fps) bad.push('frame rate');
  if (r.fit && r.fit.fits === false) bad.push('fits the screen');
  if (r.cancel && r.cancel.status === 'fail') bad.push('cancel');
  if (r.reset && r.reset.status === 'fail') bad.push('graphics reset');
  if (r.reset && r.reset.status === 'not valid') return STATUS.invalid;
  if (r.rapid && r.rapid.showsLast === false) bad.push('rapid taps');
  if (r.errors && r.errors.length) bad.push('script errors');
  r.failed = bad;
  return bad.length ? STATUS.failed : STATUS.passed;
}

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

function renderResults() {
  const rows = [];
  for (const p of ROUTE) {
    for (const canvas of [false, true]) {
      const r = resultFor(p.id, canvas);
      if (canvas && !r) continue; // the Canvas pass is optional
      const st = stateOf(r);
      const label = `${p.id}${canvas ? ' (Canvas)' : ''}`;
      if (!r) {
        rows.push(`<tr><th scope="row">${esc(label)}</th><td class="state untested">untested</td>`
          + `<td colspan="7" class="state untested">not measured on this device</td>`
          + `<td><button type="button" class="tiny secondary" data-one="${esc(p.id)}">Run it</button></td></tr>`);
        continue;
      }
      if (r.error) {
        rows.push(`<tr><th scope="row">${esc(label)}</th><td class="state failed">failed</td>`
          + `<td colspan="7">${esc(r.error)}</td>`
          + `<td><button type="button" class="tiny secondary" data-one="${esc(p.id)}">Again</button></td></tr>`);
        continue;
      }
      const hid = r.hiddenMs > 300
        ? `<br><span class="state invalid">measured while this tab was hidden or out of view for ${(r.hiddenMs / 1000).toFixed(1)} s</span>` : '';
      rows.push(`<tr><th scope="row">${esc(label)}${hid}</th>`
        + `<td class="state ${st}">${st}</td>`
        + `<td>${esc(r.drawnWith || '—')}</td>`
        + `<td>${esc(ms(r.firstPictureMs))}</td>`
        + `<td>${r.turn ? esc(`${r.turn.smooth} fps`) : '—'}</td>`
        + `<td>${r.calcMaxMs != null ? esc(`${ms(r.calcMaxMs)}${r.slowestExample ? ` (${r.slowestExample})` : ''}`) : '—'}</td>`
        + `<td>${r.fit ? (r.fit.fits ? 'yes' : esc(`no: ${r.fit.width} > ${r.fit.window}`)) : '—'}</td>`
        + `<td>${r.cancel ? esc(`${r.cancel.status}${r.cancel.ms != null ? `, ${r.cancel.ms} ms` : ''}`) : '—'}</td>`
        + `<td>${r.reset ? esc(`${r.reset.status}${r.reset.ms ? `, ${r.reset.ms} ms` : ''}`) : '—'}</td>`
        + `<td><button type="button" class="tiny secondary" data-one="${esc(p.id)}">Again</button></td></tr>`);
    }
  }
  $('#results').innerHTML = rows.join('');
}

// ---------------------------------------------------------------- the tally
function tally() {
  const counts = Object.fromEntries(STATUS_ORDER.map((s) => [s, 0]));
  const add = (s) => { counts[s] += 1; };

  for (const p of ROUTE) add(stateOf(resultFor(p.id, false)));
  const answers = new FormData($('#byhand'));
  for (const q of byHandQuestions()) add(answerState(answers.get(q.id)));
  const srAnswers = new FormData($('#sr'));
  for (const i of SR_ITEMS) add(answerState(srAnswers.get(i.id)));
  for (const page of WORKSHEET.pages) {
    for (let i = 0; i < page.steps.length; i += 1) add(answerState(answers.get(`ws-${page.id}-${i}`)));
  }

  $('#tally').innerHTML = STATUS_ORDER
    .map((s) => `<li><b class="state ${s}">${counts[s]}</b><span>${s}</span></li>`).join('');

  const outstanding = counts.untested + counts.invalid + counts.failed;
  const total = STATUS_ORDER.reduce((n, s) => n + counts[s], 0);
  $('#stand').textContent = outstanding === 0
    ? `All ${total} checks on this device have a valid result. Export them and send them to me.`
    : `${counts.untested} of ${total} checks have never been done on this device`
      + `${counts.invalid ? `, ${counts.invalid} were measured in conditions that make them meaningless` : ''}`
      + `${counts.failed ? `, and ${counts.failed} found a problem` : ''}.`;
  return counts;
}

// ---------------------------------------------------------------- running
let stopping = false;

async function run(pages, { canvasToo }) {
  BASE = BASE || await findBase();
  if (!BASE) { $('#status').textContent = 'The Calculo 3D pages could not be found from here.'; return; }
  const frameEl = $('#frame');
  const watcher = makeWatcher({ frameEl, boxEl: $('#frame-box') });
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
  const jobs = [];
  for (const p of pages) jobs.push({ p, canvas: false });

  let done = 0;
  for (const job of jobs) {
    if (stopping) break;
    $('#status').textContent = `Measuring ${job.p.id}${job.canvas ? ' (Canvas)' : ''} — ${done + 1} of ${jobs.length} so far. Please keep this tab in front.`;
    const r = await checkPage(job.p, ctx, { canvas: job.canvas });
    record(r);
    done += 1;
    if (canvasToo && !job.canvas && r.hasView && job.p.kind === 'explorer') {
      jobs.push({ p: job.p, canvas: true });
    }
    renderResults(); tally(); save();
  }

  frameEl.src = 'about:blank';
  $('#frame-box').hidden = true;
  $('#frame-box').classList.remove('running');
  $('#stop').hidden = true;
  document.body.classList.remove('checking');
  watcher.stop();

  const invalid = state.results.filter((r) => r.hiddenMs > 300).map((r) => `${r.page}${r.canvas ? ' (Canvas)' : ''}`);
  $('#status').textContent = `${stopping ? 'Stopped' : 'Done'}: ${done} of ${jobs.length} measured.`
    + (invalid.length ? ` ${invalid.join(', ')} were measured while this tab was hidden or out of view and are marked invalid; run those again with the tab in front.` : '');
}

/**
 * Keep a measurement, without losing a good one.
 * A fresh invalid result never replaces a valid one already recorded: the earlier measurement is the better
 * evidence, and the authorization requires the original to be preserved.
 */
function record(r) {
  const i = state.results.findIndex((s) => s.page === r.page && !!s.canvas === !!r.canvas);
  if (i < 0) { state.results.push(r); return; }
  const old = state.results[i];
  const oldValid = isValid({ status: stateOf(old) });
  const newValid = isValid({ status: stateOf(r) });
  if (oldValid && !newValid) {
    state.results[i] = { ...old, supersededAttempt: { at: r.measuredAt, hiddenMs: r.hiddenMs, note: 'a later run was not valid; the earlier measurement is kept' } };
    return;
  }
  state.results[i] = { ...r, previous: old.previous ? [...old.previous, stripped(old)] : [stripped(old)] };
}
const stripped = (r) => ({ measuredAt: r.measuredAt, firstPictureMs: r.firstPictureMs, turn: r.turn, hiddenMs: r.hiddenMs, state: stateOf(r) });

function outstandingPages() {
  return ROUTE.filter((p) => !isValid({ status: stateOf(resultFor(p.id, false)) }));
}

$('#run-outstanding').addEventListener('click', async () => {
  const pages = outstandingPages();
  if (!pages.length) { $('#status').textContent = 'Every page already has a valid result on this device. Use “Run everything again” if you want fresh numbers.'; return; }
  await run(pages, { canvasToo: $('#with-canvas').checked });
});
$('#run-all').addEventListener('click', () => run(ROUTE, { canvasToo: $('#with-canvas').checked }));
$('#stop').addEventListener('click', () => { stopping = true; $('#stop').disabled = true; setTimeout(() => { $('#stop').disabled = false; }, 2000); });
$('#results').addEventListener('click', (e) => {
  const b = e.target.closest('[data-one]');
  if (!b) return;
  const p = ROUTE.find((q) => q.id === b.dataset.one);
  if (p) run([p], { canvasToo: $('#with-canvas').checked });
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
  const answers = Object.fromEntries(new FormData($('#byhand')));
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
    benchmarks: ROUTE.flatMap((p) => [false, true]
      .map((canvas) => ({ p, canvas, r: resultFor(p.id, canvas) }))
      .filter((x) => x.r || !x.canvas)
      .map(({ p, canvas, r }) => ({
        page: p.id, title: p.title, milestone: p.milestone, canvas,
        state: stateOf(r), measurement: r || null,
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
    importedFrom: state.imported,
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
    if (r && r.hiddenMs > 300) L.push(`      measured while the tab was hidden or out of view for ${(r.hiddenMs / 1000).toFixed(1)} s: not valid`);
    if (r && r.errors && r.errors.length) for (const e of r.errors) L.push(`      script error: ${e}`);
  }
  L.push('');
  L.push('QUESTIONS ONLY A PERSON CAN ANSWER');
  for (const q of R.byHand) L.push(`  [${(q.answer || 'Not tried').padEnd(9)}] ${q.id}: ${q.question}${q.note ? ` — ${q.note}` : ''}`);
  L.push('');
  L.push('MATHEMATICAL REVIEW');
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
  tally();
  if (state.imported.length) {
    const n = state.imported.reduce((s, i) => s + i.results, 0);
    if (n) $('#status').textContent = `Brought forward ${n} measurement${n === 1 ? '' : 's'} saved by an earlier kit on this device.`;
  }
}());

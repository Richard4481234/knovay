// Calculo 3D physical-device test (Milestone 3A.0, developer only). Open on a real phone, tablet, Chromebook or
// laptop; run the automatic tests; try the view by hand; fill in the checks; copy the results. Nothing is sent
// anywhere: results stay on the page (and in this browser's storage, if it allows) until you copy them.
import { createView3d } from '../../../assets/kv/view3d/view3d.js';
import * as M from '../../../assets/kv/view3d/meshes.js';
import * as S from '../../../assets/kv/calc/sym.js';
import { sampleGraph, sampleField, sampleCurve } from '../../../assets/kv/calc/sample.js';

const $ = (s) => document.querySelector(s);
const B = { x: [-2, 2], y: [-2, 2], z: [-2, 2] };
const f = S.compileFloat(S.fromText('(x^2 - y^2)/3', ['x', 'y']));
const BUDGET = { fps: 30, jsMs: 8, pickMs: 100, dragMs: 100, restoreMs: 1500 };
const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return s[Math.min(s.length - 1, Math.floor(p * s.length))]; };
const r1 = (x) => (x == null ? '—' : Math.round(x * 10) / 10);
const frame = () => new Promise((r) => requestAnimationFrame(r));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// WebGL rows draw full-detail stress scenes; Canvas rows draw what the pages draw without WebGL (view.detail: lighter
// meshes, curves and arrows as lines), because that is what a device without WebGL would show.
function scene(view, name) {
  const d = view.isFallback ? view.detail : null;
  if (name === 'surface') {
    view.set('surface', M.gridSurface(sampleGraph(f, B, d ? d.surface : 64, { zWindow: B.z }), { color: (p) => M.ramp((p[2] + 2) / 4) }), { pickable: true });
    view.set('plane', M.patch([0.6, 0.5, f([0.6, 0.5])], [2.4, 0, 0.96], [0, 2.4, -0.8], { opacity: 0.7, n: d ? 8 : 16 }));
  } else if (name === 'field') {
    const arrows = sampleField((p) => [-p[1] + 0.2 * p[0], p[0] + 0.2 * p[1], 0.3 * Math.sin(p[2])], B, d ? d.arrowsPerSide : 10).arrows;
    view.set('field', d && d.lines ? Object.assign(M.arrowLines(arrows), { width: 2 }) : M.arrows(arrows));
  } else {
    const c = sampleCurve((t) => [(2 + Math.cos(3 * t)) * Math.cos(2 * t) * 0.6, (2 + Math.cos(3 * t)) * Math.sin(2 * t) * 0.6, Math.sin(3 * t) * 0.6], [0, 2 * Math.PI], { maxChord: d ? d.curveChord : 0.02 });
    view.set('tubes', d && d.lines ? Object.assign(M.polylines(c, { color: M.hex('#0A6E52') }), { width: 3, halo: true }) : M.tubes(c, { radius: 0.03, sides: 10 }));
  }
}

// ---------------------------------------------------------------- the device
function webglFacts() {
  const out = {};
  for (const kind of ['webgl2', 'webgl']) {
    try {
      const c = document.createElement('canvas'), gl = c.getContext(kind);
      if (!gl) { out[kind] = 'not available'; continue; }
      const d = gl.getExtension('WEBGL_debug_renderer_info');
      out[kind] = `${d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)} (max texture ${gl.getParameter(gl.MAX_TEXTURE_SIZE)})`;
      const l = gl.getExtension('WEBGL_lose_context'); if (l) l.loseContext();
    } catch (e) { out[kind] = `error: ${e.message}`; }
  }
  return out;
}
// What is drawing: hardware acceleration, software rendering, WebGL unavailable, or a failure. Said with its
// uncertainty: a browser may hide the renderer's name, and "unavailable" cannot tell the device from its settings or
// the page's host (open the local preview to tell which).
function graphicsClass(w) {
  const vals = [w.webgl2, w.webgl];
  if (vals.every((v) => v === 'not available')) return location.protocol === 'file:' || /^(localhost|127\.|192\.168\.|10\.)/.test(location.hostname) ? 'WebGL unavailable in this browser on this device (its settings, policy or driver); the Canvas 2D fallback is used' : 'WebGL unavailable here: the browser, the device or the page host; open the local preview to tell which (the Canvas 2D fallback is used)';
  const err = vals.find((v) => v.startsWith('error:'));
  const name = vals.find((v) => v !== 'not available' && !v.startsWith('error:')) || '';
  if (!name && err) return `WebGL failed to start (${err.slice(7)}): a browser or driver failure; the Canvas 2D fallback is used`;
  if (/swiftshader|llvmpipe|softpipe|basic render|software|mesa offscreen|warp/i.test(name)) return `software rendering (no graphics hardware in use): ${name.replace(/ \(max texture.*$/, '')}`;
  if (/^(webkit webgl|mozilla|apple gpu)/i.test(name)) return `hardware acceleration likely, not confirmed: the browser hides the renderer's name (${name.replace(/ \(max texture.*$/, '')})`;
  return `hardware acceleration: ${name.replace(/ \(max texture.*$/, '')}`;
}
const device = {
  userAgent: navigator.userAgent, screen: `${screen.width} × ${screen.height} CSS px`, viewport: `${innerWidth} × ${innerHeight}`, pixelRatio: devicePixelRatio,
  cpuThreads: navigator.hardwareConcurrency || 'not reported', memoryGB: navigator.deviceMemory || 'not reported',
  pointer: matchMedia('(pointer: coarse)').matches ? 'touch (coarse)' : 'mouse or trackpad (fine)', reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
  darkMode: matchMedia('(prefers-color-scheme: dark)').matches, openedFrom: location.protocol === 'file:' ? 'a local file' : location.host, ...webglFacts(),
};
device.graphics = graphicsClass(device);
const noWebgl = device.webgl2 === 'not available' && device.webgl === 'not available';
if (noWebgl) $('#no-webgl').hidden = false;
$('#device').innerHTML = Object.entries(device).map(([k, v]) => `<tr><th scope="row">${esc(k)}</th><td>${esc(v)}</td></tr>`).join('');

// ---------------------------------------------------------------- automatic tests
const results = [];
async function runOne(backend, name, stage) {
  const t0 = performance.now();
  const v = await createView3d(stage, { backend, bounds: B, label: `Test: ${name}` });
  scene(v, name); await frame(); await frame();
  const firstFrame = performance.now() - t0, got = v.info();
  const js = [], iv = []; let last = performance.now();
  for (let k = 0; k < 90; k++) { await frame(); const now = performance.now(); iv.push(now - last); last = now; v.setCamera({ yaw: -0.6 + (2 * Math.PI * k) / 90, pitch: -0.45 }, true); v.renderNow(); js.push(v.stats.lastMs); }
  const r = stage.getBoundingClientRect(), pick = [];
  for (let k = 0; k < 20; k++) { const t = performance.now(); v.pick((k * 37) % r.width, (k * 23) % r.height); pick.push(performance.now() - t); }
  // a drag step: move a point and draw (the view's part of dragging; input latency comes on top)
  const drag = [];
  v.handles([{ id: 'p', label: 'Test point', position: [0, 0, 0], step: 0.05, onMove: (q) => q }]);
  for (let k = 0; k < 20; k++) { const t = performance.now(); v.moveHandle('p', [Math.cos(k / 3), Math.sin(k / 3), 0.2]); v.renderNow(); await frame(); drag.push(performance.now() - t); }
  v.handles([]);
  let restore = null;
  if (backend !== 'canvas' && got.backend === backend) {
    const c = stage.querySelector('canvas'), gl = c.getContext('webgl2') || c.getContext('webgl'), ext = gl && gl.getExtension('WEBGL_lose_context');
    if (ext) {
      const f0 = v.stats.frames, t = performance.now(); ext.loseContext(); await new Promise((res) => setTimeout(res, 50)); ext.restoreContext();
      while (v.stats.restores === 0 || v.stats.frames === f0) { await new Promise((res) => setTimeout(res, 10)); if (performance.now() - t > 6000) break; }
      restore = v.stats.restores ? performance.now() - t - 50 : null;
    }
  }
  v.destroy();
  // cleanup: five more views created, drawn and destroyed; time per cycle, and JS heap growth where the browser reports it
  const cyc = [], heap0 = performance.memory ? performance.memory.usedJSHeapSize : null;
  for (let k = 0; k < 5; k++) { const t = performance.now(); const w = await createView3d(stage, { backend, bounds: B, label: 'Cleanup test' }); scene(w, name); await frame(); w.destroy(); cyc.push(performance.now() - t); }
  const heapGrowthMB = heap0 != null && performance.memory ? (performance.memory.usedJSHeapSize - heap0) / 1048576 : null;
  const ivs = iv.slice(2), fps = 1000 / pct(ivs, 0.5);
  return { backend, scene: name, got: got.backend, renderer: got.renderer, firstFrameMs: firstFrame, fps, frameMedianMs: pct(ivs, 0.5), frameP95Ms: pct(ivs, 0.95), jsMedianMs: pct(js, 0.5), jsP95Ms: pct(js, 0.95), pickP95Ms: pct(pick, 0.95), dragP95Ms: pct(drag, 0.95), restoreMs: restore, cleanupMs: pct(cyc, 0.5), heapGrowthMB };
}
$('#run').addEventListener('click', async () => {
  const btn = $('#run'), stage = $('#auto-stage'), status = $('#auto-status'); btn.disabled = true; results.length = 0;
  const plan = []; for (const b of ['ogl', 'three', 'canvas']) for (const s of ['surface', 'field', 'curve']) plan.push([b, s]);
  for (let i = 0; i < plan.length; i++) {
    status.textContent = `Running ${i + 1} of ${plan.length}: ${plan[i][1]} with ${plan[i][0]}…`;
    try { results.push(await runOne(plan[i][0], plan[i][1], stage)); } catch (e) { results.push({ backend: plan[i][0], scene: plan[i][1], error: e.message }); }
    stage.replaceChildren(); render(); await new Promise((r) => setTimeout(r, 200));
  }
  status.textContent = `Done: ${results.length} tests. Now try the view below by hand, fill in the checks, then copy the results.`; btn.disabled = false; save(); summary();
});
function verdict(r) {
  if (r.error) return 'error';
  if (r.got !== r.backend) return r.backend === 'canvas' ? 'ok' : 'WebGL unavailable';
  const ok = r.fps >= BUDGET.fps && r.jsMedianMs <= BUDGET.jsMs && r.pickP95Ms <= BUDGET.pickMs && r.dragP95Ms <= BUDGET.dragMs && (r.restoreMs == null || r.restoreMs <= BUDGET.restoreMs);
  return ok ? 'within budget' : 'over budget';
}
function render() {
  $('#auto').innerHTML = results.map((r) => `<tr><td>${esc(r.backend)}</td><td>${esc(r.scene)}</td><td>${r.error ? esc(r.error) : `${esc(r.got)}`}</td><td>${r1(r.fps)}</td><td>${r1(r.frameP95Ms)}</td><td>${r1(r.jsMedianMs)}</td><td>${r1(r.jsP95Ms)}</td><td>${r1(r.pickP95Ms)}</td><td>${r1(r.dragP95Ms)}</td><td>${r1(r.restoreMs)}</td><td>${r1(r.cleanupMs)}</td><td>${r1(r.firstFrameMs)}</td><td>${verdict(r)}</td></tr>`).join('');
}

// ---------------------------------------------------------------- the view by hand
const hand = await createView3d($('#hand'), { bounds: B, label: 'A saddle and its tangent plane, for trying by hand', describe: () => 'The saddle z = (x² − y²)/3 with a translucent blue tangent plane at P = (0.6, 0.5). They meet along two straight lines through P. The orange point can be dragged along the surface.' });
scene(hand, 'surface');
hand.handles([{ id: 'p', label: 'Point P', position: [0.6, 0.5, f([0.6, 0.5])], step: 0.05, onMove: (p) => [p[0], p[1], f(p)] }]);
$('#hand-info').textContent = `Drawn with ${hand.info().backend === 'canvas' ? 'Canvas 2D (WebGL was not available)' : `WebGL ${hand.info().webgl} through ${hand.info().backend}`}.`;

// ---------------------------------------------------------------- the worksheet
const CHECKS = [
  ['look', 'The surface, the translucent plane and the axes appear; the plane crosses the surface along two straight lines through P'],
  ['turn', 'Dragging the view (one finger or the mouse) turns it smoothly'],
  ['pinch', 'Pinching with two fingers, or the + and − buttons, zooms'],
  ['buttons', 'Reset, Front, Side and Top work and are easy to tap'],
  ['drag', 'The orange point can be dragged and stays on the surface'],
  ['keys', 'With a keyboard: Tab reaches the view and the point; arrows turn the view and move the point; 0 resets'],
  ['reader', 'With a screen reader (VoiceOver, TalkBack or NVDA): the view’s name and description are read, and the point’s position is announced as it moves'],
  ['rotate', 'Turning the device between portrait and landscape keeps the view usable'],
  ['zoom200', 'At 200% browser zoom (laptops) or largest text size, nothing overlaps or is cut off'],
  ['background', 'Switching to another app or tab and back leaves the view drawn correctly'],
  ['heat', 'After the automatic tests, the device is not uncomfortably hot and the page stays responsive'],
];
$('#checks').innerHTML = CHECKS.map(([id, text]) => `<fieldset class="check"><legend>${esc(text)}</legend>${['Works', 'Problem', 'Not tried'].map((o) => `<label><input type="radio" name="${id}" value="${o}"> ${o}</label>`).join(' ')}<label class="note">Notes <input type="text" name="${id}-note" autocomplete="off"></label></fieldset>`).join('');
const KEY = 'kv-device-test-3a0';
function save() { try { localStorage.setItem(KEY, JSON.stringify({ results, form: Object.fromEntries(new FormData($('#sheet'))) })); } catch (e) { /* storage may be unavailable */ } }
try { const d = JSON.parse(localStorage.getItem(KEY) || 'null'); if (d) { results.push(...(d.results || [])); render(); for (const [k, v] of Object.entries(d.form || {})) { const el = document.querySelector(`[name="${k}"][value="${v}"]`) || document.querySelector(`[name="${k}"]:not([type=radio])`); if (el) { if (el.type === 'radio') el.checked = true; else el.value = v; } } } } catch (e) { /* ignore */ }
$('#sheet').addEventListener('change', () => { save(); summary(); });
$('#sheet').addEventListener('submit', (e) => e.preventDefault());

function summary() {
  const form = Object.fromEntries(new FormData($('#sheet')));
  const lines = [`Calculo 3D device test (Milestone 3A.0), ${new Date().toLocaleString()}`, `Device name (as you call it): ${form.device || '—'}`, '', 'Device:', ...Object.entries(device).map(([k, v]) => `  ${k}: ${v}`), '', 'Automatic tests (frames per second, JS per frame median/p95 in ms, pick p95 ms, drag p95 ms, restore ms, cleanup ms per cycle, heap growth MB, first frame ms, verdict):',
    ...results.map((r) => (r.error ? `  ${r.backend} ${r.scene}: error ${r.error}` : `  ${r.backend} ${r.scene} [${r.got}]: ${r1(r.fps)} fps, JS ${r1(r.jsMedianMs)}/${r1(r.jsP95Ms)}, pick ${r1(r.pickP95Ms)}, drag ${r1(r.dragP95Ms)}, restore ${r1(r.restoreMs)}, cleanup ${r1(r.cleanupMs)}, heap ${r1(r.heapGrowthMB)}, first ${r1(r.firstFrameMs)}: ${verdict(r)}`)),
    '', 'Checks by hand:', ...CHECKS.map(([id, text]) => `  ${form[id] || 'not answered'}: ${text}${form[`${id}-note`] ? ` (${form[`${id}-note`]})` : ''}`), '', `Other notes: ${form.other || '—'}`];
  $('#out').value = lines.join('\n') + '\n\nRaw: ' + JSON.stringify({ device, results });
}
$('#copy').addEventListener('click', async () => {
  summary();
  try { await navigator.clipboard.writeText($('#out').value); $('#copied').textContent = 'Copied.'; }
  catch (e) { $('#out').select(); $('#copied').textContent = 'Copying was refused here: the text is selected, so copy it by hand.'; }
});
summary();

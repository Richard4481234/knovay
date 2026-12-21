// Explorer D8: the divergence theorem (Milestone 3D). The integral of the divergence through a solid, the flux out
// through every piece of its boundary, and the outward orientation each piece needs. Both sides come from
// calc/stokes.js, each from its own definition; neither is derived from the other or from the theorem.
import * as S from '../calc/sym.js';
import { sig, isNumber } from '../calc/result.js';
import { field } from '../calc/vector.js';
import { surface } from '../calc/surfint.js';
import { SOLIDS, troubleOn, boxesOf } from '../calc/stokes.js';
import { vectorJobs, clearVectorResults } from './vectorkit.js';
import { paramSurface, arrows, arrowLines, hex, ramp } from '../view3d/meshes.js';
import { $, explorerView, setText, setupInvestigations, announce, readHash, writeHash, linkButton, chips } from './explorer.js';

const ORDER = ['box', 'ball', 'cylinder', 'cone', 'halfBall'];
const PRESETS = [
  { name: 'Straight out', F: ['x', 'y', 'z'], solid: 'ball', note: 'div F = 3, so the left-hand side is three times the volume: 4π for the unit ball.' },
  { name: 'Nothing accumulates', F: ['-y', 'x', '0'], solid: 'cylinder', note: 'A field that only turns: div F = 0, so nothing leaves any solid at all — and here no single piece carries anything either, because the field is tangent to all three.' },
  { name: 'Zero as a sum of opposites', F: ['0', '0', 'z'], solid: 'box', note: 'div F = 1 here, so this is the volume. Look at the pieces: the top and bottom carry it all and the four sides carry nothing.' },
  { name: 'A volume measured by a flux', F: ['x', '0', '0'], solid: 'cone', note: 'div F = 1, so the flux out through the boundary is the cone’s own volume, πR²h/3.' },
  { name: 'Rising with height', F: ['0', '0', 'z^2'], solid: 'cylinder', note: 'div F = 2z. More leaves through the top than enters through the bottom, and the difference is exactly what the inside made.' },
  { name: 'A field that only shears', F: ['y', '0', '0'], solid: 'ball', note: 'div F = 0 and curl F = (0, 0, −1): a flow can turn things over without anything accumulating anywhere.' },
  { name: 'A polynomial field', F: ['x*y', 'y*z', 'z*x'], solid: 'halfBall', note: 'div F = y + z + x. Nothing symmetric to lean on: both sides are worked out from their definitions.' },
];

let Fsrcs = ['x', 'y', 'z'], key = 'ball', values = {};
let fld = null, view = null, check = null, fromPreset = true, res = null, fitted = 0;
let jobs = null, learnerAsked = false;

const solid = () => SOLIDS[key];
const defaults = (k) => Object.fromEntries(SOLIDS[k].params.map((p) => [p.key, p.value]));

function paramControls() {
  $('#c3-params').innerHTML = solid().params.map((p) => `<div class="c3-brow"><label for="c3-p-${p.key}">${p.label}</label>`
    + `<input class="c3-input c3-narrow" type="number" id="c3-p-${p.key}" value="${values[p.key]}" min="${p.min}" max="${p.max}" step="${p.step}"></div>`).join('');
  for (const p of solid().params) {
    $(`#c3-p-${p.key}`).addEventListener('change', (e) => {
      const v = Math.max(p.min, Math.min(p.max, Number(e.target.value)));
      e.target.value = String(v); values[p.key] = v; fromPreset = false; recompute({ byLearner: true });
    });
  }
}

function clearResult(message) {
  res = null;
  clearVectorResults(view, ['right', 'cmp', 'hyp'], 'left', message);
}

function invalidInput() {
  jobs.cancel();
  setText($('#c3-div'), '');
  clearResult('Check the input.');
}

function recompute({ byLearner = false } = {}) {
  try {
    fld = field(Fsrcs, ['x', 'y', 'z']);
    setText($('#c3-f-msg'), '');
    for (const id of ['#c3-P', '#c3-Q', '#c3-R']) $(id).removeAttribute('aria-invalid');
  } catch (e) {
    setText($('#c3-f-msg'), e.message);
    for (const id of ['#c3-P', '#c3-Q', '#c3-R']) $(id).setAttribute('aria-invalid', 'true');
    return invalidInput();
  }
  setText($('#c3-div'), S.pretty(fld.div.expr));
  clearResult('Calculating…');
  learnerAsked = byLearner;
  jobs.run([{ key: 'main', kind: 'divergence', solid: key, values: { ...values }, F: Fsrcs.slice() }]);
  writeHash({ f: Fsrcs.join('|'), s: key, p: solid().params.map((p) => `${p.key}:${values[p.key]}`).join(',') });
}

// what came back from the worker. Each piece carries its own parameterization and its integrand sampled on a grid,
// so the page can draw and colour without computing anything.
function received(by, { cancelled, failed }) {
  if (cancelled) return clearResult('Cancelled.');
  if (failed || !by.main || by.main.error) {
    if (by.main?.error) setText($('#c3-f-msg'), by.main.error);
    return clearResult('No result. The calculation failed.');
  }
  res = by.main;
  for (const p of res.pieces) { try { p.srf = surface(p.srcs); } catch (e) { p.srf = null; } }
  show(); draw();
  check && check({}, learnerAsked);
}

const line = (r) => (r == null ? '—' : r.kind === 'exact' ? `${r.text}${/[π√/+−]/.test(r.text || '') ? ` ≈ ${sig(r.value, 7)}` : ''} (exact)`
  : isNumber(r) ? (r.error && Number.isFinite(r.error.value) && Math.abs(r.value) < r.error.value
    ? `0 to the accuracy of this estimate, whose error is about ${sig(r.error.value, 2)}`
    : `≈ ${sig(r.value, 7)} (estimate${r.error && Number.isFinite(r.error.value) ? `, error about ${sig(r.error.value, 2)}` : ''})`)
    : `not computed: ${r.reason || r.kind}`);
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

function show() {
  setText($('#c3-left'), line(res.volumeSide));
  setText($('#c3-right'), line(res.boundarySide));
  setText($('#c3-cmp'), res.comparison.text);
  const pts = [];
  for (const p of res.pieces) {
    if (!p.srf) continue;
    const u = [numOf(p.u[0]), numOf(p.u[1])], v = [numOf(p.v[0]), numOf(p.v[1])];
    for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6; j++) pts.push(p.srf.r(u[0] + ((u[1] - u[0]) * i) / 6, v[0] + ((v[1] - v[0]) * j) / 6));
  }
  const trouble = troubleOn(fld, boxesOf(pts, 5));
  setText($('#c3-hyp'), trouble.kind === 'trouble'
    ? `No: ${trouble.how}. The theorem does not apply as it stands, and the two numbers above need not agree.`
    : `As far as this page can tell, yes: ${trouble.how}. Checking boxes is evidence, not a proof.`);
  $('#c3-pieces').innerHTML = res.pieces.map((p) => `<li><span class="c3-piece-name">${esc(p.name)}</span>: ∬ F · dS = ${esc(line(p.result))}`
    + `<br><span class="c3-piece-note">${p.reversed ? 'r_u × r_v points inward here, so it is turned over to face out.' : 'r_u × r_v already points outward here.'}</span></li>`).join('');
}
const numOf = (t) => S.toFloat(S.fromText(String(t), []).expr, {});

function draw() {
  if (!view) return;
  const all = [];
  for (const p of res.pieces) if (p.srf) { const u = [numOf(p.u[0]), numOf(p.u[1])], v = [numOf(p.v[0]), numOf(p.v[1])]; for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) all.push(p.srf.r(u[0] + ((u[1] - u[0]) * i) / 8, v[0] + ((v[1] - v[0]) * j) / 8)); }
  fit(all);
  const span = Math.max(0.4, fitted) * 0.13;
  const normals = [], fieldArrows = [];
  let top = 1e-12;
  const parts = [];
  for (const p of res.pieces) {
    if (!p.srf || !p.samples) continue;
    const u = [numOf(p.u[0]), numOf(p.u[1])], v = [numOf(p.v[0]), numOf(p.v[1])];
    const sm = p.samples;
    top = Math.max(top, sm.top);
    // the nearest sample of the integrand, which was computed off the page
    const g = (uu, vv) => {
      const i = Math.round(((uu - u[0]) / Math.max(1e-12, u[1] - u[0])) * sm.n);
      const j = Math.round(((vv - v[0]) / Math.max(1e-12, v[1] - v[0])) * sm.n);
      const val = sm.values[Math.min(sm.n, Math.max(0, j)) * (sm.n + 1) + Math.min(sm.n, Math.max(0, i))];
      return Number.isFinite(val) ? val : NaN;
    };
    parts.push({ p, g, u, v });
  }
  const used = new Set();
  parts.forEach(({ p, g, u, v }, idx) => {
    const colours = new Map();
    const withColour = (uu, vv) => {
      const q = p.srf.r(uu, vv), val = g(uu, vv);
      const t = Number.isFinite(val) ? Math.min(1, Math.abs(val) / top) : 0;
      colours.set(q, !Number.isFinite(val) ? [0.72, 0.74, 0.78]
        : val < 0 ? [0.62 + 0.3 * (1 - t), 0.16 + 0.55 * (1 - t), 0.14 + 0.5 * (1 - t)] : ramp(0.3 + 0.7 * t));
      return q;
    };
    const n = Math.min(32, view.detail.surface);
    view.set(`face${idx}`, paramSurface(withColour, u, v, n, n, { opacity: 0.92, colorAt: (q) => colours.get(q) || [0.72, 0.74, 0.78], mesh: true }));
    used.add(`face${idx}`);
    // the normals and the field are sampled on two grids offset from each other, so one does not hide the other
    for (let i = 1; i < 4; i++) for (let j = 1; j < 4; j++) {
      const uu = u[0] + ((u[1] - u[0]) * i) / 4, vv = v[0] + ((v[1] - v[0]) * j) / 4;
      const q = p.srf.r(uu, vv), nn = p.srf.normal(uu, vv), L = Math.hypot(...nn);
      if (q.every(Number.isFinite) && L > 1e-12) normals.push({ origin: q, vector: nn.map((c) => ((p.reversed ? -c : c) * span * 0.75) / L) });
    }
    for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) {
      const uu = u[0] + ((u[1] - u[0]) * (i + 0.5)) / 3, vv = v[0] + ((v[1] - v[0]) * (j + 0.5)) / 3;
      const q = p.srf.r(uu, vv);
      if (!q.every(Number.isFinite)) continue;
      const f = fld.F(q);
      if (f && f.every(Number.isFinite)) { const M = Math.hypot(...f); if (M > 1e-12) fieldArrows.push({ origin: q, vector: f.map((c) => (c * span) / M) }); }
    }
  });
  for (let k = parts.length; k < 8; k++) if (view.has(`face${k}`)) view.remove(`face${k}`);
  const arrowMesh = view.detail.lines ? arrowLines : arrows;
  put('normals', normals.length ? Object.assign(arrowMesh(normals, { color: hex('#475467') }), { width: 1.6 }) : null);
  put('field', fieldArrows.length ? Object.assign(arrowMesh(fieldArrows, { color: hex('#C2410C') }), { width: 2.2 }) : null);
  setText($('#c3-notes'), `${solid().name}, with the field (${Fsrcs.join(', ')}). ${res.pieces.length} piece${res.pieces.length === 1 ? '' : 's'} of boundary, each coloured by what it contributes to the flux and each turned outward. The largest contribution per unit of parameter is about ${sig(top, 3)}.${view.isFallback ? ' Drawn without WebGL.' : ''}`);
  view.describe();
}
const put = (id, mesh) => { if (mesh) view.set(id, mesh); else if (view.has(id)) view.remove(id); };

function fit(points) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (const q of points) { if (!q.every(Number.isFinite)) continue; for (let m = 0; m < 3; m++) { lo[m] = Math.min(lo[m], q[m]); hi[m] = Math.max(hi[m], q[m]); } }
  if (!lo.every(Number.isFinite)) return;
  const half = Number((Math.max(0.6, ...[0, 1, 2].map((m) => Math.max(Math.abs(lo[m]), Math.abs(hi[m])))) * 1.35).toFixed(2));
  if (Math.abs(half - fitted) < 0.2) return;
  fitted = half;
  view = view.reset({ bounds: { x: [-half, half], y: [-half, half], z: [-half, half] }, label: 'A solid, its boundary and the field', describe });
}

function describe() {
  if (!res) return $('#c3-notes').textContent || 'No current calculation.';
  return `${solid().name}, its boundary in ${res.pieces.length} piece${res.pieces.length === 1 ? '' : 's'}, each coloured by what it contributes to the flux of (${Fsrcs.join(', ')}) out of the solid, with the outward normals drawn. ${$('#c3-notes').textContent}`;
}

jobs = vectorJobs({ status: $('#c3-status'), cancel: $('#c3-cancel'), onDone: received });
view = await explorerView($('#c3-view'), { bounds: { x: [-1.6, 1.6], y: [-1.6, 1.6], z: [-1.6, 1.6] }, label: 'A solid, its boundary and the field', describe });
view.on('backend', () => { if (res) draw(); });

$('#c3-solid').innerHTML = ORDER.map((k) => `<option value="${k}">${esc(SOLIDS[k].name)}</option>`).join('');
chips($('#c3-presets'), PRESETS, (p) => {
  fromPreset = true; Fsrcs = p.F.slice(); key = p.solid; values = defaults(key);
  $('#c3-P').value = Fsrcs[0]; $('#c3-Q').value = Fsrcs[1]; $('#c3-R').value = Fsrcs[2];
  $('#c3-solid').value = key; paramControls();
  recompute({ byLearner: false });
  announce(`${p.name}. ${p.note}`);
});
$('#c3-solid').addEventListener('change', (e) => {
  key = SOLIDS[e.target.value] ? e.target.value : 'ball';
  values = defaults(key); paramControls(); fromPreset = false;
  recompute({ byLearner: true });
  announce(`${solid().name}. ${solid().about}`);
});
for (const [id, i] of [['#c3-P', 0], ['#c3-Q', 1], ['#c3-R', 2]]) {
  $(id).addEventListener('change', () => { Fsrcs[i] = $(id).value.trim(); fromPreset = false; recompute({ byLearner: true }); });
}
linkButton($('#c3-link'), $('#c3-link-status'));

const H = readHash();
if (H.get('f')) { const parts = H.get('f').split('|').map((t) => t.slice(0, 120)); if (parts.length === 3) { Fsrcs = parts; fromPreset = true; } }
if (H.get('s') && SOLIDS[H.get('s')]) key = H.get('s');
values = defaults(key);
if (H.get('p')) {
  for (const bit of H.get('p').split(',').slice(0, 4)) {
    const [k, v] = bit.split(':');
    const p = solid().params.find((q) => q.key === k);
    if (p && Number.isFinite(Number(v))) values[k] = Math.max(p.min, Math.min(p.max, Number(v)));
  }
}
$('#c3-P').value = Fsrcs[0]; $('#c3-Q').value = Fsrcs[1]; $('#c3-R').value = Fsrcs[2];
$('#c3-solid').value = key; paramControls();
recompute({ byLearner: false });

check = await setupInvestigations('divergence-theorem', [
  { id: 'divergence-free', title: 'Nothing accumulates', when: () => !fromPreset && res && S.text(fld.div.expr) === '0' && isNumber(res.boundarySide) && Math.abs(res.boundarySide.value) < 1e-6 && res.pieces.some((p) => isNumber(p.result) && Math.abs(p.result.value) > 1e-6) },
  { id: 'volume-by-flux', title: 'Measure a volume with a flux', when: () => !fromPreset && res && S.text(fld.div.expr) === '1' && isNumber(res.boundarySide) && Math.abs(res.boundarySide.value) > 1e-9 },
  { id: 'one-piece-carries', title: 'One piece does all the work', when: () => !fromPreset && res && res.pieces.length > 1 && isNumber(res.boundarySide) && Math.abs(res.boundarySide.value) > 1e-6
    && res.pieces.filter((p) => isNumber(p.result) && Math.abs(p.result.value) > 1e-6).length === 1 },
]);
check({}, false);

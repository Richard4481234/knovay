// Explorer D6: surface integrals and flux (Milestone 3D). ∬ f dS and ∬ F · dS over a parametric surface, with the
// surface coloured by what each piece contributes, the field drawn on it, the chosen normals shown, and both
// integrals reported side by side so that the one that changes sign when the surface is turned the other way out
// can be told from the one that does not. The mathematics is in calc/surfint.js.
import * as S from '../calc/sym.js';
import { sig, isNumber } from '../calc/result.js';
import { surface, scalarSurface, flux as fluxIntegral, area as surfaceArea, SURFACES } from '../calc/surfint.js';
import { field as makeField } from '../calc/vector.js';
import { paramSurface, arrows, arrowLines, polylines, hex, ramp } from '../view3d/meshes.js';
import { $, explorerView, setText, setupInvestigations, announce, readHash, writeHash, linkButton, chips } from './explorer.js';

const PRESETS = [
  { name: 'Out of a sphere', kind: 'flux', F: ['x', 'y', 'z'], s: 'sphere', note: 'The field points straight out everywhere, so every patch contributes as much as it can: exactly 4π, which is three times the volume inside.' },
  { name: 'A field tangent to the cylinder', kind: 'flux', F: ['-y', 'x', '0'], s: 'cylinder', note: 'The field runs round the cylinder and never through it: every patch contributes exactly nothing, and the total is 0 because nothing gets through at all.' },
  { name: 'A field that cancels', kind: 'flux', F: ['0', '0', '1'], s: 'sphere', note: 'A steady upward field through a closed sphere: the top half is bright and the bottom half red, and they cancel exactly. Zero for a quite different reason.' },
  { name: 'Through the side of a cylinder', kind: 'flux', F: ['x', 'y', '0'], s: 'cylinder', note: 'Straight out through the side: exactly 4π, the perimeter 2π times the height 2.' },
  { name: 'The area of a sphere', kind: 'scalar', f: '1', s: 'sphere', note: 'With f = 1 the scalar integral is the area: 4π for the unit sphere, and it does not change when the surface is turned the other way out.' },
  { name: 'A density over a hemisphere', kind: 'scalar', f: 'z', s: 'hemisphere', note: 'The height z as a density over the top half of a sphere: π.' },
  { name: 'Through a flat disc', kind: 'flux', F: ['0', '0', '1'], s: 'disc', note: 'Straight through a flat disc in the plane z = 0: exactly π, the disc’s own area, because the field is perpendicular to it and of size 1.' },
  { name: 'Through a cone', kind: 'flux', F: ['0', '0', '1'], s: 'cone', note: 'The same field through a cone: the normal leans, and the answer is the area of the shadow the cone casts, not the area of the cone.' },
  { name: 'A torus', kind: 'scalar', f: '1', s: 'torus', note: 'The area of a torus with radii 2 and 1: 4π² × 2, which the page gets numerically because the integrand carries a square root.' },
];

let kind = 'flux', Fsrcs = ['x', 'y', 'z'], fsrc = '1', srcs = SURFACES.sphere.srcs.slice();
let bounds = { u: ['0', 'pi'], v: ['0', '2*pi'] }, reversed = false;
let srf = null, fld = null, fexpr = null, view = null, check = null, fromPreset = true;
let result = null, other = null, flipped = null, areaResult = null, fitted = 0;

const numberOf = (t) => { try { return S.toFloat(S.fromText(String(t), []).expr, {}); } catch (e) { return NaN; } };
const range = () => ({ u: [numberOf(bounds.u[0]), numberOf(bounds.u[1])], v: [numberOf(bounds.v[0]), numberOf(bounds.v[1])] });

function readAll({ byLearner = false } = {}) {
  try {
    srf = surface([$('#c3-x').value, $('#c3-y').value, $('#c3-z').value]);
    srcs = [$('#c3-x').value, $('#c3-y').value, $('#c3-z').value];
    setText($('#c3-s-msg'), '');
    for (const id of ['#c3-x', '#c3-y', '#c3-z']) $(id).removeAttribute('aria-invalid');
  } catch (e) {
    srf = null; setText($('#c3-s-msg'), e.message);
    for (const id of ['#c3-x', '#c3-y', '#c3-z']) $(id).setAttribute('aria-invalid', 'true');
    return;
  }
  bounds = { u: [$('#c3-u0').value.trim(), $('#c3-u1').value.trim()], v: [$('#c3-v0').value.trim(), $('#c3-v1').value.trim()] };
  const R = range();
  if (![R.u[0], R.u[1], R.v[0], R.v[1]].every(Number.isFinite) || R.u[0] >= R.u[1] || R.v[0] >= R.v[1]) { setText($('#c3-s-msg'), 'The parameter bounds must be numbers, each lower bound below its upper one.'); return; }
  try {
    if (kind === 'flux') { fld = makeField(Fsrcs, ['x', 'y', 'z']); fexpr = null; } else { fexpr = S.fromText(fsrc, ['x', 'y', 'z']); fld = null; }
    setText($('#c3-f-msg'), '');
  } catch (e) { setText($('#c3-f-msg'), e.message); return; }
  compute(); draw();
  writeHash({ k: kind, f: kind === 'flux' ? Fsrcs.join('|') : fsrc, r: srcs.join('|'), b: [bounds.u[0], bounds.u[1], bounds.v[0], bounds.v[1]].join(','), v: reversed ? '1' : undefined });
  check && check({ reversed }, byLearner);
}

const line = (r) => (r == null ? '—' : r.kind === 'exact' ? `${r.text} (exact)${/[π√/]/.test(r.text || '') ? ` ≈ ${sig(r.value, 7)}` : ''}`
  : isNumber(r) ? (r.error && Number.isFinite(r.error.value) && Math.abs(r.value) < r.error.value
    ? `0 to the accuracy of this estimate, whose error is about ${sig(r.error.value, 2)} (the arithmetic left ${sig(r.value, 2)})`
    : `≈ ${sig(r.value, 7)} (estimate${r.error && Number.isFinite(r.error.value) ? `, error about ${sig(r.error.value, 2)}` : ''})`)
    : `not computed: ${r.reason || r.kind}`);

function compute() {
  setText($('#c3-status'), 'Working it out…');
  const opts = { budget: 400000 };
  if (kind === 'flux') {
    result = fluxIntegral(srf, fld, bounds, { reversed, ...opts });
    flipped = fluxIntegral(srf, fld, bounds, { reversed: !reversed, ...opts });
    other = scalarSurface(srf, S.fromText(`sqrt((${Fsrcs[0]})^2 + (${Fsrcs[1]})^2 + (${Fsrcs[2]})^2)`, ['x', 'y', 'z']), bounds, opts);
  } else {
    result = scalarSurface(srf, fexpr, bounds, opts);
    flipped = result;
    other = null;
  }
  areaResult = surfaceArea(srf, bounds, opts);
  setText($('#c3-status'), '');
  setText($('#c3-int-name'), kind === 'flux' ? `∬ F · dS${reversed ? ', with the surface turned the other way out' : ''}` : '∬ f dS');
  setText($('#c3-int'), line(result));
  setText($('#c3-other'), kind === 'flux'
    ? `∬ ‖F‖ dS = ${line(other)} — how much field there is on the surface, regardless of direction. A flux much smaller than this means the field is mostly sliding along rather than going through.`
    : 'Only one integral applies to a function: a scalar surface integral has no direction to take.');
  setText($('#c3-flip'), kind === 'flux'
    ? `${line(flipped)} — the same size and the other sign, because the only thing that changed is which side counts as positive.`
    : `${line(result)} — unchanged, because ‖r_u × r_v‖ is a length and is never negative.`);
  setText($('#c3-area'), `${line(areaResult)}, counting anything covered twice twice over.`);
  setText($('#c3-integrand'), `${kind === 'flux' ? 'F(r(u, v)) · (r_u × r_v)' : 'f(r(u, v)) ‖r_u × r_v‖'} = ${S.pretty(result.integrand.expr)}`);
}

// a mesh, or nothing at all: view.set does not take an empty object
const put = (id, mesh) => { if (mesh) view.set(id, mesh); else if (view.has(id)) view.remove(id); };

function draw() {
  if (!view || !srf) return;
  const R = range();
  fitView(R);
  const g = S.compileFloat(result.integrand, srf.params);
  const nu = Math.min(56, view.detail.surfaceSteps || 40), nv = nu;
  const p = (u, v) => srf.r(u, v);
  let top = 1e-12;
  for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) {
    const val = g([R.u[0] + ((R.u[1] - R.u[0]) * i) / 20, R.v[0] + ((R.v[1] - R.v[0]) * j) / 20]);
    if (Number.isFinite(val)) top = Math.max(top, Math.abs(val));
  }
  // paramSurface's colorAt is given the point in space, so the colour for each (u, v) is recorded as the point is made
  const colours = new Map();
  const colourFor = (u, v) => {
    const val = g([u, v]);
    if (!Number.isFinite(val)) return [0.72, 0.74, 0.78];
    const t = Math.min(1, Math.abs(val) / top);
    // positive on the site's usual ramp, from its middle up; negative on a red scale, so the two cannot be mistaken
    return val < 0 ? [0.62 + 0.3 * (1 - t), 0.16 + 0.55 * (1 - t), 0.14 + 0.5 * (1 - t)] : ramp(0.3 + 0.7 * t);
  };
  const withColour = (u, v) => { const q = srf.r(u, v); colours.set(q, colourFor(u, v)); return q; };
  view.set('surface', paramSurface(withColour, R.u, R.v, nu, nv, { opacity: 0.95, colorAt: (q) => colours.get(q) || [0.72, 0.74, 0.78], mesh: true }));
  // the field on the surface, and the normals that say which way counts as positive
  const list = [], normals = [];
  const k = 7;
  const scale = Math.max(1e-9, ...[0, 1].map(() => 1));
  let maxF = 1e-9;
  const samples = [];
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
    const u = R.u[0] + ((R.u[1] - R.u[0]) * (i + 0.5)) / k, v = R.v[0] + ((R.v[1] - R.v[0]) * (j + 0.5)) / k;
    const q = p(u, v), n = srf.normal(u, v);
    if (!q.every(Number.isFinite)) continue;
    const f = kind === 'flux' ? fld.F(q) : null;
    if (f && f.every(Number.isFinite)) maxF = Math.max(maxF, Math.hypot(...f));
    samples.push({ q, n, f });
  }
  const span = Math.max(0.4, fitted) * 0.16;
  for (const { q, n, f } of samples) {
    if (f) list.push({ origin: q, vector: f.map((c) => (c * span) / maxF) });
    const L = Math.hypot(...n);
    if (L > 1e-12) normals.push({ origin: q, vector: n.map((c) => ((reversed ? -c : c) * span * 0.6) / L) });
  }
  const arrowMesh = view.detail.lines ? arrowLines : arrows;
  put('field', list.length ? Object.assign(arrowMesh(list, { color: hex('#C2410C') }), { width: 2.5 }) : null);
  put('normals', normals.length ? Object.assign(arrowMesh(normals, { color: hex('#475467') }), { width: 1.5 }) : null);
  setText($('#c3-notes'), `${kind === 'flux' ? 'The flux of F' : 'The integral of f'} over r(u, v), u from ${bounds.u[0]} to ${bounds.u[1]} and v from ${bounds.v[0]} to ${bounds.v[1]}. The surface is coloured by what each piece contributes${kind === 'flux' ? ', red where that is negative' : ''}; the largest contribution per unit of parameter is about ${sig(top, 3)}.${view.isFallback ? ' Drawn without WebGL.' : ''}`);
  view.describe();
}

function fitView(R) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) {
    const q = srf.r(R.u[0] + ((R.u[1] - R.u[0]) * i) / 20, R.v[0] + ((R.v[1] - R.v[0]) * j) / 20);
    if (!q.every(Number.isFinite)) continue;
    for (let m = 0; m < 3; m++) { lo[m] = Math.min(lo[m], q[m]); hi[m] = Math.max(hi[m], q[m]); }
  }
  if (!lo.every(Number.isFinite)) return;
  const half = Number((Math.max(0.6, ...[0, 1, 2].map((m) => Math.max(Math.abs(lo[m]), Math.abs(hi[m])))) * 1.3).toFixed(2));
  if (Math.abs(half - fitted) < 0.2) return;
  fitted = half;
  view = view.reset({ bounds: { x: [-half, half], y: [-half, half], z: [-half, half] }, label: 'A surface with a field crossing it', describe });
}

function describe() {
  if (!srf) return 'The surface could not be read, so nothing is drawn.';
  return `The surface r(u, v) = (${srf.comps.map((c) => S.pretty(c.expr)).join(', ')}), coloured by what each piece contributes to ${kind === 'flux' ? 'the flux of the field through it' : 'the integral of the function over it'}. ${kind === 'flux' ? 'Orange arrows are the field at points of the surface, and grey arrows the chosen normals.' : ''} ${$('#c3-notes').textContent}`;
}

function fillInputs() {
  $('#c3-kind').value = kind;
  $('#c3-fieldwrap').hidden = kind !== 'flux'; $('#c3-scalarwrap').hidden = kind === 'flux';
  $('#c3-P').value = Fsrcs[0]; $('#c3-Q').value = Fsrcs[1]; $('#c3-R').value = Fsrcs[2]; $('#c3-f').value = fsrc;
  $('#c3-x').value = srcs[0]; $('#c3-y').value = srcs[1]; $('#c3-z').value = srcs[2];
  $('#c3-u0').value = bounds.u[0]; $('#c3-u1').value = bounds.u[1]; $('#c3-v0').value = bounds.v[0]; $('#c3-v1').value = bounds.v[1];
  $('#c3-reverse').checked = reversed;
}

view = await explorerView($('#c3-view'), { bounds: { x: [-2, 2], y: [-2, 2], z: [-2, 2] }, label: 'A surface with a field crossing it', describe });
view.on('backend', () => { if (srf) draw(); });

chips($('#c3-presets'), PRESETS, (p) => {
  fromPreset = true; kind = p.kind; reversed = false;
  if (p.F) Fsrcs = p.F.slice(); if (p.f) fsrc = p.f;
  const d = SURFACES[p.s];
  srcs = d.srcs.slice(); bounds = { u: d.u.slice(), v: d.v.slice() };
  fillInputs(); readAll({ byLearner: false });
  announce(`${p.name}. ${p.note}`);
  setText($('#c3-notes'), `${$('#c3-notes').textContent} ${p.note}`);
});
$('#c3-kind').addEventListener('change', (e) => { kind = e.target.value === 'scalar' ? 'scalar' : 'flux'; fromPreset = false; fillInputs(); readAll({ byLearner: true }); });
for (const [id, set] of [['#c3-P', (v) => { Fsrcs[0] = v; }], ['#c3-Q', (v) => { Fsrcs[1] = v; }], ['#c3-R', (v) => { Fsrcs[2] = v; }], ['#c3-f', (v) => { fsrc = v; }]]) {
  $(id).addEventListener('change', () => { set($(id).value.trim()); fromPreset = false; readAll({ byLearner: true }); });
}
for (const id of ['#c3-x', '#c3-y', '#c3-z', '#c3-u0', '#c3-u1', '#c3-v0', '#c3-v1']) $(id).addEventListener('change', () => { fromPreset = false; readAll({ byLearner: true }); });
$('#c3-reverse').addEventListener('change', (e) => { reversed = e.target.checked; fromPreset = false; readAll({ byLearner: true }); });
linkButton($('#c3-link'), $('#c3-link-status'));

const H = readHash();
if (H.get('k') === 'scalar') kind = 'scalar';
if (H.get('f')) { const parts = H.get('f').split('|').map((t) => t.slice(0, 120)); if (kind === 'flux' && parts.length === 3) Fsrcs = parts; else fsrc = parts[0]; }
if (H.get('r')) { const parts = H.get('r').split('|').map((t) => t.slice(0, 120)); if (parts.length === 3) { srcs = parts; fromPreset = true; } }
if (H.get('b')) { const parts = H.get('b').split(',').map((t) => t.slice(0, 40)); if (parts.length === 4) bounds = { u: [parts[0], parts[1]], v: [parts[2], parts[3]] }; }
if (H.get('v') === '1') reversed = true;
fillInputs();
readAll({ byLearner: false });

check = await setupInvestigations('surface-integrals', [
  { id: 'sign-flips', title: 'Turn it inside out', when: (s) => !fromPreset && s && s.reversed && kind === 'flux' && isNumber(result) && Math.abs(result.value) > 1e-6 },
  { id: 'tangent-zero', title: 'Nothing gets through', when: () => !fromPreset && kind === 'flux' && isNumber(result) && Math.abs(result.value) < 1e-9 && isNumber(other) && other.value > 1e-6 && tangentEverywhere() },
  { id: 'cancel', title: 'Make it cancel', when: () => !fromPreset && kind === 'flux' && isNumber(result) && Math.abs(result.value) < 1e-6 && !tangentEverywhere() },
]);
// is the field tangent at every sample point, or does it cross and cancel?
function tangentEverywhere() {
  if (!fld || !srf) return false;
  const R = range();
  for (let i = 1; i < 7; i++) for (let j = 1; j < 7; j++) {
    const u = R.u[0] + ((R.u[1] - R.u[0]) * i) / 7, v = R.v[0] + ((R.v[1] - R.v[0]) * j) / 7;
    const q = srf.r(u, v), n = srf.normal(u, v);
    if (!q.every(Number.isFinite) || !n.every(Number.isFinite)) continue;
    const f = fld.F(q);
    if (!f) continue;
    const L = Math.hypot(...n) * Math.hypot(...f);
    if (L > 1e-12 && Math.abs(f[0] * n[0] + f[1] * n[1] + f[2] * n[2]) / L > 1e-6) return false;
  }
  return true;
}
check({}, false);

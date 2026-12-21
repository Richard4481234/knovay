// Explorer D5: parametric surfaces (Milestone 3D). The two tangent vectors, their cross product, the stretch it
// measures, and the patch a small rectangle of parameters becomes. The mathematics is in calc/surfint.js.
import * as S from '../calc/sym.js';
import { sig, isNumber } from '../calc/result.js';
import { surface, at as atPoint, singularAt, SURFACES } from '../calc/surfint.js';
import { vectorJobs, clearVectorResults } from './vectorkit.js';
import { paramSurface, arrows, arrowLines, polylines, patch as patchMesh, hex } from '../view3d/meshes.js';
import { $, explorerView, setText, setupInvestigations, announce, readHash, writeHash, linkButton, chips } from './explorer.js';
import { planeFrame, pathOf } from './intkit.js';

const PRESETS = ['plane', 'graph', 'cylinder', 'sphere', 'cone', 'paraboloid', 'torus', 'disc', 'twice'].map((k) => ({ key: k, ...SURFACES[k] }));
const NOTES = {
  plane: 'A flat piece: r_u and r_v are constant, the cross product is constant, and the stretch is 1 everywhere.',
  graph: 'The graph of z = u² − v². r_u × r_v is (−2u, 2v, 1) and the stretch grows away from the origin.',
  cylinder: 'The side of a cylinder. The stretch is 1 everywhere, so areas in the parameters are areas on the surface — which is why a cylinder unrolls flat without distortion.',
  sphere: 'A sphere. At u = 0 and u = π the parameterization is singular: every v gives the same pole. The surface is perfectly smooth there.',
  cone: 'A cone. At u = 0 the parameterization is singular, and this time the surface really does have a point there. The two cases look the same in r_u × r_v, which is why that test alone cannot tell them apart.',
  paraboloid: 'A paraboloid. The stretch grows with u, so equal rectangles of parameters become bigger and bigger patches.',
  torus: 'A torus: closed in both parameters. The whole surface is covered once as u and v each run through 2π.',
  disc: 'A flat disc in polar parameters: the stretch is u, so a rectangle near the middle becomes a much smaller patch than one near the rim. At u = 0 the parameterization is singular, and the disc is flat and smooth there.',
  twice: 'The same cylinder, with v running twice as far: every point is covered twice. ∬ 1 dS comes out at twice the area, because these integrals count what is covered.',
};

let srcs = SURFACES.sphere.srcs.slice(), bounds = { u: ['0', 'pi'], v: ['0', '2*pi'] }, pt = { u: 'pi/3', v: 'pi/4' }, hStep = 0.3;
let srf = null, view = null, check = null, fromPreset = true, info = null, areaResult = null, patchMeasured = null;
let jobs = null;

const numberOf = (t) => { try { return S.toFloat(S.fromText(String(t), []).expr, {}); } catch (e) { return NaN; } };
const nums = () => [numberOf(pt.u), numberOf(pt.v)];
const range = () => ({ u: [numberOf(bounds.u[0]), numberOf(bounds.u[1])], v: [numberOf(bounds.v[0]), numberOf(bounds.v[1])] });

function invalidSurface() {
  jobs.cancel();
  srf = info = areaResult = patchMeasured = null;
  clearVectorResults(view, ['s-read', 'point', 'ru', 'rv', 'cross', 'stretch', 'patch', 'sing', 'uv-d'], 'area', 'Check the surface and bounds.');
  $('#c3-uv').replaceChildren();
}

function read({ byLearner = false } = {}) {
  try {
    srf = surface([$('#c3-x').value, $('#c3-y').value, $('#c3-z').value]);
    srcs = [$('#c3-x').value, $('#c3-y').value, $('#c3-z').value];
    for (const id of ['#c3-x', '#c3-y', '#c3-z']) $(id).removeAttribute('aria-invalid');
    setText($('#c3-s-msg'), '');
  } catch (e) {
    srf = null; setText($('#c3-s-msg'), e.message);
    for (const id of ['#c3-x', '#c3-y', '#c3-z']) $(id).setAttribute('aria-invalid', 'true');
    return invalidSurface();
  }
  bounds = { u: [$('#c3-u0').value.trim(), $('#c3-u1').value.trim()], v: [$('#c3-v0').value.trim(), $('#c3-v1').value.trim()] };
  const R = range();
  if (![R.u[0], R.u[1], R.v[0], R.v[1]].every(Number.isFinite) || R.u[0] >= R.u[1] || R.v[0] >= R.v[1]) {
    setText($('#c3-s-msg'), 'The parameter bounds must be numbers, each lower bound below its upper one.');
    return invalidSurface();
  }
  setText($('#c3-s-read'), `Read as r(u, v) = (${srf.comps.map((c) => S.pretty(c.expr)).join(', ')}).`);
  fitView();
  readouts();
  draw();
  writeHash({ r: srcs.join('|'), b: [bounds.u[0], bounds.u[1], bounds.v[0], bounds.v[1]].join(','), p: `${pt.u},${pt.v}`, h: String(hStep) });
  check && check({}, byLearner);
}

// the box the surface actually occupies, so each example fills the view instead of sitting in a corner of a fixed one
function fitView() {
  const R = range(), lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i <= 24; i++) {
    for (let j = 0; j <= 24; j++) {
      const q = srf.r(R.u[0] + ((R.u[1] - R.u[0]) * i) / 24, R.v[0] + ((R.v[1] - R.v[0]) * j) / 24);
      if (!q.every(Number.isFinite)) continue;
      for (let k = 0; k < 3; k++) { lo[k] = Math.min(lo[k], q[k]); hi[k] = Math.max(hi[k], q[k]); }
    }
  }
  if (!lo.every(Number.isFinite) || !hi.every(Number.isFinite)) return;
  const half = Math.max(0.6, ...[0, 1, 2].map((k) => Math.max(Math.abs(lo[k]), Math.abs(hi[k])))) * 1.25;
  const want = Number(half.toFixed(2));
  if (Math.abs(want - (fitted || 0)) < 0.2) return;
  fitted = want;
  view = view.reset({ bounds: { x: [-want, want], y: [-want, want], z: [-want, want] }, label: 'A parametric surface with its tangent vectors', describe });
}
let fitted = 0;

function readouts() {
  info = atPoint(srf, pt);
  const vec = (list) => (list.every(isNumber) ? `(${list.map((r) => (r.kind === 'exact' ? r.text : `≈ ${sig(r.value, 5)}`)).join(', ')})` : 'not defined at this point');
  setText($('#c3-point'), vec(info.point));
  setText($('#c3-ru'), `${vec(info.ru)} — as formulas (${srf.ru.map((E) => S.pretty(E.expr)).join(', ')})`);
  setText($('#c3-rv'), `${vec(info.rv)} — as formulas (${srf.rv.map((E) => S.pretty(E.expr)).join(', ')})`);
  setText($('#c3-cross'), `${vec(info.cross)} — as formulas (${srf.cross.map((E) => S.pretty(E.expr)).join(', ')})`);
  setText($('#c3-stretch'), isNumber(info.stretch)
    ? `${info.stretch.kind === 'exact' ? info.stretch.text : `≈ ${sig(info.stretch.value, 6)}`}${isNumber(info.stretchSquared) ? `, from ‖r_u × r_v‖² = ${info.stretchSquared.kind === 'exact' ? info.stretchSquared.text : sig(info.stretchSquared.value, 6)}` : ''}`
    : 'not defined at this point');
  const s = singularAt(srf, pt);
  setText($('#c3-sing'), s.kind === 'regular' ? `Yes: ${s.how}.` : s.kind === 'singular'
    ? `No: ${s.how}. Whether the surface itself has a corner there is a separate question, and r_u × r_v cannot answer it.`
    : `Could not be decided: ${s.how}.`);
  measurePatch();
  setText($('#c3-area'), '\u222c 1 dS over this rectangle of parameters is being worked out\u2026');
  areaResult = null;
  jobs.run([{ key: 'area', kind: 'scalar', srcs, bounds, f: '1', n: 8 }]);
}

// the area comes back from the worker: it carries a square root, and on a phone it is long enough to be felt
function areaReceived(by, { cancelled, failed }) {
  if (cancelled || failed || !by.area) { setText($('#c3-area'), cancelled ? 'Cancelled.' : 'Area calculation failed.'); return; }
  if (by.area.error) { setText($('#c3-area'), `not computed: ${by.area.error}`); return; }
  areaResult = by.area.result;
  setText($('#c3-area'), `∬ 1 dS over this rectangle of parameters = ${areaResult.kind === 'exact' ? `${areaResult.text} (exact)` : isNumber(areaResult) ? `≈ ${sig(areaResult.value, 7)}${areaResult.error && Number.isFinite(areaResult.error.value) ? ` (estimate, error about ${sig(areaResult.error.value, 2)})` : ' (estimate)'}` : `not computed: ${areaResult.reason || areaResult.kind}`}. That is what this parameterization covers, counting anything covered twice twice over.`);
}

// how far the prediction and the measurement agree, in figures rather than a bare percentage
const agreement = (rel) => (rel < 1e-6 ? 'the same to six figures' : rel < 1e-5 ? 'the same to five figures'
  : rel < 1e-4 ? 'the same to four figures' : rel < 1e-3 ? 'the same to three figures'
    : rel < 1e-2 ? 'the same to two figures' : `out by ${sig(rel * 100, 2)}%`);

// the patch the small rectangle becomes, measured from the surface itself and compared with the prediction
function measurePatch() {
  const [u0, v0] = nums();
  const R = range(), h = hStep;
  const a = Math.max(R.u[0], u0 - h / 2), b = Math.min(R.u[1], u0 + h / 2);
  const c = Math.max(R.v[0], v0 - h / 2), d = Math.min(R.v[1], v0 + h / 2);
  const n = 24;
  let total = 0, ok = true;
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) {
      const uu = a + ((b - a) * (i + 0.5)) / n, vv = c + ((d - c) * (j + 0.5)) / n;
      const st = srf.stretch(uu, vv);
      if (!Number.isFinite(st)) { ok = false; continue; }
      total += st * ((b - a) / n) * ((d - c) / n);
    }
  }
  const pred = isNumber(info.stretch) ? info.stretch.value * (b - a) * (d - c) : NaN;
  patchMeasured = { measured: ok ? total : NaN, predicted: pred, du: b - a, dv: d - c };
  const rel = Number.isFinite(pred) && pred > 0 && Number.isFinite(total) ? Math.abs(total - pred) / pred : NaN;
  setText($('#c3-patch'), Number.isFinite(total)
    ? `The patch over a ${sig(b - a, 3)} by ${sig(d - c, 3)} rectangle measures ${sig(total, 6)}; ‖r_u × r_v‖ times that rectangle's area predicts ${sig(pred, 6)}${Number.isFinite(rel) ? `, which is ${agreement(rel)}` : ''}. Make the rectangle smaller and the two come together.`
    : 'The patch could not be measured here: the surface is not defined across the whole of the small rectangle.');
}

function draw() {
  if (!view || !srf) return;
  const R = range();
  const nu = Math.min(64, view.detail.surface), nv = nu;
  const p = (u, v) => srf.r(u, v);
  view.set('surface', paramSurface(p, R.u, R.v, nu, nv, { opacity: 0.8, color: hex('#6D9BD1'), mesh: true }));
  // the grid lines of the parameters themselves, so the two families of curves can be seen on the surface. Without
  // WebGL every segment of these is drawn one at a time, so there are fewer of them and they are coarser.
  const lines = [], gl = view.detail.lines ? 5 : 8, gp = view.detail.lines ? 24 : 48;
  for (let i = 0; i <= gl; i++) {
    const u = R.u[0] + ((R.u[1] - R.u[0]) * i) / gl, v = R.v[0] + ((R.v[1] - R.v[0]) * i) / gl;
    lines.push([...Array(gp + 1)].map((_, k) => p(u, R.v[0] + ((R.v[1] - R.v[0]) * k) / gp)));
    lines.push([...Array(gp + 1)].map((_, k) => p(R.u[0] + ((R.u[1] - R.u[0]) * k) / gp, v)));
  }
  view.set('grid', Object.assign(polylines(lines.filter((pl) => pl.every((q) => q.every(Number.isFinite))), { color: hex('#2F4F74') }), { width: 1 }));
  const [u0, v0] = nums(), base = srf.r(u0, v0), n = srf.normal(u0, v0);
  const ru = [0, 1, 2].map((i) => S.toFloat(S.diff(srf.comps[i].expr, 'u'), { u: u0, v: v0 }));
  const rv = [0, 1, 2].map((i) => S.toFloat(S.diff(srf.comps[i].expr, 'v'), { u: u0, v: v0 }));
  const scale = Math.max(1e-6, Math.max(...[ru, rv, n].map((q) => Math.hypot(...q.map(Number)))));
  const unit = (q, k = 0.6) => q.map((c) => (c * k) / scale);
  const list = [];
  if (base.every(Number.isFinite)) {
    if (ru.every(Number.isFinite)) list.push({ origin: base, vector: unit(ru), kind: 'ru' });
    if (rv.every(Number.isFinite)) list.push({ origin: base, vector: unit(rv), kind: 'rv' });
  }
  const tangentMesh = view.detail.lines ? arrowLines : arrows;
  view.set('tangents', Object.assign(tangentMesh(list, { color: hex('#1D4ED8') }), { width: 3 }));
  const normalMesh = n.every(Number.isFinite) && Math.hypot(...n) > 1e-12
    ? Object.assign(tangentMesh([{ origin: base, vector: unit(n, 0.8) }], { color: hex('#C2410C') }), { width: 3.5 })
    : null;
  if (normalMesh) view.set('normal', normalMesh); else if (view.has('normal')) view.remove('normal');
  // the patch: the image of the small rectangle, drawn from the surface itself
  const a = Math.max(R.u[0], u0 - hStep / 2), b = Math.min(R.u[1], u0 + hStep / 2);
  const c = Math.max(R.v[0], v0 - hStep / 2), d = Math.min(R.v[1], v0 + hStep / 2);
  // the patch is lifted a little along the normal, so it is not drawn inside the surface it sits on
  const lift = Math.hypot(...n) > 1e-12 ? n.map((q) => (q * 0.012 * scale) / Math.hypot(...n)) : [0, 0, 0];
  const lifted = (uu, vv) => { const q = p(uu, vv); return [q[0] + lift[0], q[1] + lift[1], q[2] + lift[2]]; };
  view.set('patch', paramSurface(lifted, [a, b], [c, d], view.detail.lines ? 6 : 10, view.detail.lines ? 6 : 10, { opacity: 1, color: hex('#F08C3A'), mesh: false }));
  // the edges of that patch, so it reads as a patch and not a stain
  view.set('patchedge', Object.assign(polylines([
    [...Array(17)].map((_, k) => lifted(a + ((b - a) * k) / 16, c)), [...Array(17)].map((_, k) => lifted(a + ((b - a) * k) / 16, d)),
    [...Array(17)].map((_, k) => lifted(a, c + ((d - c) * k) / 16)), [...Array(17)].map((_, k) => lifted(b, c + ((d - c) * k) / 16)),
  ].filter((pl) => pl.every((q) => q.every(Number.isFinite))), { color: hex('#7C2D12') }), { width: 2 }));
  drawUV();
  setText($('#c3-notes'), `r(u, v) over u from ${bounds.u[0]} to ${bounds.u[1]} and v from ${bounds.v[0]} to ${bounds.v[1]}, drawn with ${nu} by ${nv} pieces. ${base.every(Number.isFinite) ? `The point is at (${base.map((q) => sig(q, 3)).join(', ')}).` : 'The chosen point is not on the surface.'}${view.isFallback ? ' Drawn without WebGL.' : ''}`);
  view.describe();
}

function drawUV() {
  const R = range(), fr = planeFrame({ x: R.u, y: R.v }, 400);
  const [u0, v0] = nums();
  const a = Math.max(R.u[0], u0 - hStep / 2), b = Math.min(R.u[1], u0 + hStep / 2);
  const c = Math.max(R.v[0], v0 - hStep / 2), d = Math.min(R.v[1], v0 + hStep / 2);
  const box = `${pathOf([[R.u[0], R.v[0]], [R.u[1], R.v[0]], [R.u[1], R.v[1]], [R.u[0], R.v[1]]], fr.T)}Z`;
  const small = `${pathOf([[a, c], [b, c], [b, d], [a, d]], fr.T)}Z`;
  const q = fr.T([u0, v0]);
  $('#c3-uv').innerHTML = `<title id="c3-uv-t">The rectangle of parameters</title>${fr.svg}`
    + `<path class="c3-region-fill" d="${box}"/><path class="c3-tex" fill="${fr.tex('region')}" d="${box}"/>`
    + `<path class="c3-cellhalo" d="${small}"/><path class="c3-cellsq" d="${small}"/><path class="c3-tex" fill="${fr.tex('cell')}" d="${small}"/>`
    + `<circle class="c3-com" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="5"/>`;
  setText($('#c3-uv-d'), `The parameters: u from ${sig(R.u[0], 4)} to ${sig(R.u[1], 4)} and v from ${sig(R.v[0], 4)} to ${sig(R.v[1], 4)}, hatched. The cross-hatched rectangle is ${sig(b - a, 3)} by ${sig(d - c, 3)} about the chosen point (${sig(u0, 4)}, ${sig(v0, 4)}), and the orange patch on the surface above is what it becomes.`);
}

function describe() {
  if (!srf) return $('#c3-notes').textContent || 'No current surface.';
  return `The surface r(u, v) = (${srf.comps.map((c) => S.pretty(c.expr)).join(', ')}), with its parameter grid. At the chosen point the two tangent vectors r_u and r_v are drawn in blue and their cross product in orange, pointing to the side the parameterization chooses. The orange patch is the image of a small rectangle of parameters. ${$('#c3-notes').textContent}`;
}

jobs = vectorJobs({ status: $('#c3-status'), cancel: $('#c3-cancel'), onDone: areaReceived });
view = await explorerView($('#c3-view'), { bounds: { x: [-2.4, 2.4], y: [-2.4, 2.4], z: [-2.4, 2.4] }, label: 'A parametric surface with its tangent vectors', describe });
view.on('backend', () => { if (srf) draw(); });

chips($('#c3-presets'), PRESETS.map((p) => ({ name: p.name, key: p.key })), (p) => {
  const d = SURFACES[p.key];
  fromPreset = true;
  $('#c3-x').value = d.srcs[0]; $('#c3-y').value = d.srcs[1]; $('#c3-z').value = d.srcs[2];
  $('#c3-u0').value = d.u[0]; $('#c3-u1').value = d.u[1]; $('#c3-v0').value = d.v[0]; $('#c3-v1').value = d.v[1];
  pt = { u: midOf(d.u), v: midOf(d.v) };
  $('#c3-pu').value = pt.u; $('#c3-pv').value = pt.v;
  read({ byLearner: false });
  announce(`${d.name}. ${NOTES[p.key]}`);
  setText($('#c3-s-read'), `${$('#c3-s-read').textContent} ${NOTES[p.key]}`);
});
const midOf = ([a, b]) => `(${a} + ${b})/2`;
for (const id of ['#c3-x', '#c3-y', '#c3-z', '#c3-u0', '#c3-u1', '#c3-v0', '#c3-v1']) $(id).addEventListener('change', () => { fromPreset = false; read({ byLearner: true }); });
for (const [id, key] of [['#c3-pu', 'u'], ['#c3-pv', 'v']]) {
  $(id).addEventListener('change', () => {
    const t = $(id).value.trim();
    if (!Number.isFinite(numberOf(t))) { setText($('#c3-p-msg'), 'The point needs numbers (pi/3, 0.5, 1 are all fine).'); $(id).setAttribute('aria-invalid', 'true'); return; }
    $(id).removeAttribute('aria-invalid'); setText($('#c3-p-msg'), '');
    pt[key] = t; fromPreset = false;
    if (!srf) return;
    readouts(); draw();
    writeHash({ r: srcs.join('|'), b: [bounds.u[0], bounds.u[1], bounds.v[0], bounds.v[1]].join(','), p: `${pt.u},${pt.v}`, h: String(hStep) });
    check && check({}, true);
  });
}
$('#c3-h').addEventListener('input', (e) => { hStep = Math.max(0.05, Math.min(0.8, +e.target.value || 0.3)); setText($('#c3-h-read'), String(hStep)); if (srf) { measurePatch(); draw(); check && check({}, true); } });
linkButton($('#c3-link'), $('#c3-link-status'));

const H = readHash();
if (H.get('r')) { const parts = H.get('r').split('|').map((t) => t.slice(0, 120)); if (parts.length === 3) { $('#c3-x').value = parts[0]; $('#c3-y').value = parts[1]; $('#c3-z').value = parts[2]; fromPreset = true; } }
if (H.get('b')) { const parts = H.get('b').split(',').map((t) => t.slice(0, 40)); if (parts.length === 4) { $('#c3-u0').value = parts[0]; $('#c3-u1').value = parts[1]; $('#c3-v0').value = parts[2]; $('#c3-v1').value = parts[3]; } }
if (H.get('p')) { const parts = H.get('p').split(',').map((t) => t.slice(0, 40)); if (parts.length === 2 && parts.every((t) => Number.isFinite(numberOf(t)))) { pt = { u: parts[0], v: parts[1] }; $('#c3-pu').value = pt.u; $('#c3-pv').value = pt.v; } }
if (H.get('h') && Number.isFinite(+H.get('h'))) { hStep = Math.max(0.05, Math.min(0.8, +H.get('h'))); $('#c3-h').value = String(hStep); setText($('#c3-h-read'), String(hStep)); }
read({ byLearner: false });

check = await setupInvestigations('parametric-surfaces', [
  { id: 'stretch-matches', title: 'Predict the patch', when: () => !fromPreset && patchMeasured && Number.isFinite(patchMeasured.measured) && patchMeasured.predicted > 0 && Math.abs(patchMeasured.measured - patchMeasured.predicted) / patchMeasured.predicted < 0.01 && hStep <= 0.2 },
  { id: 'singular-smooth', title: 'A singular parameterization of a smooth surface', when: () => !fromPreset && srf && singularAt(srf, pt).kind === 'singular' },
  { id: 'covered-twice', title: 'Cover something twice', when: () => !fromPreset && srf && isNumber(areaResult) && coversTwice() },
]);
// the rectangle of parameters runs further than the surface's own period in one of them
function coversTwice() {
  const R = range();
  return (R.u[1] - R.u[0] > 2 * Math.PI + 1e-9) || (R.v[1] - R.v[0] > 2 * Math.PI + 1e-9);
}
check({}, false);

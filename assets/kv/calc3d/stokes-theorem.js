// Explorer D7: Stokes' theorem (Milestone 3D). The flux of the curl through a surface, the work round the curve that
// bounds it, and the orientation that ties the two together. Each side is computed from its own definition in
// calc/stokes.js; neither is derived from the other or from the theorem.
import * as S from '../calc/sym.js';
import { sig, isNumber } from '../calc/result.js';
import { field } from '../calc/vector.js';
import { surface, SURFACES } from '../calc/surfint.js';
import { troubleOn, boxesOf } from '../calc/stokes.js';
import { vectorJobs, clearVectorResults } from './vectorkit.js';
import { paramSurface, arrows, arrowLines, polylines, tubes, hex, ramp } from '../view3d/meshes.js';
import { $, explorerView, setText, setupInvestigations, announce, readHash, writeHash, linkButton, chips } from './explorer.js';

const SURFS = [
  { key: 'hemisphere', name: 'The top half of a sphere', note: 'Its boundary is the equator. The pole is one point, and the two edges along the seam cancel, so the whole boundary is that one circle.' },
  { key: 'disc', name: 'The flat disc under it', note: 'A different surface with the same boundary — the equator — and so the same flux of the curl, which is what the theorem forces.' },
  { key: 'paraboloid', name: 'A paraboloid cap', note: 'Its boundary is the unit circle one unit up, not the equator. The cone below shares that circle, and shares its answer.' },
  { key: 'cone', name: 'A cone on the paraboloid\u2019s circle', note: 'The same boundary as the paraboloid, and the same flux of the curl. The right-hand side never looked at the surface, only at its edge.' },
  { key: 'sphere', name: 'A whole sphere', note: 'No boundary at all: every edge of the rectangle is a point or a seam. Both sides are 0, however strong the curl is.' },
  { key: 'torus', name: 'A torus', note: 'Closed in both parameters, so again no boundary and both sides 0.' },
  { key: 'cylinder', name: 'A cylinder, open at both ends', note: 'Two boundary circles, travelled opposite ways round. Their contributions do not generally cancel.' },
  { key: 'graph', name: 'The graph of a function', note: 'A surface with a boundary of four real edges, none of them a point or a seam.' },
];
const FIELDS = [
  { name: 'Rotation', F: ['-y', 'x', '0'], note: 'curl = (0, 0, 2): twice the area of the shadow the surface casts on the xy-plane.' },
  { name: 'A field with no curl', F: ['x', 'y', 'z'], note: 'curl = 0, so the left-hand side is 0 for every surface — and the work round any closed curve is 0 too.' },
  { name: 'A curl that leans', F: ['z', 'x', 'y'], note: 'curl = (1, 1, 1): the answer now depends on which way the surface faces.' },
  { name: 'Shear', F: ['y', '0', '0'], note: 'Straight flow lines and curl (0, 0, −1): the flow turns things over even though nothing travels in a circle.' },
  { name: 'A polynomial field', F: ['x*y', 'y*z', 'z*x'], note: 'curl = (−y, −z, −x). Nothing symmetric to lean on: both sides are worked out from their definitions.' },
];

let Fsrcs = ['-y', 'x', '0'], key = 'hemisphere', reversed = false;
let fld = null, srf = null, bounds = null, view = null, check = null, fromPreset = true, res = null, seen = [];
let jobs = null, learnerAsked = false;

function clearResult(message) {
  res = null;
  clearVectorResults(view, ['right', 'cmp', 'hyp'], 'left', message);
}

function invalidInput() {
  jobs.cancel();
  setText($('#c3-curl'), '');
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
  const d = SURFACES[key];
  srf = surface(d.srcs);
  bounds = { u: d.u, v: d.v };
  setText($('#c3-curl'), `(${fld.curl.map((E) => S.pretty(E.expr)).join(', ')})`);
  clearResult('Calculating…');
  learnerAsked = byLearner;
  jobs.run([{ key: 'main', kind: 'stokes', srcs: d.srcs, bounds, F: Fsrcs.slice(), reversed, n: 40 }]);
  writeHash({ f: Fsrcs.join('|'), s: key, v: reversed ? '1' : undefined });
}

const line = (r) => (r == null ? '—' : r.kind === 'exact' ? `${r.text}${/[π√/+−]/.test(r.text || '') ? ` ≈ ${sig(r.value, 7)}` : ''} (exact)`
  : isNumber(r) ? (r.error && Number.isFinite(r.error.value) && Math.abs(r.value) < r.error.value
    ? `0 to the accuracy of this estimate, whose error is about ${sig(r.error.value, 2)}`
    : `≈ ${sig(r.value, 7)} (estimate${r.error && Number.isFinite(r.error.value) ? `, error about ${sig(r.error.value, 2)}` : ''})`)
    : `not computed: ${r.reason || r.kind}`);

// what came back from the worker
function received(by, { cancelled, failed }) {
  if (cancelled) return clearResult('Cancelled.');
  if (failed || !by.main || by.main.error) {
    if (by.main?.error) setText($('#c3-f-msg'), by.main.error);
    return clearResult('No result. The calculation failed.');
  }
  res = by.main;
  show(); draw();
  if (learnerAsked) remember();
  check && check({ reversed }, learnerAsked);
}

function show() {
  setText($('#c3-left'), line(res.surfaceSide));
  setText($('#c3-right'), res.closed ? `${line(res.boundarySide)} — this surface has no boundary at all, so there is nothing to travel along` : line(res.boundarySide));
  setText($('#c3-cmp'), res.comparison.text);
  const pts = [];
  for (let i = 0; i <= 10; i++) for (let j = 0; j <= 10; j++) pts.push(srf.r(numOf(bounds.u[0]) + ((numOf(bounds.u[1]) - numOf(bounds.u[0])) * i) / 10, numOf(bounds.v[0]) + ((numOf(bounds.v[1]) - numOf(bounds.v[0])) * j) / 10));
  const trouble = troubleOn(fld, boxesOf(pts, 5));
  setText($('#c3-hyp'), trouble.kind === 'trouble'
    ? `No: ${trouble.how}. The theorem does not apply as it stands, and the two numbers below need not agree.`
    : `As far as this page can tell, yes: ${trouble.how}. Checking boxes is evidence, not a proof.`);
  $('#c3-pieces').innerHTML = res.edges.map((e) => {
    const what = e.still ? '<b>a single point</b> — nothing is travelled along it'
      : e.seam ? '<b>a seam</b> — the edge opposite traces the same curve the other way, so the two cancel'
        : `∫ F · dr = ${esc(line(e.result))}`;
    return `<li><span class="c3-piece-name">${esc(e.name)}</span> (${esc(e.where)}): ${what}</li>`;
  }).join('');
}
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const numOf = (t) => S.toFloat(S.fromText(String(t), []).expr, {});

function draw() {
  if (!view || !srf) return;
  const R = { u: [numOf(bounds.u[0]), numOf(bounds.u[1])], v: [numOf(bounds.v[0]), numOf(bounds.v[1])] };
  fit(R);
  const sm = res.samples;
  if (!sm) return;
  const top = Math.max(1e-12, sm.top);
  // the integrand was sampled off the page: read the nearest sample
  const g = (u, v) => {
    const i = Math.round(((u - R.u[0]) / Math.max(1e-12, R.u[1] - R.u[0])) * sm.n);
    const j = Math.round(((v - R.v[0]) / Math.max(1e-12, R.v[1] - R.v[0])) * sm.n);
    const val = sm.values[Math.min(sm.n, Math.max(0, j)) * (sm.n + 1) + Math.min(sm.n, Math.max(0, i))];
    return Number.isFinite(val) ? val : NaN;
  };
  const colours = new Map();
  const withColour = (u, v) => {
    const q = srf.r(u, v), val = g(u, v);
    const t = Number.isFinite(val) ? Math.min(1, Math.abs(val) / top) : 0;
    colours.set(q, !Number.isFinite(val) ? [0.72, 0.74, 0.78]
      : val < 0 ? [0.62 + 0.3 * (1 - t), 0.16 + 0.55 * (1 - t), 0.14 + 0.5 * (1 - t)] : ramp(0.3 + 0.7 * t));
    return q;
  };
  const n = Math.min(sm.n, view.detail.surface);
  view.set('surface', paramSurface(withColour, R.u, R.v, n, n, { opacity: 0.9, colorAt: (q) => colours.get(q) || [0.72, 0.74, 0.78], mesh: true }));
  // the boundary, edge by edge: a real edge as a thick tube with arrowheads, a seam dashed, a point as a marker
  const span = Math.max(0.4, fitted) * 0.1;
  const heads = [], dashes = [], points = [];
  res.edges.forEach((e, idx) => {
    if (e.still) {
      const q = stillPointOf(e);
      if (q && q.every(Number.isFinite)) points.push(q);
      put(`edge${idx}`, null);
      return;
    }
    const pts = (e.points || []).filter((q) => q.every(Number.isFinite));
    if (pts.length < 2) { put(`edge${idx}`, null); return; }
    if (e.seam) { dashes.push(...dashed(pts)); put(`edge${idx}`, null); return; }
    // a tube is many triangles: without WebGL the boundary is drawn as a thick line instead
    put(`edge${idx}`, view.detail.lines
      ? Object.assign(polylines([pts], { color: hex('#C2410C') }), { width: 4 })
      : tubes([pts], { radius: span * 0.16, colorAt: () => hex('#C2410C') }));
    for (const t of [0.2, 0.55, 0.85]) {
      const k = Math.min(pts.length - 2, Math.floor(t * (pts.length - 1)));
      const a = pts[k], b = pts[k + 1];
      const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], L = Math.hypot(...d);
      if (L > 1e-12) heads.push({ origin: a, vector: d.map((c) => (c * span * 0.9) / L) });
    }
  });
  const arrowMesh = view.detail.lines ? arrowLines : arrows;
  put('heads', heads.length ? Object.assign(arrowMesh(heads, { color: hex('#7C2D12') }), { width: 3 }) : null);
  put('seams', dashes.length ? Object.assign(polylines(dashes, { color: hex('#667085') }), { width: 2 }) : null);
  put('points', points.length ? Object.assign(polylines(points.map((q) => ring(q, span * 0.4)), { color: hex('#667085') }), { width: 2 }) : null);
  // the chosen normals, which decide which way the boundary runs
  const normals = [];
  for (let i = 1; i < 5; i++) for (let j = 1; j < 5; j++) {
    const u = R.u[0] + ((R.u[1] - R.u[0]) * i) / 5, v = R.v[0] + ((R.v[1] - R.v[0]) * j) / 5;
    const q = srf.r(u, v), nn = srf.normal(u, v), L = Math.hypot(...nn);
    if (q.every(Number.isFinite) && L > 1e-12) normals.push({ origin: q, vector: nn.map((c) => ((reversed ? -c : c) * span * 0.8) / L) });
  }
  put('normals', normals.length ? Object.assign(arrowMesh(normals, { color: hex('#475467') }), { width: 1.5 }) : null);
  setText($('#c3-notes'), `${SURFS.find((s) => s.key === key).name}, with the field (${Fsrcs.join(', ')}). The surface is coloured by the flux of the curl through each piece, red where that is negative. ${res.closed ? 'This surface has no boundary: every edge of its rectangle of parameters is a point or a seam.' : 'The orange curve is its boundary, travelled the way the normal forces.'}${view.isFallback ? ' Drawn without WebGL.' : ''}`);
  view.describe();
}

const put = (id, mesh) => { if (mesh) view.set(id, mesh); else if (view.has(id)) view.remove(id); };
// where an edge that is a single point sits: the surface at the middle of that edge of the rectangle
function stillPointOf(e) {
  const R = { u: [numOf(bounds.u[0]), numOf(bounds.u[1])], v: [numOf(bounds.v[0]), numOf(bounds.v[1])] };
  const mid = (a) => (a[0] + a[1]) / 2;
  const at = e.where.startsWith('u = ') ? [numOf(e.where.slice(4).split(',')[0]), mid(R.v)] : [mid(R.u), numOf(e.where.slice(4).split(',')[0])];
  return srf.r(at[0], at[1]);
}
const dashed = (pts) => { const out = []; for (let k = 0; k + 4 < pts.length; k += 8) out.push(pts.slice(k, k + 5)); return out; };
const ring = (q, r) => [...Array(21)].map((_, k) => [q[0] + r * Math.cos((k / 20) * 2 * Math.PI), q[1] + r * Math.sin((k / 20) * 2 * Math.PI), q[2]]);

let fitted = 0;
function fit(R) {
  const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i <= 16; i++) for (let j = 0; j <= 16; j++) {
    const q = srf.r(R.u[0] + ((R.u[1] - R.u[0]) * i) / 16, R.v[0] + ((R.v[1] - R.v[0]) * j) / 16);
    if (!q.every(Number.isFinite)) continue;
    for (let m = 0; m < 3; m++) { lo[m] = Math.min(lo[m], q[m]); hi[m] = Math.max(hi[m], q[m]); }
  }
  if (!lo.every(Number.isFinite)) return;
  const half = Number((Math.max(0.6, ...[0, 1, 2].map((m) => Math.max(Math.abs(lo[m]), Math.abs(hi[m])))) * 1.3).toFixed(2));
  if (Math.abs(half - fitted) < 0.2) return;
  fitted = half;
  view = view.reset({ bounds: { x: [-half, half], y: [-half, half], z: [-half, half] }, label: 'A surface, its boundary and the field', describe });
}

function describe() {
  if (!res) return $('#c3-notes').textContent || 'No current calculation.';
  if (!srf) return 'Nothing is drawn yet.';
  return `${SURFS.find((s) => s.key === key).name}, coloured by the flux of the curl of (${Fsrcs.join(', ')}) through each piece. ${$('#c3-notes').textContent}`;
}

// the surfaces whose boundary the learner has seen with this field, for the first investigation
function remember() {
  if (!isNumber(res.boundarySide) || res.closed) return;
  const row = { key, F: Fsrcs.join('|'), left: res.surfaceSide.value, right: res.boundarySide.value };
  if (!seen.some((s) => s.key === row.key && s.F === row.F)) seen.push(row);
  if (seen.length > 12) seen.shift();
}
const sameBoundarySeen = () => {
  for (let i = 0; i < seen.length; i++) for (let j = i + 1; j < seen.length; j++) {
    const a = seen[i], b = seen[j];
    // the two pairs on this page that really do share a boundary curve: the equator, and the unit circle one unit up
    const pairs = [['hemisphere', 'disc'], ['paraboloid', 'cone']];
    if (a.F === b.F && a.key !== b.key && Math.abs(a.left - b.left) < 1e-6 && Math.abs(a.left) > 1e-6
      && pairs.some((pr) => pr.includes(a.key) && pr.includes(b.key))) return true;
  }
  return false;
};

jobs = vectorJobs({ status: $('#c3-status'), cancel: $('#c3-cancel'), onDone: received });
view = await explorerView($('#c3-view'), { bounds: { x: [-1.6, 1.6], y: [-1.6, 1.6], z: [-1.6, 1.6] }, label: 'A surface, its boundary and the field', describe });
view.on('backend', () => { if (srf && res) draw(); });

$('#c3-surface').innerHTML = SURFS.map((s) => `<option value="${s.key}">${esc(s.name)}</option>`).join('');
chips($('#c3-presets'), FIELDS.map((f) => ({ name: f.name, F: f.F, note: f.note })), (p) => {
  fromPreset = true; Fsrcs = p.F.slice();
  $('#c3-P').value = Fsrcs[0]; $('#c3-Q').value = Fsrcs[1]; $('#c3-R').value = Fsrcs[2];
  recompute({ byLearner: false });
  announce(`${p.name}. ${p.note}`);
});
$('#c3-surface').addEventListener('change', (e) => {
  key = SURFS.some((s) => s.key === e.target.value) ? e.target.value : 'hemisphere';
  fromPreset = false;
  recompute({ byLearner: true });
  announce(SURFS.find((s) => s.key === key).note);
});
for (const [id, i] of [['#c3-P', 0], ['#c3-Q', 1], ['#c3-R', 2]]) {
  $(id).addEventListener('change', () => { Fsrcs[i] = $(id).value.trim(); fromPreset = false; recompute({ byLearner: true }); });
}
$('#c3-reverse').addEventListener('change', (e) => { reversed = e.target.checked; fromPreset = false; recompute({ byLearner: true }); });
linkButton($('#c3-link'), $('#c3-link-status'));

const H = readHash();
if (H.get('f')) { const parts = H.get('f').split('|').map((t) => t.slice(0, 120)); if (parts.length === 3) { Fsrcs = parts; fromPreset = true; } }
if (H.get('s') && SURFS.some((s) => s.key === H.get('s'))) key = H.get('s');
if (H.get('v') === '1') reversed = true;
$('#c3-P').value = Fsrcs[0]; $('#c3-Q').value = Fsrcs[1]; $('#c3-R').value = Fsrcs[2];
$('#c3-surface').value = key; $('#c3-reverse').checked = reversed;
recompute({ byLearner: false });

check = await setupInvestigations('stokes-theorem', [
  { id: 'same-boundary', title: 'Two surfaces, one boundary', when: () => !fromPreset && sameBoundarySeen() },
  { id: 'closed-zero', title: 'No boundary, no circulation', when: () => !fromPreset && res && res.closed && isNumber(res.surfaceSide) && Math.abs(res.surfaceSide.value) < 1e-6 && curlNotZero() },
  { id: 'both-sides-flip', title: 'Turn it over', when: (s) => !fromPreset && s && s.reversed && res && !res.closed && isNumber(res.surfaceSide) && Math.abs(res.surfaceSide.value) > 1e-6 && res.comparison.kind === 'agree' },
]);
const curlNotZero = () => fld && fld.curl.some((E) => S.text(E.expr) !== '0');
check({}, false);

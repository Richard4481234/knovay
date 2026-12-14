// Explorer A4: contour maps, level curves and level surfaces (Milestone 3A). Level curves: marching squares with every
// crossing located on f (calc/sample.js); critical points by Newton's method (calc/critical.js). Level surfaces:
// marching tetrahedra in a worker (calc/isosurface.js through levels.js), cancellable and never overwritten by an
// older result.
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { describe as describeResult } from '../calc/result.js';
import { sampleGraph, contours, pieces } from '../calc/sample.js';
import { criticalPoints, crossings, kindText } from '../calc/critical.js';
import { gridSurface, segments, indexedMesh, ramp, hex } from '../view3d/meshes.js';
import { levelRunner, contourRunner } from './levels.js';
import { $, $$, explorerView, expressionInput, setText, snap, dec, exactText, sig, setupInvestigations, announce, readHash, writeHash, linkButton, chips, readNumber, markPoint, valueTable } from './explorer.js';

const B2 = { x: [-3, 3], y: [-3, 3], z: [-3, 3] }, B3 = { x: [-3, 3], y: [-3, 3], z: [-3, 3] };
const PRESETS2 = [
  { name: 'Two peaks and a saddle', src: '2exp(-((x-1)^2+y^2)) + 2exp(-((x+1)^2+y^2))', c: '1' },
  { name: 'Circles: x² + y²', src: 'x^2 + y^2', c: '1' },
  { name: 'Hyperbolas: x² − y²', src: 'x^2 - y^2', c: '1' },
  { name: 'Peaks and pits: sin x sin y', src: 'sin(x)sin(y)', c: '0.5' },
  { name: 'Parabolas: y − x²', src: 'y - x^2', c: '0' },
  { name: 'A plane: x/2 + y', src: 'x/2 + y', c: '1' },
];
const PRESETS3 = [
  { name: 'Spheres: x² + y² + z²', src: 'x^2 + y^2 + z^2', c: '4' },
  { name: 'Ellipsoids: x²/4 + y² + z²/2', src: 'x^2/4 + y^2 + z^2/2', c: '1' },
  { name: 'Two blobs', src: '((x-1.5)^2+y^2+z^2)*((x+1.5)^2+y^2+z^2)', c: '1' },
  { name: 'Cone at c = 0: x² + y² − z²', src: 'x^2 + y^2 - z^2', c: '0' },
  { name: 'Hyperboloids: x² + y² − z²', src: 'x^2 + y^2 - z^2', c: '1' },
  { name: 'Empty: x² + y² + z² = −1', src: 'x^2 + y^2 + z^2', c: '-1' },
];
let mode = '2', view = null, making = null, check = () => {};
const s2 = { F: null, f: null, grid: null, c: 1, step: 0.25, count: null, crit: [], fromPreset: true, probe: ['1/2', '1/2'] };
const s3 = { F: null, c: 4, n: 48, result: null, fromPreset: true };

async function ensureView() {
  while (making) await making;
  if (view && view.__mode === mode) return;
  making = (async () => {
    const reuse = view; view = null;
    view = await explorerView($('#c3-view'), { bounds: mode === '2' ? B2 : B3, label: mode === '2' ? 'A surface with its contour lines' : 'A level surface of a function of three variables', describe }, reuse);
    view.__mode = mode;
    view.on('backend', () => (mode === '2' ? draw2() : run3()));
    view.on('pick', ({ point }) => { if (mode === '2') setProbe([exactText(snap(point[0])), exactText(snap(point[1]))], true); });
    if (mode === '3') { const n = $('#c3-n'); if (view.isFallback && +n.value > 32) { n.value = '24'; s3.n = 24; } }
  })();
  await making; making = null;
}

// ---------------------------------------------------------------- level curves of f(x, y)
function levelList() {
  let lo = Infinity, hi = -Infinity;
  for (const v of s2.grid ? s2.grid.values : []) if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  lo = Math.max(lo, B2.z[0]); hi = Math.min(hi, B2.z[1]);
  if (!(hi > lo)) return { list: [], step: s2.step };
  if (s2.count) { const st = (hi - lo) / (s2.count + 1); return { list: Array.from({ length: s2.count }, (_, k) => lo + st * (k + 1)), step: st }; }
  const out = []; for (let k = Math.ceil(lo / s2.step); k * s2.step <= hi && out.length < 200; k++) out.push(k * s2.step);
  return { list: out, step: s2.step };
}
// 3B.1 (performance): the surface and the table first, then (as a separate task) the critical points and the levels,
// so that neither holds up the page for long; a draw overtaken by a newer one stops before its second part
let drawing = 0;
async function draw2() {
  if (!s2.F || !view || mode !== '2' || view.__mode !== '2') return;
  const tok = ++drawing; s2.crit = [];
  await new Promise((r) => setTimeout(r, 0)); if (tok !== drawing || !view || mode !== '2') return;
  const grid = sampleGraph(s2.f, B2, view.detail.contour, { zWindow: B2.z, domain: s2.F, detail: false });
  await new Promise((r) => setTimeout(r, 0)); if (tok !== drawing || !view || mode !== '2') return;
  s2.grid = grid;
  view.set('surface', gridSurface(s2.grid, { color: (p) => ramp((p[2] - B2.z[0]) / (B2.z[1] - B2.z[0])), clipZ: B2.z, mesh: false }), { pickable: true });   // its contour lines are the mesh here
  const xs = [-2, -1, 0, 1, 2].map((v) => ({ v, label: `x = ${v}`.replace('-', '−') })), ys = [2, 1, 0, -1, -2].map((v) => ({ v, label: `y = ${v}`.replace('-', '−') }));
  valueTable($('#c3-table'), { caption: 'f(x, y) at whole-number points (to 4 significant figures)', rowHead: 'y', colHead: 'x', rows: ys, cols: xs, cell: (r, c) => { const v = s2.f([c.v, r.v]); return Number.isFinite(v) ? sig(v, 4) : 'undefined'; } });
  await new Promise((r) => setTimeout(r, 0)); if (tok !== drawing || !view || mode !== '2') return;
  const cps = criticalPoints(s2.F, B2), W2 = Math.max(B2.x[1] - B2.x[0], B2.y[1] - B2.y[0]);
  s2.crit = cps.filter((q) => Number.isFinite(q.value)).map((q) => ({ ...q, p: q.p.map((v) => (Math.abs(v) < 1e-9 * W2 ? 0 : v)) }));
  setText($('#c3-crit'), cps.search && cps.search.constant ? 'f is constant on the window, so every point is a critical point' : s2.crit.length ? `${s2.crit.map((q) => `${kindText(q)} at about (${sig(q.p[0], 4)}, ${sig(q.p[1], 4)}), height ≈${sig(q.value, 6)}`).join('; ')}. Found by Newton's method from a grid of starting points; others may exist.` : 'none found in the window by Newton’s method from a grid of starting points (one could still be missed)');
  await new Promise((r) => setTimeout(r, 0)); if (tok !== drawing || !view || mode !== '2') return;
  levels();
}
// The grey levels are traced in a worker (contourRunner) and kept until the function, the levels or the detail
// change; moving the highlighted level or the probe traces only the one highlighted curve, here (Milestone 3B).
let grey = { key: null, list: [], segs: [] }, greyKey = null;
const contourJobs = contourRunner({
  onDone: (r) => { if (r.key !== greyKey) return; grey = { key: r.key, list: r.levels, segs: r.segs, ms: r.ms }; levels(); },
  onError: (msg) => setText($('#c3-levels'), `The grey levels could not be traced: ${msg}`),
});
function levels() {
  if (!view || view.__mode !== '2' || !s2.grid) return {};
  const L = levelList(), key = `${s2.src}|${L.list.join(',')}|${view.detail.contour}`;
  if (key !== grey.key && key !== greyKey) { greyKey = key; contourJobs.request({ key, src: s2.src, bounds: { x: B2.x, y: B2.y }, n: view.detail.contour, zWindow: B2.z, levels: L.list }); }
  const current = grey.key === key, gl = current ? grey.list : [], gs = current ? grey.segs : [];
  const hiAll = contours(s2.f, s2.grid, [s2.c]), hi = hiAll[0], lift = 0.01;
  const pairs = [], floor = [], on = $('#c3-on-surface').checked;
  // the grey levels are one object, rebuilt only when they change; the highlighted level is another (Milestone 3B)
  const greyShown = `${on}|${current ? key : ''}|${view.isFallback}`;
  if (view.__grey !== greyShown) {
    view.__grey = greyShown;
    const gp = [];
    gl.forEach((v, i) => gs[i].forEach(([a, b]) => gp.push(Object.assign([[a[0], a[1], v + lift], [b[0], b[1], v + lift]], { color: [0.32, 0.35, 0.42] }))));
    if (on && gp.length) view.set('contours', Object.assign(segments(gp), { overlay: view.detail.lines })); else view.remove('contours');
  }
  hi.forEach(([a, b]) => { pairs.push(Object.assign([[a[0], a[1], s2.c + lift], [b[0], b[1], s2.c + lift]], { color: hex('#C2410C') })); floor.push(Object.assign([[a[0], a[1], B2.z[0]], [b[0], b[1], B2.z[0]]], { color: hex('#C2410C') })); });
  if (on && pairs.length) view.set('contour-hi', Object.assign(segments(pairs), { overlay: view.detail.lines })); else view.remove('contour-hi');
  view.set('floor', segments(floor));
  setText($('#c3-notes'), view.isFallback && $('#c3-on-surface').checked ? 'Drawn without WebGL: the level curves on the surface are drawn on top of it, so curves behind a hill show through. Untick “Show the level curves on the surface” to hide them; the map below is unaffected.' : '');
  const n = hi.length ? pieces(hi) : 0, st = hiAll.stats[0], x = crossings(hi);
  const near = s2.crit.find((q) => q.kind === 'saddle' && Math.abs(q.value - s2.c) <= Math.max(0.005, 1e-9 * Math.abs(q.value)));
  let what = n ? `${n} piece${n === 1 ? '' : 's'} in the window (pieces that meet count as one)` : st.plateau ? 'no curve: f equals this value on a whole region' : 'f does not take this value in the drawn part of the window';
  if (x.length) what += `; the curve crosses itself at (${x.map((p) => `${sig(p[0], 3)}, ${sig(p[1], 3)}`).join('), (')})`;
  else if (near) what += `; this is the saddle's level (to within 0.005): two branches of the curve meet at the saddle near (${sig(near.p[0], 3)}, ${sig(near.p[1], 3)})`;
  if (st.unresolved) what += `; ${st.unresolved} crossing${st.unresolved === 1 ? '' : 's'} could not be located to tolerance and ${st.unresolved === 1 ? 'is' : 'are'} left out`;
  setText($('#c3-pieces'), what);
  setText($('#c3-levels'), L.list.length ? `${current ? '' : '(tracing in the background) '}${L.list.length} levels, ${s2.count ? `evenly spread, ${sig(L.step, 3)} apart` : `every ${sig(L.step, 3)}`}, from ${sig(L.list[0], 3)} to ${sig(L.list[L.list.length - 1], 3)}, drawn thin and grey` : 'none in the window');
  setText($('#c3-c-out'), dec(s2.c, 3));
  map({ list: gl }, gs, hi);
  probeInfo(false);
  view.describe();
  return { crossing: x.length > 0, nearSaddle: !!near };
}
function map(L, all, hi) {
  const X = (x) => ((x - B2.x[0]) / (B2.x[1] - B2.x[0])) * 400, Y = (y) => 400 - ((y - B2.y[0]) / (B2.y[1] - B2.y[0])) * 400;
  const path = (segs) => segs.map(([a, b]) => `M${X(a[0]).toFixed(1)} ${Y(a[1]).toFixed(1)}L${X(b[0]).toFixed(1)} ${Y(b[1]).toFixed(1)}`).join('');
  let s = `<title id="c3-map-t">Contour map: the level curves of f seen from above</title><path class="c3-axis" d="M0 ${Y(0)}H400M${X(0)} 0V400"/>`;
  L.list.forEach((v, i) => { s += `<path class="c3-level" d="${path(all[i])}"/>`; });
  s += `<path class="c3-level-hi" d="${path(hi)}"/>`;
  for (const q of s2.crit) s += `<circle class="c3-cross" cx="${X(q.p[0]).toFixed(1)}" cy="${Y(q.p[1]).toFixed(1)}" r="4"><title>${q.kind}</title></circle>`;
  const p = s2.probe.map((t) => readNumber(t).value);
  if (p.every(Number.isFinite)) s += `<circle class="c3-probe" cx="${X(p[0])}" cy="${Y(p[1])}" r="6"/>`;
  $('#c3-map').innerHTML = s;
  setText($('#c3-map-d'), `x from −3 to 3 left to right, y from −3 to 3 bottom to top. The orange curve is the level f = ${dec(s2.c, 3)}; the grey curves are the other levels, equally spaced in height, so where they crowd together the surface is steep. Small rings mark the critical points found.`);
}
function probeInfo(byLearner) {
  const [px, py] = s2.probe, a = readNumber(px, { name: 'x' }), b = readNumber(py, { name: 'y' });
  if (a.error || b.error || !s2.F) return;
  const r = valueAt(s2.F, { x: px, y: py }), el = $('#c3-pv'); setText(el, describeResult(r)); el.dataset.kind = r.kind;
  const g = S.gradient(s2.F).map((d) => S.compileFloat(d, ['x', 'y'])([a.value, b.value])), slope = Math.hypot(...g), L = levelList();
  setText($('#c3-steep'), Number.isFinite(slope) ? (slope > 1e-9 ? `|∇f| ≈ ${sig(slope, 4)}: the levels are ${sig(L.step, 3)} apart in height, so here they are about ${sig(L.step / slope, 3)} apart on the map${slope > 1 ? ' (steep)' : slope < 0.3 ? ' (gentle)' : ''}` : '|∇f| ≈ 0: flat here, a critical point or close to one') : 'not defined here');
  if (!view || view.__mode !== '2') return slope;
  if (Number.isFinite(r.value) && r.value >= B2.z[0] && r.value <= B2.z[1]) view.labels(markPoint([a.value, b.value, r.value], 'point')); else view.labels([]);
  return slope;
}
function setProbe(p, byLearner) {
  s2.probe = p; $('#c3-px').value = p[0]; $('#c3-py').value = p[1];
  const slope = probeInfo(byLearner); levels();
  if (byLearner) announce(`Point (${p[0]}, ${p[1]}): f = ${$('#c3-pv').textContent}. ${$('#c3-steep').textContent}`);
  checkAll(byLearner, { slope });
}
function maxSlope() {
  const g = S.gradient(s2.F).map((d) => S.compileFloat(d, ['x', 'y'])); let m = 0;
  for (let j = 0; j <= 60; j++) for (let i = 0; i <= 60; i++) { const p = [B2.x[0] + 6 * i / 60, B2.y[0] + 6 * j / 60], v = Math.hypot(g[0](p), g[1](p)); if (Number.isFinite(v)) m = Math.max(m, v); }
  return m;
}
const isLinear = (F) => S.hessian(F).flat().every((d) => d.expr.t === 'n' && d.expr.q.isZero()) && S.gradient(F).some((d) => !(d.expr.t === 'n' && d.expr.q.isZero()));
function checkAll(byLearner, extra = {}) {
  if (!s2.F) return;
  const near = s2.crit.find((q) => q.kind === 'saddle' && Math.abs(q.value - s2.c) <= 0.005);
  check({ mode, nearSaddle: !!near, linear: !s2.fromPreset && isLinear(s2.F), steep: !isLinear(s2.F) && extra.slope != null && extra.slope >= 0.9 * maxSlope() }, byLearner);
  writeHash(mode === '2' ? { m: 2, f: $('#c3-f').value, c: $('#c3-ct').value, p: s2.probe } : { m: 3, g: $('#c3-g').value, c: $('#c3-c3t').value, n: s3.n });
}
function setLevel(text, byLearner) {
  const r = readNumber(text, { name: 'c' }); if (r.error) { setText($('#c3-f-msg'), r.error); return; }
  s2.c = r.value; $('#c3-ct').value = text; $('#c3-c').value = String(r.value); levels(); checkAll(byLearner);
}

// ---------------------------------------------------------------- level surfaces of f(x, y, z)
const runner = levelRunner({
  onProgress: (p) => { $('#c3-progbar').value = p; setText($('#c3-status'), `Computing the level surface… ${Math.round(p * 100)}%`); },
  onDone: (d) => { $('#c3-prog').hidden = true; s3.result = d; show3(d); },
  onError: (msg) => { $('#c3-prog').hidden = true; s3.result = null; view && view.remove('level'); setText($('#c3-status'), `The level surface could not be computed: ${msg}`); setText($('#c3-surf'), '—'); },
});
async function run3() {
  if (!s3.F) return;
  await ensureView();
  $('#c3-prog').hidden = false; $('#c3-progbar').value = 0; setText($('#c3-status'), 'Computing the level surface…');
  runner.run({ src: $('#c3-g').value, bounds: B3, n: s3.n, level: s3.c, maxTriangles: view.isFallback ? 40000 : 300000 });
}
function show3(d) {
  if (!view || view.__mode !== '3') return;
  const st = d.stats;
  if (st.triangles) view.set('level', indexedMesh(d.positions, d.normals, d.indices, { colorAt: (p) => ramp((p[2] - B3.z[0]) / (B3.z[1] - B3.z[0])) }));
  else view.remove('level');
  const h = (B3.x[1] - B3.x[0]) / st.n;
  setText($('#c3-surf'), st.triangles ? `${st.components} piece${st.components === 1 ? '' : 's'} found in the window, drawn with ${st.triangles.toLocaleString('en-US')} triangles. A sampled approximation: pieces smaller than a cube (${sig(h, 3)} wide) can be missed, so this is the number found, not a guarantee.` : `no point of the grid crosses this level. The level surface may be empty, or smaller than one cube (${sig(h, 3)} wide), or outside the window.`);
  const notes = [];
  if (st.excluded) notes.push(`${st.excluded} cube${st.excluded === 1 ? '' : 's'} left out where f is undefined at a corner`);
  if (st.unresolved) notes.push(`${st.unresolved} tetrahedr${st.unresolved === 1 ? 'on' : 'a'} left out where the sign change looks like a jump or a pole`);
  if (st.truncated) notes.push('the surface was cut off at the triangle limit; a coarser grid shows it whole');
  setText($('#c3-how'), `Marching tetrahedra on ${st.n}³ cubes${d.here ? ' (computed on this page, at most 32 a side, because background computation is not available)' : ' (in the background)'}, ${Math.round(d.wall || d.ms || 0)} ms; every vertex was located on f to |f − c| ≤ ${sig(Math.max(st.maxResidual, 1e-16), 2)} (before storing it in single precision for drawing).${notes.length ? ` Left out: ${notes.join('; ')}.` : ''}`);
  setText($('#c3-status'), '');
  setText($('#c3-notes'), view.isFallback ? 'Drawn without WebGL, with a coarser grid.' : '');
  view.describe();
}
function setLevel3(text, byLearner) {
  const r = readNumber(text, { name: 'c' }); if (r.error) { setText($('#c3-g-msg'), r.error); return; }
  s3.c = r.value; $('#c3-c3t').value = text; $('#c3-c3').value = String(r.value); setText($('#c3-c3-out'), text); run3(); checkAll(byLearner);
}

function describe() {
  if (mode === '2') return s2.F ? `The surface z = ${S.pretty(s2.F.expr)} with its contour lines: grey at equally spaced heights, orange at the highlighted level ${dec(s2.c, 3)}, which is also drawn on the floor. ${$('#c3-pieces').textContent}. Critical points: ${$('#c3-crit').textContent}` : '';
  return s3.F ? `The level surface ${S.pretty(s3.F.expr)} = ${dec(s3.c, 3)} in the box from −3 to 3 in each direction: ${$('#c3-surf').textContent}` : '';
}

// ---------------------------------------------------------------- controls
async function setMode(m, focus) {
  mode = m; runner.cancel();
  for (const [k, tab, panel] of [['2', '#c3-tab-2', '#c3-mode-2'], ['3', '#c3-tab-3', '#c3-mode-3']]) { $(tab).setAttribute('aria-selected', String(k === m)); $(tab).tabIndex = k === m ? 0 : -1; $(panel).hidden = k !== m; }
  $('#c3-mapfig').hidden = m !== '2';
  if (focus) $(m === '2' ? '#c3-tab-2' : '#c3-tab-3').focus();
  await ensureView();
  if (m === '2') await draw2(); else run3();
}
for (const [id, m] of [['#c3-tab-2', '2'], ['#c3-tab-3', '3']]) {
  $(id).addEventListener('click', () => setMode(m));
  $(id).addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); setMode(m === '2' ? '3' : '2', true); } });
}
chips($('#c3-presets'), PRESETS2, (p) => { s2.fromPreset = true; in2.set(p.src, false); setLevel(p.c, false); announce(p.name); });
chips($('#c3-presets3'), PRESETS3, (p) => { s3.fromPreset = true; in3.set(p.src, false); setLevel3(p.c, false); announce(p.name); });
const in2 = expressionInput($('#c3-f'), { variables: ['x', 'y'], msg: $('#c3-f-msg'), readAs: $('#c3-f-read'), onChange: async (G, { byLearner }) => { s2.F = G; s2.src = $('#c3-f').value; s2.f = S.compileFloat(G); if (byLearner) s2.fromPreset = false; if (mode !== '2') return; await ensureView(); await draw2(); checkAll(byLearner); } });
const in3 = expressionInput($('#c3-g'), { variables: ['x', 'y', 'z'], msg: $('#c3-g-msg'), readAs: $('#c3-g-read'), onChange: (G, { byLearner }) => { s3.F = G; if (byLearner) s3.fromPreset = false; if (mode === '3') { run3(); checkAll(byLearner); } } });
$('#c3-c').addEventListener('input', (e) => setLevel(dec(+e.target.value, 2).replace('−', '-'), true));
$('#c3-ct').addEventListener('change', (e) => setLevel(e.target.value.trim(), true));
$('#c3-c3').addEventListener('input', (e) => setLevel3(dec(+e.target.value, 2).replace('−', '-'), true));
$('#c3-c3t').addEventListener('change', (e) => setLevel3(e.target.value.trim(), true));
$('#c3-n').addEventListener('change', (e) => { s3.n = +e.target.value; run3(); });
$('#c3-cancel').addEventListener('click', () => { runner.cancel(); $('#c3-prog').hidden = true; setText($('#c3-status'), 'Cancelled. Change the function, the level or the grid to compute again.'); });
$('#c3-on-surface').addEventListener('change', () => levels());
$('#c3-step').addEventListener('change', (e) => { const r = readNumber(e.target.value, { name: 'The spacing' }); if (r.error || !(r.value > 0)) { setText($('#c3-f-msg'), r.error || 'The spacing must be greater than 0'); return; } if (r.value < 0.02) { setText($('#c3-f-msg'), 'The spacing must be at least 0.02'); return; } s2.step = r.value; s2.count = null; $('#c3-count').value = ''; levels(); });
$('#c3-count').addEventListener('change', (e) => { const n = Math.round(+e.target.value); if (!(n >= 5 && n <= 30)) { setText($('#c3-f-msg'), 'Choose from 5 to 30 levels'); return; } s2.count = n; levels(); });
for (const id of ['#c3-px', '#c3-py']) $(id).addEventListener('change', () => setProbe([$('#c3-px').value.trim(), $('#c3-py').value.trim()], true));
// the map as a control: arrow keys move the point by 0.1, Enter puts the highlighted level through it
$('#c3-map').addEventListener('keydown', (e) => {
  const p = s2.probe.map((t) => readNumber(t).value), d = { ArrowLeft: [-0.1, 0], ArrowRight: [0.1, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1] }[e.key];
  if (d && p.every(Number.isFinite)) { e.preventDefault(); setProbe(p.map((v, i) => exactText(Math.max(-3, Math.min(3, v + d[i])), 2)), true); }
  else if (e.key === 'Enter') { const v = valueAt(s2.F, { x: s2.probe[0], y: s2.probe[1] }); if (Number.isFinite(v.value)) setLevel(String(+v.value.toPrecision(6)), true); }
});
$('#c3-map').addEventListener('click', (e) => { const r = e.currentTarget.getBoundingClientRect(), x = -3 + 6 * (e.clientX - r.left) / r.width, y = 3 - 6 * (e.clientY - r.top) / r.height; setProbe([exactText(snap(x)), exactText(snap(y))], true); });
linkButton($('#c3-link'), $('#c3-link-status'));

check = await setupInvestigations('contour-maps', [
  { id: 'saddle-level', title: 'Where the curves cross', when: (s) => s.mode === '2' && s.nearSaddle },
  { id: 'equal-spacing', title: 'Equally spaced', when: (s) => s.mode === '2' && s.linear },
  { id: 'steepest', title: 'Steepest from the map', when: (s) => s.mode === '2' && s.steep },
]);
const H = readHash();
if (H.get('m') === '3' && H.get('g')) { try { S.fromText(H.get('g'), ['x', 'y', 'z']); in3.set(H.get('g'), false); if (H.get('c') && !readNumber(H.get('c')).error) { $('#c3-c3t').value = H.get('c'); s3.c = readNumber(H.get('c')).value; } if (['16', '24', '32', '48', '64'].includes(H.get('n'))) { $('#c3-n').value = H.get('n'); s3.n = +H.get('n'); } } catch (e) { setText($('#c3-g-msg'), `The link's function could not be used: ${e.message}`); } await setMode('3'); }
else {
  if (H.get('f')) { try { S.fromText(H.get('f'), ['x', 'y']); in2.set(H.get('f'), false); } catch (e) { setText($('#c3-f-msg'), `The link's function could not be used: ${e.message}`); } }
  if (H.get('p') && H.get('p').split(',').length === 2 && H.get('p').split(',').every((t) => !readNumber(t).error)) s2.probe = H.get('p').split(',');
  $('#c3-px').value = s2.probe[0]; $('#c3-py').value = s2.probe[1];
  await setMode('2');
  setLevel(H.get('c') && !readNumber(H.get('c')).error ? H.get('c') : '1', false);
}
setText($('#c3-c3-out'), $('#c3-c3t').value);

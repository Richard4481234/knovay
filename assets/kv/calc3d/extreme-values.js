// Explorer B6: extreme values on a region (Milestone 3B). A continuous f on a closed, bounded region has a largest and
// a smallest value (the extreme value theorem); they are among the interior critical points, the points where f is
// not differentiable, the extreme points of f along each boundary piece, and the corners. For the examples the
// candidates are solved exactly (checked independently with SymPy) and the page checks each one exactly; otherwise
// they are searched for: Newton's method inside, sampling and then golden-section refinement along each boundary
// piece. A search can miss a candidate, so the page never claims that a search found every extremum, and a dense grid
// of the region is shown beside it as an independent, inexact check.
import * as S from '../calc/sym.js';
import { tubes, hex } from '../view3d/meshes.js';
import { $, explorerView, setText, sig, setupInvestigations, announce, readHash, writeHash, linkButton, chips, readNumber, shortResult, markPoint, valueTable } from './explorer.js';
import { fn2, value, drawSurface, SvgMap, nextTask, SvgPlot, rangeOf, levelHeights, num, node, esc, curveMesh } from './diffkit.js';
import { regionOf, extremeSummary, runOptJob } from './optkit.js';
import { jobRunner } from './jobs.js';

// 3B.1 (performance): the map's grey level curves are computed in a worker; the map is redrawn when they arrive
SvgMap.background = true;
document.addEventListener('kv-levels-ready', () => { drawMap(); });

const B0 = { x: [-3, 3], y: [-3, 3] };
// Exact candidates: [x, y, kind] with kind interior | nondiff | boundary | corner.
const PRESETS = [
  { name: 'x² − 2xy + 2y on a rectangle', src: 'x^2 - 2*x*y + 2*y', region: { type: 'rect', p: ['0', '3', '0', '2'] }, cands: [['1', '1', 'interior'], ['2', '2', 'boundary'], ['0', '0', 'corner'], ['3', '0', 'corner'], ['3', '2', 'corner'], ['0', '2', 'corner']] },
  { name: 'x² + y² − 2x on a disc', src: 'x^2 + y^2 - 2*x', region: { type: 'disc', p: ['0', '0', '2'] }, cands: [['1', '0', 'interior'], ['2', '0', 'boundary'], ['-2', '0', 'boundary']] },
  { name: 'xy on a triangle', src: 'x*y', region: { type: 'tri', p: ['-1', '-1', '2', '-1', '-1', '2'] }, cands: [['0', '0', 'interior'], ['1/2', '1/2', 'boundary'], ['-1', '-1', 'corner'], ['2', '-1', 'corner'], ['-1', '2', 'corner']] },
  { name: 'A cone tip: √(x² + y²) − x/2', src: 'sqrt(x^2 + y^2) - x/2', region: { type: 'rect', p: ['-1', '1', '-1', '1'] }, cands: [['0', '0', 'nondiff'], ['1', '0', 'boundary'], ['-1', '0', 'boundary'], ['1/sqrt(3)', '1', 'boundary'], ['1/sqrt(3)', '-1', 'boundary'], ['1', '1', 'corner'], ['1', '-1', 'corner'], ['-1', '1', 'corner'], ['-1', '-1', 'corner']] },
  { name: 'A bump: x e^(−x² − y²)', src: 'x*exp(-x^2 - y^2)', region: { type: 'disc', p: ['0', '0', '2'] }, cands: null },
];
const st = { fn: null, preset: null, region: PRESETS[0].region, open: false, exact: true, fromPreset: true, regionByLearner: false, B: null };
let view = null, making = null, check = () => {};

// ---------------------------------------------------------------- page
async function ensureView(B) {
  while (making) await making;
  if (view && st.B && ['x', 'y', 'z'].every((k) => st.B[k][0] === B[k][0] && st.B[k][1] === B[k][1])) return;
  making = (async () => { st.B = B; const reuse = view; view = null; view = await explorerView($('#c3-view'), { bounds: B, label: 'A surface over a region, with its boundary and the candidates for extreme values', describe, axesOptions: { step: 1 } }, reuse); view.on('backend', () => draw()); })();
  await making; making = null;
}
let cur = null;
const ptText = (q) => (q.pe ? q.pe.map((t) => S.pretty(node(t))).join(', ') : q.p.map((v) => (Math.abs(v) < 1e-7 ? '0' : sig(v, 6))).join(', '));
const valText = (v) => { const t = shortResult(v, 24); return v.kind === 'exact' && /[√πe]|ln/.test(t) ? `${t} ≈ ${sig(v.value, 6)}` : t; };
const KIND = { interior: 'interior critical point', nondiff: 'f not differentiable here', boundary: 'extreme along a boundary piece', corner: 'corner' };
// The region search, the grid check and the boundary's range run in a worker (3B.1, performance): the page draws the
// surface and the region at once, shows that the candidates are being calculated, and fills them in when the newest
// request's result arrives. The 3D window comes from a coarse grid computed here (for drawing only).
const jobs = jobRunner(new URL('./opt-worker.js', import.meta.url), runOptJob, { onDone: finish, onError: (m) => { busy(false); setText($('#c3-r-msg'), `The calculation failed: ${m}`); } });
const PANELS = ['#c3-cands', '#c3-verdict', '#c3-how', '#c3-grid'];
function busy(on) {
  for (const id of PANELS) $(id).setAttribute('aria-busy', on ? 'true' : 'false');
  if (on) { $('#c3-cands').innerHTML = '<p class="la-help">Calculating the candidates…</p>'; setText($('#c3-verdict'), 'Calculating…'); setText($('#c3-how'), ''); setText($('#c3-grid'), 'Calculating…'); }
}
function coarseRange(fn, Rg) {
  const xs = Rg.outline.map((q) => q[0]), ys = Rg.outline.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  let lo = Infinity, hi = -Infinity;
  for (let j = 0; j <= 40; j++) for (let i = 0; i <= 40; i++) { const x = x0 + (x1 - x0) * i / 40, y = y0 + (y1 - y0) * j / 40; if (!Rg.inside(x, y)) continue; const v = fn.f([x, y]); if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
  for (const piece of Rg.pieces) for (let i = 0; i <= 40; i++) { const v = fn.f(piece.at(i / 40)); if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
  return { lo, hi };
}
async function update(byLearner) {
  const Rg = regionOf(st.region); setText($('#c3-r-msg'), Rg.error || ''); if (Rg.error) return;
  const fn = st.fn, exactCands = !!(st.preset && st.preset.cands && !st.regionByLearner);
  cur = { Rg, cands: [], mx: null, mn: null, pending: true, byLearner };
  busy(true);
  jobs.request({ kind: 'region', f: fn.src, region: st.region, search: !exactCands });
  writeHash({ f: fn.src, r: `${st.region.type}:${st.region.p.join(',')}`, o: st.open ? 1 : null });
  // the window: the region's bounding box (padded), and f's values on the region (so both extremes show)
  const xs = Rg.outline.map((q) => q[0]), ys = Rg.outline.map((q) => q[1]), px = 0.08 * Math.max(...xs) - 0.08 * Math.min(...xs) + 0.05, py = 0.08 * Math.max(...ys) - 0.08 * Math.min(...ys) + 0.05;
  const C = coarseRange(fn, Rg), zr = Number.isFinite(C.lo) && Number.isFinite(C.hi) ? [C.lo, C.hi] : [-1, 1], pz = Math.max(0.05 * (zr[1] - zr[0]), 0.1);
  const r4 = (v) => Math.round(v * 1000) / 1000;
  const tok = ++updating;
  await ensureView({ x: [r4(Math.min(...xs) - px), r4(Math.max(...xs) + px)], y: [r4(Math.min(...ys) - py), r4(Math.max(...ys) + py)], z: [r4(zr[0] - pz), r4(zr[1] + pz)] });
  await nextTask(); if (tok !== updating) return;
  draw();
}
let updating = 0;
function finish(res) {
  if (res.error) { busy(false); setText($('#c3-r-msg'), res.error); return; }
  const Rg = regionOf(st.region); if (Rg.error) return;
  const fn = st.fn, exactCands = !!(st.preset && st.preset.cands && !st.regionByLearner), byLearner = cur && cur.byLearner;
  let cands, how;
  if (exactCands) {
    cands = st.preset.cands.map(([x, y, kind]) => { const v = value(fn, x, y); return { p: [num(x), num(y)], pe: [x, y], kind, v, how: 'solved exactly' }; });
    how = `Every candidate was solved exactly (and checked independently); the list is complete, so the extreme value theorem's maximum and minimum are among them.`;
  } else {
    const r = res.search; cands = r.cands.map((q) => ({ ...q, v: { kind: 'approx', method: 'floating point', value: fn.f(q.p) } }));
    how = `Found by searching (Newton's method inside from a grid of starts, ${r.stats ? `${r.stats.converged} of ${r.stats.starts} converging` : ''}; sampling and golden-section search along each boundary piece; the corners). A search can miss a candidate: these are the largest and smallest values FOUND.`;
  }
  cands = cands.filter((q) => Number.isFinite(q.v.value));
  if (st.open) cands = cands.filter((q) => q.kind === 'interior' || q.kind === 'nondiff');
  const G = res.grid, Sm = extremeSummary(cands, G, { open: st.open, boundary: res.boundary }), mx = Sm.mx, mn = Sm.mn;
  cur = { Rg, cands, mx, mn, G, how, summary: Sm };
  busy(false);
  const tie = (q) => (q === mx ? Sm.maxTies : q === mn ? Sm.minTies : [q]);
  setText($('#c3-how'), how);
  let verdict;
  if (st.open) {
    const bhi = res.boundary.hi, blo = res.boundary.lo, noMax = Sm.noMax, noMin = Sm.noMin;
    cur.bhi = bhi; cur.blo = blo; cur.noMax = noMax; cur.noMin = noMin;
    verdict = `The region is open: its boundary is left out, so the extreme value theorem does not apply. ${noMax ? `On the boundary f reaches about ${sig(bhi, 6)}, more than at any interior candidate: f comes arbitrarily close to that value inside the region but never reaches it, so f has no maximum here.` : `The largest interior value, ${valText(mx.v)}, is more than f reaches on the boundary, so it is still the maximum.`} ${noMin ? `Likewise f approaches about ${sig(blo, 6)} near the boundary without reaching it: no minimum.` : `The smallest interior value, ${valText(mn.v)}, is still the minimum.`}`;
  } else verdict = mx && mn ? `${exactCands ? 'Maximum' : 'Largest value found'} ${valText(mx.v)} at ${tie(mx).map((q) => `(${ptText(q)})`).join(' and ')}; ${exactCands ? 'minimum' : 'smallest value found'} ${valText(mn.v)} at ${tie(mn).map((q) => `(${ptText(q)})`).join(' and ')}.` : 'No candidates were found.';
  $('#c3-cands').innerHTML = `<table class="c3-table"><caption>Candidates for the extreme values on ${esc(Rg.text)}${st.open ? ' (open: boundary left out)' : ''}</caption><thead><tr><th scope="col">Point</th><th scope="col">Why it is a candidate</th><th scope="col">f there</th></tr></thead><tbody>${cands.map((q) => `<tr${q === mx || q === mn ? ' class="c3-best"' : ''}><th scope="row">(${esc(ptText(q))})</th><td>${esc(KIND[q.kind])}</td><td>${esc(valText(q.v))}${mx && !cur.noMax && Sm.maxTies.includes(q) ? ' <b>largest</b>' : ''}${mn && !cur.noMin && Sm.minTies.includes(q) ? ' <b>smallest</b>' : ''}</td></tr>`).join('')}</tbody></table>`;
  const el = $('#c3-verdict'); setText(el, verdict); el.dataset.kind = st.open ? 'disproved' : exactCands ? 'proved' : 'evidence';
  setText($('#c3-grid'), G.n ? `A grid of ${G.n} points of the region gives values from ≈${sig(G.lo, 6)} to ≈${sig(G.hi, 6)}${!st.open && Sm.gridAbove ? ': larger than the largest candidate, so the search missed one' : !st.open && Sm.gridBelow ? ': smaller than the smallest candidate, so the search missed one' : ', consistent with the candidates'} (inexact: a grid can miss a narrow peak).` : '—');
  if (view && st.B) drawMarks();
  check({ fn, cur, open: st.open, fromPreset: st.fromPreset, regionByLearner: st.regionByLearner }, byLearner);
}
function draw() {
  if (!view || !cur) return;
  const fn = st.fn, B = st.B, Rg = cur.Rg;
  drawSurface(view, 'surface', fn, B, { inside: (x, y) => Rg.inside(x, y) });
  const pieces = []; for (const piece of Rg.pieces) { const pts = []; for (let i = 0; i <= 120; i++) { const q = piece.at(i / 120), z = fn.f(q); if (Number.isFinite(z) && z >= B.z[0] && z <= B.z[1]) pts.push([...q, z]); } if (pts.length > 1) pieces.push(pts); }
  view.set('boundary', curveMesh(view, pieces, { radius: 0.03, color: '#0A6E52' }));
  drawMarks();
}
// what depends on the candidates: the labels in the view, the map, the plot and the description (redrawn when the
// worker's result arrives, without rebuilding the surface)
function drawMarks() {
  if (!view || !cur) return;
  const fn = st.fn, B = st.B, Rg = cur.Rg;
  const labels = [];
  if (cur.mx) labels.push(...markPoint([...cur.mx.p, cur.mx.v.value], 'max'));
  if (cur.mn) labels.push(...markPoint([...cur.mn.p, cur.mn.v.value], 'min'));
  view.labels(labels.filter((l) => l.position[2] >= B.z[0] && l.position[2] <= B.z[1]));
  drawMap();
  // f along the boundary, piece after piece
  const pts = [], marks = []; let s0 = 0; const total = Rg.pieces.reduce((a, p) => a + p.len, 0);
  for (const piece of Rg.pieces) { for (let i = 0; i <= 160; i++) pts.push([s0 + piece.len * i / 160, fn.f(piece.at(i / 160))]); s0 += piece.len; marks.push(s0); }
  const [lo, hi] = rangeOf(pts.map((p) => p[1]));
  const P = new SvgPlot($('#c3-plot'), [0, total], [lo, hi]); P.axes('distance along the boundary', 'f'); P.curve(pts, 'c3-curve');
  if (Rg.corners.length) { P.vline(0, 'c3-mark'); for (const m of marks) P.vline(m, 'c3-mark'); }
  P.render('f along the boundary, starting at the first corner (or at the rightmost point of a disc) and going round anticlockwise; dashed lines mark the corners', 'c3-plot-t');
  setText($('#c3-notes'), view.isFallback ? 'Drawn without WebGL: the boundary curve is drawn over the surface.' : '');
  view.describe();
}
function drawMap() {
  if (!cur || !st.fn) return;
  const fn = st.fn, Rg = cur.Rg;
  const M = new SvgMap($('#c3-map'), B0); M.axes(); M.levels(fn.f, levelHeights(fn.f, B0, 14), 'c3-level', { domain: fn.F, src: fn.special ? null : fn.src });
  const cls = st.open ? 'c3-region-open' : 'c3-region';
  if (Rg.circle) M.circle(...Rg.circle, cls); else M.polygon(Rg.outline, cls);
  for (const q of cur.cands) M.dot(q.p, q === cur.mx ? 'c3-cand-max' : q === cur.mn ? 'c3-cand-min' : q.kind === 'nondiff' ? 'c3-sing' : 'c3-cand', q === cur.mx || q === cur.mn ? 7 : 4.5, KIND[q.kind]);
  M.render(`Contour map with the region (green${st.open ? ', dashed: the boundary is not included' : ''}) and the candidates: orange the largest, blue the smallest`, 'c3-map-t');
}
function describe() { if (!cur) return ''; return `The surface z = ${S.pretty(st.fn.F.expr)} over ${cur.Rg.text}, with its boundary in green. ${$('#c3-verdict').textContent}`; }
function showRegion() {
  const R = st.region; $('#c3-rtype').value = R.type;
  for (const t of ['rect', 'disc', 'tri']) $(`#c3-r-${t}`).hidden = t !== R.type;
  const ids = { rect: ['#c3-rx0', '#c3-rx1', '#c3-ry0', '#c3-ry1'], disc: ['#c3-dcx', '#c3-dcy', '#c3-dr'], tri: ['#c3-t1x', '#c3-t1y', '#c3-t2x', '#c3-t2y', '#c3-t3x', '#c3-t3y'] }[R.type];
  ids.forEach((id, i) => { $(id).value = R.p[i]; });
}
function setPreset(pr, byLearner) {
  st.preset = pr; st.fn = fn2(pr.src); st.region = { ...pr.region, p: pr.region.p.slice() }; st.regionByLearner = false; st.B = null;
  $('#c3-f').value = pr.src; setText($('#c3-f-read'), `Read as ${S.pretty(st.fn.F.expr)}`); showRegion(); update(byLearner);
}
chips($('#c3-presets'), PRESETS, (p) => { st.fromPreset = true; setPreset(p, false); announce(p.name); });
$('#c3-f').addEventListener('change', () => { try { st.fn = fn2($('#c3-f').value.trim()); setText($('#c3-f-msg'), ''); setText($('#c3-f-read'), `Read as ${S.pretty(st.fn.F.expr)}`); st.preset = null; st.fromPreset = false; st.B = null; update(true); } catch (e) { setText($('#c3-f-msg'), e.message); } });
$('#c3-rtype').addEventListener('change', (e) => { const t = e.target.value; st.region = { type: t, p: { rect: ['-1', '1', '-1', '1'], disc: ['0', '0', '1'], tri: ['0', '0', '2', '0', '0', '2'] }[t] }; st.regionByLearner = true; showRegion(); update(true); });
for (const [t, ids] of Object.entries({ rect: ['#c3-rx0', '#c3-rx1', '#c3-ry0', '#c3-ry1'], disc: ['#c3-dcx', '#c3-dcy', '#c3-dr'], tri: ['#c3-t1x', '#c3-t1y', '#c3-t2x', '#c3-t2y', '#c3-t3x', '#c3-t3y'] })) for (const id of ids) $(id).addEventListener('change', () => {
  const vals = ids.map((i) => $(i).value.trim()), bad = vals.map((v) => readNumber(v)).find((r) => r.error);
  if (bad) { setText($('#c3-r-msg'), bad.error); return; }
  st.region = { type: t, p: vals }; st.regionByLearner = true; update(true);
});
$('#c3-open').addEventListener('change', (e) => { st.open = e.target.checked; update(true); });
linkButton($('#c3-link'), $('#c3-link-status'));

check = await setupInvestigations('extreme-values', [
  { id: 'corner', title: 'At a corner', when: (s) => (s.regionByLearner || !s.fromPreset) && !s.open && s.cur.mx && s.cur.mx.kind === 'corner' && s.cur.mn && s.cur.mn.kind !== 'corner' },
  { id: 'not-attained', title: 'Never reached', when: (s) => s.open && (s.cur.noMax || s.cur.noMin) },
  { id: 'inside', title: 'Inside, not on the edge', when: (s) => (s.regionByLearner || !s.fromPreset) && !s.open && s.cur.mn && s.cur.mn.kind === 'interior' && s.cur.mx && s.cur.mx.kind === 'boundary' },
]);
const Hh = readHash();
if (Hh.get('f')) {
  const pr = PRESETS.find((q) => q.src === Hh.get('f')); const [t, ps] = (Hh.get('r') || '').split(':');
  st.fn = fn2(Hh.get('f')); st.preset = pr || null; $('#c3-f').value = Hh.get('f');
  if (t && ps && ['rect', 'disc', 'tri'].includes(t)) { st.region = { type: t, p: ps.split(',') }; st.regionByLearner = !pr || ps !== pr.region.p.join(',') || t !== pr.region.type; }
  st.open = Hh.get('o') === '1'; $('#c3-open').checked = st.open; st.fromPreset = !!pr; showRegion(); update(false);
} else setPreset(PRESETS[0], false);

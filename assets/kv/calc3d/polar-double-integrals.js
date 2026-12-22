// Explorer C3: double integrals in polar coordinates (Milestone 3C). A region with θ between two numbers and r between
// two expressions in θ, drawn in the plane and unwrapped in the (θ, r) plane; the integral with dA = r dr dθ (exact
// for polynomials in x, y or in r, cos θ, sin θ with angles at multiples of π/12), the same integral without the r,
// and for some examples the Cartesian integral, computed independently; and one polar cell, whose area shows where the
// r comes from.
import * as S from '../calc/sym.js';
import { sig } from '../calc/result.js';
import { parseRegion, mapper, SYSTEMS } from '../calc/regions.js';
import { paramSurface, ramp, segments } from '../view3d/meshes.js';
import { $, explorerView, expressionInput, setText, setupInvestigations, announce, readHash, writeHash, linkButton, chips } from './explorer.js';
import { integrals, showResult, scaleBadge, boundsForm, esc, outline, fillPath, planeFrame, boxOf, pathOf, kpFrom, regionWords, regionNotes, nextTask } from './intkit.js';

const VARS = SYSTEMS.polar.integrand, ORDER = ['r', 'theta'];
const PRESETS = [
  { name: 'Unit disc: area', f: '1', b: { r: ['0', '1'], theta: ['0', '2pi'] }, cart: { order: ['y', 'x'], bounds: { y: ['-sqrt(1-x^2)', 'sqrt(1-x^2)'], x: ['-1', '1'] } }, note: 'π, and 2π without the r.' },
  { name: 'Hemisphere: √(4 − x² − y²)', f: 'sqrt(4 - x^2 - y^2)', b: { r: ['0', '2'], theta: ['0', '2pi'] }, note: 'The volume of a half ball of radius 2: 16π/3 ≈ 16.755. In polar coordinates the integrand is √(4 − r²)·r; in Cartesian ones the square roots at the edge make it hard.' },
  { name: 'Annulus: x² + y²', f: 'x^2 + y^2', b: { r: ['1', '2'], theta: ['0', '2pi'] }, note: 'Exactly 15π/2: the integrand is r², times r, from 1 to 2.' },
  { name: 'Cardioid: r ≤ 1 + cos θ', f: '1', b: { r: ['0', '1 + cos(theta)'], theta: ['0', '2pi'] }, note: 'Area exactly 3π/2.' },
  { name: 'One petal: r ≤ sin 2θ', f: '1', b: { r: ['0', 'sin(2theta)'], theta: ['0', 'pi/2'] }, note: 'Area exactly π/8.' },
  { name: 'A bump: e^(−(x² + y²))', f: 'exp(-(x^2 + y^2))', b: { r: ['0', '2'], theta: ['0', '2pi'] }, cart: { order: ['y', 'x'], bounds: { y: ['-sqrt(4-x^2)', 'sqrt(4-x^2)'], x: ['-2', '2'] } }, note: 'π(1 − e^(−4)) ≈ 3.08405: with the r, the inner integral of r·e^(−r²) is elementary.' },
  { name: 'Circle through the origin: x', f: 'x', b: { r: ['0', '2cos(theta)'], theta: ['-pi/2', 'pi/2'] }, cart: { order: ['y', 'x'], bounds: { y: ['-sqrt(2x-x^2)', 'sqrt(2x-x^2)'], x: ['0', '2'] } }, note: 'Exactly π: the disc of radius 1 about (1, 0) has area π, and its centre has x = 1.' },
];
let F = null, f = null, bounds = JSON.parse(JSON.stringify(PRESETS[0].b)), preset = PRESETS[0], fromPreset = true, region = null, res = {}, view = null, check = () => {}, lastByLearner = false, zScale = 1, zRange = [0, 1];
let G = 8, cell = [5, 1];

const form = boundsForm($('#c3-bounds'), { order: ORDER, bounds, onChange: (spec, { byLearner }) => { bounds = spec.bounds; if (byLearner) { fromPreset = false; recompute(true); } } });
const jobs = integrals({ status: $('#c3-status'), cancel: $('#c3-cancel'), onDone: (by, st) => { res = st.cancelled || st.failed ? {} : by; regionNotes(res.chk); readouts(); runCheck(); } });

function recompute(byLearner) {
  if ($('#c3-f').getAttribute('aria-invalid') === 'true') { jobs.invalid(); return; }
  lastByLearner = byLearner;
  if (!F) return;
  const p = parseRegion({ system: 'polar', order: ORDER, bounds });
  form.mark(p.error ? p.field : null);
  setText($('#c3-r-msg'), p.error || '');
  region = p.error ? null : p.region; res = {};
  if (!region) jobs.invalid();
  setText($('#c3-r-notes'), region ? 'Checking the region…' : '');   // the check runs with the integrals, off the page
  readouts();
  if (region) {
    const items = [{ key: 'chk', spec: { system: 'polar', order: ORDER, bounds }, check: true }, { key: 'P', spec: { system: 'polar', order: ORDER, bounds }, f: $('#c3-f').value, opts: { tol: 1e-9 } }, { key: 'N', spec: { system: 'polar', order: ORDER, bounds }, f: $('#c3-f').value, opts: { tol: 1e-9, factor: false } }];
    const cartOk = preset && preset.cart && fromPresetBounds() && S.freeOf(F.expr, 'r') && S.freeOf(F.expr, 'theta');
    if (cartOk) items.push({ key: 'C', spec: { system: 'cartesian2', ...preset.cart }, f: $('#c3-f').value, opts: { tol: 1e-9 } });
    jobs.run(items);
  }
  cellOptions(); drawMaps(); nextTask().then(draw3d);   // 3C.1: the 3D view in a task of its own
  writeHash({ f: $('#c3-f').value, b: JSON.stringify(bounds), g: G, c: cell });
  runCheck();
}
const same = (a, b) => a.replace(/\s/g, '') === b.replace(/\s/g, '');
const fromPresetBounds = () => preset && ORDER.every((v) => same(bounds[v][0], preset.b[v][0]) && same(bounds[v][1], preset.b[v][1]));
function readouts() {
  if (res.P) showResult($('#c3-int'), res.P, { name: 'The integral with dA = r dr dθ' }); else { showResult($('#c3-int'), null); setText($('#c3-int'), region ? '' : 'Fix the bounds above.'); }
  if (res.N) { showResult($('#c3-nor'), res.N, { name: 'Without the r' }); const el = $('#c3-nor'); el.insertAdjacentHTML('beforeend', '<span class="c3-rnotes">This is ∫∫ f dr dθ: the integral over the unwrapped region on the right, not over the region itself.</span>'); }
  else showResult($('#c3-nor'), null);
  if (res.C) { showResult($('#c3-cart'), res.C, { name: 'In Cartesian coordinates' }); compareCart(); }
  else { showResult($('#c3-cart'), null); setText($('#c3-cart'), preset && preset.cart && fromPresetBounds() ? '' : 'Not computed: a Cartesian description is given only for some examples (the Iterated integrals explorer takes any).'); }
}
function compareCart() {
  const a = res.P, b = res.C; if (!a || !b || !['exact', 'approx'].includes(a.kind) || !['exact', 'approx'].includes(b.kind)) return;
  const tol = (a.kind === 'approx' ? a.error.value : 0) + (b.kind === 'approx' ? b.error.value : 0), d = Math.abs(a.value - b.value);
  $('#c3-cart').insertAdjacentHTML('beforeend', `<span class="c3-rnotes">${esc(d <= 10 * tol + 1e-12 * Math.abs(a.value) ? `Polar and Cartesian agree to within their estimated errors (difference ≈ ${sig(d, 2)}): computed independently, evidence that the polar formula with its r is right here.` : `Polar and Cartesian differ by ≈ ${sig(d, 3)}, more than their errors allow.`)}</span>`);
}

// ---------------------------------------------------------------- the polar cell
let rMax = 1, th = [0, 2 * Math.PI];
function cellOptions() {
  if (!region) return;
  const m = mapper(region); let R = 0;
  for (let i = 0; i <= 64; i++) { const v = m([1, i / 64]).v; if (Number.isFinite(v.r)) R = Math.max(R, v.r); }
  rMax = Math.max(0.25, Math.ceil(R * 4 - 1e-9) / 4);
  th = [S.toFloat(region.lo.theta.expr, {}), S.toFloat(region.hi.theta.expr, {})];
  const ring = $('#c3-ring'), wedge = $('#c3-wedge');
  ring.innerHTML = Array.from({ length: G }, (_, i) => `<option value="${i}">${i + 1}${i === 0 ? ' (centre)' : i === G - 1 ? ' (outermost)' : ''}</option>`).join('');
  wedge.innerHTML = Array.from({ length: G }, (_, i) => `<option value="${i}">${i + 1}</option>`).join('');
  cell = [Math.min(cell[0], G - 1), Math.min(cell[1], G - 1)];
  ring.value = String(cell[0]); wedge.value = String(cell[1]);
  cellText();
}
function cellText() {
  const dr = rMax / G, dth = (th[1] - th[0]) / G, r0 = cell[0] * dr, area = (r0 + dr / 2) * dr * dth, approx = r0 * dr * dth;
  setText($('#c3-cell'), `r from ${sig(r0, 4)} to ${sig(r0 + dr, 4)}, θ from ${sig(th[0] + cell[1] * dth, 4)} to ${sig(th[0] + (cell[1] + 1) * dth, 4)}. Its area is ½((r + Δr)² − r²)Δθ = (r + Δr/2)·Δr·Δθ ≈ ${sig(area, 4)}, while Δr·Δθ ≈ ${sig(dr * dth, 4)} and r·Δr·Δθ ≈ ${sig(approx, 4)}. ${cell[0] === 0 ? 'At the centre r = 0, so r·Δr·Δθ is 0: the first-order formula is worst here, where the cells are smallest.' : `The ratio of the area to Δr·Δθ is ${sig(area / (dr * dth), 4)}, about r: cells farther out are bigger, by the factor r.`}`);
}

// ---------------------------------------------------------------- drawings
function drawMaps() {
  const svg = $('#c3-map'), un = $('#c3-unw');
  if (!region) { svg.innerHTML = '<title id="c3-map-t">The region (not drawn)</title>'; un.innerHTML = '<title id="c3-unw-t">The unwrapped region (not drawn)</title>'; return; }
  const dr = rMax / G, dth = (th[1] - th[0]) / G, arc = (r, a, b) => Array.from({ length: 41 }, (_, k) => { const t = a + (b - a) * k / 40; return [r * Math.cos(t), r * Math.sin(t)]; });
  const out = outline(region), fr = planeFrame(boxOf([...out, [[0, 0]], arc(rMax, th[0], Math.min(th[1], th[0] + 2 * Math.PI))]));
  let s = `<title id="c3-map-t">The region in the xy-plane, with a polar grid</title>${fr.svg}`;
  { const d = fillPath(region, fr.T); s += `<path class="c3-region-fill" d="${d}"/>${fr.texPath(d, 'region')}`; }
  for (const pts of out) s += `<path class="c3-region-edge" d="${pathOf(pts, fr.T)}"/>`;
  let grid = '';
  for (let i = 1; i <= G; i++) grid += pathOf(arc(i * dr, th[0], th[1]), fr.T);
  for (let j = 0; j <= G; j++) { const t = th[0] + j * dth; grid += pathOf([[0, 0], [rMax * Math.cos(t), rMax * Math.sin(t)]], fr.T); }
  s += `<path class="c3-level" d="${grid}" stroke-opacity="0.55"/>`;
  const r0 = cell[0] * dr, t0 = th[0] + cell[1] * dth, cellPts = [...arc(r0, t0, t0 + dth), ...arc(r0 + dr, t0 + dth, t0)];
  const cellD = `${pathOf(cellPts, fr.T)}Z`;
  s += `<path class="c3-cellhalo" d="${cellD}"/><path class="c3-cellsq" d="${cellD}"/>${fr.texPath(cellD, 'cell')}`;
  svg.innerHTML = s;
  setText($('#c3-map-d'), `The region in the plane (green): ${regionWords({ order: ORDER, bounds })}. Grey: a polar grid of ${G} rings and ${G} wedges; orange and cross-hatched: the highlighted cell. The region itself is hatched one way only.`);
  // the (θ, r) plane
  const m = mapper(region), lowP = [], highP = [];
  for (let k = 0; k <= 160; k++) { const lo = m([0, k / 160]).v, hi = m([1, k / 160]).v; lowP.push([lo.theta, lo.r]); highP.push([hi.theta, hi.r]); }
  const fr2 = planeFrame(boxOf([lowP, highP, [[th[0], 0]]]));
  let u = `<title id="c3-unw-t">The region unwrapped: θ across, r up</title>${fr2.svg}`;
  { const d = `${pathOf(lowP, fr2.T)}L${highP.slice().reverse().map((p) => fr2.T(p).map((v) => v.toFixed(1)).join(' ')).join('L')}Z`; u += `<path class="c3-region-fill" d="${d}"/>${fr2.texPath(d, 'region')}`; }
  u += `<path class="c3-region-edge" d="${pathOf(lowP, fr2.T)}"/><path class="c3-region-edge" d="${pathOf(highP, fr2.T)}"/>`;
  const [a1, b1] = fr2.T([t0, r0]), [a2, b2] = fr2.T([t0 + dth, r0 + dr]);
  const cellU = `M${a1.toFixed(1)} ${b1.toFixed(1)}H${a2.toFixed(1)}V${b2.toFixed(1)}H${a1.toFixed(1)}Z`;
  u += `<path class="c3-cellhalo" d="${cellU}"/><path class="c3-cellsq" d="${cellU}"/>${fr2.texPath(cellU, 'cell')}`;
  u += `<text class="c3-tick" x="380" y="392" text-anchor="end">θ</text><text class="c3-tick" x="6" y="14">r</text>`;
  un.innerHTML = u;
  setText($('#c3-unw-d'), `The same region unwrapped, with θ across and r up: for each θ from ${sig(th[0], 4)} to ${sig(th[1], 4)}, r runs between the two curves. Every cell here is a rectangle of the same size Δr·Δθ; in the plane it is bigger by the factor r.`);
}
let making = null;
async function draw3d() {
  if (!region || !F) return;
  const m = mapper(region), pts = [];
  let lo = 0, hi = 0;
  for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) { const q = m([i / 12, j / 12]); pts.push(q.p); const z = f([...q.p, q.v.r, q.v.theta]); if (Number.isFinite(z)) { lo = Math.min(lo, z); hi = Math.max(hi, z); } }
  if (hi - lo < 1e-9) hi = lo + 1;
  const bx = boxOf([pts]), side = Math.max(bx.x[1] - bx.x[0], bx.y[1] - bx.y[0]);
  let k = 1; while ((hi - lo) * k > 1.5 * side && k > 2 ** -10) k /= 2; while ((hi - lo) * k < side / 4 && k < 4) k *= 2;
  zScale = k; zRange = [lo, hi];
  const pad = (a, b) => [a - (b - a) * 0.05 - 1e-6, b + (b - a) * 0.05 + 1e-6];
  const B = { x: pad(bx.x[0], bx.x[1]), y: pad(bx.y[0], bx.y[1]), z: pad(lo * k, hi * k) }, key = JSON.stringify(B);
  while (making) await making;
  if (!view || view.__win !== key) {
    making = (async () => { const reuse = view; view = null; view = await explorerView($('#c3-view'), { bounds: B, label: 'The surface above the polar region', describe, axesOptions: { step: side > 6 ? 2 : side > 2.5 ? 1 : 0.5 } }, reuse); view.__win = key; view.on('backend', surface); })();
    await making; making = null;
    await nextTask();   // 3C.1: the view's set-up and its meshes in separate tasks
  }
  surface();
}
function surface() {
  if (!view || !region) return;
  const m = mapper(region), k = zScale;
  view.set('surf', paramSurface((u, v) => { const q = m([u, v]), z = f([...q.p, q.v.r, q.v.theta]); return [q.p[0], q.p[1], Number.isFinite(z) ? z * k : NaN]; }, [0, 1], [0, 1], 24, 48, { colorAt: (q) => ramp((q[2] / k - zRange[0]) / (zRange[1] - zRange[0])), opacity: 0.9, mesh: false }));
  const segs = []; for (const pts of outline(region, 120)) for (let j = 0; j + 1 < pts.length; j++) segs.push([[...pts[j], 0], [...pts[j + 1], 0]]);
  view.set('floor', segments(segs, { color: [0.04, 0.42, 0.31] }));
  setText($('#c3-notes'), k === 1 ? '' : `Heights are drawn at ${k < 1 ? `1/${1 / k} of` : `${k} times`} their size, so that the picture fits; the numbers are not scaled.`);
  scaleBadge($('#c3-view .v3d-stage'), k);
  view.describe();
}
function describe() {
  return F && region ? `The surface z = ${S.pretty(F.expr)} above the region ${regionWords({ order: ORDER, bounds })}, outlined in green on the floor${zScale !== 1 ? `; heights drawn at ${zScale < 1 ? `1/${1 / zScale} of` : `${zScale} times`} their size` : ''}. The integral: ${$('#c3-int').getAttribute('aria-label') || ''}` : '';
}

// ---------------------------------------------------------------- controls
$('#c3-grid').addEventListener('change', () => { G = +$('#c3-grid').value; cellOptions(); drawMaps(); writeHash({ f: $('#c3-f').value, b: JSON.stringify(bounds), g: G, c: cell }); });
for (const [id, i] of [['#c3-ring', 0], ['#c3-wedge', 1]]) $(id).addEventListener('change', () => { cell[i] = +$(id).value; cellText(); drawMaps(); announce($('#c3-cell').textContent); writeHash({ f: $('#c3-f').value, b: JSON.stringify(bounds), g: G, c: cell }); });
chips($('#c3-presets'), PRESETS, (p) => { preset = p; fromPreset = true; bounds = JSON.parse(JSON.stringify(p.b)); form.set({ order: ORDER, bounds }); input.set(p.f, false); announce(`${p.name}. ${p.note}`); });
const input = expressionInput($('#c3-f'), { onInvalid: () => { jobs.invalid(); }, variables: VARS, msg: $('#c3-f-msg'), readAs: $('#c3-f-read'), onChange: (H, { byLearner }) => { F = H; f = S.compileFloat(H); if (byLearner) fromPreset = false; recompute(byLearner); } });
linkButton($('#c3-link'), $('#c3-link-status'));

// ---------------------------------------------------------------- investigations
const k = (src, vars = VARS) => { try { return S.key(S.fromText(src, vars).expr); } catch (e) { return ''; } };
const isOne = () => F && S.key(F.expr) === k('1');
const bnd = (v, i) => { try { return S.key(S.fromText(bounds[v][i], i < 2 && v === 'r' ? ['theta'] : []).expr); } catch (e) { return ''; } };
const exactText = (r) => (r && r.kind === 'exact' ? r.text : null);
async function equalExact(a, b) { return a && b && a.kind === 'exact' && b.kind === 'exact' && (await kpFrom(a.kp)).sub(await kpFrom(b.kp)).isZero(); }
let eqPN = false;
async function runCheck() {
  const r = res, e = await equalExact(r.P, r.N);
  if (r !== res) return;   // 3C.2: newer results arrived meanwhile; their own check runs
  eqPN = e; check({}, lastByLearner);
}
check = await setupInvestigations('polar-double-integrals', [
  { id: 'forget-r', title: 'When forgetting the r does not matter', when: () => !fromPreset && isOne() && bnd('r', 0) === k('0', ['theta']) && bnd('theta', 0) === k('0', []) && bnd('theta', 1) === k('2pi', []) && eqPN && res.P.value > 0 },
  { id: 'through-origin', title: 'A circle through the origin', when: () => !fromPreset && isOne() && bnd('r', 1) === k('2cos(theta)', ['theta']) && exactText(res.P) === 'π' },
  { id: 'twice-around', title: 'Twice around', when: () => !fromPreset && isOne() && bnd('r', 0) === k('0', ['theta']) && bnd('r', 1) === k('1', ['theta']) && region && Math.abs(S.toFloat(region.hi.theta.expr, {}) - S.toFloat(region.lo.theta.expr, {}) - 4 * Math.PI) < 1e-12 && exactText(res.P) === '2π' },
]);

// ---------------------------------------------------------------- a link
const H = readHash();
if (H.get('g') && ['4', '6', '8', '12', '16', '32'].includes(H.get('g'))) { G = +H.get('g'); $('#c3-grid').value = H.get('g'); }
if (H.get('c') && /^\d+,\d+$/.test(H.get('c'))) cell = H.get('c').split(',').map(Number);
if (H.get('b')) { try { const b = JSON.parse(H.get('b')); if (ORDER.every((v) => Array.isArray(b[v]) && b[v].length === 2 && b[v].every((t) => typeof t === 'string' && t.length < 80))) { bounds = b; form.set({ order: ORDER, bounds }); preset = PRESETS.find((p) => ORDER.every((v) => same(p.b[v][0], b[v][0]) && same(p.b[v][1], b[v][1]))) || null; } } catch (e) { /* ignored */ } }
if (H.get('f')) { try { S.fromText(H.get('f'), VARS); fromPreset = true; input.set(H.get('f'), false); } catch (e) { setText($('#c3-f-msg'), `The link's function could not be used: ${e.message}`); } }

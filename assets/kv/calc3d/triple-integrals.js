// Explorer C4: triple integrals (Milestone 3C). A solid described by iterated bounds in any of the six orders, drawn
// from its bounding surfaces with a slice at one value of the outermost variable; the triple integral and the volume
// (exact for polynomials, otherwise numerical in a worker with progress and Cancel); and, for the examples, the same
// integral in every order that has a description, computed independently.
import * as S from '../calc/sym.js';
import { Q } from '../la/rational.js';
import * as P from '../calc/poly.js';
import { sig } from '../calc/result.js';
import { parseRegion, mapper, describeIntegral, sameRegion } from '../calc/regions.js';
import { paramSurface, ramp } from '../view3d/meshes.js';
import { $, explorerView, expressionInput, setText, setupInvestigations, announce, readHash, writeHash, linkButton, chips } from './explorer.js';
import { integrals, showResult, roundRegionHint, boundsForm, esc, solidFaces, kpFrom, regionWords, regionNotes, nextTask } from './intkit.js';

const VARS = ['x', 'y', 'z'];
const ORDERS = ['zyx', 'zxy', 'yzx', 'yxz', 'xzy', 'xyz'];   // innermost first: 'zyx' is dz dy dx
const orderOf = (o) => o.split('');
const label = (o) => `${orderOf(o).map((v) => `d${v}`).join(' ')} (${o[0]} innermost, ${o[2]} outermost)`;
const short = (o) => orderOf(o).map((v) => `d${v}`).join(' ');
const tet = { zyx: { z: ['0', '1 - x - y'], y: ['0', '1 - x'], x: ['0', '1'] }, zxy: { z: ['0', '1 - x - y'], x: ['0', '1 - y'], y: ['0', '1'] }, yzx: { y: ['0', '1 - x - z'], z: ['0', '1 - x'], x: ['0', '1'] }, yxz: { y: ['0', '1 - x - z'], x: ['0', '1 - z'], z: ['0', '1'] }, xzy: { x: ['0', '1 - y - z'], z: ['0', '1 - y'], y: ['0', '1'] }, xyz: { x: ['0', '1 - y - z'], y: ['0', '1 - z'], z: ['0', '1'] } };
const wedge = { zyx: { z: ['0', 'y'], y: ['0', '1'], x: ['0', '2'] }, zxy: { z: ['0', 'y'], x: ['0', '2'], y: ['0', '1'] }, yzx: { y: ['z', '1'], z: ['0', '1'], x: ['0', '2'] }, yxz: { y: ['z', '1'], x: ['0', '2'], z: ['0', '1'] }, xzy: { x: ['0', '2'], z: ['0', 'y'], y: ['0', '1'] }, xyz: { x: ['0', '2'], y: ['z', '1'], z: ['0', '1'] } };
const boxB = (a, b, c) => Object.fromEntries(ORDERS.map((o) => [o, { x: ['0', a], y: ['0', b], z: ['0', c] }]));
const PRESETS = [
  { name: 'Tetrahedron: x', f: 'x', orders: tet, note: 'Exactly 1/24 in all six orders.', solid: 'Each order describes the solid x ≥ 0, y ≥ 0, z ≥ 0, x + y + z ≤ 1: for any order, the innermost variable runs from 0 to 1 minus the other two, which keeps the sum at most 1, and the outer ones from 0 to what is left.' },
  { name: 'A box: xyz', f: 'x*y*z', orders: boxB('1', '2', '3'), solid: 'Every order describes the same box: each variable has constant bounds.', note: 'Exactly 9/2 = (1/2)(2)(9/2): over a box the integral of a product is a product of integrals.' },
  { name: 'Under a paraboloid', f: '1', orders: { zyx: { z: ['0', '4 - x^2 - y^2'], y: ['-1', '1'], x: ['-1', '1'] }, zxy: { z: ['0', '4 - x^2 - y^2'], x: ['-1', '1'], y: ['-1', '1'] } }, solid: 'Both orders describe −1 ≤ x ≤ 1, −1 ≤ y ≤ 1, 0 ≤ z ≤ 4 − x² − y²: only the order of the two outer variables differs.', note: 'The volume under z = 4 − x² − y² over the square: exactly 40/3. With z outside, the bounds would need square roots and pieces, so only two orders are given.' },
  { name: 'A wedge: z', f: 'z', orders: wedge, note: 'Exactly 1/3 in all six orders.', solid: 'Each order describes 0 ≤ x ≤ 2, 0 ≤ z ≤ y ≤ 1: x is independent of the others, and 0 ≤ z ≤ y ≤ 1 reads 0 ≤ y ≤ 1, 0 ≤ z ≤ y with z inside, or 0 ≤ z ≤ 1, z ≤ y ≤ 1 with y inside.' },
  { name: 'Under z = 1 − x over a triangle', f: 'y', orders: { zyx: { z: ['0', '1 - x'], y: ['0', 'x'], x: ['0', '1'] }, zxy: { z: ['0', '1 - x'], x: ['y', '1'], y: ['0', '1'] } }, solid: 'Both orders describe 0 ≤ y ≤ x ≤ 1, 0 ≤ z ≤ 1 − x: the triangle 0 ≤ y ≤ x ≤ 1 read either way.', note: 'Exactly 1/24. The investigations ask for this solid with x innermost.' },
  { name: 'Exponential over the tetrahedron', f: 'exp(x + y + z)', orders: tet, solid: 'Each order describes the solid x ≥ 0, y ≥ 0, z ≥ 0, x + y + z ≤ 1 (as in the first example).', note: 'e/2 − 1 ≈ 0.359141, computed numerically: the integrand is not a polynomial.' },
];
let zB = [0, 1], F = null, fPoly = null, ord = 'zyx', bounds = JSON.parse(JSON.stringify(tet.zyx)), preset = PRESETS[0], fromPreset = true, region = null, res = {}, sliceK = 20, view = null, check = () => {}, lastByLearner = false;

$('#c3-order').innerHTML = ORDERS.map((o) => `<option value="${o}">${label(o)}</option>`).join('');
let form = boundsForm($('#c3-bounds'), { order: orderOf(ord), bounds, onChange: onBounds });
function onBounds(spec, { byLearner }) { bounds = spec.bounds; if (byLearner) { fromPreset = false; recompute(true); } }
const jobs = integrals({ status: $('#c3-status'), cancel: $('#c3-cancel'), onDone: (by, st) => { res = st.cancelled || st.failed ? {} : by; regionNotes(res.chk); readouts(); runCheck(); } });

function recompute(byLearner) {
  if ($('#c3-f').getAttribute('aria-invalid') === 'true') { jobs.invalid(); return; }
  lastByLearner = byLearner;
  if (!F) return;
  const p = parseRegion({ system: 'cartesian3', order: orderOf(ord), bounds });
  form.mark(p.error ? p.field : null);
  setText($('#c3-r-msg'), p.error || '');
  region = p.error ? null : p.region; res = {};
  if (!region) jobs.invalid();
  setText($('#c3-r-notes'), region ? 'Checking the region…' : '');   // the check runs with the integrals, off the page
  readouts();
  const items = [];
  if (region) {
    items.push({ key: 'chk', spec: { system: 'cartesian3', order: orderOf(ord), bounds }, check: true });
    items.push({ key: 'I', spec: { system: 'cartesian3', order: orderOf(ord), bounds }, f: $('#c3-f').value, opts: { tol: 1e-8 } });
    items.push({ key: 'V', spec: { system: 'cartesian3', order: orderOf(ord), bounds }, f: '1', opts: { tol: 1e-8, boundBudget: 6000 } });
  }
  if (preset && fromPreset) for (const o of Object.keys(preset.orders)) if (o !== ord) items.push({ key: `o:${o}`, spec: { system: 'cartesian3', order: orderOf(o), bounds: preset.orders[o] }, f: $('#c3-f').value, opts: { tol: 1e-8 } });
  if (region && items.length) jobs.run(items);
  $('#c3-orders-box').hidden = !(preset && fromPreset && Object.keys(preset.orders).length > 1);
  draw(); slice();
  writeHash({ f: $('#c3-f').value, o: ord, b: JSON.stringify(bounds), k: sliceK });
  runCheck();
}
function readouts() {
  setText($('#c3-int-name'), `∭ f dV, ${short(ord)}`);
  if (res.I) showResult($('#c3-int'), res.I, { name: 'The triple integral', hint: roundRegionHint(res.I, 'cartesian3', JSON.stringify(bounds)) }); else { showResult($('#c3-int'), null); setText($('#c3-int'), region ? '' : 'Fix the bounds above.'); }
  if (res.V) showResult($('#c3-vol'), res.V, { name: 'The volume', digits: 6, hint: res.I && res.I.kind === 'unresolved' ? '' : roundRegionHint(res.V, 'cartesian3', JSON.stringify(bounds)) }); else showResult($('#c3-vol'), null);
  ordersTable();
}
let tableFor = 0;   // 3C.2: the newest call; an older one that resumes after its exact comparison stops
async function ordersTable() {
  const mine = ++tableFor, el = $('#c3-orders'); if (!preset || !fromPreset) { el.innerHTML = ''; return; }
  const rows = [], vals = [];
  for (const o of Object.keys(preset.orders)) {
    const r = o === ord ? res.I : res[`o:${o}`];
    rows.push(`<tr><th scope="row">${esc(short(o))}</th><td>${esc(regionWords({ order: orderOf(o), bounds: preset.orders[o] }))}</td><td>${esc(r ? describeIntegral(r, { digits: 8 }) : 'calculating…')}</td></tr>`);
    if (r) vals.push(r);
  }
  let verdict = '';
  if (vals.length === Object.keys(preset.orders).length && vals.every((r) => r.kind === 'exact')) {
    const ks = await Promise.all(vals.map((r) => kpFrom(r.kp)));
    if (mine !== tableFor) return;
    verdict = ks.every((k) => k.sub(ks[0]).isZero()) ? `All ${vals.length} orders give exactly ${vals[0].text}.` : 'The orders do not all agree exactly: one description must be wrong.';
  } else if (vals.length === Object.keys(preset.orders).length && vals.every((r) => r.kind === 'exact' || r.kind === 'approx')) {
    const tol = vals.reduce((s, r) => s + (r.kind === 'approx' ? r.error.value : 0), 0), spread = Math.max(...vals.map((r) => r.value)) - Math.min(...vals.map((r) => r.value));
    verdict = spread <= 10 * tol + 1e-13 * Math.abs(vals[0].value) ? `All ${vals.length} orders agree to within their estimated errors (spread ≈ ${sig(spread, 2)}): evidence, computed independently in each order.` : `The orders differ by ≈ ${sig(spread, 3)}, more than their errors allow.`;
  }
  el.innerHTML = `<table class="c3-table"><caption>One solid, described in each order, each integral computed on its own</caption><thead><tr><th scope="col">Order</th><th scope="col">Bounds, outermost first</th><th scope="col">∭ f dV</th></tr></thead><tbody>${rows.join('')}</tbody></table><p class="la-help">${esc(preset.solid ? `Why these are the same solid: ${preset.solid} ` : '')}${esc(verdict)}</p>`;
}

// ---------------------------------------------------------------- the slice
function sliceAt() {
  const o = orderOf(ord), out = o[2], lo = region.lo[out].expr, hi = region.hi[out].expr;
  if (lo.t === 'n' && hi.t === 'n') { const q = lo.q.add(hi.q.sub(lo.q).mul(Q.of(sliceK, 40))); return { v: out, q, value: q.toNumber(), text: q.toString() }; }
  const a = S.toFloat(lo, {}), b = S.toFloat(hi, {}), v = a + (b - a) * sliceK / 40; return { v: out, q: null, value: v, text: `≈ ${sig(v, 4)}` };
}
function slice() {
  if (!region) { setText($('#c3-A'), ''); return; }
  const s = sliceAt(), o = orderOf(ord);
  setText($('#c3-slice-label'), `Slice at ${s.v} = ${s.text}`);
  setText($('#c3-A-name'), `∬ f over the slice ${s.v} = ${s.text}`);
  let text = 'not exact here (the integrand or the bounds are not polynomials); the slice is drawn, and the triple integral above is computed numerically';
  if (fPoly && s.q) {
    const V = (n) => P.Poly.variable(VARS, n), map = { x: V('x'), y: V('y'), z: V('z') }, iOut = VARS.indexOf(s.v), c = P.Poly.constant(VARS, P.KP.of(s.q));
    const b = o.slice(0, 2).map((v) => [P.fromSym(region.lo[v].expr, map, VARS), P.fromSym(region.hi[v].expr, map, VARS)]);
    if (b.every(([l, h]) => l.poly && h.poly)) {
      try {
        const val = P.iterated(fPoly.subst(iOut, c), o.slice(0, 2).map((v, i) => ({ var: v, lo: b[i][0].poly.subst(iOut, c), hi: b[i][1].poly.subst(iOut, c) })));
        if (val instanceof P.KP) text = `${val.text()}${/[π√/]/.test(val.text()) ? ` ≈ ${sig(val.toNumber(), 6)}` : ''} (exact): the integral of f over the cross-section. Integrating this over ${s.v} gives the triple integral.`;
      } catch (e) { /* too large: leave the note */ }
    }
  }
  setText($('#c3-A'), text);
  drawSlice();
}

// ---------------------------------------------------------------- drawing
let making = null;
async function draw() {
  if (!region) return;
  const m = mapper(region); let lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) for (let k = 0; k <= 8; k++) { const p = m([i / 8, j / 8, k / 8]).p; p.forEach((v, a) => { if (Number.isFinite(v)) { lo[a] = Math.min(lo[a], v); hi[a] = Math.max(hi[a], v); } }); }
  const pad = (a, b) => [a - (b - a) * 0.06 - 1e-6, b + (b - a) * 0.06 + 1e-6];
  const B = { x: pad(lo[0], hi[0]), y: pad(lo[1], hi[1]), z: pad(lo[2], hi[2]) }, key = JSON.stringify(B); zB = B.z; const span = Math.max(hi[0] - lo[0], hi[1] - lo[1], hi[2] - lo[2]);
  while (making) await making;
  if (!view || view.__win !== key) {
    making = (async () => { const reuse = view; view = null; view = await explorerView($('#c3-view'), { bounds: B, label: 'The solid and a slice through it', describe, axesOptions: { step: span > 6 ? 2 : span > 2.5 ? 1 : 0.5 } }, reuse); view.__win = key; view.on('backend', () => { faces(); drawSlice(); }); })();
    await making; making = null;
    await nextTask();   // 3C.1: the view's set-up and its meshes in separate tasks
  }
  faces(); drawSlice();
}
function faces() {
  if (!view || !region) return;
  for (let i = 0; i < 6; i++) view.remove(`face${i}`);
  solidFaces(region, { n: 20, colorAt: (q) => ramp(0.35 + 0.4 * ((q[2] - zB[0]) / (zB[1] - zB[0] || 1))), opacity: 0.55 }).forEach((mesh, i) => view.set(`face${i}`, mesh));
  view.describe();
}
function drawSlice() {
  if (!view || !region) return;
  const m = mapper(region), t = sliceK / 40;
  view.set('slice', paramSurface((s, u) => m([s, u, t]).p, [0, 1], [0, 1], 16, 16, { color: [0.76, 0.25, 0.05], opacity: 0.9, mesh: false }));
  view.describe();
}
function describe() {
  return region ? `The solid ${regionWords({ order: orderOf(ord), bounds })}, drawn from its bounding surfaces in translucent green-blue, with the orange cross-section at ${$('#c3-slice-label').textContent.replace('Slice at ', '')}. ${$('#c3-int').getAttribute('aria-label') || ''}` : '';
}

// ---------------------------------------------------------------- controls
$('#c3-order').addEventListener('change', () => {
  ord = $('#c3-order').value;
  bounds = preset && preset.orders[ord] && fromPreset ? JSON.parse(JSON.stringify(preset.orders[ord])) : Object.fromEntries(orderOf(ord).map((v) => [v, ['', '']]));
  form = boundsForm($('#c3-bounds'), { order: orderOf(ord), bounds, onChange: onBounds });
  if (!(preset && preset.orders[ord] && fromPreset)) announce(`Type the solid with ${ord[0]} innermost. This page does not convert typed bounds to another order.`);
  recompute(true);
});
$('#c3-slice').addEventListener('input', () => { sliceK = +$('#c3-slice').value; slice(); writeHash({ f: $('#c3-f').value, o: ord, b: JSON.stringify(bounds), k: sliceK }); });
chips($('#c3-presets'), PRESETS, (p) => {
  preset = p; fromPreset = true;
  if (!p.orders[ord]) ord = Object.keys(p.orders)[0];
  $('#c3-order').value = ord; bounds = JSON.parse(JSON.stringify(p.orders[ord]));
  form = boundsForm($('#c3-bounds'), { order: orderOf(ord), bounds, onChange: onBounds });
  input.set(p.f, false); announce(`${p.name}. ${p.note}`);
});
const input = expressionInput($('#c3-f'), { onInvalid: () => { jobs.invalid(); }, variables: VARS, msg: $('#c3-f-msg'), readAs: $('#c3-f-read'), onChange: (G, { byLearner }) => {
  F = G; const pp = P.fromSym(G.expr, { x: P.Poly.variable(VARS, 'x'), y: P.Poly.variable(VARS, 'y'), z: P.Poly.variable(VARS, 'z') }, VARS); fPoly = pp.poly || null;
  if (byLearner) fromPreset = false;
  recompute(byLearner);
} });
linkButton($('#c3-link'), $('#c3-link-status'));

// ---------------------------------------------------------------- investigations
const R3 = (o, b) => parseRegion({ system: 'cartesian3', order: orderOf(o), bounds: b }).region;
const TETRA2 = [R3('zyx', { z: ['0', '1 - x/2 - y'], y: ['0', '1 - x/2'], x: ['0', '2'] })], UNDER = [R3('zyx', { z: ['0', '1 - x'], y: ['0', 'x'], x: ['0', '1'] })];
const isRegion = (T) => region && sameRegion([region], T).same;
function notZeroOn() { if (!region) return false; const m = mapper(region), g = S.compileFloat(F, VARS); for (const u of [[0.3, 0.4, 0.5], [0.7, 0.2, 0.6], [0.5, 0.5, 0.5], [0.2, 0.8, 0.3]]) { const v = g(m(u).p); if (Number.isFinite(v) && v !== 0) return true; } return false; }
const positiveVolume = () => res.V && (res.V.kind === 'exact' || res.V.kind === 'approx') && res.V.value > 1e-9;
function runCheck() { check({}, lastByLearner); }
check = await setupInvestigations('triple-integrals', [
  { id: 'tetra-volume', title: 'A volume by integrating 1', when: () => !fromPreset && F && S.key(F.expr) === S.key(S.fromText('1', VARS).expr) && res.I && res.I.kind === 'exact' && res.I.text === '1/3' && isRegion(TETRA2) },
  { id: 'x-innermost', title: 'x on the inside', when: () => !fromPreset && ord[0] === 'x' && isRegion(UNDER) },
  { id: 'zero-integral', title: 'A real solid, a zero integral', when: () => !fromPreset && res.I && res.I.kind === 'exact' && res.I.text === '0' && positiveVolume() && notZeroOn() },
]);

// ---------------------------------------------------------------- a link
const H = readHash();
if (H.get('o') && ORDERS.includes(H.get('o'))) { ord = H.get('o'); $('#c3-order').value = ord; }
if (H.get('k') && /^\d+$/.test(H.get('k')) && +H.get('k') <= 40) { sliceK = +H.get('k'); $('#c3-slice').value = H.get('k'); }
if (H.get('b')) { try { const b = JSON.parse(H.get('b')); if (orderOf(ord).every((v) => Array.isArray(b[v]) && b[v].length === 2 && b[v].every((t) => typeof t === 'string' && t.length < 80))) { bounds = b; form = boundsForm($('#c3-bounds'), { order: orderOf(ord), bounds, onChange: onBounds }); preset = PRESETS.find((p) => p.orders[ord] && JSON.stringify(p.orders[ord]).replace(/\s/g, '') === JSON.stringify(b).replace(/\s/g, '')) || null; } } catch (e) { /* ignored */ } }
if (H.get('f')) { try { S.fromText(H.get('f'), VARS); fromPreset = !!preset; input.set(H.get('f'), false); } catch (e) { setText($('#c3-f-msg'), `The link's function could not be used: ${e.message}`); } }

// Explorer C2: iterated integrals and the order of integration (Milestone 3C). A region described with y inside
// (dy dx) or x inside (dx dy), in one or more pieces; the iterated integral in each order, computed independently
// (exact for polynomials, numerically otherwise); a check that two descriptions are the same region; one slice and its
// inner integral; and Fubini's counterexample, which the engine refuses and the page explains.
import * as S from '../calc/sym.js';
import { Q } from '../la/rational.js';
import * as P from '../calc/poly.js';
import { integrate as quad1 } from '../calc/quad.js';
import { sig } from '../calc/result.js';
import { parseRegion, mapper, sameRegion, describeIntegral } from '../calc/regions.js';
import { paramSurface, ramp, segments } from '../view3d/meshes.js';
import { $, explorerView, expressionInput, setText, setupInvestigations, announce, readHash, writeHash, linkButton, chips } from './explorer.js';
import { integrals, showResult, scaleBadge, roundRegionHint, boundsForm, tabs, esc, outline, fillPath, planeFrame, boxOf, pathOf, kpFrom, regionWords, grouped, nextTask } from './intkit.js';

const ORDERS = { yx: ['y', 'x'], xy: ['x', 'y'] };
const PRESETS = [
  { name: 'Between y = x² and y = x', f: 'x*y', yx: [{ y: ['x^2', 'x'], x: ['0', '1'] }], xy: [{ x: ['y', 'sqrt(y)'], y: ['0', '1'] }], note: 'Both orders give 1/24: exactly with y inside, numerically with x inside (√y is not a polynomial).', proof: 'If 0 ≤ x ≤ 1 and x² ≤ y ≤ x, then 0 ≤ y ≤ 1, and x² ≤ y with x ≥ 0 gives x ≤ √y; so y ≤ x ≤ √y. Conversely, if 0 ≤ y ≤ 1 and y ≤ x ≤ √y, then 0 ≤ x ≤ 1, and x ≤ √y gives x² ≤ y; so x² ≤ y ≤ x.' },
  { name: 'Easy one way: e^(x²)', f: 'exp(x^2)', yx: [{ y: ['0', 'x'], x: ['0', '1'] }], xy: [{ x: ['y', '1'], y: ['0', '1'] }], proof: 'Both descriptions say 0 ≤ y ≤ x ≤ 1.', note: 'With y inside, the inner integral is x·e^(x²), and the outer one (e − 1)/2. With x inside, the inner integral of e^(x²) has no elementary formula. Here both are computed numerically.' },
  { name: 'Quarter disc: x', f: 'x', yx: [{ y: ['0', 'sqrt(1 - x^2)'], x: ['0', '1'] }], xy: [{ x: ['0', 'sqrt(1 - y^2)'], y: ['0', '1'] }], note: 'Both orders give 1/3.', proof: 'Both describe x ≥ 0, y ≥ 0, x² + y² ≤ 1: for 0 ≤ x ≤ 1, 0 ≤ y ≤ √(1 − x²) means y ≥ 0 and x² + y² ≤ 1, and the same holds with x and y exchanged.' },
  { name: 'Two pieces one way', f: '1', yx: [{ y: ['x^2', '2 - x'], x: ['0', '1'] }], xy: [{ x: ['0', 'sqrt(y)'], y: ['0', '1'] }, { x: ['0', '2 - y'], y: ['1', '2'] }], note: 'The area is 7/6. With x inside, the right edge is √y for y up to 1 and 2 − y above, so that order needs two pieces.', proof: 'The region is 0 ≤ x ≤ 1, x² ≤ y ≤ 2 − x. Where y ≤ 1: since x ≥ 0, x² ≤ y means x ≤ √y, and then x ≤ 1 and y ≤ 2 − x hold automatically. Where 1 ≤ y ≤ 2: y ≤ 2 − x means x ≤ 2 − y, and then x ≤ 1 and x² ≤ 1 ≤ y hold automatically. The two pieces meet only along y = 1, which has no area.' },
  { name: 'A mistake: swapping the letters', f: 'x*y', yx: [{ y: ['x^2', 'x'], x: ['0', '1'] }], xy: [{ x: ['y^2', 'y'], y: ['0', '1'] }], note: 'Swapping x and y in the bounds describes the mirror image of the region, not the region itself. Here the values happen to agree (xy is symmetric), but the regions do not.', disproof: 'The point (1/2, 3/8) is in the region, since 1/4 ≤ 3/8 ≤ 1/2, but not in the swapped description, which needs y² ≤ x ≤ y and 1/2 > 3/8.' },
  { name: 'Fubini’s counterexample', f: '(x^2 - y^2)/(x^2 + y^2)^2', yx: [{ y: ['0', '1'], x: ['0', '1'] }], xy: [{ x: ['0', '1'], y: ['0', '1'] }], fubini: true, proof: 'Both descriptions are the unit square.', note: 'The two iterated integrals are π/4 and −π/4. Neither Fubini’s nor Tonelli’s theorem applies.' },
];
let F = null, f = null, fPoly = null, ord = 'yx', pieces = { yx: PRESETS[0].yx, xy: PRESETS[0].xy }, preset = PRESETS[0], fromPreset = true;
let parsed = { yx: [], xy: [] }, results = { yx: null, xy: null }, areas = { yx: null, xy: null }, sliceK = 20, view = null, check = () => {}, lastByLearner = false, zScale = 1, zRange = [0, 1];
const other = (o) => (o === 'yx' ? 'xy' : 'yx');
const orderName = (o) => (o === 'yx' ? 'dy dx' : 'dx dy');

// ---------------------------------------------------------------- the pieces' forms
function renderPieces() {
  const box = $('#c3-pieces'); box.innerHTML = '';
  pieces[ord].forEach((b, i) => {
    const wrap = document.createElement('fieldset'); wrap.className = 'c3-fs c3-piece';
    wrap.innerHTML = `<legend>${pieces[ord].length > 1 ? `Piece ${i + 1}` : 'The region'}</legend><div class="c3-pbounds"></div>${pieces[ord].length > 1 ? `<button type="button" class="kv-btn kv-btn--quiet la-btn-sm c3-remove">Remove piece ${i + 1}</button>` : ''}`;
    box.append(wrap);
    const form = boundsForm(wrap.querySelector('.c3-pbounds'), { order: ORDERS[ord], bounds: b, prefix: `c3-b${i}`, onChange: (spec, { byLearner }) => { pieces[ord][i] = spec.bounds; if (byLearner) { fromPreset = false; recompute(true); } } });
    wrap.__form = form;
    const rm = wrap.querySelector('.c3-remove');
    if (rm) rm.addEventListener('click', () => { pieces[ord].splice(i, 1); fromPreset = false; renderPieces(); recompute(true); announce(`Piece ${i + 1} removed.`); });
  });
  $('#c3-add').hidden = pieces[ord].length >= 3;
}
function parseAll(o) {
  const out = [], errs = [];
  pieces[o].forEach((b, i) => { const p = parseRegion({ system: 'cartesian2', order: ORDERS[o], bounds: b }); if (p.error) errs.push({ i, ...p }); else out.push(p.region); });
  return { regions: out, errs };
}

// ---------------------------------------------------------------- computing
// 3C.2: the sums over pieces are exact sums made after an await, so they are made into new objects, and a completion that
// resumes after the inputs have changed stops there: it never writes an older region's results over newer ones
let shown = 0;
const jobs = integrals({ status: $('#c3-status'), cancel: $('#c3-cancel'), onDone: async (by, st) => {
  const mine = ++shown;
  if (st.cancelled || st.failed) { results = { yx: null, xy: null }; sameFound = null; fubFound = null; showAll(); return; }
  const rs = { yx: null, xy: null }, ar = { yx: null, xy: null }, ps = { yx: parsed.yx.length, xy: parsed.xy.length }, ok = (o) => ps[o] && ps[o] === pieces[o].length;
  for (const o of ['yx', 'xy']) {
    rs[o] = ok(o) ? await combine(Array.from({ length: ps[o] }, (_, i) => by[`${o}:${i}`])) : null;
    ar[o] = ok(o) ? await combine(Array.from({ length: ps[o] }, (_, i) => by[`a${o}:${i}`])) : null;
    if (mine !== shown) return;
  }
  results = rs; areas = ar;
  sameFound = by.same && by.same.kind === 'same' ? by.same : null;
  fubFound = by.fub && by.fub.kind === 'fubini' ? by.fub : null;
  showAll(); runCheck();
} });
// the sum over pieces, in the result format of regions.js
async function combine(list) {
  if (!list.length || list.some((r) => !r)) return null;
  const bad = list.findIndex((r) => r.kind !== 'exact' && r.kind !== 'approx');
  if (bad >= 0) return { ...list[bad], reason: list.length > 1 ? `piece ${bad + 1}: ${list[bad].reason}` : list[bad].reason };
  if (list.length === 1) return list[0];
  if (list.every((r) => r.kind === 'exact')) {
    let t = P.ZERO; for (const r of list) t = t.add(await kpFrom(r.kp));
    return { kind: 'exact', value: t.toNumber(), text: t.text(), kp: t.toJSON(), method: list[0].method, validity: { region: weakestRegion(list) } };
  }
  // the pieces' interval bounds add up (an exact piece contributes its value; the decimal's rounding is far inside the
  // other pieces' widening); the sum is conditional if any piece's bound is
  const cert = list.every((r) => r.kind === 'exact' || r.bound) ? list.reduce((c, r) => [c[0] + (r.kind === 'exact' ? r.value : r.bound[0]), c[1] + (r.kind === 'exact' ? r.value : r.bound[1])], [0, 0]) : null;
  const ap = list.filter((r) => r.kind === 'approx');
  const regionV = weakestRegion(list), conditional = !!cert && (regionV.how === 'sampled' || ap.some((r) => r.edge));
  return { kind: 'approx', value: list.reduce((s, r) => s + r.value, 0), error: { kind: 'estimate', value: ap.reduce((s, r) => s + r.error.value, 0) }, bound: cert, conditional, validity: { region: regionV, integrand: { how: ap.some((r) => r.edge) ? 'sampled' : 'interval' } }, pieces: ap.reduce((s, r) => s + r.pieces, 0), evaluations: ap.reduce((s, r) => s + r.evaluations, 0), edge: ap.find((r) => r.edge) ? ap.find((r) => r.edge).edge : null, unsettled: ap.find((r) => r.unsettled) ? ap.find((r) => r.unsettled).unsettled : null, notExact: ap[0].notExact };
}
// the weakest of the pieces' region checks (regions.js: validity)
function weakestRegion(list) {
  const rank = { exact: 0, interval: 1, sampled: 2 }; let how = 'exact'; const sampled = [];
  for (const r of list) { const v = r.validity && r.validity.region; if (!v) { how = rank[how] < 1 ? 'interval' : how; continue; } if (rank[v.how] > rank[how]) how = v.how; sampled.push(...(v.sampled || [])); }
  return { how, sampled };
}
async function recompute(byLearner) {
  if ($('#c3-f').getAttribute('aria-invalid') === 'true') { jobs.invalid(); return; }
  lastByLearner = byLearner; shown++;   // a completion still on its way is for older inputs
  if (!F) return;
  const msgs = [];
  for (const o of ['yx', 'xy']) {
    const { regions, errs } = parseAll(o); parsed[o] = regions;
    if (o === ord) {
      const forms = [...document.querySelectorAll('.c3-piece')];
      forms.forEach((w, i) => { const e = errs.find((x) => x.i === i); if (w.__form) w.__form.mark(e ? e.field : null); });
      for (const e of errs) msgs.push(`${pieces[o].length > 1 ? `Piece ${e.i + 1}: ` : ''}${e.error}`);
    }
  }
  setText($('#c3-r-msg'), msgs.join(' '));
  results = { yx: null, xy: null }; areas = { yx: null, xy: null }; sameFound = null; fubFound = null; showAll();
  const items = [];
  if (isFubini()) items.push({ key: 'fub', fubini: preset.f });
  if (parsed.yx.length && parsed.xy.length && parsed.yx.length === pieces.yx.length && parsed.xy.length === pieces.xy.length) {
    const specs = (o) => pieces[o].map((b) => ({ system: 'cartesian2', order: ORDERS[o], bounds: b }));
    items.push({ key: 'same', same: { a: specs('yx'), b: specs('xy') } });
  }
  for (const o of ['yx', 'xy']) {
    if (!parsed[o].length || parsed[o].length !== pieces[o].length) continue;
    pieces[o].forEach((b, i) => {
      items.push({ key: `${o}:${i}`, spec: { system: 'cartesian2', order: ORDERS[o], bounds: b }, f: $('#c3-f').value, opts: { tol: 1e-9 } });
      items.push({ key: `a${o}:${i}`, spec: { system: 'cartesian2', order: ORDERS[o], bounds: b }, f: '1', opts: { tol: 1e-10, boundBudget: 4000 } });
    });
  }
  if (items.length && !msgs.length) jobs.run(items); else jobs.invalid();
  drawMap(); await nextTask(); slice(); await nextTask(); await draw3d();   // 3C.1: three tasks, not one
  writeHash({ f: $('#c3-f').value, o: ord, yx: JSON.stringify(pieces.yx), xy: JSON.stringify(pieces.xy), k: sliceK });
  runCheck();
}
function showAll() {
  setText($('#c3-int-name'), `∬ f dA, ${orderName(ord)}`); setText($('#c3-int2-name'), `The other order, ${orderName(other(ord))}`);
  const r1 = results[ord], r2 = results[other(ord)];
  if (r1) showResult($('#c3-int'), r1, { name: `The integral, ${orderName(ord)}`, hint: roundRegionHint(r1, 'cartesian2', JSON.stringify(pieces[ord])) }); else { showResult($('#c3-int'), null); setText($('#c3-int'), parsed[ord].length === pieces[ord].length ? '' : 'Fix the bounds above.'); }
  if (r2) showResult($('#c3-int2'), r2, { name: `The integral, ${orderName(other(ord))}` });
  else { showResult($('#c3-int2'), null); setText($('#c3-int2'), pieces[other(ord)].length && parsed[other(ord)].length === pieces[other(ord)].length ? '' : `Not described yet: open the ${orderName(other(ord))} tab and type the region with ${other(ord) === 'xy' ? 'x' : 'y'} inside. This page does not reverse typed bounds for you.`); }
  compare();
  fubiniBox();
}
// the comparison of the two descriptions (sameRegion in regions.js) is made with the integrals, in the worker
let lastSame = null, sameFound = null;
async function compare() {
  const el = $('#c3-cmp'), mine = shown; lastSame = null;
  const A = parsed.yx, B = parsed.xy;
  if (!A.length || !B.length || A.length !== pieces.yx.length || B.length !== pieces.xy.length) { setText(el, 'Describe the region in both orders to compare them.'); return; }
  const same = sameFound;
  if (!same) { setText(el, ''); return; }
  lastSame = same;
  // an example's two descriptions are compared in words, with a proof; typed ones on test points, as evidence
  const ex = preset && fromPreset ? preset : null;
  if (!same.same) {
    setText(el, `Different regions. ${ex && ex.disproof ? `${ex.disproof} ` : ''}On the test points: ${grouped(same.differ)} of ${grouped(same.tested)} are in one description and not the other; for example (${sig(same.mismatch.point[0], 3)}, ${sig(same.mismatch.point[1], 3)}) is ${same.mismatch.inA ? `inside the dy dx description${same.mismatch.inA > 1 ? ` (${same.mismatch.inA} times)` : ''}` : 'outside the dy dx description'} but ${same.mismatch.inB ? `inside the dx dy one${same.mismatch.inB > 1 ? ` (${same.mismatch.inB} times)` : ''}` : 'outside the dx dy one'}, well away from both edges. One such point is enough to show the descriptions differ, so the two integrals need not agree.`);
    return;
  }
  const a1 = areas.yx, a2 = areas.xy;
  let areaText = '';
  if (a1 && a2 && (a1.kind === 'exact' || a1.kind === 'approx') && (a2.kind === 'exact' || a2.kind === 'approx')) {
    const tol = (a1.kind === 'approx' ? a1.error.value : 0) + (a2.kind === 'approx' ? a2.error.value : 0) + 1e-12 * Math.max(1, Math.abs(a1.value));
    areaText = Math.abs(a1.value - a2.value) <= 10 * tol ? ` and their areas agree (${a1.kind === 'exact' ? a1.text : `≈ ${sig(a1.value, 8)}`})` : `, but their areas differ (${sig(a1.value, 8)} and ${sig(a2.value, 8)}), so a sliver must differ between the test points`;
  }
  let t = ex && ex.proof
    ? `The same region, proved for this example: ${ex.proof} The test points agree: each of ${grouped(same.tested)} is in both descriptions or in neither${areaText}.`
    : `No difference found: each of ${grouped(same.tested)} test points is in both descriptions or in neither${areaText}. That is evidence that they describe the same region, not a proof: a sliver thinner than the spacing of the points could still differ.`;
  const r1 = results.yx, r2 = results.xy;
  if (r1 && r2 && (r1.kind === 'exact' || r1.kind === 'approx') && (r2.kind === 'exact' || r2.kind === 'approx')) {
    if (r1.kind === 'exact' && r2.kind === 'exact') t += (await kpFrom(r1.kp)).sub(await kpFrom(r2.kp)).isZero() ? ' The two iterated integrals are exactly equal.' : ' The two iterated integrals differ exactly, so the descriptions cannot be of the same region (or f is not integrable).';
    else {
      const tol = (r1.kind === 'approx' ? r1.error.value : 0) + (r2.kind === 'approx' ? r2.error.value : 0), d = Math.abs(r1.value - r2.value);
      t += d <= 10 * tol + 1e-14 * Math.abs(r1.value) ? ` The two iterated integrals agree to within their estimated errors (difference ≈ ${sig(d, 2)}): numerical agreement, not a proof that they are equal.` : ` The two iterated integrals differ by ≈ ${sig(d, 3)}, more than their estimated errors allow.`;
    }
    // Fubini: the theorem, its hypothesis, and how far the hypothesis was established here
    const sampled = [r1, r2].some((r) => r.kind === 'approx' && r.edge);
    t += ' Fubini’s theorem: if f is continuous on a closed, bounded region (more generally, if ∬|f| is finite), both iterated integrals equal the double integral.';
    t += sampled
      ? ' Here f was shown to be defined, so continuous, inside the region, but only checked at sample points in thin pieces along its edge; if it holds there too, the theorem says the two integrals are equal.'
      : ` Here f was shown to be defined, so continuous, on the whole closed region, so the theorem applies${ex && ex.proof ? ', and the two integrals are equal: the computed values illustrate it' : ' to each description; if they are the same region, the two integrals are equal'}.`;
  }
  if (mine !== shown) return;   // the inputs changed while the exact comparison was made
  setText(el, t);
}
// the slices are integrated in the worker (intcalc.js: fubiniSlices), with the integrals
let fubFound = null;
const isFubini = () => !!(preset && preset.fubini && F && S.key(F.expr) === S.key(S.fromText(preset.f, ['x', 'y']).expr));
function fubiniBox() {
  const box = $('#c3-fubini');
  if (!isFubini()) { box.hidden = true; return; }
  box.hidden = false;
  const num = (v) => (Number.isFinite(v) ? `≈ ${esc(sig(v, 6))}` : 'being computed…');
  box.innerHTML = `<p><b>Fubini’s counterexample.</b> The engine does not compute ∬ f dA here: f is not defined at (0, 0), a corner of the square, so the double integral is improper. Being improper alone would not settle anything (many improper integrals converge), but this one fails absolutely: in polar coordinates |f| = |cos 2θ|/r², so near the corner ∬ |f| dA = ∫ |cos 2θ| dθ · ∫ dr/r, which is infinite. One integral at a time, the two orders still give numbers, and they disagree:</p><ul><li>dy dx: the inner integral is 1/(1 + x²) for every x &gt; 0 (from ∂/∂y [y/(x² + y²)] = f), and ∫₀¹ dx/(1 + x²) = <b>π/4</b> ≈ 0.785398. Numerically, slice by slice: ${num(fubFound && fubFound.yx)}.</li><li>dx dy: by the same steps with x and y exchanged, <b>−π/4</b>. Numerically: ${num(fubFound && fubFound.xy)}.</li></ul><p class="la-help">The numerical values come from 800 slices, each integrated adaptively (each inner integral is proper for x &gt; 0); the outer integral is improper at 0, so they illustrate the exact values and do not replace them. Neither Fubini’s theorem (∬ |f| dA is infinite) nor Tonelli’s (f takes both signs) applies.</p>`;
}

// ---------------------------------------------------------------- one slice
function outerRange(o) {
  const v = ORDERS[o][1], lo = [], hi = [];
  for (const R of parsed[o]) { lo.push(R.lo[v]); hi.push(R.hi[v]); }
  if (!lo.length) return null;
  const L = lo.reduce((a, b) => (S.toFloat(b.expr, {}) < S.toFloat(a.expr, {}) ? b : a)), U = hi.reduce((a, b) => (S.toFloat(b.expr, {}) > S.toFloat(a.expr, {}) ? b : a));
  return { L, U, l: S.toFloat(L.expr, {}), u: S.toFloat(U.expr, {}) };
}
function sliceValue(o) {   // the outer variable's value at the slider: exact when the outer range's ends are rational
  const R = outerRange(o); if (!R) return null;
  if (R.L.expr.t === 'n' && R.U.expr.t === 'n') { const q = R.L.expr.q.add(R.U.expr.q.sub(R.L.expr.q).mul(Q.of(sliceK, 40))); return { q, value: q.toNumber(), text: q.toString() }; }
  const v = R.l + (R.u - R.l) * sliceK / 40; return { q: null, value: v, text: `≈ ${sig(v, 4)}` };
}
function slice() {
  const o = ord, inner = ORDERS[o][0], outerV = ORDERS[o][1], s = sliceValue(o);
  setText($('#c3-slice-label'), `Slice at ${outerV} = ${s ? s.text : '…'}`);
  setText($('#c3-A-name'), `Inner integral at ${outerV} = ${s ? s.text : '…'}`);
  const el = $('#c3-A');
  if (!s || !F) { setText(el, ''); return; }
  const parts = [];
  let exactSum = P.ZERO, allExact = true, numSum = 0, bad = null;
  for (const R of parsed[o]) {
    const lo = S.toFloat(R.lo[outerV].expr, {}), hi = S.toFloat(R.hi[outerV].expr, {});
    if (s.value < lo - 1e-12 || s.value > hi + 1e-12) continue;
    const env = { [outerV]: s.q ? S.num(s.q) : S.num(Q.parse(String(s.value))) };
    const g = S.subst(R.lo[inner].expr, env), h = S.subst(R.hi[inner].expr, env);
    const gv = S.toFloat(g, {}), hv = S.toFloat(h, {});
    parts.push([gv, hv]);
    const vars = ['x', 'y'];
    const gp = P.fromSym(g, {}, vars), hp = P.fromSym(h, {}, vars);
    if (fPoly && s.q && gp.poly && hp.poly) {
      const sub = fPoly.subst(vars.indexOf(outerV), P.Poly.constant(vars, P.KP.of(s.q)));
      const A = sub.definite(vars.indexOf(inner), gp.poly, hp.poly).constantValue();
      if (A) { exactSum = exactSum.add(A); numSum += A.toNumber(); continue; }
    }
    allExact = false;
    const G = { expr: S.subst(F.expr, env), conditions: F.conditions.map((c) => ({ ...c, expr: S.subst(c.expr, env) })), variables: [inner] };
    const r = quad1(G, gv, hv, { tol: 1e-10 });
    if (r.kind === 'approx' || r.kind === 'exact') numSum += r.value; else bad = r;
  }
  const word = inner === 'y' ? 'dy' : 'dx';
  if (!parts.length) setText(el, `This slice misses the region.`);
  else if (bad) setText(el, `not computed: ${describeIntegral({ kind: 'unresolved', reason: bad.reason })}`);
  else setText(el, `∫ f ${word} from ${inner} = ${parts.map(([a, b]) => `${sig(a, 4)} to ${sig(b, 4)}`).join(' and ')}: ${allExact ? `${exactSum.text()}${/[π√/]/.test(exactSum.text()) ? ` ≈ ${sig(numSum, 6)}` : ''} (exact)` : `≈ ${sig(numSum, 8)} (numerical, adaptive quadrature)`}. This is the area of the slice of the solid at ${outerV} = ${s.text}.`);
  el.dataset.value = String(numSum);
  sliceDraw = { parts, s, o };
  drawStrip(); curtain();
}
let sliceDraw = null;

// ---------------------------------------------------------------- drawings
// 3C.1: the slice is drawn on its own layer, so moving the slider does not redraw the region
let mapFrame = null;
function drawStrip() {
  const g = document.getElementById('c3-strip-g');
  if (!g || !mapFrame) return;
  let s = '';
  if (sliceDraw && sliceDraw.o === ord) {
    const v = sliceDraw.s.value;
    for (const [a, b] of sliceDraw.parts) {
      const p1 = ord === 'yx' ? [v, a] : [a, v], p2 = ord === 'yx' ? [v, b] : [b, v], [x1, y1] = mapFrame.T(p1), [x2, y2] = mapFrame.T(p2);
      s += `<path class="c3-strip" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke-width="6"/>`;
    }
  }
  g.innerHTML = s;
}
function drawMap() {
  const svg = $('#c3-map'), regs = parsed[ord];
  if (!regs.length) { svg.innerHTML = '<title id="c3-map-t">The region (not drawn: fix the bounds)</title>'; setText($('#c3-map-d'), ''); return; }
  const outs = regs.map((R) => outline(R)), fr = planeFrame(boxOf(outs.flat()));
  let s = `<title id="c3-map-t">The region in the xy-plane, described ${orderName(ord)}</title>${fr.svg}`;
  for (const R of regs) { const d = fillPath(R, fr.T); s += `<path class="c3-region-fill" d="${d}"/>${fr.texPath(d, 'region')}`; }
  for (const o of outs) for (const pts of o) s += `<path class="c3-region-edge" d="${pathOf(pts, fr.T)}"/>`;
  svg.innerHTML = `${s}<g id="c3-strip-g"></g>`;
  mapFrame = fr; drawStrip();
  setText($('#c3-map-d'), `The region (green), seen from above: ${pieces[ord].map((b, i) => `${pieces[ord].length > 1 ? `piece ${i + 1}: ` : ''}${regionWords({ order: ORDERS[ord], bounds: b })}`).join('; ')}. The orange segment is the slice. The region is hatched, so it can be told from the slice without colour.`);
}
let making = null;
async function draw3d() {
  const regs = parsed[ord]; if (!regs.length || !F) return;
  const ms = regs.map(mapper), pts = [];
  let lo = 0, hi = 0;
  for (const m of ms) for (let i = 0; i <= 12; i++) for (let j = 0; j <= 12; j++) { const p = m([i / 12, j / 12]).p, z = f(p); pts.push(p); if (Number.isFinite(z)) { lo = Math.min(lo, z); hi = Math.max(hi, z); } }
  if (hi - lo < 1e-9) hi = lo + 1;
  const bx = boxOf([pts]), side = Math.max(bx.x[1] - bx.x[0], bx.y[1] - bx.y[0]);
  let k = 1; while ((hi - lo) * k > 1.5 * side && k > 2 ** -10) k /= 2; while ((hi - lo) * k < side / 4 && k < 4) k *= 2;
  zScale = k; zRange = [lo, hi];
  const pad = (a, b) => [a - (b - a) * 0.05 - 1e-6, b + (b - a) * 0.05 + 1e-6];
  const bounds = { x: pad(bx.x[0], bx.x[1]), y: pad(bx.y[0], bx.y[1]), z: pad(lo * k, hi * k) }, key = JSON.stringify(bounds);
  while (making) await making;
  if (!view || view.__win !== key) {
    making = (async () => { const reuse = view; view = null; view = await explorerView($('#c3-view'), { bounds, label: 'The surface z = f(x, y) over the region, with one slice', describe, axesOptions: { step: side > 6 ? 2 : side > 2.5 ? 1 : 0.5 } }, reuse); view.__win = key; view.on('backend', () => { surfaces(); curtain(); }); })();
    await making; making = null;
    await nextTask();   // 3C.1: the view's set-up and its meshes in separate tasks
  }
  surfaces(); curtain();
}
function surfaces() {
  if (!view) return;
  const regs = parsed[ord], k = zScale;
  for (let i = 0; i < 3; i++) { view.remove(`surf${i}`); view.remove(`floor${i}`); }
  regs.forEach((R, i) => {
    const m = mapper(R);
    view.set(`surf${i}`, paramSurface((u, v) => { const p = m([u, v]).p, z = f(p); return [p[0], p[1], Number.isFinite(z) ? z * k : NaN]; }, [0, 1], [0, 1], 28, 28, { colorAt: (q) => ramp((q[2] / k - zRange[0]) / (zRange[1] - zRange[0])), opacity: 0.8, mesh: false }));
    const segs = []; for (const pts of outline(R, 80)) for (let j = 0; j + 1 < pts.length; j++) segs.push([[...pts[j], 0], [...pts[j + 1], 0]]);
    view.set(`floor${i}`, segments(segs, { color: [0.04, 0.42, 0.31] }));
  });
  const note = k === 1 ? '' : `Heights are drawn at ${k < 1 ? `1/${1 / k} of` : `${k} times`} their size, so that the picture fits; the numbers are not scaled.`;
  setText($('#c3-notes'), note);
  scaleBadge($('#c3-view .v3d-stage'), k);
  view.describe();
}
function curtain() {
  if (!view) return;
  view.remove('curtain0'); view.remove('curtain1');
  if (!sliceDraw || sliceDraw.o !== ord) return;
  const v = sliceDraw.s.value, k = zScale;
  sliceDraw.parts.forEach(([a, b], i) => {
    view.set(`curtain${i}`, paramSurface((s, t) => { const w = a + (b - a) * s, p = ord === 'yx' ? [v, w] : [w, v], z = f(p); return [p[0], p[1], Number.isFinite(z) ? t * z * k : NaN]; }, [0, 1], [0, 1], 24, 2, { color: [0.76, 0.25, 0.05], opacity: 0.85, mesh: false }));
  });
  view.describe();
}
function describe() {
  if (!F) return '';
  return `The surface z = ${S.pretty(F.expr)} above the region (outlined in green on the floor)${zScale !== 1 ? `, heights drawn at ${zScale < 1 ? `1/${1 / zScale} of` : `${zScale} times`} their size` : ''}. The orange curtain is the slice at ${$('#c3-slice-label').textContent.replace('Slice at ', '')}: its area is the inner integral, ${$('#c3-A').textContent}`;
}

// ---------------------------------------------------------------- controls
const tabCtl = tabs(['#c3-tab-yx', '#c3-tab-xy'], $('#c3-order-panel'), (k) => { ord = k === 0 ? 'yx' : 'xy'; if (!pieces[ord].length) pieces[ord] = [ord === 'yx' ? { y: ['', ''], x: ['', ''] } : { x: ['', ''], y: ['', ''] }]; renderPieces(); recompute(true); });
$('#c3-add').addEventListener('click', () => { const last = pieces[ord][pieces[ord].length - 1]; pieces[ord].push(JSON.parse(JSON.stringify(last))); fromPreset = false; renderPieces(); recompute(true); announce(`Piece ${pieces[ord].length} added: a copy of the last one; change its bounds.`); });
$('#c3-slice').addEventListener('input', () => { sliceK = +$('#c3-slice').value; slice(); runCheck(true); writeHash({ f: $('#c3-f').value, o: ord, yx: JSON.stringify(pieces.yx), xy: JSON.stringify(pieces.xy), k: sliceK }); });
chips($('#c3-presets'), PRESETS, (p) => {
  preset = p; fromPreset = true; $('#c3-fubini').dataset.done = '';
  pieces = { yx: JSON.parse(JSON.stringify(p.yx)), xy: JSON.parse(JSON.stringify(p.xy)) };
  renderPieces(); input.set(p.f, false);
  announce(`${p.name}. ${p.note}`);
});
renderPieces();
const input = expressionInput($('#c3-f'), { onInvalid: () => { shown++; jobs.invalid(); }, variables: ['x', 'y'], msg: $('#c3-f-msg'), readAs: $('#c3-f-read'), onChange: (G, { byLearner }) => {
  F = G; f = S.compileFloat(G);
  const pp = P.fromSym(G.expr, { x: P.Poly.variable(['x', 'y'], 'x'), y: P.Poly.variable(['x', 'y'], 'y') }, ['x', 'y']); fPoly = pp.poly || null;
  if (byLearner) fromPreset = false;
  recompute(byLearner);
} });
linkButton($('#c3-link'), $('#c3-link-status'));

// ---------------------------------------------------------------- investigations
const target = (o, b) => parseRegion({ system: 'cartesian2', order: ORDERS[o], bounds: b }).region;
const TRI = [target('yx', { y: ['0', 'x'], x: ['0', '1'] })], TENT = [target('xy', { x: ['y', '2 - y'], y: ['0', '1'] })];
// a coarser grid than the page's comparison (61 × 61 test points): enough to tell the target region from a different one
const matches = (o, T) => parsed[o].length && parsed[o].length === pieces[o].length && sameRegion(parsed[o], T, { n: 61 }).same;
function runCheck(byLearner = lastByLearner) { check({}, byLearner); }
check = await setupInvestigations('iterated-integrals', [
  { id: 'turn-triangle', title: 'Turn a triangle around', when: () => !fromPreset && matches('xy', TRI) },
  { id: 'two-pieces', title: 'Two pieces', when: () => !fromPreset && pieces.yx.length >= 2 && matches('yx', TENT) },
  { id: 'fubini-slice', title: 'A slice of the counterexample', when: () => preset && preset.fubini && ord === 'yx' && sliceK === 20 && F && S.key(F.expr) === S.key(S.fromText(preset.f, ['x', 'y']).expr) && Math.abs(+$('#c3-A').dataset.value - 0.8) < 1e-6 },
]);

// ---------------------------------------------------------------- a link
const H = readHash();
const okPieces = (o, t) => { try { const v = JSON.parse(t); return Array.isArray(v) && v.length >= 1 && v.length <= 3 && v.every((b) => ORDERS[o].every((w) => Array.isArray(b[w]) && b[w].length === 2 && b[w].every((s) => typeof s === 'string' && s.length < 80))) ? v : null; } catch (e) { return null; } };
if (H.get('yx') && okPieces('yx', H.get('yx'))) pieces.yx = okPieces('yx', H.get('yx'));
if (H.get('xy') && okPieces('xy', H.get('xy'))) pieces.xy = okPieces('xy', H.get('xy'));
if (H.get('o') === 'xy') { ord = 'xy'; tabCtl.select(1); }
if (H.get('k') && /^\d+$/.test(H.get('k')) && +H.get('k') <= 40) { sliceK = +H.get('k'); $('#c3-slice').value = H.get('k'); }
renderPieces();
if (H.get('f')) { try { S.fromText(H.get('f'), ['x', 'y']); preset = PRESETS.find((p) => p.f.replace(/\s/g, '') === H.get('f').replace(/\s/g, '')) || null; fromPreset = true; input.set(H.get('f'), false); } catch (e) { setText($('#c3-f-msg'), `The link's function could not be used: ${e.message}`); } }
else recompute(false);

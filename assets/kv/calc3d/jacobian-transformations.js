// Explorer C6: the Jacobian and changes of variables (Milestone 3C, flagship). A map T(u, v) = (x, y) on a rectangle
// D: the image of D's grid and of a small square, whose area approaches |det J|·h² as the square shrinks; the sign of
// det J on all of D, with how each fact was shown (proved throughout, an orientation change detected at two points,
// or singular points without one; "fold" only for the example whose fold is established); a
// test of whether T is one-to-one; and the change of variables formula, with |det J|, over D, compared for the
// examples with the integral computed directly over T(D). Linear maps link to Linearia's determinants explorer.
import * as S from '../calc/sym.js';
import { Q } from '../la/rational.js';
import * as P from '../calc/poly.js';
import { valueAt } from '../calc/evaluate.js';
import { sig, describe as describeResult } from '../calc/result.js';
import { decide } from '../calc/regions.js';
import { compileEnclosure } from '../calc/enclose.js';
import { sampleGraph, contours } from '../calc/sample.js';
import { det2 } from '../la/det3math.js';
import { link as laLink } from '../la/share.js';
import { $, setText, setupInvestigations, announce, readHash, writeHash, linkButton, chips, readNumber } from './explorer.js';
import { integrals, showResult, esc, planeFrame, boxOf, pathOf } from './intkit.js';
import { mapOf, squareImage, onUnit as unitOf, inD as inDom } from './intcalc.js';

const UV = ['u', 'v'];
const PRESETS = [
  { name: 'Polar coordinates', x: 'u*cos(v)', y: 'u*sin(v)', d: ['0', '1', '0', '2pi'], p: ['1/2', 'pi/4'], image: { system: 'cartesian2', order: ['y', 'x'], bounds: { y: ['-sqrt(1 - x^2)', 'sqrt(1 - x^2)'], x: ['-1', '1'] } }, note: 'det J = u (that is r): the r of dA = r dr dθ. T(D) is the unit disc, area π.', injective: 'One-to-one except on the edge of D, a set of zero area: (u, v) is the polar description of T(u, v), unique for u > 0 and 0 ≤ v < 2π (all points with u = 0 map to the origin, and v = 0 and v = 2π give the same points).' },
  { name: 'Polar, twice around', x: 'u*cos(v)', y: 'u*sin(v)', d: ['0', '1', '0', '4pi'], p: ['1/2', 'pi/4'], image: { system: 'cartesian2', order: ['y', 'x'], bounds: { y: ['-sqrt(1 - x^2)', 'sqrt(1 - x^2)'], x: ['-1', '1'] } }, note: 'Not one-to-one: every point of the disc is covered twice, so ∬|det J| = 2π, twice the area.', injective: false, twice: 'Not one-to-one, exactly: (u, v) and (u, v + 2π) map to the same point for every 0 ≤ v ≤ 2π, so every point of the disc other than the centre has two preimages.' },
  { name: 'A linear map', x: '2u + v', y: 'u + 3v', d: ['0', '1', '0', '1'], p: ['1/2', '1/2'], note: 'det J = 5 everywhere: the unit square becomes a parallelogram of area exactly 5.', injective: 'One-to-one, proved: a linear map with det ≠ 0 is invertible.' },
  { name: 'A reflection and a stretch', x: 'v', y: '2u', d: ['0', '1', '0', '1'], p: ['1/2', '1/2'], note: 'det J = −2: areas double, and orientation is reversed.', injective: 'One-to-one, proved: a linear map with det ≠ 0 is invertible.' },
  { name: 'A fold: (u, v²)', x: 'u', y: 'v^2', d: ['-1', '1', '-1', '1'], p: ['1/2', '1/2'], image: { system: 'cartesian2', order: ['y', 'x'], bounds: { y: ['0', '1'], x: ['-1', '1'] } }, fold: true, note: 'det J = 2v changes sign on v = 0: T folds the square along v = 0 onto [−1, 1] × [0, 1], covering it twice.', injective: false, twice: 'Not one-to-one, exactly: (u, v) and (u, −v) map to the same point, so every point of [−1, 1] × (0, 1] has two preimages.' },
  { name: 'Singular, no fold: (u³, v)', x: 'u^3', y: 'v', d: ['-1', '1', '0', '1'], p: ['1/2', '1/2'], image: { system: 'cartesian2', order: ['y', 'x'], bounds: { y: ['0', '1'], x: ['-1', '1'] } }, note: 'det J = 3u² is 0 on u = 0 but never negative: T is one-to-one, and ∬|det J| = 2, the area of T(D).', injective: 'One-to-one, proved: u ↦ u³ is strictly increasing, so T(u, v) = (u³, v) determines u and v.' },
  { name: 'Squaring: (u² − v², 2uv)', x: 'u^2 - v^2', y: '2u*v', d: ['0', '1', '0', '1'], p: ['1/2', '1/2'], note: 'Complex squaring, z ↦ z²: det J = 4(u² + v²), zero only at the corner (0, 0). The square becomes a region bounded by parabolas, with area exactly 8/3.', injective: 'One-to-one, proved: in polar form z ↦ z² doubles the angle, and the angles of the square lie in [0, π/2], which doubling sends one-to-one onto [0, π].' },
];
let imgFrame = null, Tx = null, Ty = null, tx = null, ty = null, detF = null, detf = null, J = null, D = null, preset = PRESETS[0], fromPreset = true, H = 8, res = {}, info = {}, check = () => {}, lastByLearner = false;

// ---------------------------------------------------------------- reading
function readT() {
  try {
    const T = mapOf($('#c3-x').value, $('#c3-y').value);   // intcalc.js: the same reading as the worker's
    $('#c3-x').removeAttribute('aria-invalid'); $('#c3-y').removeAttribute('aria-invalid');
    setText($('#c3-T-read'), `Read as T(u, v) = (${S.pretty(T.X.expr)}, ${S.pretty(T.Y.expr)}); det J = ${S.pretty(T.det.expr)}.`);
    setText($('#c3-T-msg'), '');
    return T;
  } catch (e) { setText($('#c3-T-msg'), e.message); return null; }
}
function readD() {
  const ids = ['#c3-u0', '#c3-u1', '#c3-v0', '#c3-v1'], v = ids.map((id, i) => readNumber($(id).value, { name: `${i < 2 ? 'u' : 'v'} ${i % 2 ? 'to' : 'from'}` }));
  ids.forEach((id, i) => (v[i].error ? $(id).setAttribute('aria-invalid', 'true') : $(id).removeAttribute('aria-invalid')));
  const bad = v.find((r) => r.error); if (bad) return { error: bad.error };
  if (!(v[1].value > v[0].value) || !(v[3].value > v[2].value)) return { error: 'Each upper end must be greater than the lower end' };
  if (v[1].value - v[0].value > 20 || v[3].value - v[2].value > 20) return { error: 'Keep the sides of D at most 20 long' };
  return { u: [v[0], v[1]], v: [v[2], v[3]], texts: v.map((r) => r.text) };
}
// u in [0,1]² → (u, v) in D, as expressions (for decide) and as numbers
const inD = (s, t) => inDom(D, s, t);
const onUnit = (expr) => unitOf(expr, D);

// ---------------------------------------------------------------- recomputing
// 3C.1: two stages in the worker. First the sign of det J and the overlap search (which decide whether |det J| can be
// replaced by ±det J), then the integrals. The maps, the point and the square are drawn at once, before either.
let stage = 0, jacKey = null, jacFacts = null;   // the last sign and overlap search, and the T and D they were for
const takeFacts = (j) => { if (j && j.kind === 'jacobian') { info.sign = j.sign.kind; info.signInfo = j.sign; info.overlap = j.overlap; info.N = j.N; } else { info.sign = 'unresolved'; info.signInfo = { kind: 'unresolved' }; info.overlap = null; info.N = 32; } };
const jobs = integrals({ status: $('#c3-status'), cancel: $('#c3-cancel'), onDone: (by, st) => {
  if (stage === 1 && !st.cancelled && !st.failed && by.jac) {
    stage = 2; jacFacts = by.jac; takeFacts(by.jac);
    signOfDet(); injectivity(); markOverlap(); runJobs(); runCheck();
    return;
  }
  if (stage === 1) {   // cancelled or failed before the sign was decided
    setText($('#c3-sign'), st.cancelled ? 'Not decided: the calculation was cancelled.' : 'Not decided: the calculation failed.');
    setText($('#c3-inj'), '');
  }
  stage = 0; res = st.cancelled || st.failed ? {} : by; integralsShow(); runCheck();
} });
function recompute(byLearner) {
  lastByLearner = byLearner;
  const T = readT(), d = readD();
  setText($('#c3-D-msg'), d.error || '');
  if (!T || d.error) { clearAll(); return; }
  Tx = T.X; Ty = T.Y; D = d; J = T.d; detF = T.det;
  tx = S.compileFloat(Tx); ty = S.compileFloat(Ty); detf = S.compileFloat(detF);
  info = {}; res = {};
  // T must be defined, with its derivatives, on all of D
  const conds = detF.conditions.map((c) => ({ rel: c.rel, expr: onUnit(c.expr), why: S.describeCondition(c) }));
  if (conds.length) {
    const r = decide(conds, 2);
    if (r.verdict === 'meets') { const [u, v] = inD(...r.witness.u); setText($('#c3-T-msg'), `T or its derivatives are not defined at (u, v) ≈ (${sig(u, 4)}, ${sig(v, 4)}), a point of D (they need ${r.witness.why}). Choose a smaller D or another map.`); clearAll(); return; }
    if (r.verdict === 'unresolved') { setText($('#c3-T-msg'), 'It could not be decided whether T and its derivatives are defined on all of D.'); clearAll(); return; }
  }
  // the sign and the overlap search depend only on T and D: when only f or the point changed, the last ones are kept
  // (and their texts are not announced again)
  const key = JSON.stringify([$('#c3-x').value, $('#c3-y').value, D.texts]), known = key === jacKey && jacFacts;
  if (!known) { jacKey = key; jacFacts = null; setText($('#c3-sign'), 'Deciding the sign of det J on D…'); setText($('#c3-inj'), 'Searching for points of D that T sends to the same place…'); }
  for (const id of ['#c3-absint', '#c3-sgnint', '#c3-fint', '#c3-direct']) showResult($(id), null);
  setText($('#c3-once'), '');
  if (known) takeFacts(jacFacts);
  point(); drawAll(); linear();
  if (known) { stage = 2; signOfDet(); injectivity(); runJobs(); }
  else { stage = 1; jobs.run([{ key: 'jac', jacobian: { x: $('#c3-x').value, y: $('#c3-y').value, d: D.texts } }]); }
  writeHash({ x: $('#c3-x').value, y: $('#c3-y').value, d: D.texts, p: [$('#c3-pu').value, $('#c3-pv').value], h: H, f: $('#c3-f').value });
  runCheck();
}
function clearAll() { jobs.invalid(); stage = 0; for (const id of ['#c3-J', '#c3-det', '#c3-sq', '#c3-sign', '#c3-inj', '#c3-once', '#c3-lin']) setText($(id), ''); for (const id of ['#c3-absint', '#c3-sgnint', '#c3-fint', '#c3-direct']) showResult($(id), null); $('#c3-dom').innerHTML = ''; $('#c3-img').innerHTML = ''; }

// ---------------------------------------------------------------- the sign of det J on D, decided with enclosures
function signOfDet() {
  const r = info.signInfo, at = (p) => `(${sig(p[0], 3)}, ${sig(p[1], 3)})`;
  const how = (h) => (h === 'exact' ? 'proved exactly' : 'proved with interval arithmetic');
  const named = !!(preset && fromPreset && preset.fold);   // the fold is established for this example, not for typed maps
  const text = {
    positive: `det J > 0 on all of D (${how(r.how)}): T keeps orientation everywhere and has no singular points.`,
    negative: `det J < 0 on all of D (${how(r.how)}): T reverses orientation everywhere and has no singular points.`,
    changes: r.kind === 'changes' ? `Orientation change detected: det J is negative at (u, v) ≈ ${at(r.neg)} and positive at ${at(r.pos)}${r.exact ? ' (both signs computed exactly, at rational points beside these)' : ` (det J ≈ ${sig(r.negVal, 3)} and ${sig(r.posVal, 3)} there, computed in floating point)`}. So det J is 0 somewhere between them, and T is not one-to-one on D: a continuously differentiable one-to-one map of a rectangle keeps one orientation. ${named ? 'Here T folds the square along v = 0, where det J = 2v is 0.' : 'Where det J changes sign, T may fold, as the (u, v²) example does; this page does not prove a fold for a typed map.'}` : '',
    'singular+': `det J ≥ 0 on D${r.proved ? ` (${how(r.how)})` : ', shown by interval arithmetic except in thin cells where det J is near 0, which were checked at sample points only (not proved)'}, and it reaches 0${r.zero ? ` near ${at(r.zero)}` : ''}: singular points. ${r.proved ? 'Orientation never changes.' : 'No change of orientation was found.'} A zero of det J alone does not make T fold: u ↦ u³ is one-to-one.`,
    'singular-': `det J ≤ 0 on D${r.proved ? ` (${how(r.how)})` : ', shown by interval arithmetic except in thin cells where det J is near 0, which were checked at sample points only (not proved)'}, and it reaches 0${r.zero ? ` near ${at(r.zero)}` : ''}: singular points. ${r.proved ? 'Orientation never changes.' : 'No change of orientation was found.'}`,
    zero: 'det J is identically 0, as an expression: T squashes D onto a curve or a point, so T(D) has area 0 and every integral with |det J| is 0.',
    unresolved: 'The sign of det J on D could not be decided with interval arithmetic.',
  }[r.kind];
  setText($('#c3-sign'), text);
}

// ---------------------------------------------------------------- one-to-one? A grid of cells and their images
function injectivity() {
  const N = info.N || 32, found = info.overlap;
  const known = preset && fromPreset ? preset : null;
  const parts = [];
  if (known && known.injective === false) parts.push(known.twice);
  else if (known && known.injective) parts.push(known.injective);
  if (found) parts.push(`Numerically detected overlap: (u, v) ≈ (${sig(found.a[0], 4)}, ${sig(found.a[1], 4)}) and (${sig(found.b[0], 4)}, ${sig(found.b[1], 4)}) both map to (x, y) ≈ (${sig(found.x[0], 4)}, ${sig(found.x[1], 4)}), to within about 10⁻⁹ (found on a grid of ${N} × ${N} cells, then refined by Newton's method: a numerical result, not a proof that the two preimages are exactly distinct).`);
  else if (!(known && known.injective)) parts.push(`No overlap was found among the images of ${N} × ${N} cells: evidence that T is one-to-one on D, not a proof${info.sign === 'changes' ? '; but det J changes sign, which already shows that T is not one-to-one (the overlap may be thinner than the grid)' : ''}.`);
  else parts.push(`No overlap was found among the images of ${N} × ${N} cells, as expected.`);
  if (!(known && known.injective !== undefined) && info.sign === 'changes' && found) parts.push('With the change of orientation above, T is not one-to-one on D (proved by the orientation change, illustrated by the overlap).');
  setText($('#c3-inj'), parts.join(' '));
}

// ---------------------------------------------------------------- at one point
function point() {
  const pu = readNumber($('#c3-pu').value, { name: 'u₀' }), pv = readNumber($('#c3-pv').value, { name: 'v₀' });
  setText($('#c3-p-msg'), pu.error || pv.error || '');
  if (pu.error || pv.error) return;
  info.p = [pu.value, pv.value];
  const pt = { u: pu.text, v: pv.text }, cell = (e) => describeResult(valueAt({ expr: e.expr, conditions: e.conditions, variables: UV }, pt));
  setText($('#c3-J'), `[[${cell(J[0][0])}, ${cell(J[0][1])}], [${cell(J[1][0])}, ${cell(J[1][1])}]]`);
  const dv = valueAt(detF, pt); info.det = dv;
  setText($('#c3-det'), `${describeResult(dv)}${dv.kind === 'exact' || dv.kind === 'approx' ? (dv.value > 0 ? ': positive, so T keeps the order of the square’s corners' : dv.value < 0 ? ': negative, so T reverses the order of the square’s corners (the orange square’s first corner, marked, is followed by the others clockwise)' : ': zero, so the square is squashed flat to first order') : ''}`);
  // the image of the square of side h centred at the point, measured from its outline (256 points)
  const sq = (h) => squareImage({ tx, ty }, info.p, h);
  const h = 1 / H, s = sq(h), d = Number.isFinite(dv.value) ? dv.value : NaN;
  info.square = s;
  setText($('#c3-sq'), `Area ≈ ${sig(Math.abs(s.signed), 5)} (measured from its outline${s.signed < 0 ? ', traced clockwise: orientation reversed' : ''}), while |det J|·h² ≈ ${sig(Math.abs(d) * h * h, 5)} with h = 1/${H}: ratio ${sig(Math.abs(s.signed) / (h * h), 5)}, close to |det J(u₀, v₀)| ≈ ${sig(Math.abs(d), 5)}.`);
  $('#c3-shrink').innerHTML = `<table class="c3-table"><caption>The image of a square of side h centred at (u₀, v₀): its area divided by h², which approaches |det J(u₀, v₀)| ≈ ${esc(sig(Math.abs(d), 6))}</caption><thead><tr><th scope="col">h</th><th scope="col">area of the image (from its outline)</th><th scope="col">area / h²</th></tr></thead><tbody>${[2, 4, 8, 16, 32, 64, 128].map((k) => { const r = sq(1 / k); return `<tr><th scope="row">1/${k}</th><td>${esc(sig(Math.abs(r.signed), 6))}</td><td>${esc(sig(Math.abs(r.signed) * k * k, 7))}</td></tr>`; }).join('')}</tbody></table>`;
}
// linear maps: the matrix exactly, its determinant by Linearia's own det2, and a link to the determinants explorer
function linear() {
  const vars = UV, pu = P.Poly.variable(vars, 'u'), pv = P.Poly.variable(vars, 'v');
  const px = P.fromSym(Tx.expr, { u: pu, v: pv }, vars).poly, py = P.fromSym(Ty.expr, { u: pu, v: pv }, vars).poly;
  const coef = (p, e) => { const c = p.terms.get(e); return c ? (c.isRational() ? c.rational() : null) : Q.ZERO; };
  const isLin = (p) => p && [...p.terms.keys()].every((k) => k.split(',').reduce((s, e) => s + +e, 0) <= 1) && [...p.terms.values()].every((c) => c.isRational());
  if (!(isLin(px) && isLin(py))) { info.linear = null; setText($('#c3-lin'), 'This map is not linear (or affine): its Jacobian matrix changes from point to point, so the area factor does too.'); return; }
  const M = [[coef(px, '1,0'), coef(px, '0,1')], [coef(py, '1,0'), coef(py, '0,1')]], det = det2(M[0][0], M[0][1], M[1][0], M[1][1]);
  info.linear = { M, det };
  const href = laLink('/linear-algebra/determinants-volume/', { matrix: [[M[0][0], M[0][1], Q.ZERO], [M[1][0], M[1][1], Q.ZERO], [Q.ZERO, Q.ZERO, Q.ONE]] });
  $('#c3-lin').innerHTML = `${esc(`Linear (plus a shift): J = [[${M[0].map((q) => q.toString()).join(', ')}], [${M[1].map((q) => q.toString()).join(', ')}]] at every point, det J = ${det.toString()} exactly (Linearia's own determinant), so every region's area is multiplied by ${det.abs().toString()}.`)}${href ? ` <a href="${esc(href)}">The same matrix in Linearia's determinants explorer</a>, with a third row and column for z (the unit cube's volume is the square's area).` : ''}`;
}

// ---------------------------------------------------------------- integrals over D, in the worker
function runJobs() {
  // f(T(u, v)) |det J| as an integrand in u and v, written with x and y for the worker's Cartesian system
  let F; try { F = S.fromText($('#c3-f').value, ['x', 'y']); setText($('#c3-f-msg'), ''); } catch (e) { setText($('#c3-f-msg'), e.message); jobs.invalid(); stage = 0; return; }
  // |det J| is replaced by ±det J only where its sign is proved (then the integral can be exact); otherwise |det J| stays
  const proved = info.signInfo && (info.sign === 'positive' || info.sign === 'negative' || info.sign === 'zero' || info.signInfo.proved);
  const absDet = proved && (info.sign === 'positive' || info.sign === 'singular+' || info.sign === 'zero') ? detF.expr : proved && (info.sign === 'negative' || info.sign === 'singular-') ? S.neg(detF.expr) : S.fn('abs', detF.expr);
  const comp = (e) => S.subst(S.subst(e, { x: Tx.expr, y: Ty.expr }), {});
  const rename = (e) => S.subst(e, { u: S.variable('x'), v: S.variable('y') });
  const spec = { system: 'cartesian2', order: ['y', 'x'], bounds: { y: [D.texts[2], D.texts[3]], x: [D.texts[0], D.texts[1]] } };
  const text = (e) => S.text(rename(e));
  const items = [
    { key: 'abs', spec, f: text(absDet), opts: { tol: 1e-9 } },
    { key: 'sgn', spec, f: text(detF.expr), opts: { tol: 1e-9 } },
    { key: 'f', spec, f: text(S.mul(comp(F.expr), absDet)), opts: { tol: 1e-9 } },
  ];
  if (preset && fromPreset && preset.image) items.push({ key: 'direct', spec: preset.image, f: $('#c3-f').value, opts: { tol: 1e-9 } });
  items.push({ key: 'once', area: { x: $('#c3-x').value, y: $('#c3-y').value, d: D.texts } });
  jobs.run(items);
  setText($('#c3-once'), '');
}
function integralsShow() {
  setText($('#c3-once'), res.once && res.once.kind === 'area' ? `≈ ${sig(res.once.value, 4)} (measured from a 400 × 400 picture of the images of 128 × 128 cells, each drawn with straight sides: approximate, and the same however many times T covers a point)` : '');
  showResult($('#c3-absint'), res.abs || null, { name: 'The integral of |det J| over D' });
  if (res.abs) $('#c3-absint').insertAdjacentHTML('beforeend', `<span class="c3-rnotes">For a continuously differentiable T this is the area of T(D) with each point counted once for each of its preimages in D (the area formula)${info.overlap || info.sign === 'changes' ? ': here some points are counted more than once' : ''}.</span>`);
  showResult($('#c3-sgnint'), res.sgn || null, { name: 'The integral of det J over D, without the absolute value' });
  if (res.sgn) $('#c3-sgnint').insertAdjacentHTML('beforeend', `<span class="c3-rnotes">Without the absolute value: ${info.sign === 'positive' || info.sign === 'singular+' || info.sign === 'zero' ? 'the same, since det J ≥ 0 here' : info.sign === 'changes' ? 'parts where T reverses orientation count negatively, so this is not an area' : 'negative where T reverses orientation, so this is not an area'}.</span>`);
  showResult($('#c3-fint'), res.f || null, { name: 'The change of variables integral' });
  if (res.direct) {
    showResult($('#c3-direct'), res.direct, { name: 'The integral over T(D), computed directly' });
    const a = res.f, b = res.direct;
    if (a && ['exact', 'approx'].includes(a.kind) && ['exact', 'approx'].includes(b.kind)) {
      const tol = (a.kind === 'approx' ? a.error.value : 0) + (b.kind === 'approx' ? b.error.value : 0), d = Math.abs(a.value - b.value);
      $('#c3-direct').insertAdjacentHTML('beforeend', `<span class="c3-rnotes">${esc(d <= 10 * tol + 1e-12 * Math.abs(b.value) ? `The two sides agree to within their estimated errors (difference ≈ ${sig(d, 2)}), each computed on its own: consistent with the change of variables formula, which needs T continuously differentiable and one-to-one except on a set of zero area.` : `The two sides differ: ∬_D f(T)|det J| = ${sig(a.value, 6)} and ∬_{T(D)} f = ${sig(b.value, 6)}, a ratio of ${sig(a.value / b.value, 4)}. ${info.overlap || info.sign === 'changes' ? 'T covers part of T(D) more than once, and the left side counts each point once for each preimage (the area formula), so the formula for one-to-one maps does not apply as it stands.' : 'If T is one-to-one, check that T(D) is described correctly.'}`)}</span>`);
    }
  } else { showResult($('#c3-direct'), null); setText($('#c3-direct'), preset && fromPreset && preset.image ? '' : 'Not computed: a direct description of T(D) is given only for some examples.'); }
}

// ---------------------------------------------------------------- drawing
function drawAll() {
  const dom = $('#c3-dom'), img = $('#c3-img');
  const fr = planeFrame({ x: [D.u[0].value, D.u[1].value], y: [D.v[0].value, D.v[1].value] });
  const L = 12, lines = [];
  for (let k = 0; k <= L; k++) { const a = [], b = []; for (let m = 0; m <= 96; m++) { a.push(inD(k / L, m / 96)); b.push(inD(m / 96, k / L)); } lines.push(a, b); }
  const [pu, pv] = info.p || inD(0.5, 0.5), h = 1 / H, sqc = [[pu - h / 2, pv - h / 2], [pu + h / 2, pv - h / 2], [pu + h / 2, pv + h / 2], [pu - h / 2, pv + h / 2]];
  // det J = 0, with folds (sign change, decided by enclosures on both sides) and singular curves without one
  const G = sampleGraph(detf, { x: [D.u[0].value, D.u[1].value], y: [D.v[0].value, D.v[1].value] }, 96, { domain: detF });
  const segs = contours(detf, G, [0])[0], enc = compileEnclosure(detF.expr, UV), dlt = 0.012 * Math.max(D.u[1].value - D.u[0].value, D.v[1].value - D.v[0].value);
  const kinds = segs.map(([a, b]) => {
    const m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], t = [b[0] - a[0], b[1] - a[1]], len = Math.hypot(...t) || 1, n = [-t[1] / len, t[0] / len];
    const side = (s) => { const c = [m[0] + s * n[0] * dlt, m[1] + s * n[1] * dlt], E = enc([[c[0] - dlt / 3, c[0] + dlt / 3], [c[1] - dlt / 3, c[1] + dlt / 3]]); return !E ? 0 : E[0] > 0 ? 1 : E[1] < 0 ? -1 : 0; };
    const s1 = side(1), s2 = side(-1);
    return s1 && s2 ? (s1 !== s2 ? 'fold' : 'sing') : 'unknown';
  });
  const segPath = (k, T) => segs.filter((_, i) => kinds[i] === k).map(([a, b]) => `M${T(a).map((v) => v.toFixed(1)).join(' ')}L${T(b).map((v) => v.toFixed(1)).join(' ')}`).join('');
  info.curves = { fold: kinds.filter((k) => k === 'fold').length, sing: kinds.filter((k) => k === 'sing').length, unknown: kinds.filter((k) => k === 'unknown').length };
  const domD = `${pathOf([inD(0, 0), inD(1, 0), inD(1, 1), inD(0, 1)], fr.T)}Z`;
  let s = `<title id="c3-dom-t">The domain D in the (u, v) plane</title>${fr.svg}<path class="c3-region-fill" d="${domD}"/>${fr.texPath(domD, 'region')}`;
  s += `<path class="c3-level" d="${lines.map((l) => pathOf(l, fr.T)).join('')}" stroke-opacity="0.5"/>`;
  { const fd = segPath('fold', fr.T); s += `${fd ? `<path class="c3-foldcase" d="${fd}"/><path class="c3-fold" d="${fd}"/>` : ''}<path class="c3-jsing" d="${segPath('sing', fr.T)}"/><path class="c3-level" d="${segPath('unknown', fr.T)}"/>`; }
  s += `<path class="c3-region-edge" d="${pathOf([inD(0, 0), inD(1, 0), inD(1, 1), inD(0, 1), inD(0, 0)], fr.T)}"/>`;
  { const d = `${pathOf(sqc, fr.T)}Z`, c = fr.T([(sqc[0][0] + sqc[2][0]) / 2, (sqc[0][1] + sqc[2][1]) / 2]);
    // 3C.4 (D5): sqc runs anticlockwise in (u, v), so the square in D always carries the anticlockwise arrow; the
    // image carries the arrow of its own signed area, which is how a reversed orientation shows without colour.
    s += `<path class="c3-cellhalo" d="${d}"/><path class="c3-cellsq" d="${d}"/>${fr.texPath(d, 'cell')}`
      + `<circle class="c3-com" cx="${fr.T(sqc[0])[0].toFixed(1)}" cy="${fr.T(sqc[0])[1].toFixed(1)}" r="5"/>`
      + `<text class="c3-turn" x="${c[0].toFixed(1)}" y="${(c[1] + 8).toFixed(1)}" text-anchor="middle">↺</text>`; }
  s += `<text class="c3-tick" x="390" y="392" text-anchor="end">u</text><text class="c3-tick" x="6" y="14">v</text>`;
  dom.innerHTML = s;
  setText($('#c3-dom-d'), `D: u from ${D.texts[0]} to ${D.texts[1]}, v from ${D.texts[2]} to ${D.texts[3]}, with a 12 × 12 grid and the orange square of side 1/${H} around (u₀, v₀); its first corner is marked and the arrow ↺ shows that its boundary is traced anticlockwise. D is hatched; the square is cross-hatched.${info.curves.fold ? ' Thick red line in a white casing: where det J = 0 and changes sign.' : ''}${info.curves.sing ? ' Thin purple dotted line: where det J = 0 without changing sign.' : ''}`);
  // the image
  const Tp = (p) => [tx(p), ty(p)], iLines = lines.map((l) => l.map(Tp)), edge = [0, 1, 2, 3].flatMap((k) => Array.from({ length: 97 }, (_, m) => inD(...[[m / 96, 0], [1, m / 96], [1 - m / 96, 1], [0, 1 - m / 96]][k]))).map(Tp);
  const fr2 = planeFrame(boxOf([edge, ...iLines]));
  const ok = (l) => l.filter((p) => p.every(Number.isFinite));
  let t = `<title id="c3-img-t">The image T(D) in the (x, y) plane</title>${fr2.svg}`;
  // 3C.1: T(D) filled in D's colour, one translucent piece per grid cell, so that a part of the plane covered twice
  // shows darker (where T is not one-to-one)
  const cellImg = [];
  for (let a = 0; a < L; a++) for (let b = 0; b < L; b++) { const ring = []; for (let q = 0; q < 4; q++) for (let m = 0; m < 6; m++) { const w = m / 6, [s0, t0] = [[w, 0], [1, w], [1 - w, 1], [0, 1 - w]][q]; ring.push(Tp(inD((a + s0) / L, (b + t0) / L))); } if (ring.every((p) => p.every(Number.isFinite))) cellImg.push(`${pathOf(ring, fr2.T)}Z`); }
  t += `<g class="c3-imgcells">${cellImg.map((d) => `<path class="c3-imgcell" d="${d}"/>`).join('')}</g>`;
  t += `<path class="c3-level" d="${iLines.map((l) => pathOf(ok(l), fr2.T)).join('')}" stroke-opacity="0.55"/><path class="c3-region-edge" d="${pathOf(ok(edge), fr2.T)}"/>`;
  { const fd = segPath('fold', (p) => fr2.T(Tp(p))); t += `${fd ? `<path class="c3-foldcase" d="${fd}"/><path class="c3-fold" d="${fd}"/>` : ''}<path class="c3-jsing" d="${segPath('sing', (p) => fr2.T(Tp(p)))}"/>`; }
  if (info.square) {
    const pts = ok(info.square.pts), d = `${pathOf(pts, fr2.T)}Z`;
    t += `<path class="c3-cellhalo" d="${d}"/><path class="c3-cellsq" d="${d}"/>${fr2.texPath(d, 'cell')}`;
    const c0 = Tp(sqc[0]); if (c0.every(Number.isFinite)) t += `<circle class="c3-com" cx="${fr2.T(c0)[0].toFixed(1)}" cy="${fr2.T(c0)[1].toFixed(1)}" r="5"/>`;
    // the way the image of the square is traced: from its own signed area, the same number the readout reports
    if (pts.length && Number.isFinite(info.square.signed) && info.square.signed !== 0) {
      let [sx, sy] = [0, 0]; for (const p of pts) { sx += p[0]; sy += p[1]; }
      const c = fr2.T([sx / pts.length, sy / pts.length]);
      if (c.every(Number.isFinite)) t += `<text class="c3-turn" x="${c[0].toFixed(1)}" y="${(c[1] + 8).toFixed(1)}" text-anchor="middle">${info.square.signed < 0 ? '↻' : '↺'}</text>`;
    }
  }
  imgFrame = fr2;
  if (info.overlap) { const q = fr2.T(info.overlap.x); t += `<circle class="c3-dom-hole" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="8"/>`; }
  t += `<text class="c3-tick" x="390" y="392" text-anchor="end">x</text><text class="c3-tick" x="6" y="14">y</text>`;
  img.innerHTML = t;
  imgDescribe();
}

function imgDescribe() {
  if (!info.curves) return;
  setText($('#c3-img-d'), `T(D) in the (x, y) plane: filled in D's green, one translucent piece for the image of each grid cell, so that a part of the plane covered more than once looks darker; the images of the grid lines (grey), of D's edge (green), and of the orange cross-hatched square, with the image of its first corner marked. The arrow in that square shows which way its boundary is traced: ↺ anticlockwise where T keeps orientation, ↻ clockwise where T reverses it.${info.curves.fold ? (preset && fromPreset && preset.fold ? ' Red dash-and-dot line: the image of the fold (across it, T reverses orientation).' : ' Thick red line in a white casing: the image of the curve where det J changes sign (T reverses orientation across it).') : ''}${info.curves.sing ? ' Thin purple dotted line: the image of the curve where det J = 0 without changing sign.' : ''}${info.overlap ? ' The red ring marks a point covered twice.' : ''} ${$('#c3-sq').textContent}`);
}
// the point covered twice, when the worker's search finds one after the maps were drawn
function markOverlap() {
  if (!info.overlap || !imgFrame) return;
  const q = imgFrame.T(info.overlap.x), svg = $('#c3-img'), NS = 'http://www.w3.org/2000/svg';
  if (svg.querySelector('.c3-dom-hole')) return;
  const c = document.createElementNS(NS, 'circle'); c.setAttribute('class', 'c3-dom-hole'); c.setAttribute('cx', q[0].toFixed(1)); c.setAttribute('cy', q[1].toFixed(1)); c.setAttribute('r', '8');
  svg.appendChild(c); imgDescribe();
}

// ---------------------------------------------------------------- controls
const ALLIDS = ['#c3-x', '#c3-y', '#c3-u0', '#c3-u1', '#c3-v0', '#c3-v1', '#c3-pu', '#c3-pv', '#c3-f'];
let timer = null;
for (const id of ALLIDS) {
  $(id).addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => { if (!['#c3-pu', '#c3-pv', '#c3-f'].includes(id)) fromPreset = false; recompute(true); }, 400); });
  $(id).addEventListener('change', () => { clearTimeout(timer); if (!['#c3-pu', '#c3-pv', '#c3-f'].includes(id)) fromPreset = false; recompute(true); });
}
$('#c3-h').addEventListener('change', () => { H = +$('#c3-h').value; point(); drawAll(); announce($('#c3-sq').textContent); });
chips($('#c3-presets'), PRESETS, (p) => {
  preset = p; fromPreset = true;
  $('#c3-x').value = p.x; $('#c3-y').value = p.y; ['#c3-u0', '#c3-u1', '#c3-v0', '#c3-v1'].forEach((id, i) => { $(id).value = p.d[i]; }); $('#c3-pu').value = p.p[0]; $('#c3-pv').value = p.p[1];
  recompute(false); announce(`${p.name}. ${p.note}`);
});
linkButton($('#c3-link'), $('#c3-link-status'));

// ---------------------------------------------------------------- investigations
const isPresetMap = () => PRESETS.some((p) => [p.x, p.y].every((t, i) => { try { return S.key(S.fromText(t, UV).expr) === S.key((i ? Ty : Tx).expr); } catch (e) { return false; } }));
function runCheck() { check({}, lastByLearner); }
check = await setupInvestigations('jacobian-transformations', [
  { id: 'flip', title: 'Turn a square over', when: () => !fromPreset && info.det && (info.det.kind === 'exact' || info.det.kind === 'approx') && info.det.value < 0 && !isPresetMap() },
  { id: 'fold', title: 'Change the orientation', when: () => !fromPreset && info.sign === 'changes' && !isPresetMap() },
  { id: 'singular', title: 'Singular, without an orientation change', when: () => !fromPreset && (info.sign === 'singular+' || info.sign === 'singular-') && !isPresetMap() },
]);

// ---------------------------------------------------------------- a link
const Hh = readHash();
for (const [k, id] of [['x', '#c3-x'], ['y', '#c3-y'], ['f', '#c3-f']]) if (Hh.get(k)) $(id).value = Hh.get(k);
if (Hh.get('d') && Hh.get('d').split(',').length === 4) Hh.get('d').split(',').forEach((t, i) => { $(['#c3-u0', '#c3-u1', '#c3-v0', '#c3-v1'][i]).value = t; });
if (Hh.get('p') && Hh.get('p').split(',').length === 2) Hh.get('p').split(',').forEach((t, i) => { $(['#c3-pu', '#c3-pv'][i]).value = t; });
if (Hh.get('h') && ['2', '4', '8', '16', '32'].includes(Hh.get('h'))) { H = +Hh.get('h'); $('#c3-h').value = Hh.get('h'); }
if (Hh.get('x')) preset = PRESETS.find((p) => p.x.replace(/\s/g, '') === $('#c3-x').value.replace(/\s/g, '') && p.y.replace(/\s/g, '') === $('#c3-y').value.replace(/\s/g, '') && p.d.every((t, i) => t === $(['#c3-u0', '#c3-u1', '#c3-v0', '#c3-v1'][i]).value)) || null;
recompute(false);

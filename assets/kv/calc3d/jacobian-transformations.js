// Explorer C6: the Jacobian and changes of variables (Milestone 3C, flagship). A map T(u, v) = (x, y) on a rectangle
// D: the image of D's grid and of a small square, whose area approaches |det J|·h² as the square shrinks; the sign of
// det J on all of D decided with interval arithmetic (preserved, reversed, singular without a fold, or a fold); a
// test of whether T is one-to-one; and the change of variables formula, with |det J|, over D, compared for the
// examples with the integral computed directly over T(D). Linear maps link to Linearia's determinants explorer.
import * as S from '../calc/sym.js';
import { Q } from '../la/rational.js';
import * as P from '../calc/poly.js';
import { valueAt } from '../calc/evaluate.js';
import { sig, describe as describeResult } from '../calc/result.js';
import { decide, pythagoras } from '../calc/regions.js';
import { compileEnclosure } from '../calc/enclose.js';
import { sampleGraph, contours } from '../calc/sample.js';
import { det2 } from '../la/det3math.js';
import { link as laLink } from '../la/share.js';
import { $, setText, setupInvestigations, announce, readHash, writeHash, linkButton, chips, readNumber } from './explorer.js';
import { integrals, showResult, esc, planeFrame, boxOf, pathOf } from './intkit.js';

const UV = ['u', 'v'];
const PRESETS = [
  { name: 'Polar coordinates', x: 'u*cos(v)', y: 'u*sin(v)', d: ['0', '1', '0', '2pi'], p: ['1/2', 'pi/4'], image: { system: 'cartesian2', order: ['y', 'x'], bounds: { y: ['-sqrt(1 - x^2)', 'sqrt(1 - x^2)'], x: ['-1', '1'] } }, note: 'det J = u (that is r): the r of dA = r dr dθ. T(D) is the unit disc, area π.' },
  { name: 'Polar, twice around', x: 'u*cos(v)', y: 'u*sin(v)', d: ['0', '1', '0', '4pi'], p: ['1/2', 'pi/4'], image: { system: 'cartesian2', order: ['y', 'x'], bounds: { y: ['-sqrt(1 - x^2)', 'sqrt(1 - x^2)'], x: ['-1', '1'] } }, note: 'Not one-to-one: every point of the disc is covered twice, so ∬|det J| = 2π, twice the area.' },
  { name: 'A linear map', x: '2u + v', y: 'u + 3v', d: ['0', '1', '0', '1'], p: ['1/2', '1/2'], note: 'det J = 5 everywhere: the unit square becomes a parallelogram of area exactly 5.' },
  { name: 'A reflection and a stretch', x: 'v', y: '2u', d: ['0', '1', '0', '1'], p: ['1/2', '1/2'], note: 'det J = −2: areas double, and orientation is reversed.' },
  { name: 'A fold: (u, v²)', x: 'u', y: 'v^2', d: ['-1', '1', '-1', '1'], p: ['1/2', '1/2'], image: { system: 'cartesian2', order: ['y', 'x'], bounds: { y: ['0', '1'], x: ['-1', '1'] } }, note: 'det J = 2v changes sign on v = 0: T folds the square onto [−1, 1] × [0, 1], covering it twice.' },
  { name: 'Singular, no fold: (u³, v)', x: 'u^3', y: 'v', d: ['-1', '1', '0', '1'], p: ['1/2', '1/2'], image: { system: 'cartesian2', order: ['y', 'x'], bounds: { y: ['0', '1'], x: ['-1', '1'] } }, note: 'det J = 3u² is 0 on u = 0 but never negative: T is one-to-one, and ∬|det J| = 2, the area of T(D).' },
  { name: 'Squaring: (u² − v², 2uv)', x: 'u^2 - v^2', y: '2u*v', d: ['0', '1', '0', '1'], p: ['1/2', '1/2'], note: 'Complex squaring, z ↦ z²: det J = 4(u² + v²), zero only at the corner (0, 0). The square becomes a region bounded by parabolas, with area exactly 8/3.' },
];
let Tx = null, Ty = null, tx = null, ty = null, detF = null, detf = null, J = null, D = null, preset = PRESETS[0], fromPreset = true, H = 8, res = {}, info = {}, check = () => {}, lastByLearner = false;

// ---------------------------------------------------------------- reading
function readT() {
  try {
    const X = S.fromText($('#c3-x').value, UV), Y = S.fromText($('#c3-y').value, UV);
    $('#c3-x').removeAttribute('aria-invalid'); $('#c3-y').removeAttribute('aria-invalid');
    const d = [[S.derivative(X, 'u'), S.derivative(X, 'v')], [S.derivative(Y, 'u'), S.derivative(Y, 'v')]];
    // cos² + sin² = 1 is used, as in regions.js: for polar coordinates det J = u, not u cos²v + u sin²v
    const det = pythagoras(S.sub(S.mul(d[0][0].expr, d[1][1].expr), S.mul(d[0][1].expr, d[1][0].expr)));
    const conds = S.mergeConditions(X.conditions, Y.conditions, ...d.flat().map((e) => e.conditions));
    setText($('#c3-T-read'), `Read as T(u, v) = (${S.pretty(X.expr)}, ${S.pretty(Y.expr)}); det J = ${S.pretty(det)}.`);
    setText($('#c3-T-msg'), '');
    return { X, Y, d, det: { expr: det, conditions: conds, variables: UV } };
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
const inD = (s, t) => [D.u[0].value + (D.u[1].value - D.u[0].value) * s, D.v[0].value + (D.v[1].value - D.v[0].value) * t];
function onUnit(expr) {
  const env = { u: S.add(D.u[0].node, S.mul(S.sub(D.u[1].node, D.u[0].node), S.variable('u0'))), v: S.add(D.v[0].node, S.mul(S.sub(D.v[1].node, D.v[0].node), S.variable('u1'))) };
  return S.subst(expr, env);
}

// ---------------------------------------------------------------- recomputing
const jobs = integrals({ status: $('#c3-status'), cancel: $('#c3-cancel'), onDone: (by, st) => { res = st.cancelled || st.failed ? {} : by; integralsShow(); runCheck(); } });
function recompute(byLearner) {
  lastByLearner = byLearner;
  const T = readT(), d = readD();
  setText($('#c3-D-msg'), d.error || '');
  if (!T || d.error) return;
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
  signOfDet(); injectivity(); point(); drawAll(); runJobs(); linear();
  writeHash({ x: $('#c3-x').value, y: $('#c3-y').value, d: D.texts, p: [$('#c3-pu').value, $('#c3-pv').value], h: H, f: $('#c3-f').value });
  runCheck();
}
function clearAll() { for (const id of ['#c3-J', '#c3-det', '#c3-sq', '#c3-sign', '#c3-inj', '#c3-once', '#c3-lin']) setText($(id), ''); for (const id of ['#c3-absint', '#c3-sgnint', '#c3-fint', '#c3-direct']) showResult($(id), null); $('#c3-dom').innerHTML = ''; $('#c3-img').innerHTML = ''; }

// ---------------------------------------------------------------- the sign of det J on D, decided with enclosures
function signOfDet() {
  const g = onUnit(detF.expr), ng = S.neg(g);
  const pos = decide([{ rel: '>0', expr: g, why: 'det J > 0' }], 2), neg = decide([{ rel: '>0', expr: ng, why: 'det J < 0' }], 2);
  const nn = decide([{ rel: '>=0', expr: g, why: 'det J ≥ 0' }], 2), np = decide([{ rel: '>=0', expr: ng, why: 'det J ≤ 0' }], 2);
  const at = (w) => { const [u, v] = inD(...w.u); return `(${sig(u, 3)}, ${sig(v, 3)})`; };
  let kind, text;
  if (pos.verdict === 'inside') { kind = 'positive'; text = 'det J > 0 on all of D (proved with interval arithmetic): T keeps orientation everywhere and has no singular points.'; }
  else if (neg.verdict === 'inside') { kind = 'negative'; text = 'det J < 0 on all of D (proved): T reverses orientation everywhere and has no singular points.'; }
  else if (nn.verdict === 'meets' && np.verdict === 'meets') { kind = 'fold'; text = `det J takes both signs on D: it is negative near (u, v) ≈ ${at(nn.witness)} and positive near ${at(np.witness)}. By continuity it is 0 along a curve between them, where T folds: orientation reverses across it, and T is not one-to-one near it.`; }
  else if (nn.verdict === 'inside' || nn.verdict === 'edge') { kind = 'singular+'; text = `det J ≥ 0 on D${nn.verdict === 'edge' ? ' (proved except in small cells where it is 0, checked at sample points)' : ' (proved)'}, and it is 0 somewhere${pos.verdict === 'meets' ? `, for example near ${at(pos.witness)}` : ''}. T has singular points but does not fold: the sign never changes.`; }
  else if (np.verdict === 'inside' || np.verdict === 'edge') { kind = 'singular-'; text = `det J ≤ 0 on D, and it is 0 somewhere${neg.verdict === 'meets' ? `, for example near ${at(neg.witness)}` : ''}: singular points, no fold.`; }
  else { kind = 'unresolved'; text = 'The sign of det J on D could not be decided with interval arithmetic.'; }
  info.sign = kind;
  setText($('#c3-sign'), text);
}

// ---------------------------------------------------------------- one-to-one? A grid of cells and their images
let grid = null;
function injectivity() {
  const N = 32, Pt = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const [u, v] = inD(i / N, j / N); Pt.push([tx([u, v]), ty([u, v])]); }
  const quad = (i, j) => [Pt[j * (N + 1) + i], Pt[j * (N + 1) + i + 1], Pt[(j + 1) * (N + 1) + i + 1], Pt[(j + 1) * (N + 1) + i]];
  grid = { N, Pt, quad };
  const inside = (p, q) => { let w = 0; for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; if (a[1] <= p[1]) { if (b[1] > p[1] && cross(a, b, p) > 0) w++; } else if (b[1] <= p[1] && cross(a, b, p) < 0) w--; } return w !== 0; };
  const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (p[0] - a[0]) * (b[1] - a[1]);
  // bounding boxes, to skip most pairs
  const bb = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = quad(i, j); bb.push([Math.min(...q.map((p) => p[0])), Math.max(...q.map((p) => p[0])), Math.min(...q.map((p) => p[1])), Math.max(...q.map((p) => p[1]))]); }
  let found = null;
  outer: for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
    const [u, v] = inD((i + 0.5) / N, (j + 0.5) / N), c = [tx([u, v]), ty([u, v])];
    if (!c.every(Number.isFinite)) continue;
    for (let l = 0; l < N; l++) for (let k = 0; k < N; k++) {
      if (Math.abs(k - i) <= 1 && Math.abs(l - j) <= 1) continue;
      const b = bb[l * N + k]; if (c[0] < b[0] || c[0] > b[1] || c[1] < b[2] || c[1] > b[3]) continue;
      if (!inside(c, quad(k, l))) continue;
      // confirm: solve T(p) = c by Newton's method from the other cell's centre
      const p = newton(c, inD((k + 0.5) / N, (l + 0.5) / N));
      if (p && Math.hypot((p[0] - u) / (D.u[1].value - D.u[0].value), (p[1] - v) / (D.v[1].value - D.v[0].value)) > 1 / N) { found = { a: [u, v], b: p, x: c }; break outer; }
    }
  }
  info.overlap = found;
  setText($('#c3-inj'), found ? `No: (u, v) ≈ (${sig(found.a[0], 4)}, ${sig(found.a[1], 4)}) and (${sig(found.b[0], 4)}, ${sig(found.b[1], 4)}) both map to (x, y) ≈ (${sig(found.x[0], 4)}, ${sig(found.x[1], 4)}) (found on a grid of ${N} × ${N} cells, confirmed by solving T(u, v) = (x, y) again near the second point). The change of variables formula then counts such points more than once.` : `No overlap was found among the images of ${N} × ${N} cells${info.sign === 'fold' ? ', but det J changes sign, so T is not one-to-one near its fold (the overlap may be thinner than the grid)' : ': evidence that T is one-to-one on D, not a proof'}.`);
}
function newton(c, p0) {
  let [u, v] = p0; const d = J.map((row) => row.map((e) => S.compileFloat({ expr: e.expr, conditions: [], variables: UV }, UV)));
  for (let it = 0; it < 40; it++) {
    const fx = tx([u, v]) - c[0], fy = ty([u, v]) - c[1];
    if (Math.hypot(fx, fy) < 1e-13 * (1 + Math.hypot(...c))) return u >= D.u[0].value - 1e-12 && u <= D.u[1].value + 1e-12 && v >= D.v[0].value - 1e-12 && v <= D.v[1].value + 1e-12 ? [u, v] : null;
    const a = d[0][0]([u, v]), b = d[0][1]([u, v]), cc = d[1][0]([u, v]), dd = d[1][1]([u, v]), det = a * dd - b * cc;
    if (!(Math.abs(det) > 1e-14)) return null;
    u -= (dd * fx - b * fy) / det; v -= (-cc * fx + a * fy) / det;
    if (!Number.isFinite(u) || !Number.isFinite(v)) return null;
  }
  return null;
}
// the area of T(D) counted once: the images of the grid cells drawn into a 400 × 400 picture, covered pixels counted
function areaOnce() {
  const N = 128, Pt = []; for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) { const [u, v] = inD(i / N, j / N); Pt.push([tx([u, v]), ty([u, v])]); }
  const all = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) all.push([Pt[j * (N + 1) + i], Pt[j * (N + 1) + i + 1], Pt[(j + 1) * (N + 1) + i + 1], Pt[(j + 1) * (N + 1) + i]]);
  const B = boxOf(all), W = 400, sx = (B.x[1] - B.x[0]) / W || 1e-9, sy = (B.y[1] - B.y[0]) / W || 1e-9, bits = new Uint8Array(W * W);
  const cross = (a, b, p) => (b[0] - a[0]) * (p[1] - a[1]) - (p[0] - a[0]) * (b[1] - a[1]);
  const inside = (p, q) => { let w = 0; for (let k = 0; k < 4; k++) { const a = q[k], b = q[(k + 1) % 4]; if (a[1] <= p[1]) { if (b[1] > p[1] && cross(a, b, p) > 0) w++; } else if (b[1] <= p[1] && cross(a, b, p) < 0) w--; } return w !== 0; };
  for (const q of all) {
    if (!q.every((p) => p.every(Number.isFinite))) continue;
    const i0 = Math.max(0, Math.floor((Math.min(...q.map((p) => p[0])) - B.x[0]) / sx)), i1 = Math.min(W - 1, Math.ceil((Math.max(...q.map((p) => p[0])) - B.x[0]) / sx));
    const j0 = Math.max(0, Math.floor((Math.min(...q.map((p) => p[1])) - B.y[0]) / sy)), j1 = Math.min(W - 1, Math.ceil((Math.max(...q.map((p) => p[1])) - B.y[0]) / sy));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) if (!bits[j * W + i] && inside([B.x[0] + (i + 0.5) * sx, B.y[0] + (j + 0.5) * sy], q)) bits[j * W + i] = 1;
  }
  let n = 0; for (const b of bits) n += b;
  return n * sx * sy;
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
  const sq = (h) => { const [u0, v0] = info.p, c = [[u0 - h / 2, v0 - h / 2], [u0 + h / 2, v0 - h / 2], [u0 + h / 2, v0 + h / 2], [u0 - h / 2, v0 + h / 2]], pts = []; for (let k = 0; k < 4; k++) for (let m = 0; m < 64; m++) { const a = c[k], b = c[(k + 1) % 4], t = m / 64, u = a[0] + (b[0] - a[0]) * t, v = a[1] + (b[1] - a[1]) * t; pts.push([tx([u, v]), ty([u, v])]); } let A = 0; for (let k = 0; k < pts.length; k++) { const p = pts[k], q = pts[(k + 1) % pts.length]; A += p[0] * q[1] - q[0] * p[1]; } return { pts, signed: A / 2 }; };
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
  let F; try { F = S.fromText($('#c3-f').value, ['x', 'y']); setText($('#c3-f-msg'), ''); } catch (e) { setText($('#c3-f-msg'), e.message); return; }
  const absDet = info.sign === 'positive' || info.sign === 'singular+' ? detF.expr : info.sign === 'negative' || info.sign === 'singular-' ? S.neg(detF.expr) : S.fn('abs', detF.expr);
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
  jobs.run(items);
  setText($('#c3-once'), `≈ ${sig(areaOnce(), 4)} (measured from a 400 × 400 picture of the images of 128 × 128 cells, each drawn with straight sides: approximate, and the same however many times T covers a point)`);
}
function integralsShow() {
  showResult($('#c3-absint'), res.abs || null, { name: 'The integral of |det J| over D' });
  if (res.abs) $('#c3-absint').insertAdjacentHTML('beforeend', `<span class="c3-rnotes">The area of T(D), counted once for each preimage${info.overlap || info.sign === 'fold' ? ': here some points are counted more than once' : ''}.</span>`);
  showResult($('#c3-sgnint'), res.sgn || null, { name: 'The integral of det J over D, without the absolute value' });
  if (res.sgn) $('#c3-sgnint').insertAdjacentHTML('beforeend', `<span class="c3-rnotes">Without the absolute value: ${info.sign === 'positive' || info.sign === 'singular+' ? 'the same, since det J ≥ 0 here' : info.sign === 'fold' ? 'parts where T reverses orientation count negatively, so this is not an area' : 'negative where T reverses orientation, so this is not an area'}.</span>`);
  showResult($('#c3-fint'), res.f || null, { name: 'The change of variables integral' });
  if (res.direct) {
    showResult($('#c3-direct'), res.direct, { name: 'The integral over T(D), computed directly' });
    const a = res.f, b = res.direct;
    if (a && ['exact', 'approx'].includes(a.kind) && ['exact', 'approx'].includes(b.kind)) {
      const tol = (a.kind === 'approx' ? a.error.value : 0) + (b.kind === 'approx' ? b.error.value : 0), d = Math.abs(a.value - b.value);
      $('#c3-direct').insertAdjacentHTML('beforeend', `<span class="c3-rnotes">${esc(d <= 10 * tol + 1e-12 * Math.abs(b.value) ? `The two sides agree (difference ≈ ${sig(d, 2)}), each computed on its own: the change of variables formula holds here.` : `The two sides differ: ∬_D f(T)|det J| = ${sig(a.value, 6)} and ∬_{T(D)} f = ${sig(b.value, 6)}, a ratio of ${sig(a.value / b.value, 4)}. ${info.overlap || info.sign === 'fold' ? 'T covers part of T(D) more than once, so the formula counts it more than once.' : ''}`)}</span>`);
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
  let s = `<title id="c3-dom-t">The domain D in the (u, v) plane</title>${fr.svg}<path class="c3-region-fill" d="${pathOf([inD(0, 0), inD(1, 0), inD(1, 1), inD(0, 1)], fr.T)}Z"/>`;
  s += `<path class="c3-level" d="${lines.map((l) => pathOf(l, fr.T)).join('')}" stroke-opacity="0.5"/>`;
  s += `<path class="c3-fold" d="${segPath('fold', fr.T)}"/><path class="c3-sing" d="${segPath('sing', fr.T)}"/><path class="c3-level" d="${segPath('unknown', fr.T)}"/>`;
  s += `<path class="c3-cellsq" d="${pathOf(sqc, fr.T)}Z"/><circle class="c3-com" cx="${fr.T(sqc[0])[0].toFixed(1)}" cy="${fr.T(sqc[0])[1].toFixed(1)}" r="5"/>`;
  s += `<text class="c3-tick" x="390" y="392" text-anchor="end">u</text><text class="c3-tick" x="6" y="14">v</text>`;
  dom.innerHTML = s;
  setText($('#c3-dom-d'), `D: u from ${D.texts[0]} to ${D.texts[1]}, v from ${D.texts[2]} to ${D.texts[3]}, with a 12 × 12 grid and the orange square of side 1/${H} around (u₀, v₀); its first corner is marked.${info.curves.fold ? ' Red: where det J = 0 and changes sign.' : ''}${info.curves.sing ? ' Purple: where det J = 0 without changing sign.' : ''}`);
  // the image
  const Tp = (p) => [tx(p), ty(p)], iLines = lines.map((l) => l.map(Tp)), edge = [0, 1, 2, 3].flatMap((k) => Array.from({ length: 97 }, (_, m) => inD(...[[m / 96, 0], [1, m / 96], [1 - m / 96, 1], [0, 1 - m / 96]][k]))).map(Tp);
  const fr2 = planeFrame(boxOf([edge, ...iLines]));
  const ok = (l) => l.filter((p) => p.every(Number.isFinite));
  let t = `<title id="c3-img-t">The image T(D) in the (x, y) plane</title>${fr2.svg}`;
  t += `<path class="c3-level" d="${iLines.map((l) => pathOf(ok(l), fr2.T)).join('')}" stroke-opacity="0.55"/><path class="c3-region-edge" d="${pathOf(ok(edge), fr2.T)}"/>`;
  t += `<path class="c3-fold" d="${segPath('fold', (p) => fr2.T(Tp(p)))}"/><path class="c3-sing" d="${segPath('sing', (p) => fr2.T(Tp(p)))}"/>`;
  if (info.square) { t += `<path class="c3-cellsq" d="${pathOf(ok(info.square.pts), fr2.T)}Z"/>`; const c0 = Tp(sqc[0]); if (c0.every(Number.isFinite)) t += `<circle class="c3-com" cx="${fr2.T(c0)[0].toFixed(1)}" cy="${fr2.T(c0)[1].toFixed(1)}" r="5"/>`; }
  if (info.overlap) { const q = fr2.T(info.overlap.x); t += `<circle class="c3-dom-hole" cx="${q[0].toFixed(1)}" cy="${q[1].toFixed(1)}" r="8"/>`; }
  t += `<text class="c3-tick" x="390" y="392" text-anchor="end">x</text><text class="c3-tick" x="6" y="14">y</text>`;
  img.innerHTML = t;
  setText($('#c3-img-d'), `T(D) in the (x, y) plane: the images of the grid lines (grey), of D's edge (green), and of the orange square, with the image of its first corner marked.${info.overlap ? ' The red ring marks a point covered twice.' : ''} ${$('#c3-sq').textContent}`);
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
  { id: 'fold', title: 'Make a fold', when: () => !fromPreset && info.sign === 'fold' && !isPresetMap() },
  { id: 'singular', title: 'Singular, but no fold', when: () => !fromPreset && (info.sign === 'singular+' || info.sign === 'singular-') && !isPresetMap() },
]);

// ---------------------------------------------------------------- a link
const Hh = readHash();
for (const [k, id] of [['x', '#c3-x'], ['y', '#c3-y'], ['f', '#c3-f']]) if (Hh.get(k)) $(id).value = Hh.get(k);
if (Hh.get('d') && Hh.get('d').split(',').length === 4) Hh.get('d').split(',').forEach((t, i) => { $(['#c3-u0', '#c3-u1', '#c3-v0', '#c3-v1'][i]).value = t; });
if (Hh.get('p') && Hh.get('p').split(',').length === 2) Hh.get('p').split(',').forEach((t, i) => { $(['#c3-pu', '#c3-pv'][i]).value = t; });
if (Hh.get('h') && ['2', '4', '8', '16', '32'].includes(Hh.get('h'))) { H = +Hh.get('h'); $('#c3-h').value = Hh.get('h'); }
if (Hh.get('x')) preset = PRESETS.find((p) => p.x.replace(/\s/g, '') === $('#c3-x').value.replace(/\s/g, '') && p.y.replace(/\s/g, '') === $('#c3-y').value.replace(/\s/g, '') && p.d.every((t, i) => t === $(['#c3-u0', '#c3-u1', '#c3-v0', '#c3-v1'][i]).value)) || null;
recompute(false);

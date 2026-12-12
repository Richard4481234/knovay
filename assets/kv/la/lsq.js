// Least squares (Linearia, Milestone 2D). Two views of one idea.
//   Fitting data: points (x, y), a line or a parabola, the vertical residuals, SSR and RMSE, the design matrix and
//     the normal equations, with perpendicular distances shown as a different quantity.
//   The geometry: A and b, the column space, the closest point A·x̂, and r = b − A·x̂ perpendicular to every column.
// Exact entries are solved exactly (rationals); AᵀA is inverted only when it is invertible. Rank-deficient problems
// are reported as non-unique, with the minimum-norm solution A⁺b. Approximate entries use Householder QR (full
// column rank) or the SVD (rank-deficient), never the normal equations; for exact data the page also shows what the
// floating-point normal equations and Householder QR would give, since κ₂(AᵀA) = κ₂(A)².

import { Q } from './rational.js';
import * as L from './linalg.js';
import { createPlane, gridMarkup, tickMarkup, arrowMarkup, labelMarkup, lineMarkup, polylineMarkup, addHandle, fmtSvg } from './plane.js';
import { createSpace } from './space3.js';
import { $, $$, h, readEntry, numText, numHTML, numSpeech, isExact, matrixHTML, announcer, labProgress, investigations, collapseOnPhones, expandable } from './ui.js';
import { readHash, decodeMatrix, decodeVector, link } from './share.js';
import { svd, conditionFacts } from './numeric.js';
import * as O from './ortho.js';

const E = L.EXACT;
const q = (n, d = 1) => Q.of(n, d);
const num = (x) => (isExact(x) ? x.toNumber() : x);
const clone = (o) => JSON.parse(JSON.stringify(o));
const MAXPTS = 12;
const PRESETS_B = {
  near: { model: 'line', pts: [['0', '1'], ['1', '2'], ['2', '2'], ['3', '4'], ['4', '5']] },
  curve: { model: 'quad', pts: [['-2', '4'], ['-1', '1.5'], ['0', '0.5'], ['1', '1'], ['2', '3.5'], ['3', '7']] },
  outlier: { model: 'line', pts: [['0', '1'], ['1', '2'], ['2', '3'], ['3', '4'], ['4', '11']] },
  repeated: { model: 'quad', pts: [['1', '1'], ['1', '2'], ['3', '2'], ['3', '4']] },
  few: { model: 'quad', pts: [['0', '1'], ['2', '3']] },
  vertical: { model: 'line', pts: [['2', '1'], ['2', '3'], ['2', '4']] },
  far: { model: 'line', pts: [['100', '2'], ['101', '3'], ['102', '5'], ['103', '4'], ['104', '6']] },
};
const PRESETS_A = {
  plane: { A: [['1', '0'], ['1', '1'], ['1', '2']], b: ['6', '0', '0'] },
  inside: { A: [['1', '0'], ['1', '1'], ['1', '2']], b: ['1', '2', '3'] },
  dep: { A: [['1', '2'], ['1', '2'], ['0', '0']], b: ['1', '3', '2'] },
  line: { A: [['1'], ['2'], ['2']], b: ['3', '0', '3'] },
  wide: { A: [['1', '2', '0'], ['0', '1', '1']], b: ['1', '2'] },
  approx: { A: [['1', '0'], ['1', 'sqrt(2)'], ['1', '2']], b: ['6', '0', '0'] },
};
const st = { mode: 'B', model: 'line', pts: clone(PRESETS_B.near.pts), perp: false, A: clone(PRESETS_A.plane.A), b: clone(PRESETS_A.plane.b), origin: 'preset', drag: false, view: null, reframe: true };
let FB = null, FA = null, checkInv = () => {};
const live = announcer($('#la-live'));
const svgC = $('#la-chart'), svg2 = $('#la-plane'), svg3 = $('#la-space');
const C = createPlane(svgC, { range: 5, layers: ['grid0', 'other', 'fit', 'res', 'labels'] });
const P2 = createPlane(svg2, { range: 5, layers: ['grid0', 'fill', 'lines', 'vectors', 'labels'] });
const V3 = createSpace(svg3, { R: 3.2, onChange: () => FA && st.mode === 'A' && drawA(FA) });

// ------------------------------------------------------------------ small helpers

const vecH = (v) => `(${v.map((x) => (isExact(x) ? numHTML(x) : numText(x))).join(', ')})`;
const vecS = (v) => `(${v.map(numSpeech).join(', ')})`;
const valH = (x) => (isExact(x) ? numHTML(x) : numText(x));
const rootH = (k) => (isExact(k) ? O.radHTML(O.rootOf(k)) : numText(Math.sqrt(k)));
const sci = (x) => (!isFinite(x) ? '∞' : x === 0 ? '0' : x >= 1e-3 && x < 1e5 ? String(Number(x.toPrecision(3))) : x.toExponential(1).replace(/e\+?(-?)(\d+)/, (_, s, k) => ` × 10<sup>${s ? '−' : ''}${k}</sup>`));
function polyHTML(c) {
  const names = ['', 'x', 'x²'], parts = [];
  c.forEach((v, i) => {
    const z = isExact(v) ? v.isZero() : v === 0;
    if (z && c.length > 1) return;
    const neg = isExact(v) ? v.sign() < 0 : v < 0, a = isExact(v) ? v.abs() : Math.abs(v);
    const coef = i && isExact(a) && a.isOne() ? '' : isExact(a) ? numHTML(a) : numText(a).replace('≈', '≈ ');
    parts.push([neg, `${coef}${names[i]}`]);
  });
  if (!parts.length) return 'y = 0';
  return 'y = ' + parts.map(([neg, t], k) => (k === 0 ? (neg ? '−' : '') + t : (neg ? ' − ' : ' + ') + t)).join('');
}
// a floating-point linear solve with partial pivoting (for the "what the normal equations would give" comparison)
function solveFloat(G, b) {
  const n = G.length, A = G.map((r, i) => [...r, b[i]]);
  for (let c = 0; c < n; c++) {
    let p = c; for (let i = c + 1; i < n; i++) if (Math.abs(A[i][c]) > Math.abs(A[p][c])) p = i;
    [A[c], A[p]] = [A[p], A[c]];
    if (A[c][c] === 0) return null;
    for (let i = c + 1; i < n; i++) { const f = A[i][c] / A[c][c]; for (let j = c; j <= n; j++) A[i][j] -= f * A[c][j]; }
  }
  const x = Array(n).fill(0);
  for (let i = n - 1; i >= 0; i--) { let s = A[i][n]; for (let j = i + 1; j < n; j++) s -= A[i][j] * x[j]; x[i] = s / A[i][i]; }
  return x;
}
// Least-squares conditioning in words: κ₂(A) = σ₁/σₙ only when the columns are independent (then κ₂(AᵀA) = κ₂(A)²);
// with dependent columns there is no unique solution, and σ₁/σᵣ on the nonzero singular values is the effective
// conditioning of the minimum-norm solution, a different quantity (numeric.js conditionFacts).
function lsqCondText(fit) {
  const c = fit.cf;
  if (!c || c.kind === 'zero') return 'A is the zero matrix: no condition number';
  if (Number.isFinite(c.kappa) && (c.kind === 'tall-full' || c.kind === 'invertible')) return `κ₂(A) = σ₁/σₙ ≈ ${sci(c.kappa)} (the condition number of this least-squares problem) and κ₂(AᵀA) = κ₂(A)² ≈ ${sci(c.kappa * c.kappa)}`;
  return `The columns of A are dependent, so the least-squares solution is not unique (condition number ∞). On the nonzero singular values, σ₁/σᵣ ≈ ${sci(c.effective)}: the effective conditioning of the minimum-norm solution, a different quantity`;
}
function fitOf(A, b) {   // exact when everything is exact, otherwise floating point
  const exact = [...A.flat(), ...b].every(isExact);
  const Af = A.map((r) => r.map(num)), bf = b.map(num);
  const d = svd(Af);
  const r = exact ? O.lstsqExact(A, b) : O.lstsqApprox(Af, bf);
  const rank = exact ? r.rank : d.rank;
  return { ...r, exact, cond: d.cond, condRank: d.rank, cf: conditionFacts({ S: d.S, rank, m: Af.length, n: Af[0].length }), Af, bf, d };
}

// ------------------------------------------------------------------ fitting data (view B)

function buildPoints() {
  const tb = $('#la-pts'); tb.innerHTML = '';
  st.pts.forEach((p, i) => {
    const tr = h('tr');
    tr.append(h('th', { scope: 'row', text: String(i + 1) }));
    ['x', 'y'].forEach((k, c) => {
      const id = `la-p${k}${i}`, inp = h('input', { class: 'la-entry la-entry-sm', id, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'la-pts-help la-msgB' });
      inp.value = p[c];
      inp.addEventListener('input', () => { st.pts[i][c] = inp.value; st.origin = 'learner'; st.view = null; update(true); });
      const td = h('td'); td.append(h('label', { class: 'kv-visually-hidden', for: id, text: `${k} of point ${i + 1}` }), inp); tr.append(td);
    });
    const rm = h('button', { type: 'button', class: 'kv-btn kv-btn--quiet la-btn-sm', text: 'Remove', 'aria-label': `Remove point ${i + 1}` });
    rm.addEventListener('click', () => removePoint(i, rm));
    const td = h('td'); td.append(rm); tr.append(td);
    tb.append(tr);
  });
  $('#la-add').disabled = st.pts.length >= MAXPTS;
  $$('[data-model]').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.model === st.model)));
}
function removePoint(i, from) {
  st.pts.splice(i, 1); st.origin = 'learner'; st.view = null; buildPoints(); update(true);
  live(`Point ${i + 1} removed. ${st.pts.length} point${st.pts.length === 1 ? '' : 's'} left.`, true);
  const next = $$('#la-pts button')[Math.min(i, st.pts.length - 1)];
  (next || $('#la-add')).focus();
}
function addPoint() {
  if (st.pts.length >= MAXPTS) return;
  let x = 0, y = 0;
  if (FB && FB.ok && FB.n) {   // one step to the right of the last point, on the current fit
    const xs = FB.xs.map(num); x = Math.round((Math.max(...xs) + 1) * 2) / 2;
    const c = FB.fit.x.map(num); y = Math.round(c.reduce((s, ci, k) => s + ci * x ** k, 0) * 2) / 2;
  }
  st.pts.push([q(Math.round(x * 2), 2).toInput(), q(Math.round(y * 2), 2).toInput()]); st.origin = 'learner'; st.view = null;
  buildPoints(); update(true);
  live(`Point ${st.pts.length} added at (${x}, ${y}).`, true);
}
function analyseB() {
  const n = st.pts.length;
  if (!n) return { ok: false, n, msg: 'Add at least one point.' };
  const rd = st.pts.map((p) => p.map((t) => readEntry(t, { allowApprox: true })));
  const bad = rd.flat().find((r) => !r.ok);
  if (bad) return { ok: false, n, msg: bad.error };
  const xs = rd.map((r) => r[0].value), ys = rd.map((r) => r[1].value);
  const design = (p) => xs.map((x) => Array.from({ length: p }, (_, k) => (isExact(x) ? x.pow(k) : num(x) ** k)));
  const p = st.model === 'line' ? 2 : 3;
  const A = design(p), fit = fitOf(A, ys);
  const other = fitOf(design(p === 2 ? 3 : 2), ys);
  const f = { ok: true, n, xs, ys, p, A, fit, other, exact: fit.exact, distinctX: new Set(xs.map((x) => (isExact(x) ? x.toString() : String(x)))).size };
  if (fit.exact && fit.unique) {   // what floating point would have given
    const Af = fit.Af, G = Af[0].map((_, i) => Af[0].map((_, j) => Af.reduce((s, r) => s + r[i] * r[j], 0))), Atb = Af[0].map((_, i) => Af.reduce((s, r, k) => s + r[i] * fit.bf[k], 0));
    const xe = fit.x.map(num), ne = solveFloat(G, Atb), qr = O.lstsqApprox(Af, fit.bf).x;
    const rel = (xf) => (xf ? Math.hypot(...xf.map((v, i) => v - xe[i])) / Math.max(Math.hypot(...xe), Number.MIN_VALUE) : Infinity);
    f.float = { ne: rel(ne), qr: rel(qr) };
  }
  if (p === 2 && fit.exact && fit.unique) {
    const c1 = fit.x[1];
    f.perpSum = fit.rss.div(Q.ONE.add(c1.mul(c1)));
  }
  if (p === 2 && n >= 2) {   // the total-least-squares line (perpendicular distances), floating point, for comparison
    const xf = xs.map(num), yf = ys.map(num), mx = xf.reduce((s, v) => s + v, 0) / n, my = yf.reduce((s, v) => s + v, 0) / n;
    const d = svd(xf.map((x, i) => [x - mx, yf[i] - my]));
    const exactMean = f.exact ? [xs, ys].map((arr) => arr.reduce((s, v) => s.add(v), Q.ZERO).div(q(n))) : null;
    if (d.rank >= 1) { const v = d.V.map((r) => r[0]); f.tls = { mx: exactMean ? exactMean[0] : mx, my: exactMean ? exactMean[1] : my, slope: Math.abs(v[0]) < 1e-14 * Math.abs(v[1]) ? Infinity : v[1] / v[0], unique: d.rank < 2 || d.S[0] - d.S[1] > 1e-12 * d.S[0] }; }
  }
  f.rmse = isExact(fit.rss) ? fit.rss.div(q(n)) : fit.rss / n;
  return f;
}
function readoutsB(f) {
  $('#la-msgB').textContent = f.ok ? '' : f.msg;
  if (!f.ok) { for (const id of ['la-eq', 'la-ssr', 'la-rmse', 'la-compare', 'la-design', 'la-preds', 'la-perp-out', 'la-methodB']) $('#' + id).textContent = '—'; return; }
  const fit = f.fit, n = f.n, p = f.p;
  const why = !fit.unique ? (n < p ? `only ${n} point${n === 1 ? '' : 's'} for ${p} coefficients` : f.distinctX < p ? (f.distinctX === 1 ? 'every point has the same x' : `only ${f.distinctX} different x values for ${p} coefficients`) : 'the columns of the design matrix are dependent') : '';
  $('#la-eq').innerHTML = `${polyHTML(fit.x)}${fit.unique ? '' : `<br><b>Not unique:</b> ${why}, so infinitely many ${p === 2 ? 'lines' : 'parabolas'} fit equally well. This is the one with the smallest coefficients (‖c‖ as small as possible), which depends on how the model is written.`}`;
  $('#la-ssr').innerHTML = `SSR = Σ(yᵢ − ŷᵢ)² = ${valH(fit.rss)}${(isExact(fit.rss) ? fit.rss.isZero() : fit.rss === 0) ? ': every point lies on the fit' : ''}`;
  $('#la-rmse').innerHTML = `√(SSR/${n}) = ${rootH(f.rmse)}, in the units of y`;
  const [l, qd] = p === 2 ? [fit, f.other] : [f.other, fit];
  $('#la-compare').innerHTML = `Line: SSR = ${valH(l.rss)}. Parabola: SSR = ${valH(qd.rss)}. A parabola never does worse, since a line is a parabola with c₂ = 0; a smaller SSR from more coefficients is not on its own evidence of a better model.`;
  const At = L.transpose(f.A);
  const AtA = fit.exact ? fit.G : At.map((r) => At.map((s) => r.reduce((a, x, i) => a + x * s[i], 0)));
  const Atb = fit.exact ? fit.Atb : At.map((r) => r.reduce((a, x, i) => a + x * num(f.ys[i]), 0));
  $('#la-design').innerHTML = `<div class="la-qr-eq">A = ${matrixHTML(f.A, { label: 'the design matrix A', cls: 'la-matrix-inline' })} b = ${matrixHTML(f.ys.map((y) => [y]), { label: 'b, the y values', cls: 'la-matrix-inline' })}</div><div class="la-qr-eq">AᵀA = ${matrixHTML(AtA, { label: 'A transpose A', cls: 'la-matrix-inline' })} Aᵀb = ${matrixHTML(Atb.map((v) => [v]), { label: 'A transpose b', cls: 'la-matrix-inline' })}</div><p>${fit.unique ? (fit.exact ? 'AᵀA is invertible: the coefficients solve AᵀA·c = Aᵀb exactly.' : 'Floating point: solved by Householder QR, not by forming AᵀA.') : 'AᵀA is singular, so it is not inverted.'}</p>`;
  const rows = f.xs.map((x, i) => `<tr><td>${valH(x)}</td><td>${valH(f.ys[i])}</td><td>${valH(fit.fit[i])}</td><td>${valH(fit.res[i])}</td></tr>`).join('');
  $('#la-preds').innerHTML = `<div class="la-rr-scroll" tabindex="0" role="group" aria-label="Predictions table, scrolls if needed"><table class="kv-table la-pred-table"><thead><tr><th scope="col">x</th><th scope="col">y</th><th scope="col">ŷ (fit)</th><th scope="col">y − ŷ</th></tr></thead><tbody>${rows}</tbody></table></div>${fit.unique ? `<p class="la-help">The residuals add up to ${valH(fit.res.reduce((s, r) => (isExact(r) ? s.add(r) : num(s) + r), fit.exact ? Q.ZERO : 0))}: the column of 1s is one of the columns they are perpendicular to.</p>` : ''}`;
  if (p !== 2) $('#la-perp-out').innerHTML = 'Shown for the line model.';
  else if (f.n < 2) $('#la-perp-out').innerHTML = 'Needs at least two points.';
  else if (!f.tls) $('#la-perp-out').innerHTML = 'All the points are the same point: every line through it fits perfectly, vertically and perpendicularly.';
  else {
    const ts = f.tls.slope === Infinity ? 'is vertical' : `has slope ${numText(f.tls.slope)}`;
    $('#la-perp-out').innerHTML = `${f.perpSum !== undefined ? `Sum of squared perpendicular distances to this line: SSR/(1 + c₁²) = ${numHTML(f.perpSum)}. ` : ''}Least squares makes the <em>vertical</em> distances small. The line that makes the <em>perpendicular</em> distances smallest (total least squares) passes through the mean point (${valH(f.tls.mx)}, ${valH(f.tls.my)}) and ${ts}${f.tls.unique ? '' : ' (here every direction through the mean point does equally well)'}: usually a different line.`;
  }
  const cond = fit.cond;
  const k = lsqCondText(fit);
  let m = fit.exact ? `Exact fractions throughout. ${k}.` : `Floating point: ${fit.method}. ${k}.${fit.converged === false ? ' The singular value decomposition used here did not settle, so treat these numbers as unconfirmed.' : ''}`;
  const relErr = (x) => (x === 0 ? '0 (no rounding error at all for these numbers)' : sci(x));
  if (f.float) m += ` Had the same data been solved in floating point, the normal equations would be off by a relative ${relErr(f.float.ne)} and Householder QR by ${relErr(f.float.qr)}.`;
  $('#la-methodB').innerHTML = m;
}

// the chart: its own scales (not centred, and not equal unless perpendicular distances are shown)
const STEPS = [[1, 10], [1, 4], [1, 2], [1, 1], [2, 1], [5, 1], [10, 1], [25, 1], [50, 1], [100, 1]];
const niceTick = (span) => { const raw = span / 6, p = 10 ** Math.floor(Math.log10(raw)), m = raw / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p; };
function makeView(f) {
  const xs = f.xs.map(num), ys = f.ys.map(num);
  if (f.fit) { const c = f.fit.x.map(num); for (const x of xs) ys.push(c.reduce((s, ci, k) => s + ci * x ** k, 0)); }
  let x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
  const pad = (a, b) => { const s = Math.max(b - a, 1); return [a - s * 0.15, b + s * 0.15]; };
  [x0, x1] = pad(x0, x1); [y0, y1] = pad(y0, y1);
  if (st.perp) { const s = Math.max(x1 - x0, y1 - y0), cx = (x0 + x1) / 2, cy = (y0 + y1) / 2; x0 = cx - s / 2; x1 = cx + s / 2; y0 = cy - s / 2; y1 = cy + s / 2; }
  const snapSpan = Math.max(x1 - x0, y1 - y0) / 30;
  const step = [...STEPS].reverse().find(([a, b]) => a / b <= snapSpan) || STEPS[0];
  return { x0, x1, y0, y1, step };
}
const X0 = 46, X1 = 588, Y0 = 12, Y1 = 552;
function setView(v) {
  C.R = Infinity;
  C.x = (x) => X0 + ((x - v.x0) / (v.x1 - v.x0)) * (X1 - X0);
  C.y = (y) => Y1 - ((y - v.y0) / (v.y1 - v.y0)) * (Y1 - Y0);
  C.toWorld = (evt) => { const m = svgC.getScreenCTM(); if (!m) return [0, 0]; const p = new DOMPoint(evt.clientX, evt.clientY).matrixTransform(m.inverse()); return [v.x0 + ((p.x - X0) / (X1 - X0)) * (v.x1 - v.x0), v.y0 + ((Y1 - p.y) / (Y1 - Y0)) * (v.y1 - v.y0)]; };
}
function drawB(f) {
  if (!f.ok) { for (const l of ['grid0', 'other', 'fit', 'res', 'labels']) C.set(l, ''); handlesB.forEach((hd) => hd.place()); $('#la-chart-desc').textContent = f.msg; return; }
  if (!st.view || !st.drag) st.view = makeView(f);
  const v = st.view; setView(v);
  const tx = niceTick(v.x1 - v.x0), ty = niceTick(v.y1 - v.y0), g = [], t = [];
  for (let k = Math.ceil(v.x0 / tx); k * tx <= v.x1; k++) { const x = C.x(k * tx); g.push(`M${fmtSvg(x)} ${Y0}V${Y1}`); t.push(`<text class="la-tick" x="${fmtSvg(x)}" y="${Y1 + 18}" text-anchor="middle">${numText(Number((k * tx).toPrecision(6))).replace('≈', '').replace('-', '−')}</text>`); }
  for (let k = Math.ceil(v.y0 / ty); k * ty <= v.y1; k++) { const y = C.y(k * ty); g.push(`M${X0} ${fmtSvg(y)}H${X1}`); t.push(`<text class="la-tick" x="${X0 - 6}" y="${fmtSvg(y + 4)}" text-anchor="end">${numText(Number((k * ty).toPrecision(6))).replace('≈', '').replace('-', '−')}</text>`); }
  const axes = (v.x0 < 0 && v.x1 > 0 ? `M${fmtSvg(C.x(0))} ${Y0}V${Y1}` : '') + (v.y0 < 0 && v.y1 > 0 ? `M${X0} ${fmtSvg(C.y(0))}H${X1}` : '');
  C.set('grid0', `<rect class="la-chart-frame" x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}"/><path class="la-grid" d="${g.join('')}"/>${axes ? `<path class="la-grid-axis" d="${axes}"/>` : ''}${t.join('')}`);
  const curve = (c) => { const pts = []; for (let i = 0; i <= 160; i++) { const x = v.x0 + ((v.x1 - v.x0) * i) / 160; pts.push([x, c.reduce((s, ci, k) => s + ci * x ** k, 0)]); } return pts.map((p) => `${fmtSvg(C.x(p[0]))},${fmtSvg(C.y(p[1]))}`).join(' '); };
  const c = f.fit.x.map(num), co = f.other.x.map(num);
  C.set('other', `<polyline class="la-other" clip-path="url(#la-chart-clip)" points="${curve(co)}"/>`);
  C.set('fit', `<polyline class="la-fit" clip-path="url(#la-chart-clip)" points="${curve(c)}"/>`);
  const res = [];
  f.xs.forEach((xq, i) => {
    const x = num(xq), y = num(f.ys[i]), yh = num(f.fit.fit[i]);
    if (Math.abs(y - yh) > 0) res.push(`<path class="la-resid" d="M${fmtSvg(C.x(x))} ${fmtSvg(C.y(y))}V${fmtSvg(C.y(yh))}"/>`);
    if (st.perp && f.p === 2) { const s = c[1], b0 = c[0], t0 = (x + s * (y - b0)) / (1 + s * s); res.push(`<path class="la-perpd" d="M${fmtSvg(C.x(x))} ${fmtSvg(C.y(y))}L${fmtSvg(C.x(t0))} ${fmtSvg(C.y(b0 + s * t0))}"/>`); }
  });
  C.set('res', res.join(''));
  C.set('labels', '');
  handlesB.forEach((hd) => hd.place());
  $('#la-chart-desc').textContent = describeB(f);
}
function describeB(f) {
  if (!f.ok) return f.msg;
  return `${f.n} point${f.n === 1 ? '' : 's'}. Best ${f.p === 2 ? 'line' : 'parabola'}: ${polyHTML(f.fit.x).replace(/<[^>]+>/g, '')}. Sum of squared residuals ${numSpeech(f.fit.rss)}.${f.fit.unique ? '' : ' Not unique.'}`;
}
const handlesB = Array.from({ length: MAXPTS }, (_, i) => {
  const hd = addHandle(C, svgC, {
    cls: 'la-h-pt', get: () => { if (st.mode !== 'B' || !FB || !FB.ok || i >= FB.n) return null; return [num(FB.xs[i]), num(FB.ys[i])]; },
    label: (p) => `Point ${i + 1}, at (${p.map((x) => numText(x).replace('≈', '')).join(', ')}). Drag it, or use the arrow keys; Delete removes it.`,
    snap: (p) => { const [a, b] = st.view.step, s = a / b; return p.map((x) => Math.round(x / s) * s); },
    keyStep: (shift) => { const [a, b] = st.view.step; return (a / b) * (shift ? 4 : 1); },
    set: (p, how) => {
      if (how === 'end') { st.drag = false; st.view = null; update(true, { announce: true }); return; }
      st.drag = how === 'drag';
      const [a, b] = st.view.step;
      st.pts[i] = p.map((x) => q(Math.round(x / (a / b)) * a, b).toInput());
      st.origin = 'learner';
      for (const [k, c] of [['x', 0], ['y', 1]]) { const el = $(`#la-p${k}${i}`); if (el) el.value = st.pts[i][c]; }
      if (how === 'key') st.view = null;
      update(true, { announce: how !== 'drag' });
    },
  });
  hd.el.addEventListener('keydown', (e) => { if ((e.key === 'Delete' || e.key === 'Backspace') && i < st.pts.length) { e.preventDefault(); removePoint(i); } });
  return hd;
});

// ------------------------------------------------------------------ the geometry (view A)

function buildGridA() {
  const m = st.A.length, n = st.A[0].length;
  const g = $('#la-grid'); g.innerHTML = ''; g.style.gridTemplateColumns = `repeat(${n}, minmax(0, 1fr))`;
  st.A.forEach((row, i) => row.forEach((t, j) => {
    const id = `la-e-${i}-${j}`, inp = h('input', { class: 'la-entry', id, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'la-grid-help la-msgA' });
    inp.value = t; inp.addEventListener('input', () => { st.A[i][j] = inp.value; st.origin = 'learner'; update(true); });
    g.append(h('label', { class: 'kv-visually-hidden', for: id, text: `A, row ${i + 1}, column ${j + 1}` }), inp);
  }));
  const bg = $('#la-bgrid'); bg.innerHTML = ''; bg.style.gridTemplateColumns = 'minmax(0, 1fr)';
  st.b.forEach((t, i) => {
    const id = `la-b${i}`, inp = h('input', { class: 'la-entry la-entry-b', id, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'la-grid-help la-msgA' });
    inp.value = t; inp.addEventListener('input', () => { st.b[i] = inp.value; st.origin = 'learner'; update(true); });
    bg.append(h('label', { class: 'kv-visually-hidden', for: id, text: `b, entry ${i + 1}` }), inp);
  });
  $('#la-rows').value = String(m); $('#la-cols').value = String(n);
}
function resizeA(m, n) {
  st.A = Array.from({ length: m }, (_, i) => Array.from({ length: n }, (_, j) => (st.A[i] && st.A[i][j] !== undefined ? st.A[i][j] : i === j ? '1' : '0')));
  st.b = Array.from({ length: m }, (_, i) => (st.b[i] !== undefined ? st.b[i] : '0'));
  st.origin = 'learner'; buildGridA(); update(true);
}
function analyseA() {
  const rA = st.A.map((r) => r.map((t) => readEntry(t, { allowApprox: true }))), rb = st.b.map((t) => readEntry(t, { allowApprox: true }));
  const bad = [...rA.flat(), ...rb].find((r) => !r.ok);
  if (bad) return { ok: false, msg: bad.error };
  const A = rA.map((r) => r.map((x) => x.value)), b = rb.map((x) => x.value);
  const fit = fitOf(A, b);
  const m = A.length, n = A[0].length;
  const rss0 = isExact(fit.rss) ? fit.rss.isZero() : fit.rss <= 1e-24 * Math.max(1, b.reduce((s, x) => s + num(x) ** 2, 0));
  const Atr = fit.exact ? fit.normalResidual : L.transpose(fit.Af).map((col) => col.reduce((s, a, i) => s + a * fit.res[i], 0));
  return { ok: true, A, b, m, n, fit, exact: fit.exact, rank: fit.rank, inCol: rss0, Atr, bZero: b.every((x) => num(x) === 0) };
}
function readoutsA(f) {
  $('#la-msgA').textContent = f.ok ? '' : f.msg;
  if (!f.ok) return;
  const { m, n, fit } = f, r = fit.rank;
  const sp = r === 0 ? 'only the zero vector' : r === m ? `all of ℝ${m === 2 ? '²' : m === 3 ? '³' : '^' + m}` : r === 1 ? 'a line through 0' : r === 2 && m === 3 ? 'a plane through 0' : `a ${r}-dimensional subspace`;
  $('#la-colsp').innerHTML = `C(A) is ${sp} in ℝ${m === 2 ? '²' : m === 3 ? '³' : m === 4 ? '⁴' : '⁵'} (rank ${r}${f.exact ? '' : ', numerically'}). ${f.inCol ? 'b is in C(A): A·x = b can be solved exactly.' : 'b is not in C(A): A·x = b has no solution, so least squares finds the closest A·x̂.'}`;
  $('#la-xhat').innerHTML = `x̂ = ${vecH(fit.x)}${fit.unique ? '' : ' (the shortest of many: see "Unique?")'}`;
  $('#la-ax').innerHTML = `A·x̂ = ${vecH(fit.fit)}`;
  $('#la-res').innerHTML = `r = ${vecH(fit.res)}; ‖r‖² = ${valH(fit.rss)}, so the distance from b to C(A) is ${rootH(fit.rss)}`;
  $('#la-atr').innerHTML = `Aᵀr = ${vecH(f.Atr)}${f.exact ? ': exactly 0, so r is perpendicular to every column of A' : ': 0 up to rounding'}`;
  const At = L.transpose(f.exact ? f.A : fit.Af);
  const AtA = f.exact ? fit.G : At.map((x) => At.map((y) => x.reduce((s, a, i) => s + a * y[i], 0)));
  const Atb = f.exact ? fit.Atb : At.map((x) => x.reduce((s, a, i) => s + a * fit.bf[i], 0));
  $('#la-normal').innerHTML = `<div class="la-qr-eq">${matrixHTML(AtA, { label: 'A transpose A', cls: 'la-matrix-inline' })} x̂ = ${matrixHTML(Atb.map((v) => [v]), { label: 'A transpose b', cls: 'la-matrix-inline' })}</div><p>${fit.unique ? (f.exact ? 'AᵀA is invertible, so x̂ = (AᵀA)⁻¹Aᵀb, computed exactly.' : 'These are the normal equations; in floating point the page solves the problem with Householder QR instead of forming them.') : 'AᵀA is singular here, so it is never inverted.'}</p>`;
  if (fit.unique) $('#la-unique').innerHTML = `Yes: the ${n === 1 ? 'column of A is not zero' : 'columns of A are independent'} (rank ${r} = n).`;
  else {
    const gen = f.exact && fit.general && fit.general.length ? ` Every x̂ + t·z with z in the null space of A, spanned by ${fit.general.map(vecH).join(' and ')}, gives the same A·x̂.` : '';
    $('#la-unique').innerHTML = `No: rank ${r} &lt; n = ${n}.${gen} The page shows the shortest one, x̂ = A⁺b (the pseudoinverse).`;
  }
  const k = lsqCondText(fit);
  $('#la-methodA').innerHTML = f.exact ? `Exact fractions${fit.unique ? ' (the normal equations, solved exactly)' : ' (the minimum-norm solution from A = C·F, exactly)'}. ${k}.` : `Floating point: ${fit.method}. ${k}.`;
  // links: the same projection in the projections explorer; Gram–Schmidt on the columns
  const lk = [];
  if (f.exact && m === 3 && n <= 2) { const cols = L.transpose(f.A); const p = { v: f.b, s1: cols[0], ...(n === 2 ? { s2: cols[1] } : {}) }; const href = link('/linear-algebra/orthogonality-projections/', p); if (href) lk.push(`<a href="${href}">The same projection in the projections explorer</a>`); }
  if (f.exact && m <= 4 && n >= 1) { const href = link('/linear-algebra/gram-schmidt-qr/', { matrix: f.A }); if (href) lk.push(`<a href="${href}">Orthogonalize the columns (Gram–Schmidt)</a>`); }
  $('#la-links').innerHTML = lk.length ? `Open in another explorer: ${lk.join(' · ')}` : '';
}
function drawA(f) {
  if (!f.ok) return;
  const { m, fit } = f, d = fit.d, r = fit.rank;
  const Ur = Array.from({ length: r }, (_, k) => d.U.map((row) => row[k]));
  const cols = L.transpose(fit.Af), b = fit.bf, p = fit.fit.map(num), res = fit.res.map(num);
  svg2.toggleAttribute('hidden', m !== 2); svg3.toggleAttribute('hidden', m !== 3); $('#la-nodraw').hidden = m <= 3;
  $('#la-cams').hidden = m !== 3; $('#la-space-keys').hidden = m !== 3;
  if (m === 2) {
    const big = Math.max(1, ...[b, p, ...cols].flatMap((v) => v.map(Math.abs)));
    P2.R = [3, 4, 5, 8, 12, 20, 50, 100].find((x) => x >= big * 1.15) || big * 1.2;
    P2.set('grid0', gridMarkup(P2, { cls: 'la-grid', step: P2.R > 8 ? Math.ceil(P2.R / 8) : 1 }) + tickMarkup(P2, P2.R > 8 ? Math.ceil(P2.R / 4) : 1));
    P2.set('fill', r === 2 ? '<rect class="la-sp-fill la-sp-col" x="0" y="0" width="600" height="600"/>' : '');
    P2.set('lines', r === 1 ? lineMarkup(P2, [0, 0], Ur[0], 'la-sp-line la-sp-col') : '');
    const vec = [], lab = [];
    cols.forEach((c, j) => { if (Math.hypot(...c) > 0) { vec.push(arrowMarkup(P2, [0, 0], c, 'la-arrow la-a la-thin')); lab.push(labelMarkup(P2, c, `a${'₁₂₃'[j]}`, 'la-label la-label-a', c)); } });
    if (Math.hypot(...p) > 0) { vec.push(arrowMarkup(P2, [0, 0], p, 'la-arrow la-p')); lab.push(labelMarkup(P2, p, 'A·x̂', 'la-label la-label-p', [p[1], -p[0]])); }
    if (Math.hypot(...res) > 1e-12 * Math.max(1, Math.hypot(...b))) vec.push(arrowMarkup(P2, p, b, 'la-arrow la-r'));
    if (Math.hypot(...b) > 0) { vec.push(arrowMarkup(P2, [0, 0], b, 'la-arrow la-v')); lab.push(labelMarkup(P2, b, 'b', 'la-label la-label-v', b)); }
    P2.set('vectors', vec.join('')); P2.set('labels', lab.join(''));
    $('#la-plane-desc').textContent = describeA(f);
  } else if (m === 3) {
    const big = Math.max(1e-9, ...[b, p, ...cols].map((v) => Math.hypot(...v))), sc = 2.6 / big, s3 = (v) => v.map((x) => x * sc);
    if (st.reframe) {   // a new example: turn the view so that r and the column space are seen well (never while typing)
      st.reframe = false;
      const lines = [res, b, p, ...cols].filter((v) => Math.hypot(...v) > 1e-9 * big);
      V3.bestCamera(lines, r === 2 ? [[Ur[0][1] * Ur[1][2] - Ur[0][2] * Ur[1][1], Ur[0][2] * Ur[1][0] - Ur[0][0] * Ur[1][2], Ur[0][0] * Ur[1][1] - Ur[0][1] * Ur[1][0]]] : []);
    }
    const items = [];
    if (r === 3) items.push({ kind: 'space', cls: 'la-sp-cube la-sp-col', tag: 'C(A): all of ℝ³', tagCls: 'la-label-sp-col' });
    else if (r === 2) items.push({ kind: 'plane', basis: Ur, cls: 'la-sp-plane la-sp-col', tag: 'C(A): a plane', tagCls: 'la-label-sp-col' });
    else if (r === 1) items.push({ kind: 'line', dir: Ur[0], cls: 'la-sp-line la-sp-col', tag: 'C(A): a line', tagCls: 'la-label-sp-col' });
    cols.forEach((c, j) => { if (Math.hypot(...c) > 0) items.push({ kind: 'arrow', to: s3(c), cls: 'la-arrow la-a la-thin', label: `a${'₁₂₃'[j]}`, labelCls: 'la-label la-label-a', head: 10, width: 5 }); });
    if (Math.hypot(...p) > 0) items.push({ kind: 'arrow', to: s3(p), cls: 'la-arrow la-p', label: 'A·x̂', labelCls: 'la-label la-label-p' });
    const rn = Math.hypot(...res);
    if (rn > 1e-12 * Math.max(1, Math.hypot(...b))) {
      items.push({ kind: 'arrow', from: s3(p), to: s3(b), cls: 'la-arrow la-r', label: 'r', labelCls: 'la-label la-label-r', labelAt: 'mid' });
      if (r >= 1 && r < 3) {   // right-angle mark at A·x̂
        const ps = s3(p), a = 0.22; let u = Math.hypot(...ps) > 1e-9 ? ps.map((x) => -x) : Ur[0].slice(); const nu = Math.hypot(...u); u = u.map((x) => (x / nu) * a);
        const rr = res.map((x) => (x / rn) * a);
        items.push({ kind: 'poly', pts: [[0, 1, 2].map((i) => ps[i] + u[i]), [0, 1, 2].map((i) => ps[i] + u[i] + rr[i]), [0, 1, 2].map((i) => ps[i] + rr[i])], cls: 'la-right' });
      }
    }
    if (Math.hypot(...b) > 0) items.push({ kind: 'arrow', to: s3(b), cls: 'la-arrow la-v', label: 'b', labelCls: 'la-label la-label-v' });
    V3.render(items, { title: 'b, the column space of A, and the closest point', desc: describeA(f) });
    $('#la-space-desc').textContent = describeA(f);
  } else $('#la-space-desc').textContent = describeA(f);
}
function describeA(f) {
  return `b = ${vecS(f.b)}. The closest point of the column space is A·x̂ = ${vecS(f.fit.fit)}, with x̂ = ${vecS(f.fit.x)}${f.fit.unique ? '' : ' (the shortest of many)'}. The residual has squared length ${numSpeech(f.fit.rss)} and is perpendicular to every column of A.`;
}

// ------------------------------------------------------------------ mode, update, investigations

function setMode(mode, byLearner = true) {
  st.mode = mode;
  $('#la-modeA').setAttribute('aria-pressed', String(mode === 'A')); $('#la-modeB').setAttribute('aria-pressed', String(mode === 'B'));
  $('#la-panelA').hidden = mode !== 'A'; $('#la-panelB').hidden = mode !== 'B';
  $('#la-legendA').hidden = mode !== 'A'; $('#la-legendB').hidden = mode !== 'B';
  svgC.toggleAttribute('hidden', mode !== 'B');
  if (mode === 'B') { svg2.toggleAttribute('hidden', true); svg3.toggleAttribute('hidden', true); $('#la-nodraw').hidden = true; $('#la-cams').hidden = true; $('#la-space-keys').hidden = true; }
  update(byLearner);
}
function update(byLearner = false, { announce = true } = {}) {
  const warn = [];
  if (st.mode === 'B') {
    const f = analyseB(); FB = f; readoutsB(f); drawB(f);
    if (f.ok) {
      if (!f.exact) warn.push('Approximate coordinates: the fit is computed in floating point (Householder QR, or the SVD when it is not unique), and every value is approximate (≈).');
      if (!f.fit.unique) warn.push('The best fit is not unique: see "Best fit".');
      else if (isFinite(f.fit.cond) && f.fit.cond > 1e6) warn.push(`The columns of the design matrix are nearly parallel (κ₂(A) ≈ ${sci(f.fit.cond).replace(/<\/?sup>/g, '')}): forming AᵀA in floating point would square that.`);
      if (byLearner && announce) live(describeB(f));
    }
    $('#la-links').innerHTML = f.ok && f.exact && f.n <= 5 && f.n >= 2 ? (() => { const href = link('/linear-algebra/least-squares/', { matrix: f.A, b: f.ys }); return href ? `<a href="${href}" id="la-to-geom" class="kv-btn kv-btn--quiet la-btn-sm">See this fit as a projection (the geometry view)</a>` : ''; })() : '';
  } else {
    const f = analyseA(); FA = f; readoutsA(f); drawA(f);
    if (f.ok) {
      if (!f.exact) warn.push('Approximate entries: x̂ is computed in floating point, and every value is approximate (≈).');
      if (!f.fit.unique) warn.push('The least-squares solution is not unique: see "Unique?".');
      if (byLearner && announce) live(describeA(f));
    }
  }
  $('#la-warning').hidden = !warn.length; $('#la-warning').innerHTML = warn.join(' ');
  checkInv({ mode: st.mode, B: FB, A: FA, model: st.model }, byLearner && st.origin === 'learner');
}
const INV = [
  { id: 'exact', title: 'No error left', when: (s) => s.mode === 'A' && s.A.ok && s.A.exact && s.A.inCol && !s.A.bZero && s.A.rank < s.A.m },
  { id: 'parabola', title: 'A curve beats a line', when: (s) => s.mode === 'B' && s.B.ok && s.B.exact && s.B.n >= 4 && s.B.distinctX >= 3 && (s.model === 'quad' ? s.B.fit : s.B.other).rss.isZero() && !(s.model === 'quad' ? s.B.other : s.B.fit).rss.isZero() },
  { id: 'many', title: 'Many best answers', when: (s) => (s.mode === 'B' ? s.B.ok && !s.B.fit.unique : s.A.ok && !s.A.fit.unique) },
  { id: 'squared', title: 'Squared trouble', when: (s) => s.mode === 'B' && s.model === 'line' && s.B.ok && s.B.n >= 2 && s.B.fit.unique && s.B.xs.every((x) => num(x) >= 100) && s.B.fit.cond ** 2 > 1e6 },
];

// ------------------------------------------------------------------ start

$('#la-modeA').addEventListener('click', () => { st.origin = st.origin === 'link' ? 'learner' : st.origin; buildGridA(); setMode('A'); });
$('#la-modeB').addEventListener('click', () => { buildPoints(); st.view = null; setMode('B'); });
$$('[data-model]').forEach((b) => b.addEventListener('click', () => { st.model = b.dataset.model; st.origin = 'learner'; st.view = null; buildPoints(); update(true); }));
$('#la-add').addEventListener('click', addPoint);
$('#la-perp').addEventListener('change', (e) => { st.perp = e.target.checked; st.view = null; update(true, { announce: false }); });
$$('[data-preset]').forEach((b) => b.addEventListener('click', () => { const p = PRESETS_B[b.dataset.preset]; st.model = p.model; st.pts = clone(p.pts); st.origin = 'preset'; st.view = null; buildPoints(); update(false); }));
$$('[data-apreset]').forEach((b) => b.addEventListener('click', () => { const p = PRESETS_A[b.dataset.apreset]; st.A = clone(p.A); st.b = clone(p.b); st.origin = 'preset'; st.reframe = true; buildGridA(); update(false); }));
$('#la-resetB').addEventListener('click', () => { st.model = 'line'; st.pts = clone(PRESETS_B.near.pts); st.perp = false; $('#la-perp').checked = false; st.origin = 'preset'; st.view = null; buildPoints(); update(false); live('Back to the starting data.', true); });
$('#la-resetA').addEventListener('click', () => { st.A = clone(PRESETS_A.plane.A); st.b = clone(PRESETS_A.plane.b); st.origin = 'preset'; st.reframe = true; buildGridA(); update(false); live('Back to the starting example.', true); });
$('#la-rows').addEventListener('change', (e) => resizeA(+e.target.value, st.A[0].length));
$('#la-cols').addEventListener('change', (e) => resizeA(st.A.length, +e.target.value));
V3.cameraButtons($('#la-cams'), '');
// the chart's clipping rectangle (the data area)
svgC.insertAdjacentHTML('afterbegin', `<defs><clipPath id="la-chart-clip"><rect x="${X0}" y="${Y0}" width="${X1 - X0}" height="${Y1 - Y0}"/></clipPath></defs>`);

// links: #matrix=…&b=… (the geometry view) or #pts=x,y;x,y&model=line|quad (fitting data)
function fromHash() {
  const hm = readHash();
  if (hm.has('matrix')) {
    const r = decodeMatrix(hm.get('matrix'), { maxRows: 5, maxCols: 3 });
    if (!r.ok || r.M.length < 2) return false;
    const b = hm.has('b') ? decodeVector(hm.get('b'), r.M.length) : { ok: true, v: r.M.map(() => Q.ZERO) };
    if (!b.ok) return false;
    st.A = r.M.map((row) => row.map((x) => x.toInput())); st.b = b.v.map((x) => x.toInput()); st.mode = 'A'; st.origin = 'link'; st.reframe = true;
    return true;
  }
  if (hm.has('pts')) {
    const r = decodeMatrix(hm.get('pts'), { maxRows: MAXPTS, maxCols: 2, cols: 2 });
    if (!r.ok) return false;
    st.pts = r.M.map((row) => row.map((x) => x.toInput())); st.model = hm.get('model') === 'quad' ? 'quad' : 'line'; st.mode = 'B'; st.origin = 'link'; st.view = null;
    return true;
  }
  return false;
}
fromHash();
addEventListener('hashchange', () => { if (fromHash()) { buildGridA(); buildPoints(); setMode(st.mode, false); } });
labProgress('least-squares').then((p) => { p.visit(); checkInv = investigations(document, INV, p, live); });
buildGridA(); buildPoints(); setMode(st.mode, false);
document.documentElement.classList.add('la-ready');
collapseOnPhones();
expandable(document.querySelector('.la-figure'));
window.__la = { st, get fitB() { return FB; }, get fitA() { return FA; }, update, setMode };

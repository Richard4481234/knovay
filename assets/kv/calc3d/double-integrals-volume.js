// Explorer C1: double integrals as volume (Milestone 3C). A function over a rectangle, the columns of a Riemann sum
// (exact when f is a polynomial and the rectangle's corners are rational), the double integral (exact, or numerical
// with an estimate and a certified bound, computed in a worker), finer and finer grids, and a labelled Monte Carlo
// rough check.
import * as S from '../calc/sym.js';
import { Q } from '../la/rational.js';
import * as P from '../calc/poly.js';
import { sig } from '../calc/result.js';
import { sampleGraph } from '../calc/sample.js';
import { gridSurface, ramp, columns, segments } from '../view3d/meshes.js';
import { $, explorerView, expressionInput, setText, setupInvestigations, announce, readHash, writeHash, linkButton, chips, gridNotes, readNumber } from './explorer.js';
import { integrals, showResult, esc } from './intkit.js';

const PRESETS = [
  { name: 'Paraboloid over a square: x² + y²', f: 'x^2 + y^2', r: ['0', '2', '0', '2'], note: 'exactly 32/3: each of x² and y² contributes 16/3' },
  { name: 'A plane: 6 − x − 2y', f: '6 - x - 2y', r: ['0', '2', '0', '1'], note: 'exactly 8, and every midpoint sum is exactly 8 too (the graph is a plane)' },
  { name: 'Signed volume: xy', f: 'x*y', r: ['-1', '2', '-1', '1'], note: 'exactly 0: the columns below the plane cancel those above' },
  { name: 'Saddle: x² − y²', f: 'x^2 - y^2', r: ['-1', '1', '-1', '1'], note: 'exactly 0, by symmetry' },
  { name: 'A bump: e^(−(x² + y²))', f: 'exp(-(x^2 + y^2))', r: ['-2', '2', '-2', '2'], note: 'π·erf(2)² ≈ 3.11227, computed numerically here' },
  { name: 'Waves: sin x cos y', f: 'sin(x)*cos(y)', r: ['0', 'pi', '0', 'pi/2'], note: 'exactly 2 = (∫ sin x dx)(∫ cos y dy), computed numerically here' },
  { name: 'Under a dome: √(4 − x² − y²)', f: 'sqrt(4 - x^2 - y^2)', r: ['-1', '1', '-1', '1'], note: 'computed numerically' },
];
const SIZES = [1, 2, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24, 32, 40];
const RULES = { ll: 'lower left corners', mid: 'midpoints', ur: 'upper right corners' }, OFF = { ll: 0, mid: 0.5, ur: 1 };
let F = null, f = null, fPoly = null, rect = null, m = 4, n = 4, rule = 'mid', preset = PRESETS[0], fromPreset = true;
let view = null, sum = null, integral = null, check = () => {}, lastByLearner = false, zScale = 1;

// ---------------------------------------------------------------- reading the rectangle
function readRect() {
  const ids = ['#c3-a', '#c3-b', '#c3-c', '#c3-d'], names = ['a', 'b', 'c', 'd'];
  const v = ids.map((id, i) => readNumber($(id).value, { name: `${i < 2 ? 'x' : 'y'} ${i % 2 ? 'to' : 'from'}` }));
  const bad = v.find((r) => r.error);
  ids.forEach((id, i) => { if (v[i].error) $(id).setAttribute('aria-invalid', 'true'); else $(id).removeAttribute('aria-invalid'); });
  if (bad) return { error: bad.error };
  if (!(v[1].value > v[0].value)) return { error: 'x: the upper end must be greater than the lower end' };
  if (!(v[3].value > v[2].value)) return { error: 'y: the upper end must be greater than the lower end' };
  if (v[1].value - v[0].value > 40 || v[3].value - v[2].value > 40) return { error: 'Keep each side of the rectangle at most 40 long' };
  return { a: v[0], b: v[1], c: v[2], d: v[3], texts: v.map((r) => r.text), names };
}
const rational = (r) => r.node.t === 'n';

// ---------------------------------------------------------------- the Riemann sum
// exact (a KP) when f is a polynomial and the corners are rational; otherwise floating point
function riemann(mm, nn, rr) {
  const { a, b, c, d } = rect, s = OFF[rr];
  if (fPoly && [a, b, c, d].every(rational)) {
    const A = a.node.q, B = b.node.q, C = c.node.q, D = d.node.q, dx = B.sub(A).div(mm), dy = D.sub(C).div(nn), off = rr === 'mid' ? Q.of(1, 2) : Q.of(OFF[rr]);
    let tot = P.ZERO; const hs = [];
    for (let j = 0; j < nn; j++) for (let i = 0; i < mm; i++) {
      const x = A.add(dx.mul(off.add(i))), y = C.add(dy.mul(off.add(j))), v = fPoly.evalAt([x, y]);
      tot = tot.add(v); hs.push(v.toNumber());
    }
    const val = tot.scale(dx.mul(dy));
    return { exact: true, kp: val, value: val.toNumber(), heights: hs };
  }
  const dx = (b.value - a.value) / mm, dy = (d.value - c.value) / nn, hs = [];
  let tot = 0;
  for (let j = 0; j < nn; j++) for (let i = 0; i < mm; i++) {
    const x = a.value + (i + s) * dx, y = c.value + (j + s) * dy, v = f([x, y]);
    if (!Number.isFinite(v)) return { exact: false, bad: [x, y], heights: hs };
    tot += v; hs.push(v);
  }
  return { exact: false, value: tot * dx * dy, heights: hs };
}
const sumText = (r) => (r.bad ? `not defined: f has no value at the sample point (${sig(r.bad[0], 4)}, ${sig(r.bad[1], 4)})` : r.exact ? (/[π√/]/.test(r.kp.text()) ? `${r.kp.text()} ≈ ${sig(r.value, 8)}` : r.kp.text()) : `≈ ${sig(r.value, 8)}`);

// a pseudo-random sample (the same every time): mean and standard error of f, times the area
function monteCarlo(N = 4000) {
  let seed = 0x9e3779b9; const rnd = () => { seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t ^= t + Math.imul(t ^ (t >>> 7), 61 | t); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const { a, b, c, d } = rect, area = (b.value - a.value) * (d.value - c.value);
  let s1 = 0, s2 = 0;
  for (let k = 0; k < N; k++) { const v = f([a.value + (b.value - a.value) * rnd(), c.value + (d.value - c.value) * rnd()]); if (!Number.isFinite(v)) return null; s1 += v; s2 += v * v; }
  const mean = s1 / N, sd = Math.sqrt(Math.max(0, s2 / N - mean * mean));
  return { value: mean * area, se: (sd / Math.sqrt(N)) * area, N };
}

// ---------------------------------------------------------------- the view
let making = null;
async function ensureView(win) {
  while (making) await making;
  if (view && view.__win === win.key) return;
  making = (async () => {
    const reuse = view; view = null;
    view = await explorerView($('#c3-view'), { bounds: win.bounds, label: 'The graph of f over the rectangle, with the columns of the Riemann sum', describe, axesOptions: { step: win.step } }, reuse);
    view.__win = win.key; view.on('backend', () => draw(false));
  })();
  await making; making = null;
}
function windowFor() {
  const { a, b, c, d } = rect, G = sampleGraph(f, { x: [a.value, b.value], y: [c.value, d.value] }, 24, { domain: F });
  let lo = 0, hi = 0; for (const v of G.values) if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); }
  if (hi - lo < 1e-9) hi = lo + 1;
  // heights are drawn at a power-of-2 scale k when they would dwarf the rectangle or vanish beside it (the page says so)
  const side = Math.max(b.value - a.value, d.value - c.value);
  let k = 1; while ((hi - lo) * k > 1.5 * side && k > 2 ** -10) k /= 2; while ((hi - lo) * k < side / 4 && k < 4) k *= 2;
  zScale = k;
  const pad = (p, q) => [p - (q - p) * 0.05, q + (q - p) * 0.05], span = Math.max(side, (hi - lo) * k);
  const step = span > 16 ? 5 : span > 6 ? 2 : span > 2.5 ? 1 : 0.5;
  const bounds = { x: pad(a.value, b.value), y: pad(c.value, d.value), z: pad(lo * k, hi * k) };
  return { bounds, step, key: JSON.stringify(bounds) };
}
function draw(announceIt) {
  if (!view || !rect || !F) return;
  const { a, b, c, d } = rect;
  const G = sampleGraph(f, { x: [a.value, b.value], y: [c.value, d.value] }, view.detail.surface, { domain: F });
  let zlo = Infinity, zhi = -Infinity; for (const v of G.values) if (Number.isFinite(v)) { zlo = Math.min(zlo, v); zhi = Math.max(zhi, v); }
  const k = zScale, col = (z) => ramp(zhi > zlo ? (z / k - zlo) / (zhi - zlo) : 0.5);
  const showCols = $('#c3-show-cols').checked, showSurf = $('#c3-show-surf').checked;
  if (k !== 1) { const pts = Float64Array.from(G.points); for (let i = 2; i < pts.length; i += 3) pts[i] *= k; G.points = pts; G.values = Float64Array.from(G.values, (v) => v * k); }
  if (showSurf) view.set('surface', gridSurface(G, { color: (p) => col(p[2]), opacity: showCols ? 0.45 : 1 })); else view.remove('surface');
  const dx = (b.value - a.value) / m, dy = (d.value - c.value) / n;
  if (showCols && sum && sum.heights.length === m * n && m * n <= 1600) {
    const list = [];
    for (let j = 0; j < n; j++) for (let i = 0; i < m; i++) list.push({ x: [a.value + i * dx, a.value + (i + 1) * dx], y: [c.value + j * dy, c.value + (j + 1) * dy], h: sum.heights[j * m + i] * k });
    view.set('columns', columns(list, { colorOf: (it) => (it.h < 0 ? [0.34, 0.45, 0.78] : col(it.h)) }));
  } else view.remove('columns');
  view.set('rect', segments([[[a.value, c.value, 0], [b.value, c.value, 0]], [[b.value, c.value, 0], [b.value, d.value, 0]], [[b.value, d.value, 0], [a.value, d.value, 0]], [[a.value, d.value, 0], [a.value, c.value, 0]]], { color: [0.76, 0.25, 0.05] }));
  const notes = gridNotes(G, '');
  const scaleNote = k === 1 ? '' : `Heights are drawn at ${k < 1 ? `1/${1 / k} of` : `${k} times`} their size, so that the picture fits; the numbers are not scaled.`;
  setText($('#c3-notes'), [scaleNote, notes.length ? `The surface: ${notes.join('; ')}.` : ''].filter(Boolean).join(' '));
  view.describe();
  if (announceIt) announce(`${m} by ${n} columns at the ${RULES[rule]}: sum ${$('#c3-sum').textContent}`);
}
function describe() {
  if (!rect || !F) return '';
  const below = sum && sum.heights ? sum.heights.filter((h) => h < 0).length : 0;
  return `The graph of z = ${S.pretty(F.expr)} over the rectangle x from ${rect.texts[0]} to ${rect.texts[1]}, y from ${rect.texts[2]} to ${rect.texts[3]} (outlined in orange on the floor), coloured from navy (low) to gold (high)${zScale !== 1 ? `, with heights drawn at ${zScale < 1 ? `1/${1 / zScale} of` : `${zScale} times`} their size` : ''}. ${$('#c3-show-cols').checked ? `${m} × ${n} columns stand on the grid, each as tall as f at the ${RULES[rule].replace(/s$/, '')} of its small rectangle${below ? `; ${below} of them hang below the plane (blue) and count negatively` : ''}.` : 'The columns are hidden.'} Riemann sum: ${$('#c3-sum').textContent}. ${$('#c3-int').getAttribute('aria-label') || ''}`;
}
function colTable() {
  const el = $('#c3-coltable'); if (!el || !sum || !sum.heights) return;
  if (m * n > 64) { el.innerHTML = `<p class="la-help">With ${m * n} columns the table would be too long; choose at most 64 columns (8 × 8) to list their heights.</p>`; return; }
  const { a, b, c, d } = rect, dx = (b.value - a.value) / m, dy = (d.value - c.value) / n, s = OFF[rule];
  let h = `<table class="c3-table c3-values"><caption>Column heights f(sample point), sample points at the ${RULES[rule]}</caption><thead><tr><th scope="col">y \\ x</th>${Array.from({ length: m }, (_, i) => `<th scope="col">${esc(sig(a.value + (i + s) * dx, 4))}</th>`).join('')}</tr></thead><tbody>`;
  for (let j = n - 1; j >= 0; j--) h += `<tr><th scope="row">${esc(sig(c.value + (j + s) * dy, 4))}</th>${Array.from({ length: m }, (_, i) => `<td>${esc(sig(sum.heights[j * m + i], 4))}</td>`).join('')}</tr>`;
  el.innerHTML = h + '</tbody></table>';
}

// ---------------------------------------------------------------- recomputing
const jobs = integrals({ status: $('#c3-status'), cancel: $('#c3-cancel'), onDone: (by, st) => { if (st.cancelled || st.failed) { integral = null; showResult($('#c3-int'), null); setText($('#c3-int'), st.cancelled ? 'Cancelled.' : 'The calculation failed.'); return; } integral = by.I; showResult($('#c3-int'), integral, { name: 'Double integral' }); compare(); convergence(); runCheck(); if (view) view.describe(); } });
async function recompute(byLearner) {
  lastByLearner = byLearner;
  const r = readRect();
  setText($('#c3-r-msg'), r.error || '');
  if (r.error || !F) return;
  rect = r;
  sum = riemann(m, n, rule);
  setText($('#c3-sum'), sumText(sum)); $('#c3-sum').dataset.kind = sum.bad ? 'undefined' : sum.exact ? 'exact' : 'approx';
  const mc = monteCarlo();
  setText($('#c3-mc'), mc ? `≈ ${sig(mc.value, 4)} ± ${sig(mc.se, 2)} (Monte Carlo: f's average at ${mc.N.toLocaleString('en-US')} pseudo-random points times the area; a rough cross-check, not the answer)` : 'not available: f is undefined at some of the random points');
  integral = null; setText($('#c3-int'), ''); setText($('#c3-diff'), '');
  jobs.run([{ key: 'I', spec: { system: 'cartesian2', order: ['y', 'x'], bounds: { y: [r.texts[2], r.texts[3]], x: [r.texts[0], r.texts[1]] } }, f: $('#c3-f').value, opts: { tol: 1e-9 } }]);
  await ensureView(windowFor());
  draw(byLearner); colTable();
  writeHash({ f: $('#c3-f').value, r: r.texts, m, n, s: rule });
  runCheck();
}
function compare() {
  const el = $('#c3-diff');
  if (!sum || sum.bad || !integral || (integral.kind !== 'exact' && integral.kind !== 'approx')) { setText(el, ''); return; }
  if (sum.exact && integral.kind === 'exact') {
    const dd = sum.kp.sub(fromJSON(integral.kp));
    setText(el, dd.isZero() ? '0 exactly: this sum equals the integral' : `${dd.text()}${/[π√/]/.test(dd.text()) ? ` ≈ ${sig(dd.toNumber(), 4)}` : ''} (exact)`);
    return;
  }
  const e = sum.value - integral.value;
  setText(el, `≈ ${sig(e, 4)}${integral.kind === 'approx' ? ` (the integral's own estimated error is ${sig(integral.error.value, 2)})` : ''}`);
}
// a KP from regions.js's exported components
function fromJSON(list) {
  const t = [];
  for (const [p, comps] of list) { while (t.length <= p) t.push(P.K.of(0)); t[p] = new P.K(comps.map((s) => Q.parse(s))); }
  return new P.KP(t);
}
// sums on n × n grids, after the main readouts (exact sums of n = 64 take a moment)
let convTimer = null;
function convergence() {
  clearTimeout(convTimer);
  convTimer = setTimeout(() => {
    const el = $('#c3-conv'); if (!el || !rect) return;
    const rows = [];
    for (const k of [1, 2, 4, 8, 16, 32, 64]) {
      const r1 = riemann(k, k, rule), r2 = rule === 'mid' ? r1 : riemann(k, k, 'mid');
      const err = (r) => (integral && (integral.kind === 'exact' || integral.kind === 'approx') && !r.bad ? sig(r.value - integral.value, 3) : '');
      rows.push(`<tr><th scope="row">${k} × ${k}</th>${rule === 'mid' ? '' : `<td>${esc(r1.bad ? 'not defined' : sig(r1.value, 8))}</td><td>${esc(err(r1))}</td>`}<td>${esc(r2.bad ? 'not defined' : sig(r2.value, 8))}</td><td>${esc(err(r2))}</td></tr>`);
    }
    el.innerHTML = `<table class="c3-table"><caption>Riemann sums on finer grids${integral && integral.kind !== 'unresolved' ? `, and their difference from the integral` : ''}</caption><thead><tr><th scope="col">Grid</th>${rule === 'mid' ? '' : `<th scope="col">${esc(RULES[rule].replace(/^./, (c) => c.toUpperCase()))}</th><th scope="col">Difference</th>`}<th scope="col">Midpoints</th><th scope="col">Difference</th></tr></thead><tbody>${rows.join('')}</tbody></table>`;
  }, 30);
}

// ---------------------------------------------------------------- controls
for (const id of ['#c3-m', '#c3-n']) $(id).innerHTML = SIZES.map((k) => `<option value="${k}">${k}</option>`).join('');
$('#c3-m').value = String(m); $('#c3-n').value = String(n);
$('#c3-m').addEventListener('change', () => { m = +$('#c3-m').value; recompute(true); });
$('#c3-n').addEventListener('change', () => { n = +$('#c3-n').value; recompute(true); });
for (const r of document.querySelectorAll('input[name="c3-rule"]')) r.addEventListener('change', () => { rule = r.value; recompute(true); });
for (const id of ['#c3-show-cols', '#c3-show-surf']) $(id).addEventListener('change', () => { draw(false); });
for (const id of ['#c3-a', '#c3-b', '#c3-c', '#c3-d']) $(id).addEventListener('change', () => { fromPreset = false; recompute(true); });
chips($('#c3-presets'), PRESETS, (p) => {
  preset = p; fromPreset = true;
  ['#c3-a', '#c3-b', '#c3-c', '#c3-d'].forEach((id, i) => { $(id).value = p.r[i]; });
  input.set(p.f, false);
  announce(`${p.name}. The integral is ${p.note}.`);
});
const input = expressionInput($('#c3-f'), { variables: ['x', 'y'], msg: $('#c3-f-msg'), readAs: $('#c3-f-read'), onChange: (G, { byLearner }) => {
  F = G; f = S.compileFloat(G);
  const pp = P.fromSym(G.expr, { x: P.Poly.variable(['x', 'y'], 'x'), y: P.Poly.variable(['x', 'y'], 'y') }, ['x', 'y']); fPoly = pp.poly || null;
  if (byLearner) fromPreset = false;
  recompute(byLearner);
} });
linkButton($('#c3-link'), $('#c3-link-status'));

// ---------------------------------------------------------------- investigations
const keyOf = (src) => { try { return S.key(S.fromText(src, ['x', 'y']).expr); } catch (e) { return ''; } };
const PARAB = keyOf('x^2 + y^2');
function notConstant() {
  if (!rect) return false;
  const { a, b, c, d } = rect, vals = [[0.13, 0.29], [0.71, 0.44], [0.37, 0.83], [0.9, 0.1]].map(([s, t]) => f([a.value + (b.value - a.value) * s, c.value + (d.value - c.value) * t]));
  return vals.some((v) => Math.abs(v - vals[0]) > 1e-12 * (1 + Math.abs(vals[0])));
}
function notZero() {
  if (!rect) return false;
  const { a, b, c, d } = rect;
  for (let i = 1; i < 8; i++) for (let j = 1; j < 8; j++) { const v = f([a.value + (b.value - a.value) * i / 8, c.value + (d.value - c.value) * j / 8]); if (Number.isFinite(v) && v !== 0) return true; }
  return false;
}
const exactEqual = () => sum && sum.exact && integral && integral.kind === 'exact' && sum.kp.sub(fromJSON(integral.kp)).isZero();
function runCheck() {
  check({ F, sum, integral, m, n, rule, rect }, lastByLearner);
}
check = await setupInvestigations('double-integrals-volume', [
  { id: 'signed-zero', title: 'Volume that cancels', when: () => !fromPreset && integral && integral.kind === 'exact' && integral.value === 0 && integral.text === '0' && notZero() },
  { id: 'one-column', title: 'One column is enough', when: () => rule === 'mid' && m === 1 && n === 1 && exactEqual() && notConstant() },
  { id: 'few-columns', title: 'Close with few columns', when: () => F && S.key(F.expr) === PARAB && rect && rect.texts.every((t, i) => Number(t) === [0, 2, 0, 2][i] && /^\s*[02]\s*$/.test(t)) && m * n <= 16 && sum && !sum.bad && Math.abs(sum.value - 32 / 3) <= 0.2 },
]);

// ---------------------------------------------------------------- a link
const H = readHash();
if (H.get('m') && SIZES.includes(+H.get('m'))) { m = +H.get('m'); $('#c3-m').value = H.get('m'); }
if (H.get('n') && SIZES.includes(+H.get('n'))) { n = +H.get('n'); $('#c3-n').value = H.get('n'); }
if (H.get('s') && OFF[H.get('s')] !== undefined) { rule = H.get('s'); for (const r of document.querySelectorAll('input[name="c3-rule"]')) r.checked = r.value === rule; }
if (H.get('r') && H.get('r').split(',').length === 4) { const t = H.get('r').split(','); if (t.every((x) => !readNumber(x).error)) ['#c3-a', '#c3-b', '#c3-c', '#c3-d'].forEach((id, i) => { $(id).value = t[i]; }); }
if (H.get('f')) { try { S.fromText(H.get('f'), ['x', 'y']); fromPreset = true; input.set(H.get('f'), false); } catch (e) { setText($('#c3-f-msg'), `The link's function could not be used: ${e.message}`); } }

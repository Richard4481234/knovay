// Explorer A6: tangent vectors and arc length (Milestone 3A). r′ symbolic (exact at exact t₀); the difference quotient
// in floating point; the length by quadrature with an error estimate and a lower bound; the exact length for the
// examples, shown only while the curve and interval are exactly the example's.
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { describe as describeResult } from '../calc/result.js';
import { length, invariants } from '../calc/curves.js';
import { segments, hex } from '../view3d/meshes.js';
import { readCurve, windowFor, sample, drawTube, drawArrows, substituted } from './curvekit.js';
import { $, explorerView, setText, dec, sig, vecText, setupInvestigations, announce, readHash, writeHash, linkButton, chips, readNumber, shortResult, markPoint, valueTable } from './explorer.js';

const PRESETS = [
  { name: 'Helix', r: ['cos(t)', 'sin(t)', 't/4'], ab: ['0', '4pi'], t: '1', exact: { text: '√17·π ≈ 12.9531', why: '|r′(t)| = √(sin²t + cos²t + 1/16) = √17/4 is constant, so L = (√17/4)·4π = √17·π.', value: Math.sqrt(17) * Math.PI } },
  { name: '(t, t², 2t³/3)', r: ['t', 't^2', '(2/3)t^3'], ab: ['0', '1'], t: '1/2', exact: { text: '5/3', why: '|r′(t)| = √(1 + 4t² + 4t⁴) = 1 + 2t², so L = ∫₀¹ (1 + 2t²) dt = 1 + 2/3 = 5/3.', value: 5 / 3 } },
  { name: '(2t, t², ln t)', r: ['2t', 't^2', 'ln(t)'], ab: ['1', 'e'], t: '2', exact: { text: 'e² ≈ 7.38906', why: '|r′(t)| = √(4 + 4t² + 1/t²) = 2t + 1/t, so L = ∫₁ᵉ (2t + 1/t) dt = (e² − 1) + 1 = e².', value: Math.E ** 2 } },
  { name: 'Circle of radius 3, twice round', r: ['3cos(t)', '3sin(t)', '0'], ab: ['0', '4pi'], t: '1', exact: { text: '12π ≈ 37.6991', why: 'the speed is 3 and the time is 4π, so L = 12π: twice the circumference 6π, because the point goes round twice.', value: 12 * Math.PI } },
  { name: 'A cusp: (t², t³, 0)', r: ['t^2', 't^3', '0'], ab: ['-1', '1'], t: '0', exact: { text: '2(13√13 − 8)/27 ≈ 2.87943', why: '|r′(t)| = |t|·√(4 + 9t²); each half gives (13√13 − 8)/27.', value: 2 * (13 * Math.sqrt(13) - 8) / 27 } },
];
const st = { R: null, t: '1', h: 1, n: 4, W: 0, fromPreset: true, preset: PRESETS[0], ns: new Set(), lastLen: null, lastSpeedKey: null };
let view = null, making = null, check = () => {};

async function ensureView(W) {
  while (making) await making;
  if (view && st.W === W) return;
  making = (async () => {
    st.W = W; if (view) { view.destroy(); view = null; }
    view = await explorerView($('#c3-view'), { bounds: { x: [-W, W], y: [-W, W], z: [-W, W] }, label: 'A curve with a secant, its tangent vector and an inscribed polygon', describe, axesOptions: { step: W <= 3.5 ? 1 : 2 } });
    view.on('backend', () => draw());
  })();
  await making; making = null;
}
const samePreset = (R) => st.preset && R.srcs.every((s, i) => s.replace(/\s/g, '') === st.preset.r[i].replace(/\s/g, '')) && $('#c3-a').value.trim() === st.preset.ab[0] && $('#c3-b').value.trim() === st.preset.ab[1];
async function update(byLearner, why = '') {
  const R = readCurve(); setText($('#c3-msg'), R.error || ''); if (R.error) return;
  const before = st.R ? { len: st.L && Number.isFinite(st.L.value) ? st.L.value : null, srcs: st.R.srcs, range: st.R.range } : null;
  st.R = R;
  const sl = $('#c3-t'); sl.min = String(R.range[0]); sl.max = String(R.range[1]); sl.step = String(Math.max(0.001, (R.range[1] - R.range[0]) / 1000));
  const tv = readNumber(st.t); if (tv.error || tv.value < R.range[0] || tv.value > R.range[1]) { st.t = $('#c3-a').value.trim(); $('#c3-tt').value = st.t; }
  await ensureView(windowFor(R.C, R.range));
  st.L = length(R.C, R.range[0], R.range[1]);
  setText($('#c3-L'), describeResult(st.L));
  const ex = samePreset(R) ? st.preset.exact : null;
  setText($('#c3-Lx'), ex ? `${ex.text}: ${ex.why}` : 'not known in closed form here (the examples give one)');
  setText($('#c3-rp'), `(${R.C.d1.map((d) => S.pretty(d.expr)).join(', ')})`);
  draw(); point();
  if (why === 'reparam' && before && before.len != null) st.reparam = { lenBefore: before.len, lenAfter: Number.isFinite(st.L.value) ? st.L.value : null, err: (st.L.error && st.L.error.value) || 1e-9 };
  else if (why !== 'reparam') st.reparam = null;
  checkAll(byLearner);
  writeHash({ r: R.srcs.join(';'), i: `${$('#c3-a').value.trim()},${$('#c3-b').value.trim()}`, t: st.t, n: st.n });
}
function polygonLength(C, [a, b], n) { let L = 0, prev = C.r(a); for (let i = 1; i <= n; i++) { const p = C.r(a + (b - a) * i / n); L += Math.hypot(p[0] - prev[0], p[1] - prev[1], p[2] - prev[2]); prev = p; } return L; }
function draw() {
  if (!view || !st.R) return;
  { const [a, b] = st.R.range, ts = Array.from({ length: 9 }, (_, k) => a + (b - a) * k / 8);
    valueTable($('#c3-table'), { caption: 'r(t) at nine evenly spaced values of t (to 4 significant figures)', rowHead: 't', colHead: 'coordinate', rows: ts.map((t) => ({ t, label: sig(t, 4) })), cols: ['x', 'y', 'z'].map((n, i) => ({ i, label: n })), cell: (r, c) => { const v = st.R.C.r(r.t)[c.i]; return Number.isFinite(v) ? sig(v, 4) : 'undefined'; } }); }
  const { C, range } = st.R, W = st.W;
  drawTube(view, 'curve', sample(view, C, range, W), { W, color: '#0A6E52' });
  const pts = Array.from({ length: st.n + 1 }, (_, i) => C.r(range[0] + (range[1] - range[0]) * i / st.n));
  const ok = pts.every((p) => p.every(Number.isFinite));
  if (ok) view.set('polygon', Object.assign(segments(pts.slice(1).map((p, i) => Object.assign([pts[i], p], { color: hex('#1D4ED8') }))), { width: 2.5 })); else view.remove('polygon');
  const Ln = ok ? polygonLength(C, range, st.n) : NaN;
  setText($('#c3-n-out'), String(st.n));
  setText($('#c3-Ln'), Number.isFinite(Ln) ? `≈${sig(Ln, 6)} with ${st.n} chord${st.n === 1 ? '' : 's'}${Number.isFinite(st.L.value) ? `; L − Lₙ ≈ ${sig(st.L.value - Ln, 3)}` : ''}` : 'the curve is undefined at one of the polygon’s points');
  st.Ln = Ln;
  setText($('#c3-notes'), view.detail.lines ? 'Drawn without WebGL: the curve and the vectors are lines.' : '');
}
function point() {
  if (!view || !st.R) return;   // a newer change may be replacing the view
  const { C } = st.R, t0 = readNumber(st.t).value, h = st.h;
  const rp = C.d1.map((d) => valueAt(d, { t: st.t })), p = C.r(t0), q = C.r(t0 + h), v = rp.map((r) => r.value);
  setText($('#c3-t-out'), st.t); setText($('#c3-h-out'), h >= 1e-3 ? String(+h.toPrecision(3)) : `10^${Math.round(Math.log10(h))}`.replace('-', '−'));
  setText($('#c3-rp0'), rp.every((r) => Number.isFinite(r.value)) ? `(${rp.map((r) => shortResult(r, 24)).join(', ')})` : `not defined at t₀ = ${st.t}`);
  const sec = p.map((x, i) => (q[i] - x) / h), gap = Math.hypot(...sec.map((x, i) => x - v[i]));
  setText($('#c3-sec'), sec.every(Number.isFinite) ? `≈${vecText(sec)} with h = ${$('#c3-h-out').textContent}` : (t0 + h > st.R.range[1] + 1e-12 ? 'r(t₀ + h) is past the end of the interval' : 'not defined: r is undefined at t₀ or t₀ + h'));
  setText($('#c3-gap'), Number.isFinite(gap) && v.every(Number.isFinite) ? `≈${sig(gap, 3)}` : '—');
  const sp = valueAt(invariants(C).speed, { t: st.t });
  setText($('#c3-speed'), shortResult(sp));
  const T = Number.isFinite(sp.value) && sp.value > 0 ? v.map((x) => x / sp.value) : null;
  setText($('#c3-T'), T ? `≈${vecText(T)}` : 'not defined: r′(t₀) = 0, so the point has no direction here');
  const W = st.W, list = [];
  if (p.every(Number.isFinite)) {
    if (v.every(Number.isFinite)) list.push({ origin: p, vector: v, color: '#C2410C' });
    if (sec.every(Number.isFinite)) list.push({ origin: p, vector: sec, color: '#7E22CE' });
    view.labels(markPoint(p, 'r(t₀)'));
  } else view.labels([]);
  drawArrows(view, 'vectors', list, W);
  if (p.every(Number.isFinite) && q.every(Number.isFinite)) view.set('chord', Object.assign(segments([Object.assign([p, q], { color: hex('#7E22CE') })]), { width: 2 })); else view.remove('chord');
  st.gap = gap;
  view.describe();
}
function describe() {
  if (!st.R) return '';
  return `The curve r(t) = (${st.R.C.comps.map((c) => S.pretty(c.expr)).join(', ')}), in green, with an inscribed polygon of ${st.n} chords in blue. At t₀ = ${st.t} the orange arrow is r′(t₀) = ${$('#c3-rp0').textContent} and the purple arrow the difference quotient with h = ${$('#c3-h-out').textContent}, ${$('#c3-gap').textContent} away from it. Length ${$('#c3-L').textContent}.`;
}
function checkAll(byLearner) {
  const helix = st.R && ['cos(t)', 'sin(t)', 't/4'].every((s, i) => { const d = S.sub(st.R.C.comps[i].expr, S.fromText(s, ['t']).expr); return d.t === 'n' && d.q.isZero(); });
  const re = st.reparam;
  check({ gap: st.gap, helix, nsCount: helix ? st.ns.size : 0, sameLength: !!(re && re.lenAfter != null && Math.abs(re.lenAfter - re.lenBefore) <= Math.max(10 * re.err, 1e-9 * re.lenBefore) && re.speedChanged) }, byLearner);
}
function setT(text, byLearner) {
  const r = readNumber(text, { name: 't₀' }); if (r.error) { setText($('#c3-msg'), r.error); return; }
  if (r.value < st.R.range[0] || r.value > st.R.range[1]) { setText($('#c3-msg'), 't₀ must lie in the interval.'); return; }
  setText($('#c3-msg'), ''); st.t = text; $('#c3-tt').value = text; $('#c3-t').value = String(r.value); point(); checkAll(byLearner);
}
function setCurve(r, ab, t, byLearner, why) {
  ['#c3-x', '#c3-y', '#c3-z'].forEach((id, i) => { $(id).value = r[i]; }); $('#c3-a').value = ab[0]; $('#c3-b').value = ab[1];
  st.t = t; $('#c3-tt').value = t; return update(byLearner, why);
}
chips($('#c3-presets'), PRESETS, (p) => { st.fromPreset = true; st.preset = p; st.ns = new Set(); setCurve(p.r, p.ab, p.t, false); announce(p.name); });
for (const id of ['#c3-x', '#c3-y', '#c3-z', '#c3-a', '#c3-b']) $(id).addEventListener('change', () => { st.fromPreset = false; update(true); });
$('#c3-t').addEventListener('input', (e) => setT(dec(+e.target.value, 3).replace('−', '-'), true));
$('#c3-tt').addEventListener('change', (e) => setT(e.target.value.trim(), true));
$('#c3-h').addEventListener('input', (e) => { st.h = 10 ** +e.target.value; point(); checkAll(true); });
$('#c3-n').addEventListener('input', (e) => { st.n = +e.target.value; st.ns.add(st.n); draw(); checkAll(true); });
for (const [id, kind] of [['#c3-double', 'double'], ['#c3-reverse', 'reverse']]) $(id).addEventListener('click', async () => {
  const R = readCurve(); if (R.error) return;
  const sp0 = valueAt(invariants(R.C).speed, { t: st.t }).value, at = $('#c3-a').value.trim(), bt = $('#c3-b').value.trim(), tv = st.t;
  const tidy = (x) => { const v = readNumber(x).value; return Number.isInteger(v) ? String(v) : x; };
  st.fromPreset = false;
  await setCurve(substituted(R.srcs, kind), (kind === 'double' ? [`(${at})/2`, `(${bt})/2`] : [`-(${bt})`, `-(${at})`]).map(tidy), tidy(kind === 'double' ? `(${tv})/2` : `-(${tv})`), true, 'reparam');
  const sp1 = valueAt(invariants(st.R.C).speed, { t: st.t }).value;
  if (st.reparam) { st.reparam.speedChanged = Math.abs(sp1 - sp0) > 1e-9 * Math.max(1, sp0); checkAll(true); }
  announce(`Reparametrized. The speed at the same point is now ${$('#c3-speed').textContent}; the length is ${$('#c3-L').textContent}.`);
});
linkButton($('#c3-link'), $('#c3-link-status'));
check = await setupInvestigations('tangents-arc-length', [
  { id: 'secant-close', title: 'Close enough', when: (s) => Number.isFinite(s.gap) && s.gap <= 0.01 },
  { id: 'polygon-grows', title: 'More chords, more length', when: (s) => s.helix && s.nsCount >= 3 },
  { id: 'same-length', title: 'Faster, same length', when: (s) => s.sameLength },
]);
const H = readHash(), rr = H.get('r') ? H.get('r').split(';') : null, ii = H.get('i') ? H.get('i').split(',') : null;
if (H.get('n') && +H.get('n') >= 1 && +H.get('n') <= 64) { st.n = Math.round(+H.get('n')); $('#c3-n').value = String(st.n); }
if (rr && rr.length === 3 && ii && ii.length === 2) { st.preset = PRESETS.find((p) => p.r.join(';') === rr.join(';') && p.ab.join(',') === ii.join(',')) || null; setCurve(rr, ii, H.get('t') || ii[0], false); } else update(false);

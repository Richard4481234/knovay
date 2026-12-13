// Explorer A7: velocity, acceleration and curvature (Milestone 3A). Symbolic derivatives give exact speed, a_T, a_N, κ
// and τ at exact t (calc/curves.js); the frame and the drawn vectors are floating point. N, B, τ and the osculating
// circle are not drawn where κ = 0, and nothing is where r′ = 0.
import * as S from '../calc/sym.js';
import { Q } from '../la/rational.js';
import { valueAt } from '../calc/evaluate.js';
import { at as invariantsAt, frame, acceleration, accelerationAt } from '../calc/curves.js';
import { polylines, tubes, ramp, hex } from '../view3d/meshes.js';
import { readCurve, windowFor, sample, drawTube, drawArrows, mergeMeshes } from './curvekit.js';
import { $, explorerView, setText, dec, sig, vecText, setupInvestigations, announce, readHash, writeHash, linkButton, chips, readNumber, shortResult, markPoint, valueTable } from './explorer.js';

const PRESETS = [
  { name: 'Helix', r: ['cos(t)', 'sin(t)', 't/4'], ab: ['0', '4pi'], t: '1', helix: ['1', '1/4'] },
  { name: 'Circle, radius 2', r: ['2cos(t)', '2sin(t)', '0'], ab: ['0', '2pi'], t: '1' },
  { name: 'A line', r: ['t', '1 + 2t', '3 - t'], ab: ['-2', '2'], t: '0' },
  { name: 'Parabola (t, t², 0)', r: ['t', 't^2', '0'], ab: ['-1.5', '1.5'], t: '1' },
  { name: 'Speed 3 on radius 2', r: ['2cos(3t/2)', '2sin(3t/2)', '0'], ab: ['0', '4pi/3'], t: '1' },
  { name: 'Speeding up round a circle', r: ['cos(t^2)', 'sin(t^2)', '0'], ab: ['0', '2.5'], t: '1' },
  { name: 'Twisted cubic', r: ['t', 't^2', 't^3'], ab: ['-1.2', '1.2'], t: '1/2' },
  { name: 'A cusp: (t², t³, 0)', r: ['t^2', 't^3', '0'], ab: ['-1', '1'], t: '0' },
  { name: 'No third derivative: (t, |t|³, 0)', r: ['t', 'abs(t)^3', '0'], ab: ['-1', '1'], t: '0' },
  { name: 'Almost straight: (t, 10⁻¹³t², 0)', r: ['t', '1e-13*t^2', '0'], ab: ['-1', '1'], t: '0' },
];
const COL = { v: '#0A6E52', a: '#B45309', T: '#C2410C', N: '#1D4ED8', B: '#7E22CE', osc: '#6B8FD6' };
const st = { R: null, t: '1', W: 0, fromPreset: true, movedT: false, playing: null };
let view = null, making = null, check = () => {};
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;

async function ensureView(W) {
  while (making) await making;
  if (view && st.W === W) return;
  making = (async () => {
    st.W = W; if (view) { view.destroy(); view = null; }
    view = await explorerView($('#c3-view'), { bounds: { x: [-W, W], y: [-W, W], z: [-W, W] }, label: 'A point moving along a curve, with its velocity, acceleration and frame', describe, axesOptions: { step: W <= 3.5 ? 1 : 2 } });
    view.on('backend', () => draw());
  })();
  await making; making = null;
}
async function update(byLearner) {
  const R = readCurve(); setText($('#c3-msg'), R.error || ''); if (R.error) return;
  st.R = R; st.A = acceleration(R.C);
  const sl = $('#c3-t'); sl.min = String(R.range[0]); sl.max = String(R.range[1]); sl.step = String(Math.max(0.001, (R.range[1] - R.range[0]) / 1000));
  const tv = readNumber(st.t); if (tv.error || tv.value < R.range[0] || tv.value > R.range[1]) { st.t = $('#c3-a').value.trim(); $('#c3-tt').value = st.t; }
  await ensureView(windowFor(R.C, R.range));
  draw(); point(byLearner);
}
function draw() {
  if (!view || !st.R) return;
  { const [a, b] = st.R.range, ts = Array.from({ length: 9 }, (_, k) => a + (b - a) * k / 8);
    valueTable($('#c3-table'), { caption: 'r(t) at nine evenly spaced values of t (to 4 significant figures)', rowHead: 't', colHead: 'coordinate', rows: ts.map((t) => ({ t, label: sig(t, 4) })), cols: ['x', 'y', 'z'].map((n, i) => ({ i, label: n })), cell: (r, c) => { const v = st.R.C.r(r.t)[c.i]; return Number.isFinite(v) ? sig(v, 4) : 'undefined'; } }); }
  const { C, range } = st.R, W = st.W, pieces = sample(view, C, range, W);
  if ($('#c3-sk').checked && !view.detail.lines) {
    // each sampled point coloured by κ at its own parameter value (navy: straightest, gold: most curved)
    const kAt = (t) => { const v = C.rp(t), a = C.rpp(t), c = [v[1] * a[2] - v[2] * a[1], v[2] * a[0] - v[0] * a[2], v[0] * a[1] - v[1] * a[0]], k = Math.hypot(...c) / Math.hypot(...v) ** 3; return Number.isFinite(k) ? k : 0; };
    const ks = pieces.map((p) => (p.ts || p.map(() => NaN)).map(kAt)), kmax = Math.max(1e-12, ...ks.flat());
    view.set('curve', mergeMeshes(pieces.map((p, j) => tubes([p], { radius: 0.035 * W / 3, sides: view.detail.tubeSides, colorAt: (f) => ramp(ks[j][Math.round(f * (p.length - 1))] / kmax) }))));
    st.kmax = kmax;
  } else drawTube(view, 'curve', pieces, { W, color: '#5B6473', radius: 0.025 });
  setText($('#c3-notes'), view.detail.lines ? 'Drawn without WebGL: the curve and the vectors are lines.' : '');
}
function point(byLearner) {
  if (!view || !st.R) return;   // a newer change may be replacing the view
  const { C } = st.R, t = st.t, tv = readNumber(t).value, W = st.W;
  const rr = C.comps.map((c) => valueAt(c, { t }));
  const inv = invariantsAt(C, t), acc = accelerationAt(C, t, st.A), aT = acc.aT, aN = acc.aN, p = rr.map((x) => x.value);
  // r′ and r″ by their formulas, or, where a formula does not apply at t, from the derivatives at t (3B correction C)
  const D = inv.derivatives || acc.derivatives;
  const vecAt = (forms, k) => { const xs = forms.map((c) => valueAt(c, { t })); return xs.every((x) => Number.isFinite(x.value)) || !D || D.vectors[k].missing ? xs : D.orders[k]; };
  const v = vecAt(C.d1, 0), a = vecAt(C.d2, 1);
  const show = (xs) => (xs.every((x) => Number.isFinite(x.value)) ? `(${xs.map((x) => shortResult(x, 22)).join(', ')})` : 'not defined here');
  setText($('#c3-t-out'), t); setText($('#c3-r'), show(rr)); setText($('#c3-v'), show(v)); setText($('#c3-acc'), show(a));
  setText($('#c3-speed'), shortResult(inv.speed)); setText($('#c3-aT'), shortResult(aT)); setText($('#c3-aN'), shortResult(aN));
  setText($('#c3-k'), shortResult(inv.curvature)); setText($('#c3-tau'), shortResult(inv.torsion));
  const kv = inv.curvature.value;
  const inverse = inv.curvature.node && kv > 0 ? S.pow(inv.curvature.node, S.int(-1)) : null, invText = inverse ? S.pretty(inverse) : '';
  setText($('#c3-rad'), Number.isFinite(kv) ? (kv > 0 ? (inverse && invText.length <= 30 ? invText : `≈${sig(1 / kv, 6)}`) : 'none: κ = 0, the curve is straight here, so there is no osculating circle') : '—');
  const fr = frame(C, tv, { v: v.map((x) => x.value), a: a.map((x) => x.value) });
  const kExact = inv.curvature.kind === 'exact' ? inv.curvature.value : null;
  const noN = !fr || fr.N ? '' : kExact === 0 || (kExact === null && fr.status === 'zero') ? 'N and B are not defined here, because κ = 0 (no unique direction of turning)'
    : kExact > 0 && fr.status !== 'defined' ? `κ is not 0 here (κ = ${shortResult(inv.curvature)}), but r″ points so nearly along T that the direction of turning cannot be computed reliably in floating point, so N and B are not drawn`
      : 'N and B are not drawn: the direction of turning could not be computed reliably here (κ may be very small but not 0)';
  setText($('#c3-frame'), !fr ? 'not defined: r′ = 0, the point has stopped' : fr.N ? `T ≈ ${vecText(fr.T, 3)}, N ≈ ${vecText(fr.N, 3)}, B ≈ ${vecText(fr.B, 3)}` : `T ≈ ${vecText(fr.T, 3)}; ${noN}`);
  // drawing
  const list = [], L = W / 3, scale = (u, k = 1) => u.map((x) => x * k);
  if (p.every(Number.isFinite)) {
    if ($('#c3-sv').checked && v.every((x) => Number.isFinite(x.value))) list.push({ origin: p, vector: v.map((x) => x.value), color: COL.v });
    if ($('#c3-sa').checked && a.every((x) => Number.isFinite(x.value))) list.push({ origin: p, vector: a.map((x) => x.value), color: COL.a });
    if (fr && $('#c3-sc').checked && Number.isFinite(fr.aT)) { list.push({ origin: p, vector: scale(fr.T, fr.aT), color: COL.T }); if (fr.N) list.push({ origin: p, vector: scale(fr.N, fr.aN), color: COL.N }); }
    if (fr && $('#c3-sf').checked) { list.push({ origin: p, vector: scale(fr.T, 0.9 * L), color: COL.T }); if (fr.N) list.push({ origin: p, vector: scale(fr.N, 0.9 * L), color: COL.N }, { origin: p, vector: scale(fr.B, 0.9 * L), color: COL.B }); }
    const labels = markPoint(p, `t = ${t}`);
    if (fr && $('#c3-sf').checked) { labels.push({ position: p.map((x, i) => x + fr.T[i] * L), text: 'T' }); if (fr.N) labels.push({ position: p.map((x, i) => x + fr.N[i] * L), text: 'N' }, { position: p.map((x, i) => x + fr.B[i] * L), text: 'B' }); }
    view.labels(labels);
  } else view.labels([]);
  drawArrows(view, 'vectors', list, W);
  if ($('#c3-so').checked && fr && fr.N && Number.isFinite(kv) && kv > 0 && 1 / kv < 50 * W) {
    const R = 1 / kv, c = p.map((x, i) => x + fr.N[i] * R), circ = Array.from({ length: 129 }, (_, k) => { const s = (k / 128) * 2 * Math.PI; return c.map((x, i) => x - fr.N[i] * R * Math.cos(s) + fr.T[i] * R * Math.sin(s)); });
    view.set('osc', Object.assign(polylines([circ], { color: hex(COL.osc) }), { width: 2 }));
  } else view.remove('osc');
  view.describe();
  check({ R: st.R, aT, a, kappa: inv.curvature, t: tv, tText: t, fromPreset: st.fromPreset, movedT: st.movedT, helix: st.helixAB }, byLearner);
  writeHash({ r: st.R.srcs.join(';'), i: `${$('#c3-a').value.trim()},${$('#c3-b').value.trim()}`, t });
}
function describe() {
  if (!st.R) return '';
  return `The curve r(t) = (${st.R.C.comps.map((c) => S.pretty(c.expr)).join(', ')}), with the point at t = ${st.t}. Velocity ${$('#c3-v').textContent} (green arrow), acceleration ${$('#c3-acc').textContent} (brown arrow). Speed ${$('#c3-speed').textContent}; a_T = ${$('#c3-aT').textContent}; a_N = ${$('#c3-aN').textContent}; curvature ${$('#c3-k').textContent}.`;
}
function setT(text, byLearner) {
  const r = readNumber(text, { name: 't' }); if (r.error) { setText($('#c3-msg'), r.error); return; }
  if (r.value < st.R.range[0] || r.value > st.R.range[1]) { setText($('#c3-msg'), 't must lie in the interval.'); return; }
  setText($('#c3-msg'), ''); st.t = text; $('#c3-tt').value = text; $('#c3-t').value = String(r.value);
  if (byLearner) st.movedT = true;
  point(byLearner);
}
function setCurve(r, ab, t, byLearner) {
  ['#c3-x', '#c3-y', '#c3-z'].forEach((id, i) => { $(id).value = r[i]; }); $('#c3-a').value = ab[0]; $('#c3-b').value = ab[1];
  st.t = t; $('#c3-tt').value = t; st.movedT = false; return update(byLearner);
}
function stop() { if (st.playing) { clearInterval(st.playing); st.playing = null; } $('#c3-play').setAttribute('aria-pressed', 'false'); $('#c3-play').textContent = reduced ? 'Step' : 'Play'; }
// Play moves t forward; with reduced motion it is a Step button that moves t by a twentieth of the interval per press.
$('#c3-play').textContent = reduced ? 'Step' : 'Play';
$('#c3-play').addEventListener('click', () => {
  const [a, b] = st.R.range, step = (b - a) / (reduced ? 20 : 240), next = () => { let v = readNumber(st.t).value + step; if (v > b) v = a; setT(dec(v, 3).replace('−', '-'), true); };
  if (reduced) { next(); return; }
  if (st.playing) { stop(); return; }
  $('#c3-play').setAttribute('aria-pressed', 'true'); $('#c3-play').textContent = 'Pause';
  st.playing = setInterval(next, 50);
});
chips($('#c3-presets'), PRESETS, (p) => { stop(); st.fromPreset = true; st.helixAB = p.helix || null; if (p.helix) { $('#c3-ha').value = p.helix[0]; $('#c3-hb').value = p.helix[1]; } setCurve(p.r, p.ab, p.t, false); announce(p.name); });
$('#c3-hset').addEventListener('click', () => {
  const A = readNumber($('#c3-ha').value, { name: 'a' }), B = readNumber($('#c3-hb').value, { name: 'b' });
  if (A.error || B.error) { setText($('#c3-msg'), A.error || B.error); return; }
  if (!(A.value > 0)) { setText($('#c3-msg'), 'a: the radius must be greater than 0'); return; }
  const at = `(${$('#c3-ha').value.trim()})`, bt = `(${$('#c3-hb').value.trim()})`;
  st.fromPreset = false; st.helixAB = [$('#c3-ha').value.trim(), $('#c3-hb').value.trim()];
  setCurve([`${at}cos(t)`, `${at}sin(t)`, `${bt}t`], ['0', '4pi'], st.t, true);
});
for (const id of ['#c3-x', '#c3-y', '#c3-z', '#c3-a', '#c3-b']) $(id).addEventListener('change', () => { stop(); st.fromPreset = false; st.helixAB = null; update(true); });
$('#c3-t').addEventListener('input', (e) => setT(dec(+e.target.value, 3).replace('−', '-'), true));
$('#c3-tt').addEventListener('change', (e) => setT(e.target.value.trim(), true));
for (const id of ['#c3-sv', '#c3-sa', '#c3-sc', '#c3-sf', '#c3-so']) $(id).addEventListener('change', () => point(false));
$('#c3-sk').addEventListener('change', () => draw());
linkButton($('#c3-link'), $('#c3-link-status'));

const zero = (r) => r.kind === 'exact' && r.value === 0;
const isParabola = (R) => ['t', 't^2', '0'].every((s, i) => { const d = S.sub(R.C.comps[i].expr, S.fromText(s, ['t']).expr); return d.t === 'n' && d.q.isZero(); });
check = await setupInvestigations('velocity-curvature', [
  { id: 'constant-speed-accel', title: 'Steady, yet accelerating', when: (s) => s.movedT && zero(s.aT) && s.a.some((x) => Number.isFinite(x.value) && Math.abs(x.value) > 1e-12) },
  { id: 'helix-half', title: 'Curvature one half', when: (s) => !s.fromPreset && s.helix && readNumber(s.helix[0]).value === 1 && s.kappa.kind === 'exact' && s.kappa.node && s.kappa.node.t === 'n' && s.kappa.node.q.eq(Q.of(1, 2)) },
  { id: 'parabola-vertex', title: 'Sharpest bend', when: (s) => s.movedT && isParabola(s.R) && readNumber(s.tText).value === 0 },
]);
const H = readHash(), rr = H.get('r') ? H.get('r').split(';') : null, ii = H.get('i') ? H.get('i').split(',') : null;
if (rr && rr.length === 3 && ii && ii.length === 2) setCurve(rr, ii, H.get('t') || ii[0], false); else { st.helixAB = ['1', '1/4']; update(false); }

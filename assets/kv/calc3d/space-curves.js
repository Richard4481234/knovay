// Explorer A5: parametric curves in space (Milestone 3A). The curve drawn from samples, the moving point (exact at
// exact t), its trail, direction arrows, shadows on the walls, and reparametrization by substitution.
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { describe as describeResult } from '../calc/result.js';
import { readCurve, windowFor, sample, drawTube, drawArrows, directionArrows, shadows, substituted } from './curvekit.js';
import { $, explorerView, setText, dec, sig, setupInvestigations, announce, readHash, writeHash, linkButton, chips, readNumber, shortResult, markPoint, valueTable } from './explorer.js';

const PRESETS = [
  { name: 'Helix', r: ['cos(t)', 'sin(t)', 't/4'], ab: ['0', '4pi'], t: '2' },
  { name: 'Twisted cubic', r: ['t', 't^2', 't^3'], ab: ['-1.2', '1.2'], t: '0.5' },
  { name: 'Trefoil knot', r: ['(2 + cos(3t))cos(2t)', '(2 + cos(3t))sin(2t)', 'sin(3t)'], ab: ['0', '2pi'], t: '1' },
  { name: 'Cylinder meets plane', r: ['cos(t)', 'sin(t)', '1 - sin(t)'], ab: ['0', '2pi'], t: '1' },
  { name: 'A cusp: (t², t³, 0)', r: ['t^2', 't^3', '0'], ab: ['-1.2', '1.2'], t: '0' },
  { name: 'A line', r: ['1 + t', '2t', '1 - t'], ab: ['-1', '1'], t: '0' },
  { name: 'A circle', r: ['2cos(t)', '2sin(t)', '1'], ab: ['0', '2pi'], t: '1' },
  { name: 'A pause: (t³, t³, t³)', r: ['t^3', 't^3', 't^3'], ab: ['-1.2', '1.2'], t: '0' },
];
const st = { R: null, t: '2', W: 0, fromPreset: true };
let view = null, making = null, check = () => {};

async function ensureView(W) {
  while (making) await making;
  if (view && st.W === W) return;
  making = (async () => {
    st.W = W; if (view) { view.destroy(); view = null; }
    view = await explorerView($('#c3-view'), { bounds: { x: [-W, W], y: [-W, W], z: [-W, W] }, label: 'A curve in space with a point moving along it', describe, axesOptions: { step: W <= 3.5 ? 1 : 2 } });
    view.on('backend', () => draw());
  })();
  await making; making = null;
}
async function update(byLearner) {
  const R = readCurve(); setText($('#c3-msg'), R.error || ''); if (R.error) return;
  st.R = R;
  const sl = $('#c3-t'); sl.min = String(R.range[0]); sl.max = String(R.range[1]); sl.step = String(Math.max(0.001, (R.range[1] - R.range[0]) / 1000));
  const tv = readNumber(st.t);
  if (tv.error || tv.value < R.range[0] || tv.value > R.range[1]) { st.t = $('#c3-a').value.trim(); $('#c3-tt').value = st.t; }
  await ensureView(windowFor(R.C, R.range));
  draw(); point(byLearner);
  writeHash({ r: R.srcs.join(';'), i: `${$('#c3-a').value.trim()},${$('#c3-b').value.trim()}`, t: st.t });
}
function draw() {
  if (!view || !st.R) return;
  { const [a, b] = st.R.range, ts = Array.from({ length: 9 }, (_, k) => a + (b - a) * k / 8);
    valueTable($('#c3-table'), { caption: 'r(t) at nine evenly spaced values of t (to 4 significant figures)', rowHead: 't', colHead: 'coordinate', rows: ts.map((t) => ({ t, label: sig(t, 4) })), cols: ['x', 'y', 'z'].map((n, i) => ({ i, label: n })), cell: (r, c) => { const v = st.R.C.r(r.t)[c.i]; return Number.isFinite(v) ? sig(v, 4) : 'undefined'; } }); }
  const { C, range } = st.R, W = st.W, tv = readNumber(st.t).value;
  const done = sample(view, C, [range[0], Math.max(range[0], tv)], W), rest = sample(view, C, [Math.min(range[1], tv), range[1]], W);
  drawTube(view, 'done', done, { W }); drawTube(view, 'rest', rest, { color: '#9AA3B2', W, radius: 0.025 });
  drawArrows(view, 'dir', directionArrows(C, range, W), W);
  const all = sample(view, C, range, W);
  if ($('#c3-shadow').checked) shadows(view, all, W); else view.remove('shadows');
  const n = all.reduce((s, p) => s + p.length, 0);
  setText($('#c3-drawn'), `${n} sampled points${all.length > 1 ? ` in ${all.length} pieces: between them the curve is undefined somewhere or leaves the window` : ''}${all.unresolved ? `; ${all.unresolved} short stretch${all.unresolved === 1 ? '' : 'es'} could not be shown to be defined and ${all.unresolved === 1 ? 'is' : 'are'} not drawn` : ''}.`);
  setText($('#c3-notes'), view.detail.lines ? 'Drawn without WebGL: the curve is a line with a white edge, so where it crosses itself the strand in front shows a gap in the one behind.' : '');
}
function point(byLearner) {
  if (!view || !st.R) return;   // a newer change may be replacing the view
  const { C } = st.R, rs = C.comps.map((c) => valueAt(c, { t: st.t })), p = rs.map((r) => r.value);
  setText($('#c3-t-out'), st.t);
  const el = $('#c3-r');
  setText(el, rs.every((r) => Number.isFinite(r.value)) ? `(${rs.map((r) => shortResult(r, 24)).join(', ')})` : `undefined at t = ${st.t}: ${describeResult(rs.find((r) => !Number.isFinite(r.value)))}`);
  const sum = valueAt(S.fromText(`(${st.R.srcs[0]}) + (${st.R.srcs[1]}) + (${st.R.srcs[2]})`, ['t']), { t: st.t });
  setText($('#c3-sum'), Number.isFinite(sum.value) ? shortResult(sum) : '—');
  view.labels(p.every(Number.isFinite) ? markPoint(p, `t = ${st.t}`) : []);
  view.describe();
  check({ R: st.R, t: readNumber(st.t).value, fromPreset: st.fromPreset }, byLearner);
}
function describe() {
  if (!st.R) return '';
  return `The curve r(t) = (${st.R.C.comps.map((c) => S.pretty(c.expr)).join(', ')}) for t from ${$('#c3-a').value} to ${$('#c3-b').value}: green where it has been traced up to t = ${st.t}, grey after it, with navy arrows showing the direction of increasing t. The point is at ${$('#c3-r').textContent}.`;
}
function setT(text, byLearner) {
  const r = readNumber(text, { name: 't' }); if (r.error) { setText($('#c3-msg'), r.error); return; }
  if (r.value < st.R.range[0] || r.value > st.R.range[1]) { setText($('#c3-msg'), `t must lie in the interval, from ${$('#c3-a').value} to ${$('#c3-b').value}.`); return; }
  setText($('#c3-msg'), ''); st.t = text; $('#c3-tt').value = text; $('#c3-t').value = String(r.value);
  draw(); point(byLearner);
  writeHash({ r: st.R.srcs.join(';'), i: `${$('#c3-a').value.trim()},${$('#c3-b').value.trim()}`, t: st.t });
}
function setCurve(r, ab, t, byLearner) {
  ['#c3-x', '#c3-y', '#c3-z'].forEach((id, i) => { $(id).value = r[i]; }); $('#c3-a').value = ab[0]; $('#c3-b').value = ab[1];
  st.t = t; $('#c3-tt').value = t; update(byLearner);
}
chips($('#c3-presets'), PRESETS, (p) => { st.fromPreset = true; setCurve(p.r, p.ab, p.t, false); announce(p.name); });
for (const id of ['#c3-x', '#c3-y', '#c3-z', '#c3-a', '#c3-b']) $(id).addEventListener('change', () => { st.fromPreset = false; update(true); });
$('#c3-t').addEventListener('input', (e) => setT(dec(+e.target.value, 3).replace('−', '-'), true));
$('#c3-tt').addEventListener('change', (e) => setT(e.target.value.trim(), true));
$('#c3-shadow').addEventListener('change', () => draw());
for (const [id, kind] of [['#c3-double', 'double'], ['#c3-reverse', 'reverse']]) $(id).addEventListener('click', () => {
  const R = readCurve(); if (R.error) return;
  const a = R.a.value, b = R.b.value, at = $('#c3-a').value.trim(), bt = $('#c3-b').value.trim(), tv = st.t;
  const ab = kind === 'double' ? [`(${at})/2`, `(${bt})/2`] : [`-(${bt})`, `-(${at})`];
  st.fromPreset = false;
  const tidy = (x) => { const v = readNumber(x).value; return Number.isInteger(v) ? String(v) : Number.isInteger(v * 1000) && !/pi|e|sqrt/.test(x) ? String(v) : x; };
  setCurve(substituted(R.srcs, kind), ab.map(tidy), tidy(kind === 'double' ? `(${tv})/2` : `-(${tv})`), true);
  announce(kind === 'double' ? `Substituted 2t for t: the same points are traced on [${dec(a / 2)}, ${dec(b / 2)}], twice as fast.` : `Substituted −t for t: the same points are traced on [${dec(-b)}, ${dec(-a)}], in the opposite direction.`);
});
linkButton($('#c3-link'), $('#c3-link-status'));

// investigations
const helixTwice = (R) => { const ref = ['cos(2t)', 'sin(2t)', '(2t)/4'].map((s) => S.fromText(s, ['t']).expr); return R.C.comps.every((c, i) => { const d = S.sub(c.expr, ref[i]); return d.t === 'n' && d.q.isZero(); }); };
const isCubic = (R) => ['t', 't^2', 't^3'].every((s, i) => { const d = S.sub(R.C.comps[i].expr, S.fromText(s, ['t']).expr); return d.t === 'n' && d.q.isZero(); });
function onCylinder(R) {
  const [a, b] = R.range; let moved = false, first = null;
  for (let i = 0; i <= 60; i++) { const p = R.C.r(a + (b - a) * i / 60); if (!p.every(Number.isFinite) || Math.abs(p[0] * p[0] + p[1] * p[1] - 4) > 1e-9) return false; if (!first) first = p; else if (Math.hypot(p[0] - first[0], p[1] - first[1], p[2] - first[2]) > 1e-6) moved = true; }
  return moved;
}
check = await setupInvestigations('space-curves', [
  { id: 'helix-twice', title: 'Twice as fast', when: (s) => !s.fromPreset && helixTwice(s.R) },
  { id: 'cubic-plane', title: 'Through a plane', when: (s) => isCubic(s.R) && Math.abs(s.t + s.t * s.t + s.t ** 3 - 1) <= 0.02 },
  { id: 'on-cylinder', title: 'On a cylinder', when: (s) => !s.fromPreset && onCylinder(s.R) },
]);
const H = readHash(), rr = H.get('r') ? H.get('r').split(';') : null, ii = H.get('i') ? H.get('i').split(',') : null;
if (rr && rr.length === 3 && ii && ii.length === 2) setCurve(rr, ii, H.get('t') || ii[0], false); else update(false);

// Explorer B2: tangent planes and local linearization (Milestone 3B). The plane z = L(x, y) built from the partial
// derivatives; zooming until the surface looks flat; the linear approximation and its error; and differentiability as
// "the error is small compared with the distance": (f − L)/r → 0. That ratio, sampled on circles of shrinking radius,
// is shown as evidence only. A verdict is given only when it is proved: differentiable when the partial derivatives
// are continuous near the point (they are defined by formulas on a whole box), not differentiable when a partial
// derivative does not exist or when, along one direction, the ratio is computed exactly and does not tend to 0.
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { isNumber, describe as describeResult } from '../calc/result.js';
import { describeDerivativeAt } from '../calc/diffat.js';
import { patch, tubes, hex } from '../view3d/meshes.js';
import { $, explorerView, expressionInput, setText, sig, setupInvestigations, announce, readHash, writeHash, linkButton, chips, readNumber, shortResult, markPoint, valueTable } from './explorer.js';
import { fn2, value, partialAt, quotient, provedDifferentiable, drawSurface, SvgPlot, num, node, esc } from './diffkit.js';

// Facts at separately defined points, each proved in the explanation and checked independently: the partial
// derivatives there, and a direction (in degrees) along which (f − L)/r is a nonzero constant or grows, with why.
const PRESETS = [
  { name: 'A bowl: x² + y²', src: 'x^2 + y^2', p: ['1', '1'] },
  { name: 'e^x sin y', src: 'exp(x)*sin(y)', p: ['0', 'pi/2'] },
  { name: 'A saddle: (x² − y²)/3', src: '(x^2 - y^2)/3', p: ['1', '1/2'] },
  { name: 'A cone: √(x² + y²)', src: 'sqrt(x^2 + y^2)', p: ['0', '0'] },
  { name: 'Partials exist, no plane: xy/(x² + y²)', src: 'x*y/(x^2+y^2)', special: { x: '0', y: '0', value: '0' }, facts: { fx: '0', fy: '0', path: 45, pathWhy: 'along y = x, f = 1/2 for every point except the origin, so f is not even continuous at the origin, and (f − L)/r = 1/(2r) grows without bound' }, p: ['0', '0'] },
  { name: 'Partials exist, no plane: √|xy|', src: 'sqrt(abs(x*y))', p: ['0', '0'], facts: { path: 45, pathWhy: 'along y = x, f(t, t) = |t| while L = 0, so (f − L)/r = |t|/(√2|t|) = 1/√2 for every r: it does not tend to 0' } },
];
const ZOOMS = [0, 1, 2, 3, 4, 5, 6, 8, 10];
const st = { fn: null, facts: null, p: ['1', '1'], k: 0, deg: '0', q: ['11/10', '19/20'], fromPreset: true, B: null };
let view = null, making = null, check = () => {};

const half = () => 2 / 2 ** ZOOMS[st.k];
async function ensureView(B) {
  while (making) await making;
  if (view && st.B && ['x', 'y', 'z'].every((k) => st.B[k][0] === B[k][0] && st.B[k][1] === B[k][1])) return;
  making = (async () => {
    st.B = B; if (view) { view.destroy(); view = null; }
    const W = B.x[1] - B.x[0];
    view = await explorerView($('#c3-view'), { bounds: B, label: 'A surface and the plane built from its partial derivatives', describe, axesOptions: { step: W >= 3 ? 1 : W / 4 } });
    view.on('backend', () => draw());
  })();
  await making; making = null;
}
const dirNode = () => { const t = S.mul(node(st.deg), S.div(S.constant('pi'), S.int(180))); return [S.fn('cos', t), S.fn('sin', t)]; };
function linear() {
  const fn = st.fn, [x, y] = st.p, f0 = value(fn, x, y), px = partialAt(fn, 'x', x, y, st.facts), py = partialAt(fn, 'y', x, y, st.facts);
  return { f0, px, py, ok: isNumber(f0) && isNumber(px) && isNumber(py), exactAll: [f0, px, py].every((r) => r.kind === 'exact' && r.node) };
}
function verdict(Lr) {
  const fn = st.fn, [x, y] = st.p;
  if (!isNumber(Lr.f0)) return { kind: 'disproved', text: 'f is not defined at this point, so it is not differentiable here.' };
  const bad = [['x', Lr.px], ['y', Lr.py]].find(([, r]) => r.existence === 'nonexistent');
  if (bad) return { kind: 'disproved', text: `Not differentiable here (proved): ∂f/∂${bad[0]} does not exist at this point, so there is no tangent plane.` };
  if (!Lr.ok) return { kind: 'evidence', text: 'Not decided: whether both partial derivatives exist here was not settled, so no plane is drawn.' };
  if (provedDifferentiable(fn, x, y)) return { kind: 'proved', text: 'Differentiable here (proved): the partial derivative formulas are defined, and so continuous, on a whole box around the point, and a theorem then gives differentiability. The plane is the tangent plane.' };
  const f = st.facts;
  if (f && f.path != null && num(x) === 0 && num(y) === 0) return { kind: 'disproved', text: `Not differentiable here (proved), although both partial derivatives exist: ${f.pathWhy}. The plane drawn from the partial derivatives is not a tangent plane.` };
  return { kind: 'evidence', text: 'Not decided by a proof: the partial derivatives exist here, but they were not shown to be continuous nearby. The ratio graph below is evidence about differentiability, not a proof either way.' };
}
async function update(byLearner) {
  if (!st.fn) return;
  const Lr = linear(), a = num(st.p[0]), b = num(st.p[1]), h = half(), c = isNumber(Lr.f0) ? Lr.f0.value : 0;
  await ensureView({ x: [a - h, a + h], y: [b - h, b + h], z: [c - 1.5 * h, c + 1.5 * h] });
  readouts(Lr, byLearner); draw(Lr);
}
function readouts(Lr, byLearner) {
  const fn = st.fn, [x, y] = st.p;
  setText($('#c3-f0'), describeResult(Lr.f0));
  setText($('#c3-fx'), describeDerivativeAt(Lr.px)); setText($('#c3-fy'), describeDerivativeAt(Lr.py));
  let Ltext = 'no plane: the partial derivatives are not both available here';
  if (Lr.ok) {
    if (Lr.exactAll) { const z = S.add(Lr.f0.node, S.mul(Lr.px.node, S.sub(S.variable('x'), node(x))), S.mul(Lr.py.node, S.sub(S.variable('y'), node(y)))); Ltext = `L(x, y) = ${S.pretty(z)}`; }
    else Ltext = `L(x, y) ≈ ${sig(Lr.f0.value, 6)} + ${sig(Lr.px.value, 6)}(x − ${x}) + ${sig(Lr.py.value, 6)}(y − ${y})`;
  }
  setText($('#c3-L'), Ltext);
  const V = verdict(Lr), el = $('#c3-verdict'); el.dataset.kind = V.kind; setText(el, V.text);
  // the estimate at Q
  const [qx, qy] = st.q, fq = value(fn, qx, qy);
  let lq = null;
  if (Lr.ok) { const dx = S.sub(node(qx), node(x)), dy = S.sub(node(qy), node(y)); if (Lr.exactAll) { const e = S.add(Lr.f0.node, S.mul(Lr.px.node, dx), S.mul(Lr.py.node, dy)); lq = valueAt({ expr: e, conditions: S.domain(e), variables: [] }, {}); } else lq = { kind: 'approx', method: 'floating point', value: Lr.f0.value + Lr.px.value * S.toFloat(dx, {}) + Lr.py.value * S.toFloat(dy, {}) }; }
  const dist = Math.hypot(num(qx) - num(x), num(qy) - num(y));
  setText($('#c3-fq'), describeResult(fq)); setText($('#c3-lq'), lq ? shortResult(lq) : '—');
  const errQ = lq && isNumber(fq) ? Math.abs(fq.value - lq.value) : NaN;
  setText($('#c3-eq'), Number.isFinite(errQ) ? `${sig(errQ, 4)}, at distance ${sig(dist, 4)} from the point (error ÷ distance ≈ ${dist > 0 ? sig(errQ / dist, 4) : '—'})` : '—');
  // exact ratio along the chosen direction
  const u = dirNode(), lin = Lr.ok ? S.add(S.mul(Lr.px.node || S.num(0), u[0]), S.mul(Lr.py.node || S.num(0), u[1])) : null;
  const rs = [1, 2, 3, 4, 6, 8].map((k) => `1/10^${k}`);
  valueTable($('#c3-ratio-table'), { caption: `(f − L)/r along the direction ${st.deg}° (exact where f's values are exact)`, rowHead: 'r', colHead: '', rows: rs.map((r) => ({ r, label: r.replace('1/10^', '10^−') })), cols: [{ label: '(f − L)/r' }], cell: (row) => {
    if (!Lr.ok) return '—';
    const q = quotient(fn, x, y, u, row.r); if (!isNumber(q)) return 'undefined';
    if (q.kind === 'exact' && Lr.exactAll && q.node) { const e = S.sub(q.node, lin), r = valueAt({ expr: e, conditions: S.domain(e), variables: [] }, {}); if (isNumber(r)) return r.kind === 'exact' && r.text && r.text.length < 24 ? `${r.text} (exact)` : `≈${sig(Math.abs(r.value), 8)}${r.kind === 'exact' ? ' (from an exact value)' : ''}`; }
    return `≈${sig(Math.abs(q.value - (Lr.px.value * Math.cos(num(st.deg) * Math.PI / 180) + Lr.py.value * Math.sin(num(st.deg) * Math.PI / 180))), 6)}`;
  } });
  const gap = flatness(Lr);
  setText($('#c3-gap'), Number.isFinite(gap) ? `the largest gap between surface and plane in this window is ${sig(gap, 3)}, which is ${sig(100 * gap / (2 * half()), 3)}% of the window's width` : '—');
  check({ fn, facts: st.facts, p: st.p, deg: num(st.deg), Lr, gap: Number.isFinite(gap) ? gap / (2 * half()) : NaN, errQ, dist, fromPreset: st.fromPreset, k: st.k }, byLearner);
  writeHash({ f: fn.src, p: st.p, z: st.k, d: st.deg, q: st.q });
}
function flatness(Lr) {
  if (!Lr.ok) return NaN;
  const a = num(st.p[0]), b = num(st.p[1]), h = half(); let m = 0;
  for (let j = 0; j <= 30; j++) for (let i = 0; i <= 30; i++) { const x = a - h + 2 * h * i / 30, y = b - h + 2 * h * j / 30, v = st.fn.f([x, y]); if (Number.isFinite(v)) m = Math.max(m, Math.abs(v - (Lr.f0.value + Lr.px.value * (x - a) + Lr.py.value * (y - b)))); }
  return m;
}
function draw(Lr = linear()) {
  if (!view || !st.fn) return;
  const B = st.B, [x, y] = st.p, a = num(x), b = num(y), W = B.x[1] - B.x[0];
  drawSurface(view, 'surface', st.fn, B);
  const V = verdict(Lr);
  if (Lr.ok) view.set('plane', patch([a, b, Lr.f0.value], [W * 0.8, 0, W * 0.8 * Lr.px.value], [0, W * 0.8, W * 0.8 * Lr.py.value], { color: V.kind === 'disproved' ? [0.85, 0.45, 0.4] : [0.47, 0.63, 0.86], opacity: 0.7, n: 12 }));
  else view.remove('plane');
  const labels = isNumber(Lr.f0) ? markPoint([a, b, Lr.f0.value], 'P') : [], qv = st.q.map(num), fq = st.fn.f(qv);
  if (Number.isFinite(fq) && qv[0] >= B.x[0] && qv[0] <= B.x[1] && qv[1] >= B.y[0] && qv[1] <= B.y[1]) {
    labels.push({ position: [...qv, fq], text: 'Q' });
    if (Lr.ok) { const lq = Lr.f0.value + Lr.px.value * (qv[0] - a) + Lr.py.value * (qv[1] - b); view.set('gapline', tubes([[[...qv, fq], [...qv, lq]]], { radius: W * 0.006, color: hex('#C2410C') })); } else view.remove('gapline');
  } else view.remove('gapline');
  view.labels(labels);
  ratioPlot(Lr);
  setText($('#c3-notes'), view.isFallback ? 'Drawn without WebGL: where the plane crosses the surface, the picture may be inexact.' : 'Drawn with a depth buffer: where the plane passes through the surface, the part behind is hidden correctly, up to the mesh.');
  view.describe();
}
// max over 64 directions of |f(P + ru) − L(P + ru)|/r, for r = 2⁻ᵏ; with the rounding floor below which a
// floating-point value says nothing
function ratioPlot(Lr) {
  const G = $('#c3-ratio');
  if (!Lr.ok) { G.innerHTML = '<title id="c3-ratio-t">No plane, so no error ratio</title>'; return; }
  const a = num(st.p[0]), b = num(st.p[1]), f0 = Lr.f0.value, fx = Lr.px.value, fy = Lr.py.value, pts = [], floor = [];
  for (let k = 0; k <= 40; k += 1) {
    const r = 2 ** -k; let m = 0, scale = Math.abs(f0);
    for (let i = 0; i < 64; i++) { const t = (2 * Math.PI * i) / 64, x = a + r * Math.cos(t), y = b + r * Math.sin(t), v = st.fn.f([x, y]); if (!Number.isFinite(v)) { m = NaN; break; } scale = Math.max(scale, Math.abs(v)); m = Math.max(m, Math.abs(v - f0 - fx * (x - a) - fy * (y - b)) / r); }
    const fl = 8 * Number.EPSILON * Math.max(1, scale) / r;
    pts.push([Math.log10(r), m > 0 ? Math.log10(m) : NaN, m <= 4 * fl]); floor.push([Math.log10(r), Math.log10(fl)]);
  }
  const ys = pts.map((p) => p[1]).filter(Number.isFinite), lo = Math.max(-17, Math.min(...ys, 0) - 1), hi = Math.max(...ys, 1) + 0.5;
  const P = new SvgPlot(G, [pts[pts.length - 1][0], 0], [lo, hi]); P.axes('log₁₀ r', 'log₁₀ ratio');
  P.curve(floor, 'c3-mark').curve(pts.filter((p) => !p[2]), 'c3-curve');
  for (const p of pts) if (Number.isFinite(p[1])) P.dot([p[0], p[1]], p[2] ? 'c3-pt2' : 'c3-pt', 2.5);
  P.render('The largest (f − L)/r on circles of radius r around the point, against r, both on log scales. Blue dots lie at or below the rounding floor (dashed): there the floating-point value says nothing.', 'c3-ratio-t');
}
function describe() {
  if (!st.fn) return '';
  return `The surface z = ${S.pretty(st.fn.F.expr)} near P = (${st.p[0]}, ${st.p[1]}), in a window ${sig(2 * half(), 3)} wide, with ${view && view.has('plane') ? `the plane ${$('#c3-L').textContent}, drawn translucent` : 'no plane'}. ${$('#c3-verdict').textContent}`;
}
function setFunction(src, special, facts, p, byLearner) {
  st.fn = fn2(src, special); st.facts = facts; $('#c3-f').value = src;
  setText($('#c3-special'), special ? `The formula is not defined at (${special.x}, ${special.y}); there f is defined to be ${special.value}.` : '');
  setText($('#c3-f-read'), `Read as ${S.pretty(st.fn.F.expr)}`);
  st.p = p; $('#c3-px').value = p[0]; $('#c3-py').value = p[1];
  update(byLearner);
}
expressionInput($('#c3-f'), { variables: ['x', 'y'], msg: $('#c3-f-msg'), onChange: (F, { byLearner }) => { if (!byLearner) return; st.fromPreset = false; setFunction($('#c3-f').value, null, null, st.p, true); } });
chips($('#c3-presets'), PRESETS, (p) => { st.fromPreset = true; setFunction(p.src, p.special || null, p.facts || null, p.p, false); announce(p.name); });
const readPair = (ids, name, msg) => { const a = readNumber($(ids[0]).value, { name: `${name} x` }), b = readNumber($(ids[1]).value, { name: `${name} y` }); setText($(msg), a.error || b.error || ''); return a.error || b.error ? null : ids.map((i) => $(i).value.trim()); };
for (const id of ['#c3-px', '#c3-py']) $(id).addEventListener('change', () => { const p = readPair(['#c3-px', '#c3-py'], 'P', '#c3-p-msg'); if (p) { st.p = p; update(true); } });
for (const id of ['#c3-qx', '#c3-qy']) $(id).addEventListener('change', () => { const q = readPair(['#c3-qx', '#c3-qy'], 'Q', '#c3-q-msg'); if (q) { st.q = q; update(true); } });
$('#c3-zoom').addEventListener('input', (e) => { st.k = +e.target.value; setText($('#c3-zoom-out'), `${sig(2 * half(), 3)} wide`); update(true); });
$('#c3-dir').addEventListener('input', (e) => { st.deg = e.target.value; $('#c3-deg').value = st.deg; setText($('#c3-dir-out'), `${st.deg}°`); update(true); });
$('#c3-deg').addEventListener('change', (e) => { const r = readNumber(e.target.value, { name: 'The angle' }); setText($('#c3-deg-msg'), r.error || ''); if (!r.error) { st.deg = e.target.value.trim(); setText($('#c3-dir-out'), `${st.deg}°`); update(true); } });
linkButton($('#c3-link'), $('#c3-link-status'));

const linearF = (fn) => S.hessian(fn.F).flat().every((d) => d.expr.t === 'n' && d.expr.q.isZero());
check = await setupInvestigations('tangent-planes', [
  { id: 'flat', title: 'Zoom until it is flat', when: (s) => !linearF(s.fn) && s.Lr.ok && provedDifferentiable(s.fn, ...s.p) && s.gap < 0.01 },
  { id: 'estimate', title: 'A good estimate', when: (s) => !linearF(s.fn) && s.Lr.ok && Number.isFinite(s.errQ) && s.errQ < 0.001 && s.dist >= 0.05 },
  { id: 'not-flat', title: 'A plane that is not tangent', when: (s) => S.key(s.fn.F.expr) === S.key(S.fromText('sqrt(abs(x*y))', ['x', 'y']).expr) && num(s.p[0]) === 0 && num(s.p[1]) === 0 && Math.abs(Math.abs(Math.sin(2 * s.deg * Math.PI / 180)) - 1) < 1e-12 },
]);
const H = readHash();
if (H.get('f')) {
  const pr = PRESETS.find((q) => q.src === H.get('f')), p = (H.get('p') || '').split(','), q = (H.get('q') || '').split(',');
  if (q.length === 2) { st.q = q; $('#c3-qx').value = q[0]; $('#c3-qy').value = q[1]; }
  st.k = Math.max(0, Math.min(ZOOMS.length - 1, +H.get('z') || 0)); $('#c3-zoom').value = String(st.k); setText($('#c3-zoom-out'), `${sig(2 * half(), 3)} wide`);
  if (H.get('d')) { st.deg = H.get('d'); $('#c3-deg').value = st.deg; setText($('#c3-dir-out'), `${st.deg}°`); }
  setFunction(H.get('f'), pr && pr.special || null, pr && pr.facts || null, p.length === 2 ? p : ['0', '0'], false);
} else setFunction(PRESETS[0].src, null, null, PRESETS[0].p, false);

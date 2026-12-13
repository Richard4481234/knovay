// Explorer B1: partial derivatives (Milestone 3B). f_x and f_y as slopes of traces; the difference quotient as a secant
// that turns into the tangent; second partial derivatives; Clairaut's theorem with its hypothesis, and the classical
// function whose mixed partial derivatives differ at the origin. Partial derivatives come from diffat (existence kept
// apart from the formula); at a point where f is defined separately, from the definition (proved in the explanation).
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { isNumber, describe as describeResult } from '../calc/result.js';
import { describeDerivativeAt } from '../calc/diffat.js';
import { domainDecider } from '../calc/enclose.js';
import { tubes, hex } from '../view3d/meshes.js';
import { $, explorerView, expressionInput, setText, sig, setupInvestigations, announce, readHash, writeHash, linkButton, chips, readNumber, shortResult, markPoint, valueTable } from './explorer.js';
import { fn2, value, partialAt, secondAt, quotient, drawSurface, SvgPlot, rangeOf, windowAround, num, node, esc } from './diffkit.js';

// The counterexample's facts at the origin, each proved in the explanation and checked independently (SymPy):
// f_x(0, 0) = f_y(0, 0) = 0, f_xy(0, 0) = −1, f_yx(0, 0) = 1 (f_xy means (f_x)_y: first x, then y).
const CLAIRAUT_FAILS = { src: 'x*y*(x^2-y^2)/(x^2+y^2)', special: { x: '0', y: '0', value: '0' }, facts: { fx: '0', fy: '0', fxy: '-1', fyx: '1' } };
const PRESETS = [
  { name: 'x²y + y³', src: 'x^2*y + y^3', p: ['1', '2'] },
  { name: 'sin x cos y', src: 'sin(x)*cos(y)', p: ['pi/3', 'pi/4'] },
  { name: 'e^(xy)', src: 'exp(x*y)', p: ['0', '1'] },
  { name: 'A crease: |x| + y²', src: 'abs(x) + y^2', p: ['0', '1'] },
  { name: 'A cone: √(x² + y²)', src: 'sqrt(x^2 + y^2)', p: ['0', '0'] },
  { name: 'Mixed partials that differ', ...CLAIRAUT_FAILS, p: ['1/2', '1/2'] },
];
const st = { fn: null, facts: null, p: ['1', '2'], v: 'x', h: '1/10', fromPreset: true, B: null };
let view = null, making = null, check = () => {};
const other = (v) => (v === 'x' ? 'y' : 'x');

async function ensureView(B) {
  while (making) await making;
  if (view && st.B && ['x', 'y', 'z'].every((k) => st.B[k][0] === B[k][0] && st.B[k][1] === B[k][1])) return;
  making = (async () => {
    st.B = B; if (view) { view.destroy(); view = null; }
    view = await explorerView($('#c3-view'), { bounds: B, label: 'A surface, the trace through a point, and its secant and tangent lines', describe, axesOptions: { step: 1 } });
    view.on('backend', () => draw());
    view.on('pick', ({ point }) => setPoint([sn(point[0]), sn(point[1])], true));
  })();
  await making; making = null;
}
const sn = (v) => String(Math.round(v * 20) / 20).replace(/^-0$/, '0');

function partials() {
  const [x, y] = st.p, facts = st.facts;
  return { x: partialAt(st.fn, 'x', x, y, facts), y: partialAt(st.fn, 'y', x, y, facts) };
}
async function update(byLearner) {
  if (!st.fn) return;
  const a = num(st.p[0]), b = num(st.p[1]), v0 = value(st.fn, ...st.p);
  const B = st.B && Math.abs(a - (st.B.x[0] + st.B.x[1]) / 2) <= 1 && Math.abs(b - (st.B.y[0] + st.B.y[1]) / 2) <= 1 && v0.value >= st.B.z[0] && v0.value <= st.B.z[1] ? st.B : windowAround(st.fn, Math.round(a), Math.round(b), 2, v0.value);
  await ensureView(B);
  readouts(byLearner); draw();
}
function readouts(byLearner) {
  const fn = st.fn, [x, y] = st.p, v = st.v, w = other(v), P = partials(), D = P[v];
  setText($('#c3-f0'), describeResult(value(fn, x, y)));
  for (const k of ['x', 'y']) setText($(`#c3-f${k}-formula`), `∂f/∂${k} = ${S.pretty(fn.d(k).expr)}${fn.d(k).conditions.length ? `, where ${fn.d(k).conditions.map(S.describeCondition).join('; ')}` : ''}`);
  setText($('#c3-held'), `${w} is held at ${w === 'x' ? x : y} (constant, not 0) while ${v} varies: the trace is the curve z = f(${v === 'x' ? `${v}, ${y}` : `${x}, ${v}`}).`);
  setText($('#c3-pd'), describeDerivativeAt(D)); setText($('#c3-pd-other'), describeDerivativeAt(P[w]));
  setText($('#c3-pd-label'), `∂f/∂${v} at (${x}, ${y})`); setText($('#c3-pd-other-label'), `∂f/∂${w} there`);
  // the difference quotient at h, and as h shrinks
  const u = v === 'x' ? [S.int(1), S.int(0)] : [S.int(0), S.int(1)], q = quotient(fn, x, y, u, st.h);
  setText($('#c3-q-label'), `[f(${v === 'x' ? `${x} + h, ${y}` : `${x}, ${y} + h`}) − f(${x}, ${y})]/h at h = ${st.h}`);
  setText($('#c3-q'), isNumber(q) ? `${shortResult(q)}${q.cancellation ? ' (cancellation: at this h the two values of f agree in almost all their digits, so this quotient has lost most of its accuracy)' : ''}${isNumber(D) ? `; it differs from ∂f/∂${v} by ${sig(Math.abs(q.value - D.value), 3)}` : ''}` : describeResult(q));
  const hs = [1, 2, 3, 4, 6, 8, 12].map((k) => `1/10^${k}`);
  valueTable($('#c3-qtable'), { caption: `Difference quotients for ∂f/∂${v} at (${x}, ${y}), computed exactly where f's values are exact`, rowHead: 'h', colHead: '', rows: hs.map((h) => ({ h, label: h.replace('1/10^', '10⁻').replace(/\d+$/, (d) => [...d].map((c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c]).join('')) })), cols: [{ k: 'q', label: 'quotient' }, { k: 'e', label: `difference from ∂f/∂${v}` }], cell: (r, c) => { const qq = quotient(fn, x, y, u, r.h); if (!isNumber(qq)) return 'undefined'; if (c.k === 'q') return `${qq.kind === 'exact' ? '' : '≈'}${sig(qq.value, 10)}${qq.cancellation ? ' (cancellation)' : ''}`; return isNumber(D) ? sig(Math.abs(qq.value - D.value), 3) : '—'; } });
  // second partial derivatives (f_ab means (f_a)_b: first a, then b)
  const sec = {};
  for (const [a2, b2] of [['x', 'x'], ['x', 'y'], ['y', 'x'], ['y', 'y']]) {
    const key = `f${a2}${b2}`, fact = fn.isSpecial(x, y) && st.facts && st.facts[key];
    sec[key] = fact ? { kind: 'exact', value: num(fact), text: S.pretty(node(fact)), fromDefinition: true } : secondAt(fn, a2, b2, x, y);
  }
  $('#c3-second').innerHTML = `<table class="c3-table"><caption class="kv-visually-hidden">Second partial derivatives: formula and value at the point</caption><thead><tr><th scope="col">Derivative</th><th scope="col">Formula</th><th scope="col">At (${esc(x)}, ${esc(y)})</th></tr></thead><tbody>${[['xx', 'f_xx = ∂²f/∂x²'], ['xy', 'f_xy = ∂/∂y (∂f/∂x)'], ['yx', 'f_yx = ∂/∂x (∂f/∂y)'], ['yy', 'f_yy = ∂²f/∂y²']].map(([k, label]) => { const E = fn.d(k[0], k[1]), r = sec[`f${k}`]; return `<tr><th scope="row">${esc(label)}</th><td>${esc(S.pretty(E.expr))}</td><td>${esc(r.fromDefinition ? `${r.text} (from the definition)` : isNumber(r) ? shortResult(r) : 'the formula does not apply here')}</td></tr>`; }).join('')}</tbody></table>`;
  setText($('#c3-clairaut'), clairaut(sec));
  // the mixed partial as a difference quotient of the first partial: (f_x(a, b + k) − f_x(a, b))/k
  const k = '1/1000', fxk = partialAt(fn, 'x', x, S.text(S.add(node(y), node(k))), st.facts), fx0 = P.x;
  setText($('#c3-mixq'), isNumber(fxk) && isNumber(fx0) ? `[f_x(${x}, ${y} + k) − f_x(${x}, ${y})]/k at k = 1/1000: ${fxk.kind === 'exact' && fx0.kind === 'exact' ? '' : '≈'}${sig((fxk.value - fx0.value) / 0.001, 8)}` : 'not available here (a first partial derivative does not exist or was not decided)');
  check({ fn, facts: st.facts, p: st.p, v, h: st.h, q, D, fromPreset: st.fromPreset, sec }, byLearner);
  writeHash({ f: fn.src, p: st.p, v, h: st.h });
}
function clairaut(sec) {
  const fn = st.fn, [x, y] = st.p, xy = sec.fxy, yx = sec.fyx;
  if (fn.isSpecial(x, y) && xy.fromDefinition) return `Here f_xy = ${xy.text} and f_yx = ${yx.text}: they differ. Clairaut's theorem is not contradicted: its hypothesis, that the mixed partial derivatives are continuous near the point, fails at the origin (away from it they are given by the formulas above, which have no limit at (0, 0)).`;
  if (!isNumber(xy) || !isNumber(yx)) return 'At least one mixed partial derivative formula does not apply here, so the theorem is not used at this point.';
  const a = num(x), b = num(y), d = 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
  const cont = domainDecider(S.mergeConditions(fn.F.conditions, fn.d('x', 'y').conditions, fn.d('y', 'x').conditions), ['x', 'y'])([[a - d, a + d], [b - d, b + d]]) === 'inside';
  const same = S.key(S.sub(fn.d('x', 'y').expr, fn.d('y', 'x').expr)) === S.key(S.int(0));
  return cont ? `Hypothesis holds: both mixed partial formulas are defined on a whole box around the point, so they are continuous there, and Clairaut's theorem gives f_xy = f_yx: here both are ${shortResult(xy)}.${same ? ' The two formulas are in fact identical.' : ' (The engine does not simplify the difference of the two formulas to 0, but the theorem guarantees equal values here.)'}` : `The mixed partials here are ${shortResult(xy)} and ${shortResult(yx)}. Their continuity near the point was not shown, so the theorem is not applied.`;
}

function tracePts(v, fixed, B) {
  const pieces = [], n = 160; let cur = [];
  for (let i = 0; i <= n; i++) {
    const s = B[v][0] + (B[v][1] - B[v][0]) * i / n, p = v === 'x' ? [s, fixed] : [fixed, s], z = st.fn.f(p);
    if (Number.isFinite(z) && z >= B.z[0] && z <= B.z[1]) cur.push([...p, z]); else { if (cur.length > 1) pieces.push(cur); cur = []; }
  }
  if (cur.length > 1) pieces.push(cur);
  return pieces;
}
function clipLine(P, dir, B) {   // the part of P + s·dir inside the box, as a 2-point piece
  let lo = -Infinity, hi = Infinity;
  for (let i = 0; i < 3; i++) { const [m, M] = B[['x', 'y', 'z'][i]]; if (dir[i] === 0) { if (P[i] < m || P[i] > M) return null; continue; } const s1 = (m - P[i]) / dir[i], s2 = (M - P[i]) / dir[i]; lo = Math.max(lo, Math.min(s1, s2)); hi = Math.min(hi, Math.max(s1, s2)); }
  return hi > lo ? [P.map((c, i) => c + lo * dir[i]), P.map((c, i) => c + hi * dir[i])] : null;
}
function draw() {
  if (!view || !st.fn) return;
  const B = st.B, v = st.v, [x, y] = st.p, a = num(x), b = num(y), W = B.x[1] - B.x[0], r = W * 0.008;
  drawSurface(view, 'surface', st.fn, B);
  const fixed = v === 'x' ? b : a;
  view.set('trace', tubes(tracePts(v, fixed, B), { radius: r * 1.4, color: hex('#0A6E52') }));
  const f0 = value(st.fn, x, y).value, D = partials()[v], h = num(st.h), u = v === 'x' ? [1, 0] : [0, 1];
  const P = [a, b, f0], Qp = [a + h * u[0], b + h * u[1]], fq = st.fn.f(Qp), lines = [], labels = Number.isFinite(f0) ? markPoint(P, 'P') : [];
  if (isNumber(D) && Number.isFinite(f0)) { const L = clipLine(P, [u[0], u[1], D.value], B); if (L) lines.push({ seg: L, color: '#C2410C' }); }
  if (Number.isFinite(fq) && Number.isFinite(f0) && h !== 0) { const L = clipLine(P, [u[0] * h, u[1] * h, fq - f0], B); if (L) lines.push({ seg: L, color: '#1D4ED8' }); if (Math.abs(h) > W * 0.02) labels.push({ position: [...Qp, fq], text: 'Q' }); }
  const tan = lines.find((l) => l.color === '#C2410C'), sec = lines.find((l) => l.color === '#1D4ED8');
  if (tan) view.set('tangent', tubes([tan.seg], { radius: r, color: hex(tan.color) })); else view.remove('tangent');
  if (sec) view.set('secant', tubes([sec.seg], { radius: r * 0.8, color: hex(sec.color) })); else view.remove('secant');
  view.labels(labels);
  plot(D, f0, fq);
  setText($('#c3-notes'), view.isFallback ? 'Drawn without WebGL: the trace and lines are drawn as lines over the surface.' : '');
  view.describe();
}
function plot(D, f0, fq) {
  const B = st.B, v = st.v, [x, y] = st.p, a = num(x), b = num(y), s0 = v === 'x' ? a : b, h = num(st.h);
  const pts = []; for (let i = 0; i <= 200; i++) { const s = B[v][0] + (B[v][1] - B[v][0]) * i / 200; pts.push([s, st.fn.f(v === 'x' ? [s, b] : [a, s])]); }
  const [lo, hi] = rangeOf(pts.map((p) => p[1]).concat([f0]));
  const G = new SvgPlot($('#c3-plot'), B[v], [lo, hi]); G.axes(v, `z = f(${v === 'x' ? `${v}, ${y}` : `${x}, ${v}`})`).curve(pts, 'c3-curve');
  const line = (slope, cls) => G.seg([B[v][0], f0 + slope * (B[v][0] - s0)], [B[v][1], f0 + slope * (B[v][1] - s0)], cls);
  if (isNumber(D) && Number.isFinite(f0)) line(D.value, 'c3-tan');
  if (Number.isFinite(fq) && h !== 0) { line((fq - f0) / h, 'c3-sec'); G.dot([s0 + h, fq], 'c3-pt2', 4, 'Q'); }
  G.dot([s0, f0], 'c3-pt', 5, 'P');
  G.render(`The trace: f along the line ${v === 'x' ? `y = ${y}` : `x = ${x}`}, with the tangent (orange) and the secant through P and Q (blue, dashed)`, 'c3-plot-t');
}
function describe() {
  if (!st.fn) return '';
  const v = st.v, [x, y] = st.p;
  return `The surface z = ${S.pretty(st.fn.F.expr)}. In green, the trace through P = (${x}, ${y}) along ${v} (${other(v)} held at ${v === 'x' ? y : x}); in orange its tangent line, whose slope is ∂f/∂${v} = ${$('#c3-pd').textContent}; in blue, dashed, the secant through P and the point h = ${st.h} further along.`;
}

function setPoint(p, byLearner) { st.p = p; $('#c3-px').value = p[0]; $('#c3-py').value = p[1]; update(byLearner); if (byLearner) announce(`Point (${p[0]}, ${p[1]}). ∂f/∂${st.v}: ${$('#c3-pd').textContent}`); }
function setFunction(src, special, facts, p, byLearner) {
  st.fn = fn2(src, special); st.facts = facts; st.B = null; $('#c3-f').value = src;
  setText($('#c3-special'), special ? `The formula is not defined at (${special.x}, ${special.y}); there f is defined to be ${special.value}.` : '');
  setText($('#c3-f-read'), `Read as ${S.pretty(st.fn.F.expr)}`);
  setPoint(p || st.p, byLearner);
}
const fInput = expressionInput($('#c3-f'), { variables: ['x', 'y'], msg: $('#c3-f-msg'), onChange: (F, { byLearner }) => { if (!byLearner) return; st.fromPreset = false; setFunction($('#c3-f').value, null, null, st.p, true); } });
chips($('#c3-presets'), PRESETS, (p) => { st.fromPreset = true; setFunction(p.src, p.special || null, p.facts || null, p.p, false); announce(p.name); });
for (const id of ['#c3-px', '#c3-py']) $(id).addEventListener('change', () => { const a = readNumber($('#c3-px').value, { name: 'x' }), b = readNumber($('#c3-py').value, { name: 'y' }); setText($('#c3-p-msg'), a.error || b.error || ''); if (!a.error && !b.error) setPoint([$('#c3-px').value.trim(), $('#c3-py').value.trim()], true); });
for (const r of document.querySelectorAll('input[name="c3-var"]')) r.addEventListener('change', () => { st.v = r.value; update(true); });
const H = [1, 2, 3, 4, 6, 8, 12];
$('#c3-hk').addEventListener('input', (e) => { const k = H[+e.target.value]; st.h = `1/10^${k}`; $('#c3-h').value = st.h; setText($('#c3-hk-out'), `10${String(-k).replace('-', '⁻').replace(/\d/g, (c) => '⁰¹²³⁴⁵⁶⁷⁸⁹'[c])}`); update(true); });
$('#c3-h').addEventListener('change', (e) => { const r = readNumber(e.target.value, { name: 'h' }); setText($('#c3-h-msg'), r.error || (r.value === 0 ? 'h must not be 0' : '')); if (!r.error && r.value !== 0) { st.h = e.target.value.trim(); update(true); } });
linkButton($('#c3-link'), $('#c3-link-status'));

check = await setupInvestigations('partial-derivatives', [
  { id: 'secant-tangent', title: 'From secant to tangent', when: (s) => isNumber(s.D) && isNumber(s.q) && Math.abs(s.q.value - s.D.value) <= 1e-4 && (() => { const q1 = quotient(s.fn, ...s.p, s.v === 'x' ? [S.int(1), S.int(0)] : [S.int(0), S.int(1)], '1/10'); return isNumber(q1) && Math.abs(q1.value - s.D.value) > 1e-3; })() },
  { id: 'no-partial', title: 'No partial derivative', when: (s) => s.D.existence === 'nonexistent' && isNumber(value(s.fn, ...s.p)) },
  { id: 'mixed-differ', title: 'Mixed partials that differ', when: (s) => s.fn.special && s.fn.isSpecial(...s.p) && s.sec.fxy.fromDefinition && s.sec.fxy.value !== s.sec.fyx.value },
]);
const Hh = readHash();
if (Hh.get('f')) {
  const pr = PRESETS.find((q) => q.src === Hh.get('f'));
  st.v = Hh.get('v') === 'y' ? 'y' : 'x'; st.h = Hh.get('h') || st.h; $('#c3-h').value = st.h;
  for (const r of document.querySelectorAll('input[name="c3-var"]')) r.checked = r.value === st.v;
  const p = (Hh.get('p') || '').split(',');
  setFunction(Hh.get('f'), pr && pr.special || null, pr && pr.facts || null, p.length === 2 ? p : null, false);
} else setFunction(PRESETS[0].src, null, null, PRESETS[0].p, false);
export { fInput };

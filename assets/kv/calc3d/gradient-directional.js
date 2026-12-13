// Explorer B3: the gradient and directional derivatives (Milestone 3B). D_u f as the slope of the vertical section in
// direction u (a unit vector, the normalisation shown), compared with ∇f · u; the gradient on the contour map,
// perpendicular to the level curve; steepest ascent and descent; ∇f = 0; and a function whose directional derivatives
// all exist at the origin but are not ∇f · u, because it is not differentiable there.
// D_u f(P) is decided as the derivative at s = 0 of g(s) = f(P + s·u) (diffat, two-sided), so its existence never
// depends on the gradient formula; ∇f · u is used only where f is shown to be differentiable.
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { isNumber, describe as describeResult } from '../calc/result.js';
import { derivativeAt, describeDerivativeAt } from '../calc/diffat.js';
import { patch, tubes, arrows, hex } from '../view3d/meshes.js';
import { $, explorerView, expressionInput, setText, sig, setupInvestigations, announce, readHash, writeHash, linkButton, chips, readNumber, shortResult, markPoint } from './explorer.js';
import { fn2, value, partialAt, provedDifferentiable, drawSurface, SvgMap, levelHeights, mapPointer, windowAround, num, node, t2 } from './diffkit.js';

const HALF = S.fromText('1/2', []).expr, sq = (x) => S.mul(x, x), K = (e) => valueAt({ expr: e, conditions: S.domain(e), variables: [] }, {});
// x²y/(x⁴ + y²) with f(0, 0) = 0: from the definition, D_u f(0, 0) = u₁²/u₂ for u₂ ≠ 0 and 0 for u₂ = 0 (proved in the
// explanation, checked independently); f_x = f_y = 0 there, so ∇f · u = 0.
const NOT_GRADIENT = { src: 'x^2*y/(x^4+y^2)', special: { x: '0', y: '0', value: '0' }, facts: { fx: '0', fy: '0', dir: (u) => (K(u[1]).value === 0 ? S.int(0) : S.div(sq(u[0]), u[1])) } };
const PRESETS = [
  { name: 'A hill: 4 − x² − 2y²', src: '4 - x^2 - 2*y^2', p: ['1', '1/2'] },
  { name: 'x²y', src: 'x^2*y', p: ['1', '1'] },
  { name: 'Waves: sin x + cos y', src: 'sin(x) + cos(y)', p: ['pi/6', 'pi/3'] },
  { name: 'A summit: 1 − x² − y²', src: '1 - x^2 - y^2', p: ['0', '0'] },
  { name: 'Directional derivatives, no gradient formula', ...NOT_GRADIENT, p: ['0', '0'] },
];
const B0 = { x: [-2.5, 2.5], y: [-2.5, 2.5] };
const st = { fn: null, facts: null, p: ['1', '1/2'], mode: 'angle', deg: '0', vec: ['3', '4'], fromPreset: true, B: null };
let view = null, making = null, check = () => {}, map = null;

async function ensureView(B) {
  while (making) await making;
  if (view && st.B && ['x', 'y', 'z'].every((k) => st.B[k][0] === B[k][0] && st.B[k][1] === B[k][1])) return;
  making = (async () => {
    st.B = B; if (view) { view.destroy(); view = null; }
    view = await explorerView($('#c3-view'), { bounds: B, label: 'A surface, a vertical section through a point in a chosen direction, and the gradient', describe, axesOptions: { step: 1 } });
    view.on('backend', () => draw());
    view.on('pick', ({ point }) => setPoint([t2(Math.round(point[0] * 20) / 20), t2(Math.round(point[1] * 20) / 20)], true));
  })();
  await making; making = null;
}
// the unit vector u, exactly, and how it was obtained
function direction() {
  if (st.mode === 'vector') {
    const v = st.vec.map(node), len = S.pow(S.add(sq(v[0]), sq(v[1])), HALF);
    if (K(len).value === 0) return { error: 'The zero vector has no direction.' };
    return { u: v.map((c) => S.div(c, len)), v, len, text: `v = (${st.vec.join(', ')}), |v| = ${S.pretty(len)}, so u = v/|v| = (${v.map((c) => S.pretty(S.div(c, len))).join(', ')})` };
  }
  const t = S.mul(node(st.deg), S.div(S.constant('pi'), S.int(180))), u = [S.fn('cos', t), S.fn('sin', t)];
  return { u, text: `u = (cos ${st.deg}°, sin ${st.deg}°) = (${u.map(S.pretty).join(', ')}), a unit vector` };
}
function directional(u) {
  const fn = st.fn, [x, y] = st.p;
  if (fn.isSpecial(x, y) && st.facts && st.facts.dir) { const n = st.facts.dir(u), r = K(n); return { ...r, existence: 'exists', note: 'from the definition (see the explanation)' }; }
  const s = S.variable('s'), vals = { x: S.add(node(x), S.mul(s, u[0])), y: S.add(node(y), S.mul(s, u[1])) };
  const G = { expr: S.subst(fn.F.expr, vals), conditions: fn.F.conditions.map((c) => ({ ...c, expr: S.subst(c.expr, vals) })), variables: ['s'] };
  return derivativeAt(G, 's', { s: '0' });
}
async function update(byLearner) {
  if (!st.fn) return;
  if (!st.B) { const v = value(st.fn, ...st.p).value, W = windowAround(st.fn, 0, 0, 2.5, Number.isFinite(v) ? v : null); await ensureView({ ...B0, z: W.z }); }
  compute(byLearner); draw();
}
let cur = null;
function compute(byLearner) {
  const fn = st.fn, [x, y] = st.p, d = direction();
  setText($('#c3-dir-msg'), d.error || '');
  if (d.error) return;
  const f0 = value(fn, x, y), gx = partialAt(fn, 'x', x, y, st.facts), gy = partialAt(fn, 'y', x, y, st.facts), diff = provedDifferentiable(fn, x, y);
  const grad = isNumber(gx) && isNumber(gy) ? [gx, gy] : null, exactG = grad && grad.every((r) => r.kind === 'exact' && r.node);
  const Du = directional(d.u), len = exactG ? K(S.pow(S.add(sq(gx.node), sq(gy.node)), HALF)) : grad ? { kind: 'approx', method: 'floating point', value: Math.hypot(gx.value, gy.value) } : null;
  const dot = exactG ? K(S.add(S.mul(gx.node, d.u[0]), S.mul(gy.node, d.u[1]))) : grad ? { kind: 'approx', method: 'floating point', value: gx.value * K(d.u[0]).value + gy.value * K(d.u[1]).value } : null;
  cur = { f0, gx, gy, grad, exactG, Du, len, dot, diff, u: d.u.map((c) => K(c).value), uNode: d.u };
  setText($('#c3-f0'), describeResult(f0));
  setText($('#c3-u'), d.text);
  setText($('#c3-grad'), grad ? `∇f = (${shortResult(gx)}, ${shortResult(gy)})` : `not available here: ∂f/∂x ${describeDerivativeAt(gx)}; ∂f/∂y ${describeDerivativeAt(gy)}`);
  setText($('#c3-len'), len ? shortResult(len) : '—');
  setText($('#c3-du'), describeDerivativeAt(Du));
  const zeroGrad = len && len.kind === 'exact' && len.value === 0;
  let dotText = '—';
  if (dot) {
    if (diff) dotText = `${shortResult(dot)}: equal to D_u f, as it must be where f is differentiable (here proved)`;
    else if (isNumber(Du) && Math.abs(Du.value - dot.value) > 1e-12 * Math.max(1, Math.abs(Du.value))) dotText = `${shortResult(dot)}, which is NOT D_u f: the formula D_u f = ∇f · u needs f to be differentiable at the point, and here it is not`;
    else dotText = `${shortResult(dot)} (f was not shown differentiable here, so this is not guaranteed to be D_u f)`;
  }
  setText($('#c3-dot'), dotText);
  const ang = grad && len.value > 0 ? Math.acos(Math.max(-1, Math.min(1, (gx.value * cur.u[0] + gy.value * cur.u[1]) / len.value))) * 180 / Math.PI : NaN;
  setText($('#c3-angle'), Number.isFinite(ang) ? `${sig(ang, 4)}°, so D_u f = |∇f| cos θ ≈ ${sig(len.value * Math.cos(ang * Math.PI / 180), 6)}` : '—');
  let steep = '—';
  if (grad && diff) {
    if (zeroGrad) steep = '∇f = 0: every directional derivative here is 0, and there is no direction of steepest ascent (a critical point).';
    else if (exactG) { const L = S.pow(S.add(sq(gx.node), sq(gy.node)), HALF); steep = `steepest ascent along ∇f/|∇f| = (${S.pretty(S.div(gx.node, L))}, ${S.pretty(S.div(gy.node, L))}) at the rate |∇f| = ${S.pretty(L)}; steepest descent the opposite way, at the rate −${S.pretty(L)}; along the level curve, (${S.pretty(S.div(S.neg(gy.node), L))}, ${S.pretty(S.div(gx.node, L))}) or its opposite, the rate is 0.`; }
    else steep = `steepest ascent along ∇f/|∇f| ≈ (${sig(gx.value / len.value, 4)}, ${sig(gy.value / len.value, 4)}) at the rate |∇f| ≈ ${sig(len.value, 6)}; descent the opposite way.`;
  } else if (grad) steep = 'f was not shown differentiable here, so the gradient does not tell the directions of steepest ascent.';
  setText($('#c3-steep'), steep);
  // the section's slope by a difference quotient, beside
  const h = 1e-6, P = [num(x), num(y)], qv = (fn.f([P[0] + h * cur.u[0], P[1] + h * cur.u[1]]) - fn.f([P[0] - h * cur.u[0], P[1] - h * cur.u[1]])) / (2 * h);
  setText($('#c3-dq'), Number.isFinite(qv) ? `≈${sig(qv, 6)} (central difference with s = ±10⁻⁶, floating point)` : '—');
  check({ fn, facts: st.facts, p: st.p, cur, zeroGrad, fromPreset: st.fromPreset }, byLearner);
  writeHash({ f: fn.src, p: st.p, ...(st.mode === 'vector' ? { v: st.vec } : { d: st.deg }) });
}
function draw() {
  if (!view || !st.fn || !cur) return;
  const B = st.B, [x, y] = st.p, a = num(x), b = num(y), f0 = cur.f0.value, W = B.x[1] - B.x[0], u = cur.u;
  drawSurface(view, 'surface', st.fn, B);
  // the vertical section in direction u through P: plane, curve, tangent line
  const s0 = Math.max(...[[B.x, a, u[0]], [B.y, b, u[1]]].map(([r, c, d]) => (d > 0 ? (r[0] - c) / d : d < 0 ? (r[1] - c) / d : -Infinity)));
  const s1 = Math.min(...[[B.x, a, u[0]], [B.y, b, u[1]]].map(([r, c, d]) => (d > 0 ? (r[1] - c) / d : d < 0 ? (r[0] - c) / d : Infinity)));
  const pieces = [], n = 160; let curP = [];
  for (let i = 0; i <= n; i++) { const s = s0 + (s1 - s0) * i / n, q = [a + s * u[0], b + s * u[1]], z = st.fn.f(q); if (Number.isFinite(z) && z >= B.z[0] && z <= B.z[1]) curP.push([...q, z]); else { if (curP.length > 1) pieces.push(curP); curP = []; } }
  if (curP.length > 1) pieces.push(curP);
  view.set('section', tubes(pieces, { radius: W * 0.007, color: hex('#0A6E52') }));
  const mid = (s0 + s1) / 2, H = B.z[1] - B.z[0];
  view.set('vplane', patch([a + mid * u[0], b + mid * u[1], (B.z[0] + B.z[1]) / 2], [u[0] * (s1 - s0), u[1] * (s1 - s0), 0], [0, 0, H], { color: [0.55, 0.62, 0.72], opacity: 0.22, n: 4 }));
  if (isNumber(cur.Du) && Number.isFinite(f0)) { const L = W * 0.3; view.set('tangent', tubes([[[a - L * u[0], b - L * u[1], f0 - L * cur.Du.value], [a + L * u[0], b + L * u[1], f0 + L * cur.Du.value]]], { radius: W * 0.006, color: hex('#C2410C') })); } else view.remove('tangent');
  // ∇f and u on the floor, under P: the gradient is a vector in the (x, y)-plane, not on the surface
  const floor = B.z[0], arr = [{ origin: [a, b, floor], vector: [u[0] * W * 0.18, u[1] * W * 0.18, 0], color: '#C2410C' }];
  if (cur.grad && cur.len.value > 0) { const g = [cur.gx.value, cur.gy.value], k = Math.min(1, W * 0.3 / cur.len.value); arr.push({ origin: [a, b, floor], vector: [g[0] * k, g[1] * k, 0], color: '#12305A' }); }
  view.set('arrows', arrows(arr, { shaft: W * 0.006, head: W * 0.018, headLength: W * 0.045, colorOf: (i) => hex(arr[i].color) }));
  view.labels(Number.isFinite(f0) ? markPoint([a, b, f0], 'P') : []);
  drawMap();
  setText($('#c3-notes'), view.isFallback ? 'Drawn without WebGL: the section and arrows are drawn over the surface.' : '');
  view.describe();
}
function drawMap() {
  const fn = st.fn, B = st.B, [x, y] = st.p, a = num(x), b = num(y), M = map || (map = new SvgMap($('#c3-map'), B0));
  M.axes(); M.levels(fn.f, levelHeights(fn.f, B0, 14), 'c3-level', { domain: fn.F });
  if (Number.isFinite(cur.f0.value)) M.levels(fn.f, [cur.f0.value], 'c3-level-on', { domain: fn.F });
  const W = B0.x[1] - B0.x[0], u = cur.u;
  M.arrow([a, b], [u[0] * W * 0.14, u[1] * W * 0.14], 'c3-dir');
  if (cur.grad && cur.len.value > 0) { const k = Math.min(1, W * 0.25 / cur.len.value); M.arrow([a, b], [cur.gx.value * k, cur.gy.value * k], 'c3-grad'); }
  M.dot([a, b], 'c3-pt', 5, 'P');
  M.render(`Contour map of f with the point P, the gradient (navy) and the direction u (orange); the level curve through P in orange`, 'c3-map-t');
  setText($('#c3-map-d'), `x from −2.5 to 2.5 left to right, y from −2.5 to 2.5 bottom to top. Grey: level curves at equally spaced heights; orange: the level curve through P. Navy arrow: ∇f at P, perpendicular to that level curve where f is differentiable; orange arrow: the direction u. Click the map or use the arrow keys (after focusing it) to move P by 0.05.`);
}
function describe() {
  if (!st.fn || !cur) return '';
  return `The surface z = ${S.pretty(st.fn.F.expr)} with P = (${st.p[0]}, ${st.p[1]}). A translucent vertical plane through P in direction u cuts the surface along the green section; its tangent (orange) has slope D_u f = ${$('#c3-du').textContent}. On the floor, under P, the orange arrow is u and the navy arrow is ∇f.`;
}
function setPoint(p, byLearner) { st.p = p; $('#c3-px').value = p[0]; $('#c3-py').value = p[1]; compute(byLearner); draw(); if (byLearner) announce(`P = (${p[0]}, ${p[1]}). D_u f: ${$('#c3-du').textContent}. ∇f: ${$('#c3-grad').textContent}`); }
function setFunction(src, special, facts, p, byLearner) {
  st.fn = fn2(src, special); st.facts = facts; st.B = null; map = null; $('#c3-f').value = src;
  setText($('#c3-special'), special ? `The formula is not defined at (${special.x}, ${special.y}); there f is defined to be ${special.value}.` : '');
  setText($('#c3-f-read'), `Read as ${S.pretty(st.fn.F.expr)}`);
  st.p = p; $('#c3-px').value = p[0]; $('#c3-py').value = p[1];
  update(byLearner);
}
expressionInput($('#c3-f'), { variables: ['x', 'y'], msg: $('#c3-f-msg'), onChange: (F, { byLearner }) => { if (!byLearner) return; st.fromPreset = false; setFunction($('#c3-f').value, null, null, st.p, true); } });
chips($('#c3-presets'), PRESETS, (p) => { st.fromPreset = true; setFunction(p.src, p.special || null, p.facts || null, p.p, false); announce(p.name); });
for (const id of ['#c3-px', '#c3-py']) $(id).addEventListener('change', () => { const a = readNumber($('#c3-px').value, { name: 'x' }), b = readNumber($('#c3-py').value, { name: 'y' }); setText($('#c3-p-msg'), a.error || b.error || ''); if (!a.error && !b.error) setPoint([$('#c3-px').value.trim(), $('#c3-py').value.trim()], true); });
const setMode = (m) => { st.mode = m; for (const r of document.querySelectorAll('input[name="c3-dmode"]')) r.checked = r.value === m; $('#c3-angle-box').hidden = m !== 'angle'; $('#c3-vec-box').hidden = m !== 'vector'; };
for (const r of document.querySelectorAll('input[name="c3-dmode"]')) r.addEventListener('change', () => { setMode(r.value); compute(true); draw(); });
$('#c3-dir').addEventListener('input', (e) => { st.deg = e.target.value; $('#c3-deg').value = st.deg; setText($('#c3-dir-out'), `${st.deg}°`); compute(true); draw(); });
$('#c3-deg').addEventListener('change', (e) => { const r = readNumber(e.target.value, { name: 'The angle' }); setText($('#c3-dir-msg'), r.error || ''); if (!r.error) { st.deg = e.target.value.trim(); setText($('#c3-dir-out'), `${st.deg}°`); compute(true); draw(); } });
for (const id of ['#c3-vx', '#c3-vy']) $(id).addEventListener('change', () => { const a = readNumber($('#c3-vx').value, { name: 'v₁' }), b = readNumber($('#c3-vy').value, { name: 'v₂' }); setText($('#c3-dir-msg'), a.error || b.error || ''); if (!a.error && !b.error) { st.vec = [$('#c3-vx').value.trim(), $('#c3-vy').value.trim()]; compute(true); draw(); } });
mapPointer($('#c3-map'), new SvgMap($('#c3-map'), B0), { step: 0.05, get: () => st.p.map(num), set: (q) => setPoint(q.map(t2), true) });
linkButton($('#c3-link'), $('#c3-link-status'));

const unitAngle = (u, g) => Math.acos(Math.max(-1, Math.min(1, (u[0] * g[0] + u[1] * g[1]) / Math.hypot(...g)))) * 180 / Math.PI;
check = await setupInvestigations('gradient-directional', [
  { id: 'level', title: 'Along the level curve', when: (s) => s.cur.diff && s.cur.grad && s.cur.len.value > 0 && isNumber(s.cur.Du) && Math.abs(s.cur.Du.value) <= 0.02 * s.cur.len.value },
  { id: 'descent', title: 'Steepest descent', when: (s) => s.cur.diff && s.cur.grad && s.cur.len.value > 0 && unitAngle(s.cur.u, [-s.cur.gx.value, -s.cur.gy.value]) <= 2 },
  { id: 'not-gradient', title: 'The formula gets it wrong', when: (s) => s.fn.special && s.fn.isSpecial(...s.p) && isNumber(s.cur.Du) && Math.abs(s.cur.Du.value - 1) <= 0.02 },
]);
const H = readHash();
if (H.get('v')) { st.vec = H.get('v').split(',').slice(0, 2); $('#c3-vx').value = st.vec[0]; $('#c3-vy').value = st.vec[1] || '0'; setMode('vector'); }
else { if (H.get('d')) { st.deg = H.get('d'); $('#c3-deg').value = st.deg; setText($('#c3-dir-out'), `${st.deg}°`); } setMode('angle'); }
if (H.get('f')) { const pr = PRESETS.find((q) => q.src === H.get('f')), p = (H.get('p') || '').split(','); setFunction(H.get('f'), pr && pr.special || null, pr && pr.facts || null, p.length === 2 ? p : ['0', '0'], false); }
else setFunction(PRESETS[0].src, null, null, PRESETS[0].p, false);
export { NOT_GRADIENT };

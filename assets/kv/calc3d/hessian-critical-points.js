// Explorer B5: the Hessian and critical points (Milestone 3B). Critical points, exactly for the examples (each one
// checked at run time: ∇f = 0 exactly there) and by the corrected Newton search otherwise ("found N; others may
// exist"); the Hessian, its determinant and its eigenvalues (exact, with Linearia's exact square roots); the
// second-derivative test as the signs of the eigenvalues, and its inconclusive case kept apart from "no critical
// point"; the second-order Taylor approximation at any point; and the second directional derivative uᵀHu, whose
// largest and smallest values are the eigenvalues.
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { isNumber, approx, describe as describeResult } from '../calc/result.js';
import { criticalPoints, kindText, symEig2 } from '../calc/critical.js';
import { gridSurface, tubes, hex } from '../view3d/meshes.js';
import { sampleGraph } from '../calc/sample.js';
import { $, explorerView, setText, sig, setupInvestigations, announce, readHash, writeHash, linkButton, chips, readNumber, shortResult, markPoint } from './explorer.js';
import { fn2, value, drawSurface, eigSym2, SvgMap, levelHeights, mapPointer, windowAround, num, node, t2, esc } from './diffkit.js';

const K = (e) => valueAt({ expr: e, conditions: S.domain(e), variables: [] }, {});
const B0 = { x: [-2, 2], y: [-2, 2] };
// Examples with their critical points in the window, solved exactly (and checked independently with SymPy).
const PRESETS = [
  { name: 'Bowl or saddle: x² + kxy + y²', family: true, k: '1', cps: (k) => (Math.abs(num(k)) === 2 ? 'line' : [['0', '0']]) },
  { name: 'x³ − 3x + y²', src: 'x^3 - 3*x + y^2', cps: [['-1', '0'], ['1', '0']] },
  { name: 'Two summits: −(x² − 1)² − y²', src: '-(x^2 - 1)^2 - y^2', cps: [['-1', '0'], ['0', '0'], ['1', '0']] },
  { name: 'Monkey saddle: x³ − 3xy²', src: 'x^3 - 3*x*y^2', cps: [['0', '0']] },
  { name: 'x⁴ + y⁴', src: 'x^4 + y^4', cps: [['0', '0']] },
  { name: 'x⁴ − y⁴', src: 'x^4 - y^4', cps: [['0', '0']] },
  { name: 'A valley floor: (x − y)²', src: '(x - y)^2', cps: 'line' },
  { name: 'Egg crate: sin x sin y', src: 'sin(x)*sin(y)', cps: null },
];
const st = { fn: null, src: '', preset: null, k: '1', cps: [], sel: 0, probe: null, phi: '0', fromPreset: true, B: null, search: null };
let view = null, making = null, check = () => {};

async function ensureView(B) {
  while (making) await making;
  if (view && st.B && ['x', 'y', 'z'].every((k) => st.B[k][0] === B[k][0] && st.B[k][1] === B[k][1])) return;
  making = (async () => {
    st.B = B; if (view) { view.destroy(); view = null; }
    view = await explorerView($('#c3-view'), { bounds: B, label: 'A surface, its critical points, and the quadratic approximation at a point', describe, axesOptions: { step: 1 } });
    view.on('backend', () => draw());
    view.on('pick', ({ point }) => setProbe([t2(Math.round(point[0] * 20) / 20), t2(Math.round(point[1] * 20) / 20)], true));
  })();
  await making; making = null;
}
const srcOf = () => (st.preset && st.preset.family ? `x^2 + (${st.k})*x*y + y^2` : st.src);
// the critical points: exact for the examples (verified here exactly), else by the corrected search
function findCritical() {
  const fn = st.fn, pr = st.preset, list = pr ? (typeof pr.cps === 'function' ? pr.cps(st.k) : pr.cps) : null;
  if (list === 'line') {
    const dir = pr.family ? (num(st.k) === 2 ? 'y = −x' : 'y = x') : 'y = x';
    return { exact: true, line: dir, points: [['0', '0']], text: `every point of the line ${dir} is a critical point (solved exactly: ∇f = 0 exactly on it); the second-derivative test is inconclusive at each of them` };
  }
  if (list) {
    const ok = list.every(([x, y]) => [fn.d('x'), fn.d('y')].every((E) => { const r = valueAt(E, { x, y }); return r.kind === 'exact' && r.value === 0; }));
    return { exact: ok, points: list, text: `${list.length} critical point${list.length === 1 ? '' : 's'} in the window, solved exactly${ok ? ' (checked here: ∇f = 0 exactly at each)' : ''}; there are no others` };
  }
  const r = criticalPoints(fn.F, B0), pts = r.map((q) => q.p.map((v) => String(+v.toPrecision(6))));
  st.search = r.search;
  return { exact: false, points: pts, floats: r.map((q) => q.p), numeric: r, text: r.search && r.search.constant ? 'f is constant: every point is critical' : `found ${pts.length} by Newton's method from ${r.search.starts} starting points (${r.search.converged} converged); others may exist` };
}
// Hessian at a point: exact entries where possible, the determinant, eigenvalues and the test
// (pf: floating-point coordinates for a point found numerically; then everything is computed in floating point)
const fl = (E, pf) => approx(S.compileFloat(E, ['x', 'y'])(pf), 'floating point');
function hessianAt(x, y, pf = null) {
  const fn = st.fn, H = [['x', 'x'], ['x', 'y'], ['y', 'y']].map(([a, b]) => (pf ? fl(fn.d(a, b), pf) : valueAt(fn.d(a, b), { x, y })));
  if (!H.every(isNumber)) return { error: 'a second partial derivative is not available here' };
  const exact = H.every((r) => r.kind === 'exact' && r.node), [a, b, d] = H;
  const det = exact ? K(S.sub(S.mul(a.node, d.node), S.mul(b.node, b.node))) : { kind: 'approx', value: a.value * d.value - b.value * b.value };
  const eigE = exact ? eigSym2(a.node, b.node, d.node) : null, num2 = symEig2(a.value, b.value, d.value);
  const lam = eigE ? eigE.values : num2.values;
  // eigenvalue signs: exact for exact entries (a rational eigenvalue's own sign; p ± q√f with √f irrational is never 0,
  // so its floating-point sign is right); otherwise 0 when below 10⁻⁹ of the larger eigenvalue (floating point)
  const big = Math.max(Math.abs(num2.values[0]), Math.abs(num2.values[1]));
  const s = eigE ? (eigE.rational ? eigE.rational.map((q) => q.sign()) : lam.map(Math.sign)) : num2.values.map((l) => (Math.abs(l) <= 1e-9 * Math.max(1, big) ? 0 : Math.sign(l)));
  const kind = s.includes(0) ? 'inconclusive' : s[0] > 0 ? 'minimum' : s[1] < 0 ? 'maximum' : 'saddle';
  return { H, exact, det, eigE, lam, vec: num2.vectors, kind };
}
async function update(byLearner) {
  if (!st.fn) return;
  if (!st.B) { const W = windowAround(st.fn, 0, 0, 2); await ensureView({ ...B0, z: W.z }); }
  compute(byLearner); draw();
}
let cur = null;
function compute(byLearner) {
  const fn = st.fn, C = findCritical(); st.cps = C.points; if (st.sel >= C.points.length) st.sel = 0;
  setText($('#c3-crit'), C.text);
  const list = $('#c3-cplist'); list.innerHTML = '';
  C.points.forEach((p, i) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'la-chip'; b.setAttribute('aria-pressed', String(!st.probe && i === st.sel)); b.textContent = `(${p.map((v) => (v.length > 9 ? sig(num(v), 5) : v)).join(', ')})`; b.addEventListener('click', () => { st.sel = i; st.probe = null; compute(true); draw(); announce(`Critical point ${b.textContent}: ${$('#c3-kind').textContent}`); }); list.append(b); });
  const p = st.probe || C.points[st.sel] || ['0', '0'], [x, y] = p, pf = !st.probe && C.floats ? C.floats[st.sel] : null, H = hessianAt(x, y, pf);
  const gx = pf ? fl(fn.d('x'), pf) : valueAt(fn.d('x'), { x, y }), gy = pf ? fl(fn.d('y'), pf) : valueAt(fn.d('y'), { x, y }), f0 = pf ? approx(fn.f(pf), 'floating point') : value(fn, x, y);
  const isCrit = isNumber(gx) && isNumber(gy) && ((gx.kind === 'exact' && gy.kind === 'exact' && gx.value === 0 && gy.value === 0) || (!st.probe && !C.exact));
  setText($('#c3-at'), pf ? `≈ (${sig(pf[0], 8)}, ${sig(pf[1], 8)}) (found numerically: approximate, and so is everything below)` : `(${x}, ${y})${st.probe ? ' (a point you chose)' : C.exact ? ' (exact)' : ''}`);
  setText($('#c3-f0'), describeResult(f0));
  setText($('#c3-grad'), isNumber(gx) && isNumber(gy) ? (pf ? `≈ (${sig(gx.value, 3)}, ${sig(gy.value, 3)}): 0 to within the search's residual check, relative to the size of ∇f in the window` : `(${shortResult(gx)}, ${shortResult(gy)})${isCrit ? ', so this is a critical point' : ''}`) : '—');
  if (H.error) { setText($('#c3-H'), H.error); cur = { H, isCrit, p }; return; }
  const [a, b, d] = H.H;
  $('#c3-H').innerHTML = `<table class="c3-table c3-mat2"><caption class="kv-visually-hidden">The Hessian matrix at the point</caption><tbody><tr><td>${esc(shortResult(a, 14))}</td><td>${esc(shortResult(b, 14))}</td></tr><tr><td>${esc(shortResult(b, 14))}</td><td>${esc(shortResult(d, 14))}</td></tr></tbody></table>`;
  setText($('#c3-det'), `D = f_xx f_yy − f_xy² = ${shortResult(H.det)}`);
  setText($('#c3-eig'), H.eigE ? `${H.eigE.text}${H.eigE.rational ? '' : ` (≈ ${sig(H.lam[0], 5)} and ${sig(H.lam[1], 5)})`}, exact` : `≈ ${sig(H.lam[0], 6)} and ${sig(H.lam[1], 6)} (floating point)`);
  setText($('#c3-vecs'), `λ₁ along (${H.vec[0].map((v) => sig(v, 4)).join(', ')}), λ₂ along (${H.vec[1].map((v) => sig(v, 4)).join(', ')}): perpendicular, as for every symmetric matrix`);
  let kt;
  if (!isCrit) kt = 'Not a critical point (∇f ≠ 0 here), so the second-derivative test does not apply; the quadratic approximation below still describes f near the point.';
  else if (C.line && !st.probe) kt = `On a line of critical points: one eigenvalue is 0, so the second-derivative test is inconclusive. (Here f ≥ 0 and f = 0 on the line: every one of these points is a minimum, but not a strict one.)`;
  else kt = { minimum: 'Both eigenvalues are positive (D > 0 and f_xx > 0): a local minimum.', maximum: 'Both eigenvalues are negative (D > 0 and f_xx < 0): a local maximum.', saddle: 'The eigenvalues have opposite signs (D < 0): a saddle point. f increases in one direction and decreases in the other.', inconclusive: 'An eigenvalue is 0 (D = 0): the second-derivative test is INCONCLUSIVE. This is still a critical point; the test just does not say what kind. Look at f itself near the point.' }[H.kind];
  const el = $('#c3-kind'); setText(el, kt); el.dataset.kind = H.kind === 'inconclusive' ? 'evidence' : 'proved';
  // second directional derivative uᵀHu along φ
  const ph = num(st.phi) * Math.PI / 180, u = [Math.cos(ph), Math.sin(ph)], q = a.value * u[0] * u[0] + 2 * b.value * u[0] * u[1] + d.value * u[1] * u[1];
  setText($('#c3-q'), `uᵀHu ≈ ${sig(q, 6)}: between λ₁ ≈ ${sig(H.lam[0], 5)} and λ₂ ≈ ${sig(H.lam[1], 5)}, and equal to one of them along an eigenvector`);
  cur = { H, isCrit, p, pf, q, u, C, f0 };
  check({ fn, cur, preset: st.preset, k: st.k, fromPreset: st.fromPreset, probe: st.probe }, byLearner);
  writeHash({ f: st.preset && st.preset.family ? null : srcOf(), e: st.preset ? PRESETS.indexOf(st.preset) : null, k: st.preset && st.preset.family ? st.k : null, s: st.sel, a: st.phi });
}
function draw() {
  if (!view || !st.fn || !cur) return;
  const B = st.B, fn = st.fn;
  drawSurface(view, 'surface', fn, B);
  const labels = [], [x, y] = cur.p, [a, b] = cur.pf || [num(x), num(y)], f0 = fn.f([a, b]);
  // the quadratic (second-order Taylor) approximation at the point, over a square around it
  if (!cur.H.error && Number.isFinite(f0)) {
    const gx = cur.pf ? fl(fn.d('x'), cur.pf).value : valueAt(fn.d('x'), { x, y }).value, gy = cur.pf ? fl(fn.d('y'), cur.pf).value : valueAt(fn.d('y'), { x, y }).value, [A, Bh, D] = cur.H.H.map((r) => r.value), r = 0.9;
    const Qf = (p) => { const dx = p[0] - a, dy = p[1] - b; return f0 + gx * dx + gy * dy + 0.5 * (A * dx * dx + 2 * Bh * dx * dy + D * dy * dy); };
    const grid = sampleGraph(Qf, { x: [a - r, a + r], y: [b - r, b + r] }, 18, { zWindow: B.z });
    if ($('#c3-showq').checked) view.set('quad', gridSurface(grid, { color: () => [0.6, 0.38, 0.85], opacity: 0.55, clipZ: B.z })); else view.remove('quad');
    const e = cur.H.vec.map((v) => [[a - r * v[0], b - r * v[1]], [a + r * v[0], b + r * v[1]]].map((q) => [...q, Qf(q)]));
    view.set('eigs', tubes(e.map(([p, q]) => [p, [a, b, f0], q]), { radius: 0.018, color: hex('#7E22CE') }));
    labels.push(...markPoint([a, b, f0], st.probe ? 'P' : 'critical point'));
  }
  view.labels(labels);
  // the map
  const M = new SvgMap($('#c3-map'), B0); M.axes(); M.levels(fn.f, levelHeights(fn.f, B0, 16), 'c3-level', { domain: fn.F });
  if (cur.C.line) M.line(cur.C.line === 'y = −x' ? [[-2, 2], [2, -2]] : [[-2, -2], [2, 2]], 'c3-level-on');
  cur.C.points.forEach((p, i) => { const k = hessianAt(...p, cur.C.floats ? cur.C.floats[i] : null); const cls = k.kind === 'minimum' ? 'c3-cand-min' : k.kind === 'maximum' ? 'c3-cand-max' : k.kind === 'saddle' ? 'c3-cand' : 'c3-sing'; M.dot(cur.C.floats ? cur.C.floats[i] : p.map(num), cls, i === st.sel && !st.probe ? 7 : 5, kindText({ kind: k.kind })); });
  if (!cur.H.error) for (const v of cur.H.vec) M.line([[a - 0.7 * v[0], b - 0.7 * v[1]], [a + 0.7 * v[0], b + 0.7 * v[1]]], 'c3-eig');
  if (st.probe) M.dot([a, b], 'c3-pt', 5, 'P');
  M.render('Contour map with the critical points: blue a minimum, orange a maximum, white a saddle, red-ringed inconclusive; dashed purple: the Hessian’s eigenvector directions at the selected point', 'c3-map-t');
  setText($('#c3-notes'), view.isFallback ? 'Drawn without WebGL: the quadratic approximation is drawn over the surface.' : '');
  view.describe();
}
function describe() {
  if (!st.fn || !cur) return '';
  return `The surface z = ${S.pretty(st.fn.F.expr)}. At (${cur.p.join(', ')}) the translucent purple surface is the second-order Taylor approximation, and the purple lines are the Hessian's eigenvector directions. ${$('#c3-kind').textContent}`;
}
function setProbe(p, byLearner) { st.probe = p; $('#c3-px').value = p[0]; $('#c3-py').value = p[1]; compute(byLearner); draw(); if (byLearner) announce(`Point (${p.join(', ')}): ${$('#c3-kind').textContent}`); }
function setFunction(pr, src, byLearner) {
  st.preset = pr; st.src = pr && !pr.family ? pr.src : src; st.probe = null; st.sel = 0; st.B = null;
  $('#c3-kbox').hidden = !(pr && pr.family);
  try { st.fn = fn2(srcOf()); } catch (e) { setText($('#c3-f-msg'), e.message); return; }
  setText($('#c3-f-msg'), ''); $('#c3-f').value = srcOf(); setText($('#c3-f-read'), `Read as ${S.pretty(st.fn.F.expr)}`);
  update(byLearner);
}
chips($('#c3-presets'), PRESETS, (p) => { st.fromPreset = true; setFunction(p, null, false); announce(p.name); });
$('#c3-f').addEventListener('change', () => { st.fromPreset = false; setFunction(null, $('#c3-f').value.trim(), true); });
$('#c3-k').addEventListener('input', (e) => { st.k = e.target.value; $('#c3-kt').value = st.k; setText($('#c3-k-out'), st.k); st.fn = fn2(srcOf()); $('#c3-f').value = srcOf(); st.B = null; update(true); });
$('#c3-kt').addEventListener('change', (e) => { const r = readNumber(e.target.value, { name: 'k' }); setText($('#c3-f-msg'), r.error || ''); if (!r.error) { st.k = e.target.value.trim(); setText($('#c3-k-out'), st.k); st.fn = fn2(srcOf()); $('#c3-f').value = srcOf(); st.B = null; update(true); } });
for (const id of ['#c3-px', '#c3-py']) $(id).addEventListener('change', () => { const a = readNumber($('#c3-px').value), b = readNumber($('#c3-py').value); setText($('#c3-p-msg'), a.error || b.error || ''); if (!a.error && !b.error) setProbe([$('#c3-px').value.trim(), $('#c3-py').value.trim()], true); });
$('#c3-phi').addEventListener('input', (e) => { st.phi = e.target.value; setText($('#c3-phi-out'), `${st.phi}°`); compute(true); });
$('#c3-showq').addEventListener('change', () => draw());
mapPointer($('#c3-map'), new SvgMap($('#c3-map'), B0), { step: 0.05, get: () => (st.probe || cur && cur.p || ['0', '0']).map(num), set: (q) => setProbe(q.map(t2), true) });
linkButton($('#c3-link'), $('#c3-link-status'));

// a strict local minimum, by sampling small circles (heuristic, and labelled so on the page)
const looksLikeMin = (fn, p) => { const f0 = fn.f(p); for (const r of [1e-1, 1e-2, 1e-3]) for (let i = 0; i < 24; i++) { const t = 2 * Math.PI * i / 24, v = fn.f([p[0] + r * Math.cos(t), p[1] + r * Math.sin(t)]); if (!(v > f0)) return false; } return true; };
check = await setupInvestigations('hessian-critical-points', [
  { id: 'bowl-saddle', title: 'From bowl to saddle', when: (s) => s.preset && s.preset.family && Math.abs(num(s.k)) === 2 },
  { id: 'says-nothing', title: 'A test that says nothing', when: (s) => !s.fromPreset && !s.probe && s.cur.isCrit && s.cur.H.kind === 'inconclusive' && !s.cur.C.line && looksLikeMin(s.fn, s.cur.p.map(num)) },
  { id: 'bend-most', title: 'Where it bends most', when: (s) => s.cur && !s.cur.H.error && Math.abs(s.cur.H.lam[1] - s.cur.H.lam[0]) > 0.1 && Math.abs(s.cur.q - s.cur.H.lam[1]) <= 1e-3 * Math.max(1, Math.abs(s.cur.H.lam[1])) },
]);
const Hh = readHash();
st.phi = Hh.get('a') || '0'; $('#c3-phi').value = st.phi; setText($('#c3-phi-out'), `${st.phi}°`);
const ei = Hh.has('e') ? +Hh.get('e') : -1;
if (ei >= 0 && PRESETS[ei]) { if (PRESETS[ei].family && Hh.get('k')) { st.k = Hh.get('k'); $('#c3-kt').value = st.k; setText($('#c3-k-out'), st.k); } st.fromPreset = true; setFunction(PRESETS[ei], null, false); }
else if (Hh.get('f')) { st.fromPreset = false; setFunction(null, Hh.get('f'), false); }
else setFunction(PRESETS[0], null, false);

// Explorer B7: Lagrange multipliers (Milestone 3B). Extremize f subject to g = c. A point moves along the constraint
// curve with ∇f and ∇g drawn at it; where they are parallel, ∇f = λ∇g. The Lagrange system is solved two ways that
// share nothing: exactly for the examples (checked here exactly) or by Newton's method on (x, y, λ) from many starts,
// and independently by a one-variable search along the constraint itself. Points of the constraint where ∇g = 0
// (singular points) are found separately, because the method cannot see an extremum there (minimizing x on
// y² = x³). Local and global are kept apart: a global maximum or minimum is claimed only on a constraint known to be
// closed and bounded, and λ is shown as the rate at which the best value changes with c.
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { tubes, hex } from '../view3d/meshes.js';
import { $, explorerView, setText, sig, setupInvestigations, announce, readHash, writeHash, linkButton, chips, readNumber, shortResult, markPoint } from './explorer.js';
import { fn2, drawSurface, SvgMap, SvgPlot, nextTask, rangeOf, levelHeights, windowAround, num, node, esc, curveMesh } from './diffkit.js';
import { constraintCurve, curveFromData, grad, runOptJob, LAGRANGE } from './optkit.js';
import { jobRunner } from './jobs.js';

// 3B.1 (performance): the map's grey level curves are computed in a worker; the map is redrawn when they arrive
SvgMap.background = true;
document.addEventListener('kv-levels-ready', () => { if (cur && cur.move && curve) drawMap(); });

const B0 = { x: [-3, 3], y: [-3, 3] };
// Examples: the constraint's parametrization (for moving along it), whether it is closed and bounded, the exact
// solutions of the Lagrange system [x, y, λ] and the singular points of the constraint, all checked independently.
const PRESETS = [
  { name: 'xy on the circle x² + y² = 2', f: 'x*y', g: 'x^2 + y^2', c: '2', param: ['sqrt(2)*cos(t)', 'sqrt(2)*sin(t)'], tr: [0, 2 * Math.PI], closed: true, compact: true, sols: [['1', '1', '1/2'], ['-1', '-1', '1/2'], ['1', '-1', '-1/2'], ['-1', '1', '-1/2']], sing: [] },
  { name: 'x + y on the unit circle', f: 'x + y', g: 'x^2 + y^2', c: '1', param: ['cos(t)', 'sin(t)'], tr: [0, 2 * Math.PI], closed: true, compact: true, sols: [['sqrt(2)/2', 'sqrt(2)/2', 'sqrt(2)/2'], ['-sqrt(2)/2', '-sqrt(2)/2', '-sqrt(2)/2']], sing: [] },
  { name: 'x² + 2y² on the line x + y = 3', f: 'x^2 + 2*y^2', g: 'x + y', c: '3', param: ['t', '3 - t'], tr: [-1, 4], compact: false, sols: [['2', '1', '4']], sing: [] },
  { name: 'x² + y² on the hyperbola xy = 1', f: 'x^2 + y^2', g: 'x*y', c: '1', param: ['t', '1/t'], tr: [0.34, 2.9], compact: false, branchNote: 'the branch x > 0 (the other, x < 0, is its mirror image)', sols: [['1', '1', '2'], ['-1', '-1', '2']], sing: [] },
  { name: 'x on the cusp y² = x³ (∇g = 0 there)', f: 'x', g: 'y^2 - x^3', c: '0', param: ['t^2', 't^3'], tr: [-1.4, 1.4], compact: false, sols: [], sing: [['0', '0']] },
];
const st = { f: null, g: null, c: '2', preset: PRESETS[0], s: 0.15, fromPreset: true, cByLearner: false, B: null };
let view = null, making = null, check = () => {}, curve = null, cur = null;

// ---------------------------------------------------------------- page
async function ensureView(B) {
  while (making) await making;
  if (view && st.B && ['x', 'y', 'z'].every((k) => st.B[k][0] === B[k][0] && st.B[k][1] === B[k][1])) return;
  making = (async () => { st.B = B; const reuse = view; view = null; view = await explorerView($('#c3-view'), { bounds: B, label: 'The surface of f with the constraint curve lifted onto it', describe, axesOptions: { step: 1 } }, reuse); view.on('backend', () => draw()); })();
  await making; making = null;
}
// The Lagrange solving runs in a worker (3B.1, performance): the page draws the surface (and a preset's curve) at once,
// shows that the solutions are being calculated, and fills them in when the newest request's result arrives.
const jobs = jobRunner(new URL('./opt-worker.js', import.meta.url), runOptJob, { onDone: finish, onError: (m) => { busy(false); setText($('#c3-g-msg'), `The calculation failed: ${m}`); } });
const PANELS = ['#c3-sols', '#c3-sing', '#c3-along', '#c3-rate', '#c3-agree', '#c3-global'];
function busy(on) {
  for (const id of PANELS) $(id).setAttribute('aria-busy', on ? 'true' : 'false');
  if (on) { $('#c3-sols').innerHTML = '<p class="la-help">Calculating the solutions of ∇f = λ∇g…</p>'; for (const id of PANELS.slice(1)) setText($(id), 'Calculating…'); }
  // until the worker sends the constraint curve, clear the drawings and readouts of the previous problem (3B.1: no stale results)
  if (on && !curve) noCurve('Calculating…');
}
function noCurve(text) {
  for (const [id, w, h] of [['#c3-map', 400, 400], ['#c3-plot', 400, 220]]) {
    const svg = $(id), title = svg.querySelector('title'); svg.replaceChildren(...(title ? [title] : []));
    if (text) { const t = document.createElementNS('http://www.w3.org/2000/svg', 'text'); t.setAttribute('x', w / 2); t.setAttribute('y', h / 2); t.setAttribute('text-anchor', 'middle'); t.setAttribute('class', 'c3-wait'); t.textContent = text; svg.append(t); }
  }
  for (const id of ['#c3-mp', '#c3-mf', '#c3-mg']) setText($(id), text || '—');
  setText($('#c3-ang'), ''); // a live region: left empty rather than announcing every recalculation
}
async function update(byLearner) {
  const pr = st.preset && !st.cByLearner && !st.custom ? st.preset : null;
  curve = pr ? constraintCurve(st.g, st.c, pr) : null; cur = { R: null, pending: true, byLearner };
  setText($('#c3-g-msg'), '');
  busy(true);
  jobs.request({ kind: 'lagrange', f: st.f.src, g: st.g.src, c: st.c, preset: pr });
  writeHash({ f: st.f.src, g: st.g.src, c: st.c, s: st.s.toFixed(4) });
  if (curve) moving(false);
  const W = windowAround(st.f, 0, 0, 3), tok = ++updating;
  await nextTask(); if (tok !== updating) return;
  await ensureView({ ...B0, z: st.B && st.B.__f === st.f.src ? st.B.z : W.z }); st.B.__f = st.f.src;
  await nextTask(); if (tok !== updating) return;
  if (view) drawSurface(view, 'surface', st.f, st.B);
  await nextTask(); if (tok !== updating) return;
  drawCurve();
}
let updating = 0;
function finish(res) {
  if (res.curve && res.curve.error) { curve = null; busy(false); noCurve(''); setText($('#c3-g-msg'), res.curve.error); for (const id of PANELS) setText($(id), '—'); $('#c3-sols').innerHTML = ''; if (view) draw(); return; }
  curve = curveFromData(res.curve);
  const R = res.R, byLearner = cur && cur.byLearner, pr = st.preset && !st.cByLearner && !st.custom ? st.preset : null;
  cur = { R, rate: res.rate ? res.rate.rate : NaN, rateLam: res.rate ? res.rate.lam : NaN };
  busy(false);
  const pt = (q) => (q.x != null ? `(${S.pretty(node(q.x))}, ${S.pretty(node(q.y))})` : `≈ (${sig(q.p[0], 6)}, ${sig(q.p[1], 6)})`);
  const lam = (q) => (q.l != null ? S.pretty(node(q.l)) : `≈ ${sig(q.lam, 6)}`), fv = (q) => (q.x != null ? `${shortResult(valueAt(st.f.F, { x: q.x, y: q.y }), 20)}` : `≈ ${sig(q.v, 6)}`);
  const compact = pr ? !!pr.compact : false;
  const valid = R.sols.filter((q) => q.status === 'valid'), unconf = R.sols.filter((q) => q.status !== 'valid');
  const all = [...valid.filter((q) => q.onCurve !== false), ...R.sing.filter((q) => q.status === 'valid')];
  const top = all.length ? all.reduce((m, q) => (q.v > m.v ? q : m)) : null, bot = all.length ? all.reduce((m, q) => (q.v < m.v ? q : m)) : null;
  const st0 = R.stats, how = R.stats ? `found by Newton's method on (x, y, λ) from ${st0.starts} starts, each end checked (the residuals of ∇f = λ∇g and of g = c, each measured against its own scale, and the last Newton step); others may exist${unconf.length ? `; ${unconf.length} unconfirmed` : ''}` : R.exact ? 'solved exactly (checked here exactly)' : 'given exactly, but the check here failed';
  const kindText = (q) => (q.curve ? `a curve of solutions: Newton's method ended at ${q.curve.count} points along it (f is constant along this piece of the constraint); no single point of it can be confirmed` : q.kind);
  $('#c3-sols').innerHTML = R.flat ? `<p class="la-help">${R.flat === 'f' ? '∇f is 0 at every sampled point of the window: every point of the constraint satisfies ∇f = λ∇g with λ = 0, so there are no isolated solutions to list.' : '∇g is 0 at every sampled point: the constraint is not a curve here.'}</p>` : `<table class="c3-table"><caption>Solutions of ∇f = λ∇g, g = ${esc(st.c)}: ${how}</caption><thead><tr><th scope="col">Point</th><th scope="col">λ</th><th scope="col">f there</th><th scope="col">Along the constraint</th></tr></thead><tbody>${R.sols.map((q) => `<tr${q.status !== 'valid' ? ' class="c3-unconfirmed"' : ''}><th scope="row">${esc(pt(q))}${q.status !== 'valid' ? ' (unconfirmed)' : ''}</th><td>${esc(lam(q))}</td><td>${esc(fv(q))}</td><td>${esc(kindText(q))}${compact && q === top ? ', the global maximum' : ''}${compact && q === bot ? ', the global minimum' : ''}</td></tr>`).join('') || '<tr><td colspan="4">No solutions.</td></tr>'}</tbody></table>`;
  const sv = R.sing.filter((q) => q.status === 'valid'), su = R.sing.filter((q) => q.status !== 'valid');
  setText($('#c3-sing'), `${sv.length ? `${sv.map((q) => `${pt(q)}${q.curve ? ` (one of a curve of ${q.curve.count} such points)` : ''}, where f = ${q.x != null ? fv(q) : sig(q.v, 6)}`).join('; ')}: here ∇g = 0, so the Lagrange equations cannot hold (∇f = λ∇g would need ∇f = 0), and an extremum here is invisible to the method. Check these points separately.` : `none ${pr ? '(solved exactly)' : 'found by the search'}: ∇g ≠ 0 at every point of the constraint ${pr ? '' : 'that was examined'}`}${su.length ? ` Unconfirmed: ${su.map((q) => pt(q)).join('; ')}, where ∇g = 0 and g is within ${sig(LAGRANGE.singularNear, 1)} of its range of c, too close to decide in floating point whether the point is on the constraint.` : ''}`);
  setText($('#c3-along'), R.along.length ? `${R.along.map((a) => `${a.kind} ≈ ${sig(a.v, 6)} at ≈ (${sig(a.p[0], 5)}, ${sig(a.p[1], 5)})${a.lagrange ? ' (a Lagrange solution)' : a.singular ? ' (a singular point of the constraint: the Lagrange system misses it)' : a.unconfirmed ? ' (near an unconfirmed Lagrange candidate)' : ' (NOT among the Lagrange solutions found)'}${a.refined === false ? ' (on the sampled curve: it could not be moved onto g = c precisely)' : ''}`).join('; ')}.` : 'no local extreme value found along the curve in the window.');
  const missed = R.along.filter((a) => !a.lagrange && !a.singular);
  setText($('#c3-agree'), missed.length ? 'The two methods disagree: the search along the constraint found an extreme value that the confirmed Lagrange solutions do not include. Either the Newton search missed a solution (or could not confirm it), or the extremum is at an end of the drawn piece of the curve.' : R.along.some((a) => a.singular) ? 'The search along the constraint finds an extreme value at a singular point, where ∇g = 0: the Lagrange system has no solution there, so the method alone would miss it.' : 'The two methods agree: every extreme value found along the constraint is a solution of the Lagrange system.');
  setText($('#c3-global'), compact ? `The constraint is a closed, bounded curve and f is continuous, so f has a largest and a smallest value on it: ${top ? `the largest is ${top.x != null ? fv(top) : `≈ ${sig(top.v, 6)}`} and the smallest ${bot.x != null ? fv(bot) : `≈ ${sig(bot.v, 6)}`}` : '—'}${R.sing.length ? ' (singular points included)' : ''}.` : `${pr ? 'The constraint is not bounded' : 'It is not known here whether the constraint is closed and bounded'}, so f need not have a largest or smallest value on it: ${pr ? pr.name.includes('hyperbola') || pr.name.includes('line') ? 'here f grows without bound along it, so there is no maximum; the solutions are local (here also global) minima' : 'the values above are local' : 'the values above are local unless shown otherwise'}.`);
  const r = res.rate;
  setText($('#c3-rate'), !r ? 'no confirmed Lagrange solution on the drawn curve to follow' : Number.isFinite(r.rate) ? `following the solution at ${r.x != null ? `(${S.pretty(node(r.x))}, ${S.pretty(node(r.y))})` : `≈ (${sig(r.p[0], 4)}, ${sig(r.p[1], 4)})`}: when c changes by ±${sig(r.d, 2)}, its value of f changes at the rate ≈ ${sig(r.rate, 6)}, and λ ${r.l != null ? `= ${S.pretty(node(r.l))}` : `≈ ${sig(r.lam, 6)}`}: λ is the rate of change of the optimum with c` : 'could not follow the solution as c changes');
  moving(false);
  if (view && st.B && !pr) drawCurve();
  check({ R, cur, f: st.f, g: st.g, fromPreset: st.fromPreset, cByLearner: st.cByLearner, preset: st.preset, custom: st.custom }, byLearner);
}
function moving(byLearner) {
  if (!curve) return;
  const p = curve.at(st.s), [fx, fy] = grad(st.f), [gx, gy] = grad(st.g), F = [fx(p), fy(p)], G = [gx(p), gy(p)];
  const nf = Math.hypot(...F), ng = Math.hypot(...G), cross = F[0] * G[1] - F[1] * G[0], ang = nf > 0 && ng > 0 ? Math.abs(Math.atan2(cross, F[0] * G[0] + F[1] * G[1])) * 180 / Math.PI : NaN;
  setText($('#c3-mp'), `≈ (${sig(p[0], 5)}, ${sig(p[1], 5)}), on ${curve.how}`);
  setText($('#c3-mf'), `≈ ${sig(st.f.f(p), 6)}`);
  setText($('#c3-mg'), `∇f ≈ (${sig(F[0], 4)}, ${sig(F[1], 4)}), ∇g ≈ (${sig(G[0], 4)}, ${sig(G[1], 4)})`);
  const par = Number.isFinite(ang) && (ang <= 1 || ang >= 179);
  const G0 = cur && cur.R ? cur.R.scales.G : ng;
  // ∇g counts as 0 below 10⁻⁹ of its largest size on the window (3B.1: below an absolute 10⁻⁹)
  setText($('#c3-ang'), ng <= 1e-9 * G0 ? '∇g = 0 here: a singular point of the constraint; no λ can make ∇f = λ∇g unless ∇f = 0' : !Number.isFinite(ang) ? '∇f = 0 here, which is parallel to anything (λ = 0)' : `${sig(ang, 4)}°${par ? `: parallel, so ∇f = λ∇g with λ ≈ ${sig((F[0] * G[0] + F[1] * G[1]) / (ng * ng), 5)}; the level curve of f through this point touches the constraint` : ''}`);
  cur.move = { p, ang, ng, par, G0 };
  drawMap(); plot(); if (view && st.B) { labels(); view.describe(); }
  if (byLearner && cur.R) { check({ R: cur.R, cur, f: st.f, g: st.g, fromPreset: st.fromPreset, cByLearner: st.cByLearner, preset: st.preset, custom: st.custom }, true); writeHash({ f: st.f.src, g: st.g.src, c: st.c, s: st.s.toFixed(4) }); }
}
function labels() {
  if (!cur.move) return;
  const B = st.B, p = cur.move.p, z = st.f.f(p), out = [];
  if (Number.isFinite(z) && z >= B.z[0] && z <= B.z[1]) out.push(...markPoint([...p, z], 'P'));
  if (cur.R) for (const q of cur.R.sols) { const v = st.f.f(q.p); if (Number.isFinite(v) && v >= B.z[0] && v <= B.z[1]) out.push({ position: [...q.p, v], text: q.status === 'valid' ? 'λ' : 'λ?' }); }
  view.labels(out);
}
function draw() {
  if (!view || !cur) return;
  const B = st.B; drawSurface(view, 'surface', st.f, B);
  drawCurve();
}
// the constraint on the floor and lifted onto the surface, and the labels (redrawn when the worker's result arrives,
// without rebuilding the surface)
function drawCurve() {
  if (!view || !st.B) return;
  const B = st.B;
  if (!curve) { view.remove('lifted'); view.remove('floor'); view.labels([]); view.describe(); return; }
  const pts = [], fl = []; let piece = [];
  // 300 points along the curve: within 10⁻⁴ of a circle of radius 1.5, and half the tube triangles of 600 (3B.1, performance)
  for (let i = 0; i <= 300; i++) { const q = curve.at(i / 300), z = st.f.f(q); fl.push([...q, B.z[0]]); if (Number.isFinite(z) && z >= B.z[0] && z <= B.z[1] && Math.abs(q[0]) <= 3 && Math.abs(q[1]) <= 3) piece.push([...q, z]); else { if (piece.length > 1) pts.push(piece); piece = []; } }
  if (piece.length > 1) pts.push(piece);
  view.set('lifted', curveMesh(view, pts, { radius: 0.035, color: '#7E22CE' }));
  view.set('floor', curveMesh(view, [fl.filter((q) => Math.abs(q[0]) <= 3 && Math.abs(q[1]) <= 3)], { radius: 0.02, color: '#7E22CE' }));
  labels();
  setText($('#c3-notes'), view.isFallback ? 'Drawn without WebGL: the constraint curve is drawn over the surface.' : '');
  view.describe();
}
function drawMap() {
  const src = st.f.special ? null : st.f.src, M = new SvgMap($('#c3-map'), B0); M.axes(); M.levels(st.f.f, levelHeights(st.f.f, B0, 14), 'c3-level', { domain: st.f.F, src });
  const p = cur.move.p, fv = st.f.f(p); if (Number.isFinite(fv)) M.levels(st.f.f, [fv], 'c3-level-on', { domain: st.f.F, src });
  if (curve.lines) for (const l of curve.lines) M.line(l, 'c3-constraint'); else M.line(Array.from({ length: 401 }, (_, i) => curve.at(i / 400)), 'c3-constraint');
  const [fx, fy] = grad(st.f), [gx, gy] = grad(st.g), F = [fx(p), fy(p)], G = [gx(p), gy(p)], k = (v) => { const L = Math.hypot(...v); return L > 0 ? Math.min(1, 1.1 / L) : 0; };
  M.arrow(p, [F[0] * k(F), F[1] * k(F)], 'c3-grad'); M.arrow(p, [G[0] * k(G), G[1] * k(G)], 'c3-gg');
  if (cur.R) for (const q of cur.R.sols) M.dot(q.p, q.status === 'valid' ? 'c3-cand' : 'c3-cand c3-unconfirmed', 5, q.status === 'valid' ? `λ = ${q.l || sig(q.lam, 4)}` : `unconfirmed: λ ≈ ${sig(q.lam, 4)}`);
  if (cur.R) for (const q of cur.R.sing) M.dot(q.p, q.status === 'valid' ? 'c3-sing' : 'c3-sing c3-unconfirmed', 6, q.status === 'valid' ? 'singular point: ∇g = 0' : 'unconfirmed singular point');
  M.dot(p, 'c3-pt', 5, 'P');
  M.render('Contour map: level curves of f (grey; the one through P in orange), the constraint g = c (purple), ∇f (navy) and ∇g (purple) at P', 'c3-map-t');
}
function plot() {
  const pts = Array.from({ length: 401 }, (_, i) => [i / 400, st.f.f(curve.at(i / 400))]), [lo, hi] = rangeOf(pts.map((q) => q[1]));
  const P = new SvgPlot($('#c3-plot'), [0, 1], [lo, hi]); P.axes('position along the constraint', 'f'); P.curve(pts, 'c3-curve'); P.dot([st.s, st.f.f(curve.at(st.s))], 'c3-pt', 5);
  P.render('f along the constraint curve, from one end (or a starting point) to the other', 'c3-plot-t');
}
function describe() { if (!cur) return ''; return `The surface z = ${S.pretty(st.f.F.expr)} with the constraint ${S.pretty(st.g.F.expr)} = ${st.c} drawn in purple on the floor and lifted onto the surface. P moves along it; ${$('#c3-ang').textContent}.`; }
function setAll(pr, f, g, c, byLearner) {
  try { st.f = fn2(f); st.g = fn2(g); } catch (e) { setText($('#c3-g-msg'), e.message); return; }
  st.preset = pr; st.c = c; st.B = null;
  $('#c3-f').value = f; $('#c3-g').value = g; $('#c3-c').value = c; update(byLearner);
}
chips($('#c3-presets'), PRESETS, (p) => { st.fromPreset = true; st.cByLearner = false; st.custom = false; setAll(p, p.f, p.g, p.c, false); announce(p.name); });
for (const id of ['#c3-f', '#c3-g']) $(id).addEventListener('change', () => { st.fromPreset = false; st.custom = true; setAll(null, $('#c3-f').value.trim(), $('#c3-g').value.trim(), st.c, true); });
$('#c3-c').addEventListener('change', (e) => { const r = readNumber(e.target.value, { name: 'c' }); setText($('#c3-g-msg'), r.error || ''); if (r.error) return; st.c = e.target.value.trim(); st.cByLearner = !st.preset || st.c !== st.preset.c; update(true); });
$('#c3-s').addEventListener('input', (e) => { st.s = +e.target.value; moving(true); });
linkButton($('#c3-link'), $('#c3-link-status'));

check = await setupInvestigations('lagrange-multipliers', [
  { id: 'parallel', title: 'Parallel gradients', when: (s) => s.cur.move && s.cur.move.par && s.cur.move.ng > 1e-6 * s.cur.move.G0 },
  { id: 'rate', title: 'λ is a rate', when: (s) => s.cByLearner && Number.isFinite(s.cur.rate) && Math.abs(s.cur.rate - s.cur.rateLam) <= 0.02 * Math.max(Math.abs(s.cur.rate), Math.abs(s.cur.rateLam)) },
  { id: 'missed', title: 'What the method misses', when: (s) => s.R.sing.some((q) => q.status === 'valid') && s.cur.move && s.cur.move.ng < 1e-6 * s.cur.move.G0 },
]);
const Hh = readHash();
if (Hh.get('f') && Hh.get('g')) { const pr = PRESETS.find((q) => q.f === Hh.get('f') && q.g === Hh.get('g')) || null; st.fromPreset = !!pr; st.custom = !pr; st.cByLearner = !!pr && Hh.get('c') !== pr.c; st.s = Math.max(0, Math.min(1, +Hh.get('s') || 0.15)); $('#c3-s').value = String(st.s); setAll(pr, Hh.get('f'), Hh.get('g'), Hh.get('c') || '0', false); }
else setAll(PRESETS[0], PRESETS[0].f, PRESETS[0].g, PRESETS[0].c, false);

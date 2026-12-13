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
import { fn2, drawSurface, SvgMap, SvgPlot, rangeOf, levelHeights, windowAround, num, node, esc, curveMesh } from './diffkit.js';
import { constraintCurve, grad, lagrangeSolve, followSolution } from './optkit.js';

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
async function update(byLearner) {
  curve = constraintCurve(st.g, st.c, st.preset && !st.cByLearner && !st.custom ? st.preset : null); setText($('#c3-g-msg'), curve.error || ''); if (curve.error) return;
  const R = lagrangeSolve(st.f, st.g, st.c, st.preset && !st.cByLearner && !st.custom ? st.preset : null, curve), c = num(st.c);
  cur = { R }; moving(false);
  const pt = (q) => (q.x != null ? `(${S.pretty(node(q.x))}, ${S.pretty(node(q.y))})` : `≈ (${sig(q.p[0], 6)}, ${sig(q.p[1], 6)})`);
  const lam = (q) => (q.l != null ? S.pretty(node(q.l)) : `≈ ${sig(q.lam, 6)}`), fv = (q) => (q.x != null ? `${shortResult(valueAt(st.f.F, { x: q.x, y: q.y }), 20)}` : `≈ ${sig(q.v, 6)}`);
  const compact = R.pr ? R.pr.compact : false;
  const all = [...R.sols.filter((q) => q.onCurve !== false), ...R.sing];
  const top = all.length ? all.reduce((m, q) => (q.v > m.v ? q : m)) : null, bot = all.length ? all.reduce((m, q) => (q.v < m.v ? q : m)) : null;
  $('#c3-sols').innerHTML = `<table class="c3-table"><caption>Solutions of ∇f = λ∇g, g = ${esc(st.c)}: ${R.pr ? (R.exact ? 'solved exactly (checked here exactly)' : 'given exactly, but the check here failed') : `found by Newton's method on (x, y, λ) from 169 starts; others may exist`}</caption><thead><tr><th scope="col">Point</th><th scope="col">λ</th><th scope="col">f there</th><th scope="col">Along the constraint</th></tr></thead><tbody>${R.sols.map((q) => `<tr><th scope="row">${esc(pt(q))}</th><td>${esc(lam(q))}</td><td>${esc(fv(q))}</td><td>${esc(q.kind)}${compact && q === top ? ', the global maximum' : ''}${compact && q === bot ? ', the global minimum' : ''}</td></tr>`).join('') || '<tr><td colspan="4">No solutions.</td></tr>'}</tbody></table>`;
  setText($('#c3-sing'), R.sing.length ? `${R.sing.map((q) => `${pt(q)}, where f = ${q.x != null ? fv(q) : sig(q.v, 6)}`).join('; ')}: here ∇g = 0, so the Lagrange equations cannot hold (∇f = λ∇g would need ∇f = 0), and an extremum here is invisible to the method. Check these points separately.` : `none ${R.pr ? '(solved exactly)' : 'found by the search'}: ∇g ≠ 0 at every point of the constraint ${R.pr ? '' : 'that was examined'}`);
  setText($('#c3-along'), R.along.length ? `${R.along.map((a) => `${a.kind} ≈ ${sig(a.v, 6)} at ≈ (${sig(a.p[0], 5)}, ${sig(a.p[1], 5)})${a.lagrange ? ' (a Lagrange solution)' : a.singular ? ' (a singular point of the constraint: the Lagrange system misses it)' : ' (NOT among the Lagrange solutions found)'}`).join('; ')}.` : 'no local extreme value found along the curve in the window.');
  const missed = R.along.filter((a) => !a.lagrange && !a.singular);
  setText($('#c3-agree'), missed.length ? 'The two methods disagree: the search along the constraint found an extreme value that the Lagrange solutions do not include. Either the Newton search missed a solution, or the extremum is at an end of the drawn piece of the curve.' : R.along.some((a) => a.singular) ? 'The search along the constraint finds an extreme value at a singular point, where ∇g = 0: the Lagrange system has no solution there, so the method alone would miss it.' : 'The two methods agree: every extreme value found along the constraint is a solution of the Lagrange system.');
  setText($('#c3-global'), compact ? `The constraint is a closed, bounded curve and f is continuous, so f has a largest and a smallest value on it: ${top ? `the largest is ${top.x != null ? fv(top) : `≈ ${sig(top.v, 6)}`} and the smallest ${bot.x != null ? fv(bot) : `≈ ${sig(bot.v, 6)}`}` : '—'}${R.sing.length ? ' (singular points included)' : ''}.` : `${R.pr ? 'The constraint is not bounded' : 'It is not known here whether the constraint is closed and bounded'}, so f need not have a largest or smallest value on it: ${R.pr ? R.pr.name.includes('hyperbola') || R.pr.name.includes('line') ? 'here f grows without bound along it, so there is no maximum; the solutions are local (here also global) minima' : 'the values above are local' : 'the values above are local unless shown otherwise'}.`);
  // λ as a rate: re-solve at c ± δ (Newton, from the current solutions) and compare the change in the best value
  rate();
  const W = windowAround(st.f, 0, 0, 3);
  await ensureView({ ...B0, z: st.B && st.B.__f === st.f.src ? st.B.z : W.z }); st.B.__f = st.f.src;
  draw();
  check({ R, cur, f: st.f, g: st.g, fromPreset: st.fromPreset, cByLearner: st.cByLearner, preset: st.preset, custom: st.custom }, byLearner);
  writeHash({ f: st.f.src, g: st.g.src, c: st.c, s: st.s.toFixed(4) });
}
function rate() {
  const R = cur.R, q = R.sols.find((s) => s.onCurve);
  if (!q) { setText($('#c3-rate'), 'no Lagrange solution on the drawn curve to follow'); return; }
  const c0 = num(st.c), d = 1e-4 * Math.max(1, Math.abs(c0));
  const follow = (c) => followSolution(st.f, st.g, q, c);
  const r = (follow(c0 + d) - follow(c0 - d)) / (2 * d);
  setText($('#c3-rate'), Number.isFinite(r) ? `following the solution at ${q.x != null ? `(${S.pretty(node(q.x))}, ${S.pretty(node(q.y))})` : `≈ (${sig(q.p[0], 4)}, ${sig(q.p[1], 4)})`}: when c changes by ±${sig(d, 2)}, its value of f changes at the rate ≈ ${sig(r, 6)}, and λ ${q.l != null ? `= ${S.pretty(node(q.l))}` : `≈ ${sig(q.lam, 6)}`}: λ is the rate of change of the optimum with c` : 'could not follow the solution as c changes');
  cur.rate = r; cur.rateLam = q.lam;
}
function moving(byLearner) {
  const p = curve.at(st.s), [fx, fy] = grad(st.f), [gx, gy] = grad(st.g), F = [fx(p), fy(p)], G = [gx(p), gy(p)];
  const nf = Math.hypot(...F), ng = Math.hypot(...G), cross = F[0] * G[1] - F[1] * G[0], ang = nf > 0 && ng > 0 ? Math.abs(Math.atan2(cross, F[0] * G[0] + F[1] * G[1])) * 180 / Math.PI : NaN;
  setText($('#c3-mp'), `≈ (${sig(p[0], 5)}, ${sig(p[1], 5)}), on ${curve.how}`);
  setText($('#c3-mf'), `≈ ${sig(st.f.f(p), 6)}`);
  setText($('#c3-mg'), `∇f ≈ (${sig(F[0], 4)}, ${sig(F[1], 4)}), ∇g ≈ (${sig(G[0], 4)}, ${sig(G[1], 4)})`);
  const par = Number.isFinite(ang) && (ang <= 1 || ang >= 179);
  setText($('#c3-ang'), ng < 1e-9 ? '∇g = 0 here: a singular point of the constraint; no λ can make ∇f = λ∇g unless ∇f = 0' : !Number.isFinite(ang) ? '∇f = 0 here, which is parallel to anything (λ = 0)' : `${sig(ang, 4)}°${par ? `: parallel, so ∇f = λ∇g with λ ≈ ${sig((F[0] * G[0] + F[1] * G[1]) / (ng * ng), 5)}; the level curve of f through this point touches the constraint` : ''}`);
  cur.move = { p, ang, ng, par };
  if (cur.R) { drawMap(); plot(); if (view && st.B) { labels(); view.describe(); } }
  if (byLearner) { check({ R: cur.R, cur, f: st.f, g: st.g, fromPreset: st.fromPreset, cByLearner: st.cByLearner, preset: st.preset, custom: st.custom }, true); writeHash({ f: st.f.src, g: st.g.src, c: st.c, s: st.s.toFixed(4) }); }
}
function labels() {
  const B = st.B, p = cur.move.p, z = st.f.f(p), out = [];
  if (Number.isFinite(z) && z >= B.z[0] && z <= B.z[1]) out.push(...markPoint([...p, z], 'P'));
  for (const q of cur.R.sols) { const v = st.f.f(q.p); if (Number.isFinite(v) && v >= B.z[0] && v <= B.z[1]) out.push({ position: [...q.p, v], text: 'λ' }); }
  view.labels(out);
}
function draw() {
  if (!view || !cur) return;
  const B = st.B; drawSurface(view, 'surface', st.f, B);
  const pts = [], fl = []; let piece = [];
  for (let i = 0; i <= 600; i++) { const q = curve.at(i / 600), z = st.f.f(q); fl.push([...q, B.z[0]]); if (Number.isFinite(z) && z >= B.z[0] && z <= B.z[1] && Math.abs(q[0]) <= 3 && Math.abs(q[1]) <= 3) piece.push([...q, z]); else { if (piece.length > 1) pts.push(piece); piece = []; } }
  if (piece.length > 1) pts.push(piece);
  view.set('lifted', curveMesh(view, pts, { radius: 0.035, color: '#7E22CE' }));
  view.set('floor', curveMesh(view, [fl.filter((q) => Math.abs(q[0]) <= 3 && Math.abs(q[1]) <= 3)], { radius: 0.02, color: '#7E22CE' }));
  labels();
  setText($('#c3-notes'), view.isFallback ? 'Drawn without WebGL: the constraint curve is drawn over the surface.' : '');
  view.describe();
}
function drawMap() {
  const M = new SvgMap($('#c3-map'), B0); M.axes(); M.levels(st.f.f, levelHeights(st.f.f, B0, 14), 'c3-level', { domain: st.f.F });
  const p = cur.move.p, fv = st.f.f(p); if (Number.isFinite(fv)) M.levels(st.f.f, [fv], 'c3-level-on', { domain: st.f.F });
  if (curve.lines) for (const l of curve.lines) M.line(l, 'c3-constraint'); else M.line(Array.from({ length: 401 }, (_, i) => curve.at(i / 400)), 'c3-constraint');
  const [fx, fy] = grad(st.f), [gx, gy] = grad(st.g), F = [fx(p), fy(p)], G = [gx(p), gy(p)], k = (v) => { const L = Math.hypot(...v); return L > 0 ? Math.min(1, 1.1 / L) : 0; };
  M.arrow(p, [F[0] * k(F), F[1] * k(F)], 'c3-grad'); M.arrow(p, [G[0] * k(G), G[1] * k(G)], 'c3-gg');
  for (const q of cur.R.sols) M.dot(q.p, 'c3-cand', 5, `λ = ${q.l || sig(q.lam, 4)}`);
  for (const q of cur.R.sing) M.dot(q.p, 'c3-sing', 6, 'singular point: ∇g = 0');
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
  { id: 'parallel', title: 'Parallel gradients', when: (s) => s.cur.move && s.cur.move.par && s.cur.move.ng > 1e-6 },
  { id: 'rate', title: 'λ is a rate', when: (s) => s.cByLearner && Number.isFinite(s.cur.rate) && Math.abs(s.cur.rate - s.cur.rateLam) <= 0.02 * Math.max(1, Math.abs(s.cur.rateLam)) },
  { id: 'missed', title: 'What the method misses', when: (s) => s.R.sing.length > 0 && s.cur.move && s.cur.move.ng < 1e-6 },
]);
const Hh = readHash();
if (Hh.get('f') && Hh.get('g')) { const pr = PRESETS.find((q) => q.f === Hh.get('f') && q.g === Hh.get('g')) || null; st.fromPreset = !!pr; st.custom = !pr; st.cByLearner = !!pr && Hh.get('c') !== pr.c; st.s = Math.max(0, Math.min(1, +Hh.get('s') || 0.15)); $('#c3-s').value = String(st.s); setAll(pr, Hh.get('f'), Hh.get('g'), Hh.get('c') || '0', false); }
else setAll(PRESETS[0], PRESETS[0].f, PRESETS[0].g, PRESETS[0].c, false);

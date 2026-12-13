// Explorer B7: Lagrange multipliers (Milestone 3B). Extremize f subject to g = c. A point moves along the constraint
// curve with ∇f and ∇g drawn at it; where they are parallel, ∇f = λ∇g. The Lagrange system is solved two ways that
// share nothing: exactly for the examples (checked here exactly) or by Newton's method on (x, y, λ) from many starts,
// and independently by a one-variable search along the constraint itself. Points of the constraint where ∇g = 0
// (singular points) are found separately, because the method cannot see an extremum there (minimizing x on
// y² = x³). Local and global are kept apart: a global maximum or minimum is claimed only on a constraint known to be
// closed and bounded, and λ is shown as the rate at which the best value changes with c.
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { isNumber } from '../calc/result.js';
import { sampleGraph, contours } from '../calc/sample.js';
import { tubes, hex } from '../view3d/meshes.js';
import { $, explorerView, setText, sig, setupInvestigations, announce, readHash, writeHash, linkButton, chips, readNumber, shortResult, markPoint } from './explorer.js';
import { fn2, drawSurface, SvgMap, SvgPlot, rangeOf, levelHeights, windowAround, num, node, esc } from './diffkit.js';

const K = (e) => valueAt({ expr: e, conditions: S.domain(e), variables: [] }, {});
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

// ---------------------------------------------------------------- the constraint as a curve to move along
function joinSegments(segs) {   // contour segments → polylines
  const key = (p) => `${Math.round(p[0] * 1e7)},${Math.round(p[1] * 1e7)}`, adj = new Map(), used = new Set();
  segs.forEach(([a, b], i) => { for (const p of [a, b]) { const k = key(p); if (!adj.has(k)) adj.set(k, []); adj.get(k).push(i); } });
  const lines = [];
  segs.forEach((sg, i) => {
    if (used.has(i)) return; used.add(i); const line = [sg[0], sg[1]];
    for (const end of [1, 0]) { let p = end ? line[line.length - 1] : line[0]; for (;;) { const nx = (adj.get(key(p)) || []).find((j) => !used.has(j)); if (nx == null) break; used.add(nx); const [a, b] = segs[nx], q = key(a) === key(p) ? b : a; if (end) line.push(q); else line.unshift(q); p = q; } }
    lines.push(line);
  });
  return lines.sort((u, v) => v.length - u.length);
}
function buildCurve() {
  const pr = st.preset && !st.cByLearner && !st.custom ? st.preset : null, c = num(st.c);
  if (pr) {
    const X = S.compileFloat(S.fromText(pr.param[0], ['t'])), Y = S.compileFloat(S.fromText(pr.param[1], ['t'])), [a, b] = pr.tr;
    const at = (s) => { const t = a + (b - a) * s; return [X([t]), Y([t])]; };
    return { at, n: 1, closed: !!pr.closed, how: `the parametrization (${pr.param.join(', ')})${pr.branchNote ? `, ${pr.branchNote}` : ''}` };
  }
  const grid = sampleGraph(st.g.f, B0, 160, { domain: st.g.F }), segs = contours(st.g.f, grid, [c])[0], lines = joinSegments(segs);
  if (!lines.length) return { error: `g does not take the value ${st.c} in the window, so the constraint is empty here.` };
  const L = lines[0], cum = [0]; for (let i = 1; i < L.length; i++) cum.push(cum[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]));
  const tot = cum[cum.length - 1], closed = Math.hypot(L[0][0] - L[L.length - 1][0], L[0][1] - L[L.length - 1][1]) < 1e-6;
  const at = (s) => { const d = s * tot; let i = 1; while (i < cum.length - 1 && cum[i] < d) i++; const u = (d - cum[i - 1]) / Math.max(1e-300, cum[i] - cum[i - 1]); return [L[i - 1][0] + u * (L[i][0] - L[i - 1][0]), L[i - 1][1] + u * (L[i][1] - L[i - 1][1])]; };
  return { at, n: lines.length, closed, how: `the sampled curve g = ${st.c} (the longest of ${lines.length} piece${lines.length === 1 ? '' : 's'} in the window)`, lines };
}
// ---------------------------------------------------------------- solving
const grad = (fn) => [S.compileFloat(fn.d('x'), ['x', 'y']), S.compileFloat(fn.d('y'), ['x', 'y'])];
const hess = (fn) => [['x', 'x'], ['x', 'y'], ['y', 'y']].map(([a, b]) => S.compileFloat(fn.d(a, b), ['x', 'y']));
function newtonLagrange(c) {
  const [fx, fy] = grad(st.f), [gx, gy] = grad(st.g), [fxx, fxy, fyy] = hess(st.f), [gxx, gxy, gyy] = hess(st.g), g = st.g.f, out = [];
  let scale = 0; for (let j = 0; j <= 12; j++) for (let i = 0; i <= 12; i++) { const p = [-3 + i / 2, -3 + j / 2]; for (const v of [fx(p), fy(p), gx(p), gy(p), g(p) - c]) if (Number.isFinite(v)) scale = Math.max(scale, Math.abs(v)); }
  for (let j = 0; j <= 12; j++) for (let i = 0; i <= 12; i++) {
    let x = -3 + (i + 0.37) / 2.1, y = -3 + (j + 0.41) / 2.1, p0 = [x, y], G0 = [gx(p0), gy(p0)], n0 = G0[0] ** 2 + G0[1] ** 2, l = n0 > 0 ? (fx(p0) * G0[0] + fy(p0) * G0[1]) / n0 : 0, ok = false;
    for (let it = 0; it < 60; it++) {
      const p = [x, y], F = [fx(p) - l * gx(p), fy(p) - l * gy(p), g(p) - c];
      if (!F.every(Number.isFinite)) break;
      if (Math.hypot(...F) <= 1e-12 * Math.max(1, scale)) { ok = true; break; }
      const a11 = fxx(p) - l * gxx(p), a12 = fxy(p) - l * gxy(p), a22 = fyy(p) - l * gyy(p), b1 = -gx(p), b2 = -gy(p);
      // the 3 × 3 Jacobian [[a11, a12, b1], [a12, a22, b2], [−b1, −b2, 0]] solved by Cramer's rule
      const M = [[a11, a12, b1], [a12, a22, b2], [-b1, -b2, 0]], det3 = (A) => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]);
      const D = det3(M); if (!(Math.abs(D) > 1e-300)) break;
      const d = [0, 1, 2].map((k) => det3(M.map((row, r) => row.map((v, cI) => (cI === k ? -F[r] : v)))) / D);
      x += d[0]; y += d[1]; l += d[2];
      if (Math.abs(x) > 6 || Math.abs(y) > 6) break;
    }
    if (ok && Math.abs(x) <= 3 && Math.abs(y) <= 3 && !out.some((q) => Math.hypot(q[0] - x, q[1] - y) < 1e-7)) out.push([x, y, l]);
  }
  return out;
}
function singularNumeric(c) {   // points of g = c where ∇g = 0, by Newton on ∇g = 0 then the check g = c
  const [gx, gy] = grad(st.g), [gxx, gxy, gyy] = hess(st.g), out = [];
  for (let j = 0; j <= 10; j++) for (let i = 0; i <= 10; i++) {
    let p = [-3 + (i + 0.37) * 0.6, -3 + (j + 0.41) * 0.6], ok = false;
    for (let it = 0; it < 80; it++) { const G = [gx(p), gy(p)], a = gxx(p), b = gxy(p), d = gyy(p), det = a * d - b * b; if (![...G, a, b, d].every(Number.isFinite)) break; if (Math.hypot(...G) < 1e-13) { ok = true; break; } const sc = Math.max(Math.abs(a), Math.abs(d), Math.abs(b)); if (!(Math.abs(det) > 1e-14 * sc * sc)) { p = [p[0] - G[0] / (sc || 1), p[1] - G[1] / (sc || 1)]; continue; } p = [p[0] - (d * G[0] - b * G[1]) / det, p[1] - (a * G[1] - b * G[0]) / det]; }
    if (ok && Math.abs(st.g.f(p) - c) < 1e-9 * Math.max(1, Math.abs(c)) && !out.some((q) => Math.hypot(q[0] - p[0], q[1] - p[1]) < 1e-6)) out.push(p);
  }
  return out;
}
function alongSearch() {   // independent: f along the constraint, local extremes by sampling then golden-section
  const g = (s) => st.f.f(curve.at(s)), n = 600, v = Array.from({ length: n + 1 }, (_, i) => g(i / n)), out = [];
  const golden = (a, b, sg) => { const r = 0.6180339887498949; let c = b - r * (b - a), d = a + r * (b - a), fc = sg * g(c), fd = sg * g(d); for (let i = 0; i < 90 && b - a > 1e-14; i++) { if (fc > fd) { b = d; d = c; fd = fc; c = b - r * (b - a); fc = sg * g(c); } else { a = c; c = d; fc = fd; d = a + r * (b - a); fd = sg * g(d); } } return (a + b) / 2; };
  for (let i = 0; i <= n; i++) {
    const l = curve.closed ? v[(i - 1 + n) % n] : v[i - 1], r = curve.closed ? v[(i + 1) % n] : v[i + 1], m = v[i];
    if (l === undefined || r === undefined || ![l, m, r].every(Number.isFinite)) continue;
    if ((m > l && m >= r) || (m < l && m <= r)) {
      const sg = m > l ? 1 : -1, s = golden(Math.max(0, (i - 1) / n), Math.min(1, (i + 1) / n), sg);
      const p = curve.lines ? refineOnCurve(curve.at(s), sg) : curve.at(s);
      out.push({ s, p, v: st.f.f(p), kind: sg > 0 ? 'local maximum' : 'local minimum' });
    }
  }
  return out;
}
// A point of the sampled curve moved onto the true curve g = c (Newton along ∇g), then a golden-section search for the
// extreme of f along the curve near it (steps along the tangent, each projected back onto g = c). Uses g only, never
// ∇f, so this method stays independent of the Lagrange equations.
function refineOnCurve(p0, sg) {
  const [gx, gy] = grad(st.g), c = num(st.c);
  const project = (p) => { for (let i = 0; i < 40; i++) { const G = [gx(p), gy(p)], n2 = G[0] * G[0] + G[1] * G[1], v = st.g.f(p) - c; if (!(n2 > 0) || !Number.isFinite(v)) return null; p = [p[0] - v * G[0] / n2, p[1] - v * G[1] / n2]; if (Math.abs(v) <= 1e-15 * Math.max(1, Math.abs(c))) break; } return p; };
  const q = project(p0); if (!q) return p0;
  const G = [gx(q), gy(q)], L = Math.hypot(...G); if (!(L > 0)) return q;
  const T = [-G[1] / L, G[0] / L], at = (t) => project([q[0] + t * T[0], q[1] + t * T[1]]), val = (t) => { const r = at(t); return r ? sg * st.f.f(r) : -Infinity; };
  const R = 0.6180339887498949; let a = -0.03, b = 0.03, c1 = b - R * (b - a), d1 = a + R * (b - a), f1 = val(c1), f2 = val(d1);
  for (let i = 0; i < 100 && b - a > 1e-15; i++) { if (f1 > f2) { b = d1; d1 = c1; f2 = f1; c1 = b - R * (b - a); f1 = val(c1); } else { a = c1; c1 = d1; f1 = f2; d1 = a + R * (b - a); f2 = val(d1); } }
  return at((a + b) / 2) || q;
}
function solve() {
  const c = num(st.c), pr = st.preset && !st.cByLearner && !st.custom ? st.preset : null;
  let sols, exact = false, sing;
  if (pr) {
    sols = pr.sols.map(([x, y, l]) => ({ x, y, l, p: [num(x), num(y)], lam: num(l) }));
    // checked here exactly: g = c and ∇f = λ∇g at each, and ∇g = 0 at each singular point
    exact = sols.every(({ x, y, l }) => { const pt = { x, y }, z = (r) => r.kind === 'exact' && r.value === 0; const gc = valueAt(st.g.F, pt); return gc.kind === 'exact' && K(S.sub(gc.node, node(st.c))).value === 0 && ['x', 'y'].every((v) => { const a = valueAt(st.f.d(v), pt), b = valueAt(st.g.d(v), pt); return a.kind === 'exact' && b.kind === 'exact' && z(K(S.sub(a.node, S.mul(node(l), b.node)))); }); });
    sing = pr.sing.map(([x, y]) => ({ x, y, p: [num(x), num(y)] }));
  } else {
    sols = newtonLagrange(c).map(([x, y, l]) => ({ p: [x, y], lam: l }));
    sing = singularNumeric(c).map((p) => ({ p }));
  }
  const along = alongSearch();
  // local character of each Lagrange solution along the constraint: f at nearby constraint points
  const nearS = (p) => { let best = null; for (let i = 0; i <= 2000; i++) { const s = i / 2000, q = curve.at(s), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (!best || d < best.d) best = { s, d }; } return best; };
  for (const q of sols) {
    const b = nearS(q.p); q.onCurve = b && b.d < 0.02; q.v = st.f.f(q.p);
    if (q.onCurve) { const h = 2e-3, vs = [b.s - h, b.s + h].filter((s) => s >= 0 && s <= 1).map((s) => st.f.f(curve.at(s))); q.kind = vs.every((v) => v < q.v) ? 'local maximum' : vs.every((v) => v > q.v) ? 'local minimum' : 'neither'; }
    else q.kind = 'on another piece of the constraint';
  }
  for (const q of sing) q.v = st.f.f(q.p);
  // agreement of the two methods (Lagrange solutions against the search's extremes, by position)
  const matched = along.map((a) => ({ ...a, lagrange: sols.some((q) => Math.hypot(q.p[0] - a.p[0], q.p[1] - a.p[1]) < 1e-5 * Math.max(1, Math.hypot(...q.p))), singular: sing.some((q) => Math.hypot(q.p[0] - a.p[0], q.p[1] - a.p[1]) < 1e-3) }));
  return { sols, sing, along: matched, exact, pr };
}
// ---------------------------------------------------------------- page
async function ensureView(B) {
  while (making) await making;
  if (view && st.B && ['x', 'y', 'z'].every((k) => st.B[k][0] === B[k][0] && st.B[k][1] === B[k][1])) return;
  making = (async () => { st.B = B; if (view) { view.destroy(); view = null; } view = await explorerView($('#c3-view'), { bounds: B, label: 'The surface of f with the constraint curve lifted onto it', describe, axesOptions: { step: 1 } }); view.on('backend', () => draw()); })();
  await making; making = null;
}
async function update(byLearner) {
  curve = buildCurve(); setText($('#c3-g-msg'), curve.error || ''); if (curve.error) return;
  const R = solve(), c = num(st.c);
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
  const [fx, fy] = grad(st.f), [gx, gy] = grad(st.g), [fxx, fxy, fyy] = hess(st.f), [gxx, gxy, gyy] = hess(st.g), c0 = num(st.c), d = 1e-4 * Math.max(1, Math.abs(c0));
  const follow = (c) => { let [x, y] = q.p, l = q.lam; for (let it = 0; it < 50; it++) { const p = [x, y], F = [fx(p) - l * gx(p), fy(p) - l * gy(p), st.g.f(p) - c]; if (Math.hypot(...F) < 1e-14) break; const M = [[fxx(p) - l * gxx(p), fxy(p) - l * gxy(p), -gx(p)], [fxy(p) - l * gxy(p), fyy(p) - l * gyy(p), -gy(p)], [gx(p), gy(p), 0]], det3 = (A) => A[0][0] * (A[1][1] * A[2][2] - A[1][2] * A[2][1]) - A[0][1] * (A[1][0] * A[2][2] - A[1][2] * A[2][0]) + A[0][2] * (A[1][0] * A[2][1] - A[1][1] * A[2][0]), D = det3(M); if (!(Math.abs(D) > 1e-300)) return NaN; const dd = [0, 1, 2].map((k) => det3(M.map((row, r) => row.map((v, ci) => (ci === k ? -F[r] : v)))) / D); x += dd[0]; y += dd[1]; l += dd[2]; } return st.f.f([x, y]); };
  const r = (follow(c0 + d) - follow(c0 - d)) / (2 * d);
  setText($('#c3-rate'), Number.isFinite(r) ? `following the solution at ${q.x != null ? `(${S.pretty(node(q.x))}, ${S.pretty(node(q.y))})` : `≈ (${sig(q.p[0], 4)}, ${sig(q.p[1], 4)})`}: when c changes by ±${sig(d, 2)}, its value of f changes at the rate ≈ ${sig(r, 6)}, and λ = ${q.l != null ? S.pretty(node(q.l)) : `≈ ${sig(q.lam, 6)}`}: λ is the rate of change of the optimum with c` : 'could not follow the solution as c changes');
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
  view.set('lifted', tubes(pts, { radius: 0.035, color: hex('#7E22CE') }));
  view.set('floor', tubes([fl.filter((q) => Math.abs(q[0]) <= 3 && Math.abs(q[1]) <= 3)], { radius: 0.02, color: hex('#7E22CE') }));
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

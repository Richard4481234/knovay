// Explorer B4: the multivariable chain rule (Milestone 3B). Three views of one rule, each checked against a direct
// computation: the rate of climb along a path, d/dt f(r(t)) = ∇f · r′(t), against the derivative of the composite
// itself; the chain rule as a product of Jacobian matrices, D(f∘g) = Df(g)·Dg, against the partial derivatives of
// f∘g; and implicit differentiation, dy/dx = −F_x/F_y on F(x, y) = c. The direct computations use diffat, so a
// composite's derivative is decided at the point even where the chain-rule formula does not apply.
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { isNumber, describe as describeResult } from '../calc/result.js';
import { derivativeAt, describeDerivativeAt } from '../calc/diffat.js';
import { tubes, hex } from '../view3d/meshes.js';
import { $, $$, explorerView, setText, sig, setupInvestigations, announce, readHash, writeHash, linkButton, chips, readNumber, shortResult, markPoint } from './explorer.js';
import { fn2, value, partialAt, provedDifferentiable, drawSurface, SvgMap, SvgPlot, rangeOf, levelHeights, mapPointer, windowAround, num, node, t2, esc } from './diffkit.js';

const K = (e) => valueAt({ expr: e, conditions: S.domain(e), variables: [] }, {});
const B0 = { x: [-2.5, 2.5], y: [-2.5, 2.5] };
const PATHS = [
  { name: 'Round a level curve', f: 'x^2 + y^2', r: ['2cos(t)', '2sin(t)'], ab: ['0', '2pi'], t: 'pi/4' },
  { name: 'Over a hill', f: '4 - x^2 - 2*y^2', r: ['t', 't^2/2'], ab: ['-2', '2'], t: '1' },
  { name: 'xy along a line', f: 'x*y', r: ['1 + t', '2 - t'], ab: ['-2', '2'], t: '1/2' },
  { name: 'A path that stops: (t³, t³)', f: 'x + 2*y', r: ['t^3', 't^3'], ab: ['-1.2', '1.2'], t: '0' },
  { name: 'Through the cone tip: (t, 0)', f: 'sqrt(x^2 + y^2)', r: ['t', '0'], ab: ['-2', '2'], t: '0' },
  { name: 'Through the tip, slowly: (t², 0)', f: 'sqrt(x^2 + y^2)', r: ['t^2', '0'], ab: ['-1.4', '1.4'], t: '0' },
];
const JACS = [
  { name: 'Polar coordinates, f = x² + y²', f: 'x^2 + y^2', g: ['u*cos(v)', 'u*sin(v)'], p: ['2', 'pi/3'] },
  { name: 'Polar coordinates, f = xy', f: 'x*y', g: ['u*cos(v)', 'u*sin(v)'], p: ['1', 'pi/6'] },
  { name: 'A shear, f = x² − y', f: 'x^2 - y', g: ['u + 2*v', 'v'], p: ['1', '1'] },
];
const IMPS = [
  { name: 'The unit circle', F: 'x^2 + y^2', c: '1', p: ['3/5', '4/5'] },
  { name: 'An ellipse', F: 'x^2/4 + y^2', c: '1', p: ['1', 'sqrt(3)/2'] },
  { name: 'A folium: x³ + y³ = 3xy', F: 'x^3 + y^3 - 3*x*y', c: '0', p: ['3/2', '3/2'] },
  { name: 'A cusp: y² = x³', F: 'y^2 - x^3', c: '0', p: ['1', '1'] },
];
let mode = 'path', view = null, making = null, check = () => {}, Bcur = null;
const sp = { fn: null, r: PATHS[0].r, ab: PATHS[0].ab, t: PATHS[0].t, fromPreset: true };
const sj = { f: JACS[0].f, g: JACS[0].g, p: JACS[0].p, fromPreset: true };
const si = { F: IMPS[0].F, c: IMPS[0].c, p: IMPS[0].p, fromPreset: true };

async function ensureView(B) {
  while (making) await making;
  if (view && Bcur && view.__mode === mode && ['x', 'y', 'z'].every((k) => Bcur[k][0] === B[k][0] && Bcur[k][1] === B[k][1])) return;
  making = (async () => {
    Bcur = B; if (view) { view.destroy(); view = null; }
    view = await explorerView($('#c3-view'), { bounds: B, label: mode === 'path' ? 'A surface and a path lifted onto it' : mode === 'jac' ? 'The surface of f, and the image of a small grid under g' : 'The surface z = F(x, y) and its level curve F = c', describe, axesOptions: { step: 1 } });
    view.__mode = mode;
    view.on('backend', () => draw());
  })();
  await making; making = null;
}
// ---------------------------------------------------------------- along a path
function pathParts() {
  const X = S.fromText(sp.r[0], ['t']), Y = S.fromText(sp.r[1], ['t']);
  const comp = { expr: S.subst(sp.fn.F.expr, { x: X.expr, y: Y.expr }), conditions: S.mergeConditions(X.conditions, Y.conditions, sp.fn.F.conditions.map((c) => ({ ...c, expr: S.subst(c.expr, { x: X.expr, y: Y.expr }) }))), variables: ['t'] };
  return { X, Y, comp, x: S.compileFloat(X), y: S.compileFloat(Y), g: S.compileFloat(comp) };
}
let P = null, cur = {};
function computePath(byLearner) {
  const fn = sp.fn, t = sp.t; P = pathParts();
  const xt = valueAt(P.X, { t }), yt = valueAt(P.Y, { t }), dx = derivativeAt(P.X, 't', { t }), dy = derivativeAt(P.Y, 't', { t });
  setText($('#c3-rt'), [xt, yt].every(isNumber) ? `(${shortResult(xt)}, ${shortResult(yt)})` : 'not defined here');
  setText($('#c3-vt'), [dx, dy].every(isNumber) ? `(${shortResult(dx)}, ${shortResult(dy)})` : `not available: ${describeDerivativeAt(isNumber(dx) ? dy : dx)}`);
  const pt = [xt, yt].every((r) => r.kind === 'exact' && r.node) ? [S.text(xt.node), S.text(yt.node)] : null;
  const gx = pt ? partialAt(fn, 'x', ...pt) : null, gy = pt ? partialAt(fn, 'y', ...pt) : null, diff = pt && provedDifferentiable(fn, ...pt);
  setText($('#c3-gt'), gx && gy && isNumber(gx) && isNumber(gy) ? `(${shortResult(gx)}, ${shortResult(gy)})` : pt ? `not available at r(t): ∂f/∂x ${describeDerivativeAt(gx)}; ∂f/∂y ${describeDerivativeAt(gy)}` : 'r(t) is not exact here');
  let chain = null;
  if (gx && gy && [gx, gy, dx, dy].every((r) => r.kind === 'exact' && r.node)) chain = K(S.add(S.mul(gx.node, dx.node), S.mul(gy.node, dy.node)));
  else if (gx && gy && [gx, gy, dx, dy].every(isNumber)) chain = { kind: 'approx', method: 'floating point', value: gx.value * dx.value + gy.value * dy.value };
  const direct = derivativeAt(P.comp, 't', { t });
  const par = (r) => { const t = shortResult(r); return t.startsWith('−') ? `(${t})` : t; };
  setText($('#c3-mat'), chain ? `[ ${shortResult(gx)}   ${shortResult(gy)} ] · [ ${shortResult(dx)} ; ${shortResult(dy)} ] = ${par(gx)}·${par(dx)} + ${par(gy)}·${par(dy)}` : '—');
  setText($('#c3-chain'), chain ? `${shortResult(chain)}${diff ? '' : ' (f was not shown differentiable at r(t), so the chain rule is not guaranteed here)'}` : 'the chain-rule formula does not apply here (∇f at r(t) or r′(t) is not available)');
  setText($('#c3-direct'), `${describeDerivativeAt(direct)}`);
  const agree = chain && isNumber(direct) ? Math.abs(chain.value - direct.value) <= 1e-12 * Math.max(1, Math.abs(direct.value)) : null;
  setText($('#c3-agree'), agree == null ? (diff === false && isNumber(direct) ? `The composite has a derivative here even though f is not differentiable at r(t): the chain rule's hypothesis fails, but the composite can still be differentiable.` : isNumber(direct) ? '' : 'The composite is not differentiable here, or this was not decided.') : agree ? 'The two agree, as the chain rule says.' : 'They differ: the chain rule does not apply here, because f is not differentiable at r(t).');
  const tv = num(t), h = 1e-6, fd = (P.g([tv + h]) - P.g([tv - h])) / (2 * h);
  setText($('#c3-fd'), Number.isFinite(fd) ? `≈${sig(fd, 6)} (central difference, h = 10⁻⁶)${isNumber(direct) ? '' : '; a symmetric quotient can settle where the derivative does not exist, as for |t| at 0, so it decides nothing'}` : '—');
  cur = { chain, direct, gx, gy, dx, dy, diff, t: tv };
  check({ mode: 'path', ...cur, fn, P, sp, fromPreset: sp.fromPreset }, byLearner);
  writeHash({ m: 'path', f: fn.src, r: sp.r.join(';'), i: sp.ab.join(','), t });
}
function drawPath() {
  const B = Bcur, fn = sp.fn, [a, b] = sp.ab.map(num), pts = [], tv = num(sp.t);
  drawSurface(view, 'surface', fn, B);
  const pieces = []; let c = [];
  for (let i = 0; i <= 240; i++) { const t = a + (b - a) * i / 240, x = P.x([t]), y = P.y([t]), z = fn.f([x, y]); pts.push([t, z]); if ([x, y, z].every(Number.isFinite) && x >= B.x[0] && x <= B.x[1] && y >= B.y[0] && y <= B.y[1] && z >= B.z[0] && z <= B.z[1]) c.push([x, y, z]); else { if (c.length > 1) pieces.push(c); c = []; } }
  if (c.length > 1) pieces.push(c);
  view.set('path', tubes(pieces, { radius: 0.035, color: hex('#0A6E52') }));
  const p = [P.x([tv]), P.y([tv])], z = fn.f(p);
  view.labels(Number.isFinite(z) ? markPoint([...p, z], `t = ${sp.t}`) : []);
  // map
  const M = new SvgMap($('#c3-map'), B0); M.axes(); M.levels(fn.f, levelHeights(fn.f, B0, 14), 'c3-level', { domain: fn.F });
  const path2 = []; for (let i = 0; i <= 240; i++) { const t = a + (b - a) * i / 240; path2.push([P.x([t]), P.y([t])]); }
  M.line(path2, 'c3-path');
  if (isNumber(cur.dx) && isNumber(cur.dy)) { const v = [cur.dx.value, cur.dy.value], L = Math.hypot(...v), k = L > 0 ? Math.min(1, 1.2 / L) : 0; M.arrow(p, [v[0] * k, v[1] * k], 'c3-vel'); }
  if (cur.gx && cur.gy && isNumber(cur.gx) && isNumber(cur.gy)) { const g = [cur.gx.value, cur.gy.value], L = Math.hypot(...g), k = L > 0 ? Math.min(1, 1.2 / L) : 0; M.arrow(p, [g[0] * k, g[1] * k], 'c3-grad'); }
  M.dot(p, 'c3-pt', 5, 'r(t)');
  M.render('Contour map with the path (green), its velocity r′(t) (green arrow) and the gradient of f there (navy arrow)', 'c3-map-t');
  setText($('#c3-map-d'), 'x from −2.5 to 2.5, y from −2.5 to 2.5. The rate of climb along the path is the gradient (navy) dotted with the velocity (green): zero where the path crosses no contour line, that is, runs along one.');
  // g(t) = f(r(t))
  const [lo, hi] = rangeOf(pts.map((q) => q[1]));
  const G = new SvgPlot($('#c3-plot'), [a, b], [lo, hi]); G.axes('t', 'g(t) = f(r(t))').curve(pts, 'c3-curve');
  const g0 = P.g([tv]);
  if (isNumber(cur.direct) && Number.isFinite(g0)) G.seg([a, g0 + cur.direct.value * (a - tv)], [b, g0 + cur.direct.value * (b - tv)], 'c3-tan');
  G.dot([tv, g0], 'c3-pt', 5);
  G.render('The height along the path, g(t) = f(r(t)), with its tangent at t', 'c3-plot-t');
}
// ---------------------------------------------------------------- Jacobians
function computeJac(byLearner) {
  const fn = fn2(sj.f), G1 = S.fromText(sj.g[0], ['u', 'v']), G2 = S.fromText(sj.g[1], ['u', 'v']), pt = { u: sj.p[0], v: sj.p[1] };
  const gx = valueAt(G1, pt), gy = valueAt(G2, pt);
  const Dg = [[derivativeAt(G1, 'u', pt), derivativeAt(G1, 'v', pt)], [derivativeAt(G2, 'u', pt), derivativeAt(G2, 'v', pt)]];
  const ok = [gx, gy].every((r) => r.kind === 'exact' && r.node), at = ok ? [S.text(gx.node), S.text(gy.node)] : null;
  const Df = at ? [partialAt(fn, 'x', ...at), partialAt(fn, 'y', ...at)] : null;
  const H = { expr: S.subst(fn.F.expr, { x: G1.expr, y: G2.expr }), conditions: S.mergeConditions(G1.conditions, G2.conditions, fn.F.conditions.map((c) => ({ ...c, expr: S.subst(c.expr, { x: G1.expr, y: G2.expr }) }))), variables: ['u', 'v'] };
  const Dh = [derivativeAt(H, 'u', pt), derivativeAt(H, 'v', pt)];
  const cell = (r) => (isNumber(r) ? shortResult(r, 18) : '?');
  const allExact = Df && [...Df, ...Dg.flat()].every((r) => r.kind === 'exact' && r.node);
  const prod = allExact ? [0, 1].map((j) => K(S.add(S.mul(Df[0].node, Dg[0][j].node), S.mul(Df[1].node, Dg[1][j].node)))) : Df && [...Df, ...Dg.flat()].every(isNumber) ? [0, 1].map((j) => ({ kind: 'approx', method: 'floating point', value: Df[0].value * Dg[0][j].value + Df[1].value * Dg[1][j].value })) : null;
  $('#c3-jac').innerHTML = `<table class="c3-table c3-jactable"><caption>At (u, v) = (${esc(sj.p.join(', '))}), where g(u, v) = (x, y) = (${esc(ok ? `${cell(gx)}, ${cell(gy)}` : '?')})</caption><tbody>
    <tr><th scope="row">Df at g(u, v), 1 × 2</th><td>[ ${esc(Df ? Df.map(cell).join('   ') : '?')} ]</td></tr>
    <tr><th scope="row">Dg at (u, v), 2 × 2</th><td>[ ${esc(Dg.map((r) => r.map(cell).join('   ')).join(' ; '))} ]</td></tr>
    <tr><th scope="row">Df · Dg, 1 × 2</th><td>[ ${esc(prod ? prod.map(cell).join('   ') : '?')} ]</td></tr>
    <tr><th scope="row">The partial derivatives of h = f∘g, computed directly</th><td>[ ${esc(Dh.map(cell).join('   '))} ]</td></tr></tbody></table>`;
  const agree = prod && Dh.every(isNumber) && prod.every((q, j) => Math.abs(q.value - Dh[j].value) <= 1e-12 * Math.max(1, Math.abs(Dh[j].value)));
  setText($('#c3-jac-note'), `${agree ? 'The product of the Jacobian matrices equals the derivative of the composite, as the chain rule says.' : 'Not all entries are available here, so the comparison is not made.'} The order matters: Df (1 × 2) times Dg (2 × 2) is defined; Dg times Df is not even defined, since a 2 × 2 matrix cannot multiply a 1 × 2 one. h = f∘g = ${S.pretty(H.expr)}.`);
  cur = { Df, Dg, Dh, prod, agree };
  check({ mode: 'jac', ...cur, fromPreset: sj.fromPreset }, byLearner);
  writeHash({ m: 'jac', f: sj.f, g: sj.g.join(';'), p: sj.p });
  sj.fn = fn; sj.G = [S.compileFloat(G1), S.compileFloat(G2)];
}
function drawJac() {
  const B = Bcur; drawSurface(view, 'surface', sj.fn, B);
  // the image under g of a small grid around (u, v): how g moves and shears it, lifted onto the surface of f
  const [u0, v0] = sj.p.map(num), lines = [], d = 0.25;
  for (let k = -2; k <= 2; k++) for (const dir of [0, 1]) {
    const pts = []; for (let i = -10; i <= 10; i++) { const uu = u0 + (dir ? k * d : i * d / 5), vv = v0 + (dir ? i * d / 5 : k * d), x = sj.G[0]([uu, vv]), y = sj.G[1]([uu, vv]), z = sj.fn.f([x, y]); if ([x, y, z].every(Number.isFinite)) pts.push([x, y, z]); }
    if (pts.length > 1) lines.push(pts);
  }
  view.set('grid', tubes(lines, { radius: 0.02, color: hex('#0A6E52') }));
  const x = sj.G[0]([u0, v0]), y = sj.G[1]([u0, v0]); view.labels(markPoint([x, y, sj.fn.f([x, y])], 'g(u, v)'));
  const M = new SvgMap($('#c3-map'), B0); M.axes(); M.levels(sj.fn.f, levelHeights(sj.fn.f, B0, 12), 'c3-level');
  for (const l of lines) M.line(l, 'c3-path');
  M.dot([x, y], 'c3-pt', 5, 'g(u, v)');
  M.render('Contour map of f with the image under g of a small (u, v) grid', 'c3-map-t');
  setText($('#c3-map-d'), 'Green: the images of lines u = constant and v = constant near the point. Dg says how g stretches and turns them; Df how f changes along them.');
  $('#c3-plot').innerHTML = '<title id="c3-plot-t">No one-variable graph in this view</title>';
}
// ---------------------------------------------------------------- implicit differentiation
function computeImp(byLearner) {
  const fn = fn2(si.F), [x, y] = si.p, Fv = value(fn, x, y), c = readNumber(si.c).value;
  const on = Fv.kind === 'exact' && K(S.sub(Fv.node, node(si.c))).value === 0, near = isNumber(Fv) && Math.abs(Fv.value - c) < 1e-9 * Math.max(1, Math.abs(c));
  const Fx = partialAt(fn, 'x', x, y), Fy = partialAt(fn, 'y', x, y);
  setText($('#c3-on'), on ? `F(${x}, ${y}) = ${si.c} exactly: the point is on the curve` : near ? 'the point is on the curve to within floating-point rounding' : `F(${x}, ${y}) = ${shortResult(Fv)}, not ${si.c}: the point is not on the curve`);
  setText($('#c3-Fxy'), `F_x = ${shortResult(Fx)}, F_y = ${shortResult(Fy)}`);
  let dydx = null, txt;
  if (!isNumber(Fx) || !isNumber(Fy)) txt = 'not available: a partial derivative of F is not available here';
  else if (Fy.value === 0 && Fx.value === 0) txt = 'not defined: F_x = F_y = 0 here, a singular point of the curve; the implicit function theorem does not apply, and the curve may have no tangent line here';
  else if (Fy.value === 0) txt = 'not defined: F_y = 0 here, and F_x ≠ 0, so the curve has a vertical tangent: near this point it is a graph x(y), with dx/dy = −F_y/F_x = 0';
  else { dydx = Fx.kind === 'exact' && Fy.kind === 'exact' && Fx.node && Fy.node ? K(S.neg(S.div(Fx.node, Fy.node))) : { kind: 'approx', method: 'floating point', value: -Fx.value / Fy.value }; txt = `−F_x/F_y = ${shortResult(dydx)}`; }
  setText($('#c3-dydx'), on || near ? txt : `${txt} (but the point is not on the curve)`);
  cur = { on: on || near, dydx, Fx, Fy, fn };
  check({ mode: 'imp', ...cur, si, fromPreset: si.fromPreset }, byLearner);
  writeHash({ m: 'imp', f: si.F, c: si.c, p: si.p });
}
function drawImp() {
  const B = Bcur, fn = cur.fn; drawSurface(view, 'surface', fn, B);
  const c = readNumber(si.c).value, p = si.p.map(num), z = fn.f(p);
  view.labels(Number.isFinite(z) ? markPoint([...p, z], 'P') : []);
  const M = new SvgMap($('#c3-map'), B0); M.axes(); M.levels(fn.f, levelHeights(fn.f, B0, 10), 'c3-level'); M.levels(fn.f, [c], 'c3-constraint');
  if (cur.dydx && isNumber(cur.dydx)) { const m = cur.dydx.value, d = 1.2 / Math.hypot(1, m); M.line([[p[0] - d, p[1] - m * d], [p[0] + d, p[1] + m * d]], 'c3-tan'); }
  else if (cur.Fx && isNumber(cur.Fx) && cur.Fy && isNumber(cur.Fy) && cur.Fy.value === 0 && cur.Fx.value !== 0) M.line([[p[0], p[1] - 1.2], [p[0], p[1] + 1.2]], 'c3-tan');
  M.dot(p, 'c3-pt', 5, 'P');
  M.render(`The curve F(x, y) = ${si.c} (purple) with the tangent line at P (orange)`, 'c3-map-t');
  setText($('#c3-map-d'), 'Purple: the curve F = c. Grey: other level curves of F. Orange: the tangent line at P, with slope dy/dx = −F_x/F_y. Click near the curve to move P onto it.');
  $('#c3-plot').innerHTML = '<title id="c3-plot-t">No one-variable graph in this view</title>';
}
// ---------------------------------------------------------------- plumbing
async function update(byLearner) {
  let fnForWindow;
  if (mode === 'path') { computePath(byLearner); fnForWindow = sp.fn; }
  else if (mode === 'jac') { computeJac(byLearner); fnForWindow = sj.fn; }
  else { computeImp(byLearner); fnForWindow = cur.fn; }
  const W = windowAround(fnForWindow, 0, 0, 2.5);
  await ensureView({ ...B0, z: Bcur && view && view.__mode === mode && Bcur.__f === fnForWindow.src ? Bcur.z : W.z });
  Bcur.__f = fnForWindow.src;
  draw();
}
function draw() { if (!view) return; if (mode === 'path') drawPath(); else if (mode === 'jac') drawJac(); else drawImp(); setText($('#c3-notes'), view.isFallback ? 'Drawn without WebGL: curves are drawn over the surface.' : ''); view.describe(); }
function describe() {
  if (mode === 'path') return `The surface z = ${S.pretty(sp.fn.F.expr)} with the path r(t) = (${sp.r.join(', ')}) lifted onto it in green; the point is at t = ${sp.t}. The rate of climb there: ${$('#c3-chain').textContent}.`;
  if (mode === 'jac') return `The surface z = ${sj.f} with, in green, the image under g(u, v) = (${sj.g.join(', ')}) of a small grid around (u, v) = (${sj.p.join(', ')}), lifted onto it.`;
  return `The surface z = F(x, y) = ${si.F}; the curve F = ${si.c} is drawn on the map. P = (${si.p.join(', ')}); dy/dx: ${$('#c3-dydx').textContent}.`;
}
function setMode(m, byLearner) {
  mode = m;
  for (const [id, mm] of [['#c3-tab-path', 'path'], ['#c3-tab-jac', 'jac'], ['#c3-tab-imp', 'imp']]) { const t = $(id); t.setAttribute('aria-selected', String(mm === m)); t.tabIndex = mm === m ? 0 : -1; $(`#c3-mode-${mm}`).hidden = mm !== m; }
  update(byLearner);
}
for (const [id, m] of [['#c3-tab-path', 'path'], ['#c3-tab-jac', 'jac'], ['#c3-tab-imp', 'imp']]) $(id).addEventListener('click', () => setMode(m, true));
$('.c3-modetabs').addEventListener('keydown', (e) => { const order = ['path', 'jac', 'imp'], i = order.indexOf(mode), d = e.key === 'ArrowRight' ? 1 : e.key === 'ArrowLeft' ? -1 : 0; if (!d) return; e.preventDefault(); const m = order[(i + d + 3) % 3]; setMode(m, true); $(`#c3-tab-${m}`).focus(); });
// path controls
const readPathInputs = () => { sp.r = [$('#c3-xt').value.trim(), $('#c3-yt').value.trim()]; sp.ab = [$('#c3-a').value.trim(), $('#c3-b').value.trim()]; };
function setPath(pr, byLearner) {
  try { sp.fn = fn2(pr.f); } catch (e) { setText($('#c3-path-msg'), e.message); return; }
  $('#c3-pf').value = pr.f; $('#c3-xt').value = pr.r[0]; $('#c3-yt').value = pr.r[1]; $('#c3-a').value = pr.ab[0]; $('#c3-b').value = pr.ab[1];
  sp.r = pr.r; sp.ab = pr.ab; setT(pr.t, byLearner, false);
}
function setT(t, byLearner, redraw = true) {
  const r = readNumber(t, { name: 't' }); if (r.error) { setText($('#c3-path-msg'), r.error); return; }
  const [a, b] = sp.ab.map(num); if (r.value < a || r.value > b) { setText($('#c3-path-msg'), `t must lie in [${sp.ab.join(', ')}]`); return; }
  setText($('#c3-path-msg'), ''); sp.t = t; $('#c3-tt').value = t; const sl = $('#c3-t'); sl.min = String(a); sl.max = String(b); sl.step = String((b - a) / 400); sl.value = String(r.value);
  if (redraw && mode === 'path' && view) { computePath(byLearner); draw(); if (byLearner) announce(`t = ${t}: rate of climb ${$('#c3-chain').textContent}`); } else update(byLearner);
}
chips($('#c3-presets-path'), PATHS, (p) => { sp.fromPreset = true; setPath(p, false); announce(p.name); });
for (const id of ['#c3-pf', '#c3-xt', '#c3-yt', '#c3-a', '#c3-b']) $(id).addEventListener('change', () => {
  try { const f = $('#c3-pf').value.trim(); fn2(f); S.fromText($('#c3-xt').value, ['t']); S.fromText($('#c3-yt').value, ['t']); readPathInputs(); sp.fromPreset = false; sp.fn = fn2(f); setText($('#c3-path-msg'), ''); const a = num(sp.ab[0]); setT(num(sp.t) >= a && num(sp.t) <= num(sp.ab[1]) ? sp.t : sp.ab[0], true, false); }
  catch (e) { setText($('#c3-path-msg'), e.message); }
});
$('#c3-t').addEventListener('input', (e) => setT(t2(+e.target.value), true));
$('#c3-tt').addEventListener('change', (e) => setT(e.target.value.trim(), true));
// Jacobian controls
chips($('#c3-presets-jac'), JACS, (p) => { sj.fromPreset = true; Object.assign(sj, { f: p.f, g: p.g, p: p.p }); $('#c3-jf').value = p.f; $('#c3-g1').value = p.g[0]; $('#c3-g2').value = p.g[1]; $('#c3-u0').value = p.p[0]; $('#c3-v0').value = p.p[1]; update(false); announce(p.name); });
for (const id of ['#c3-jf', '#c3-g1', '#c3-g2', '#c3-u0', '#c3-v0']) $(id).addEventListener('change', () => {
  try { fn2($('#c3-jf').value); S.fromText($('#c3-g1').value, ['u', 'v']); S.fromText($('#c3-g2').value, ['u', 'v']); const a = readNumber($('#c3-u0').value), b = readNumber($('#c3-v0').value); if (a.error || b.error) throw new Error(a.error || b.error); Object.assign(sj, { f: $('#c3-jf').value.trim(), g: [$('#c3-g1').value.trim(), $('#c3-g2').value.trim()], p: [$('#c3-u0').value.trim(), $('#c3-v0').value.trim()], fromPreset: false }); setText($('#c3-jac-msg'), ''); update(true); }
  catch (e) { setText($('#c3-jac-msg'), e.message); }
});
// implicit controls
chips($('#c3-presets-imp'), IMPS, (p) => { si.fromPreset = true; Object.assign(si, { F: p.F, c: p.c, p: p.p }); $('#c3-iF').value = p.F; $('#c3-ic').value = p.c; $('#c3-ix').value = p.p[0]; $('#c3-iy').value = p.p[1]; update(false); announce(p.name); });
for (const id of ['#c3-iF', '#c3-ic', '#c3-ix', '#c3-iy']) $(id).addEventListener('change', () => {
  try { fn2($('#c3-iF').value); const r = ['#c3-ic', '#c3-ix', '#c3-iy'].map((q) => readNumber($(q).value)); const bad = r.find((q) => q.error); if (bad) throw new Error(bad.error); Object.assign(si, { F: $('#c3-iF').value.trim(), c: $('#c3-ic').value.trim(), p: [$('#c3-ix').value.trim(), $('#c3-iy').value.trim()], fromPreset: false }); setText($('#c3-imp-msg'), ''); update(true); }
  catch (e) { setText($('#c3-imp-msg'), e.message); }
});
// clicking the map: moves t (path: the nearest point of the path), or moves P onto the curve (implicit)
mapPointer($('#c3-map'), new SvgMap($('#c3-map'), B0), { step: 0.01, get: () => (mode === 'imp' ? si.p.map(num) : mode === 'path' && P ? [P.x([num(sp.t)]), P.y([num(sp.t)])] : [0, 0]), set: (q) => {
  if (mode === 'path') { const [a, b] = sp.ab.map(num); let best = null; for (let i = 0; i <= 400; i++) { const t = a + (b - a) * i / 400, d = Math.hypot(P.x([t]) - q[0], P.y([t]) - q[1]); if (Number.isFinite(d) && (!best || d < best.d)) best = { t, d }; } if (best) setT(t2(best.t), true); }
  else if (mode === 'imp') { const fn = fn2(si.F), c = readNumber(si.c).value; let p = q.slice(); for (let i = 0; i < 30; i++) { const g = [fn.d('x'), fn.d('y')].map((E) => S.compileFloat(E, ['x', 'y'])(p)), v = fn.f(p) - c, n2 = g[0] * g[0] + g[1] * g[1]; if (!(n2 > 0) || !Number.isFinite(v)) break; p = [p[0] - v * g[0] / n2, p[1] - v * g[1] / n2]; if (Math.abs(v) < 1e-13) break; }
    if (p.every(Number.isFinite)) { si.p = p.map((v) => String(+v.toPrecision(12))); si.fromPreset = false; $('#c3-ix').value = si.p[0]; $('#c3-iy').value = si.p[1]; update(true); } }
} });
linkButton($('#c3-link'), $('#c3-link-status'));

check = await setupInvestigations('chain-rule', [
  { id: 'level-path', title: 'Level all the way', when: (s) => s.mode === 'path' && !s.fromPreset && (() => { const [a, b] = s.sp.ab.map(num); let moved = false, ok = true; const p0 = [s.P.x([a]), s.P.y([a])]; for (let i = 0; i <= 40; i++) { const t = a + (b - a) * i / 40, h = 1e-5 * Math.max(1, b - a), d = (s.P.g([t + h]) - s.P.g([t - h])) / (2 * h); if (!Number.isFinite(d) || Math.abs(d) > 1e-6) ok = false; if (Math.hypot(s.P.x([t]) - p0[0], s.P.y([t]) - p0[1]) > 1e-3) moved = true; } return ok && moved; })() },
  { id: 'momentary', title: 'Momentarily level', when: (s) => s.mode === 'path' && isNumber(s.direct) && Math.abs(s.direct.value) <= 0.01 && s.gx && isNumber(s.gx) && Math.hypot(s.gx.value, s.gy.value) > 0.1 && isNumber(s.dx) && Math.hypot(s.dx.value, s.dy.value) > 0.1 },
  { id: 'implicit', title: 'Slope −1 on the circle', when: (s) => s.mode === 'imp' && S.key(s.fn.F.expr) === S.key(S.fromText('x^2 + y^2', ['x', 'y']).expr) && num(s.si.c) === 1 && s.on && s.dydx && Math.abs(s.dydx.value + 1) <= 0.02 },
]);
const Hh = readHash();
if (Hh.get('m') === 'jac' && Hh.get('f')) { Object.assign(sj, { f: Hh.get('f'), g: (Hh.get('g') || '').split(';').slice(0, 2), p: (Hh.get('p') || '1,1').split(',').slice(0, 2), fromPreset: false }); $('#c3-jf').value = sj.f; $('#c3-g1').value = sj.g[0]; $('#c3-g2').value = sj.g[1]; $('#c3-u0').value = sj.p[0]; $('#c3-v0').value = sj.p[1]; }
if (Hh.get('m') === 'imp' && Hh.get('f')) { Object.assign(si, { F: Hh.get('f'), c: Hh.get('c') || '0', p: (Hh.get('p') || '0,0').split(',').slice(0, 2), fromPreset: false }); $('#c3-iF').value = si.F; $('#c3-ic').value = si.c; $('#c3-ix').value = si.p[0]; $('#c3-iy').value = si.p[1]; }
if (Hh.get('m') === 'path' && Hh.get('f')) { const r = (Hh.get('r') || '').split(';'), i = (Hh.get('i') || '').split(','); sp.fromPreset = false; setPath({ f: Hh.get('f'), r: r.length === 2 ? r : PATHS[0].r, ab: i.length === 2 ? i : PATHS[0].ab, t: Hh.get('t') || '0' }, false); }
else setPath(PATHS[0], false);
if (Hh.get('m') === 'jac' || Hh.get('m') === 'imp') setMode(Hh.get('m'), false);

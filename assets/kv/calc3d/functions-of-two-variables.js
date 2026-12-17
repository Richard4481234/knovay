// Explorer A2: functions of two variables (Milestone 3A): the graph z = f(x, y) above its domain, the domain shaded in
// the plane from its conditions, the range (exact for the examples, sampled and labelled as such otherwise), and a
// point whose value is exact when its coordinates are.
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { describe as describeResult, sig } from '../calc/result.js';
import { sampleGraph, contours } from '../calc/sample.js';
import { domainDecider } from '../calc/enclose.js';
import { gridSurface, ramp } from '../view3d/meshes.js';
import { $, explorerView, expressionInput, setText, snap, dec, exactText, setupInvestigations, announce, readHash, writeHash, linkButton, chips, gridNotes, conditionTester, readNumber, markPoint, valueTable, shortResult } from './explorer.js';

const PRESETS = [
  { name: 'A paraboloid cap: 4 − x² − y²', src: '4 - x^2 - y^2', domain: 'all of ℝ² (a polynomial is defined everywhere)', range: '(−∞, 4]: the largest value is 4, at the origin, and the values fall without bound' },
  { name: 'Hemisphere: √(9 − x² − y²)', src: 'sqrt(9 - x^2 - y^2)', domain: 'the closed disc x² + y² ≤ 9, of radius 3', range: '[0, 3]: 0 on the rim, 3 at the centre' },
  { name: 'Restricted logarithm: ln(x − y)', src: 'ln(x - y)', domain: 'the open half-plane y < x (the line y = x is not included)', range: 'all of ℝ: x − y takes every positive value' },
  { name: 'Excluded point: 1/(x² + y²)', src: '1/(x^2 + y^2)', domain: 'ℝ² without the origin', range: '(0, ∞): positive, as large as you like near the origin, as small as you like far away' },
  { name: 'Oscillating: sin x cos y', src: 'sin(x)cos(y)', domain: 'all of ℝ²', range: '[−1, 1]: 1 at (π/2, 0), −1 at (−π/2, 0)' },
  { name: 'A plane: 1 − x/2 − y/3', src: '1 - x/2 - y/3', domain: 'all of ℝ²', range: 'all of ℝ (a non-constant linear function takes every value)' },
  { name: 'Paraboloid: x² + y²', src: 'x^2 + y^2', domain: 'all of ℝ²', range: '[0, ∞)' },
  { name: 'Saddle: x² − y²', src: 'x^2 - y^2', domain: 'all of ℝ²', range: 'all of ℝ' },
  { name: 'Cone: √(x² + y²)', src: 'sqrt(x^2 + y^2)', domain: 'all of ℝ² (x² + y² ≥ 0 always)', range: '[0, ∞): the distance from the origin' },
  { name: 'Rational: (x² − y²)/(x² + y²)', src: '(x^2 - y^2)/(x^2 + y^2)', domain: 'ℝ² without the origin', range: '[−1, 1]: 1 on the x-axis, −1 on the y-axis; no limit at the origin' },
];
let F = null, f = null, grid = null, view = null, W = 5, Z = 5, preset = PRESETS[0], fromPreset = true, check = () => {};
const probe = { x: '1', y: '1/2' };

// one view at a time: a window change replaces it; calls that overlap wait for the one in progress
let making = null;
async function ensureView() {
  while (making) await making;
  const want = `${W},${Z}`; if (view && view.__win === want) return;
  making = makeView(want); await making; making = null;
}
async function makeView(want) {
  const reuse = view; view = null;
  view = await explorerView($('#c3-view'), { bounds: { x: [-W, W], y: [-W, W], z: [-Z, Z] }, label: 'The graph of f above the xy-plane', describe, axesOptions: { step: W <= 3 ? 1 : W / 5 } }, reuse);
  view.__win = want;
  view.on('backend', () => draw());
  view.on('pick', ({ point }) => { setProbe(exactText(snap(point[0])), exactText(snap(point[1])), true); });
}
function draw() {
  if (!F || !view) return;
  grid = sampleGraph(f, { x: [-W, W], y: [-W, W] }, view.detail.surface, { zWindow: [-Z, Z], domain: F });
  view.set('surface', gridSurface(grid, { color: (p) => ramp((p[2] + Z) / (2 * Z)), clipZ: [-Z, Z] }), { pickable: true });
  const notes = gridNotes(grid, `(z from −${Z} to ${Z})`);
  setText($('#c3-notes'), notes.length ? `${notes.join('; ')}.`.replace(/^./, (c) => c.toUpperCase()) : '');
  domainMap();
  showProbe(false);
  const xs = [-2, -1, 0, 1, 2].map((v) => ({ v: String(v), label: `x = ${v}`.replace('-', '−') })), ys = [2, 1, 0, -1, -2].map((v) => ({ v: String(v), label: `y = ${v}`.replace('-', '−') }));
  valueTable($('#c3-table'), { caption: `f(x, y) at whole-number points, exact where possible (“undefined” outside the domain)`, rowHead: 'y', colHead: 'x', rows: ys, cols: xs, cell: (r, c) => { const v = valueAt(F, { x: c.v, y: r.v }); return Number.isFinite(v.value) ? shortResult(v, 18) : 'undefined'; } });
  view.describe();
}
// The domain on a 100 × 100 grid of cells, from the conditions alone: dark where every condition provably holds on
// the whole cell, light where it holds at the cell's centre but not throughout (an edge), grey where it fails at the
// centre. Excluded curves (a denominator's zero set) are drawn as red curves; excluded points that fall on the grid
// as red rings.
function domainMap() {
  const M = 100, h = (2 * W) / M, X = (x) => ((x + W) / (2 * W)) * 400, Y = (y) => 400 - ((y + W) / (2 * W)) * 400;
  const decide = domainDecider(F.conditions, ['x', 'y'], { budget: 40000 }), ok = conditionTester(F.conditions);
  let inside = '', edge = '', out = '';
  // Blocks of cells first (Milestone 3B, performance): a block on which every condition provably holds is dark as a
  // whole, since then it holds on each of its cells; any other block is split in four, down to single cells, which
  // are decided exactly as before. Same picture, far fewer interval evaluations for the usual domains.
  const rect = (i0, j0, ni, nj) => `M${X(-W + i0 * h).toFixed(1)} ${Y(-W + (j0 + nj) * h).toFixed(1)}h${4 * ni}v${4 * nj}h${-4 * ni}z`;
  const block = (i0, i1, j0, j1) => {
    const x0 = -W + i0 * h, x1 = -W + i1 * h, y0 = -W + j0 * h, y1 = -W + j1 * h;
    const r = F.conditions.length ? decide([[x0, x1], [y0, y1]]) : 'inside';
    if (r === 'inside') { inside += rect(i0, j0, i1 - i0, j1 - j0); return; }
    if (i1 - i0 === 1 && j1 - j0 === 1) { if (ok([x0 + h / 2, y0 + h / 2])) edge += rect(i0, j0, 1, 1); else out += rect(i0, j0, 1, 1); return; }
    const im = i1 - i0 > 1 ? (i0 + i1) >> 1 : i1, jm = j1 - j0 > 1 ? (j0 + j1) >> 1 : j1;
    for (const [a, b] of im < i1 ? [[i0, im], [im, i1]] : [[i0, i1]]) for (const [c, d] of jm < j1 ? [[j0, jm], [jm, j1]] : [[j0, j1]]) block(a, b, c, d);
  };
  block(0, M, 0, M);
  let s = `<title id="c3-dom-t">The domain of f in the xy-plane</title><path class="c3-dom-in" d="${inside}"/><path class="c3-dom-edge" d="${edge}"/><path class="c3-dom-out" d="${out}"/>`;
  const rings = [];
  for (const c of F.conditions.filter((c) => c.rel === '!=0')) {
    // the denominator's own conditions decide where it is continuous (Milestone 3B: no sampling test per cell edge)
    const g = S.compileFloat({ expr: c.expr, conditions: [], variables: ['x', 'y'] }, ['x', 'y']), G = sampleGraph(g, { x: [-W, W], y: [-W, W] }, 80, { domain: { conditions: S.domain(c.expr), variables: ['x', 'y'] } });
    const segs = contours(g, G, [0])[0];
    s += `<path class="c3-dom-cut" d="${segs.map(([a, b]) => `M${X(a[0]).toFixed(1)} ${Y(a[1]).toFixed(1)}L${X(b[0]).toFixed(1)} ${Y(b[1]).toFixed(1)}`).join('')}"/>`;
    for (let k = 0; k < G.nx * G.ny; k++) if (G.values[k] === 0) rings.push([G.points[3 * k], G.points[3 * k + 1]]);
  }
  s += rings.map(([x, y]) => `<circle class="c3-dom-hole" cx="${X(x).toFixed(1)}" cy="${Y(y).toFixed(1)}" r="5"/>`).join('');
  s += `<path class="c3-axis" d="M0 ${Y(0)}H400M${X(0)} 0V400"/>`;
  const px = Number(readNumber(probe.x).value), py = Number(readNumber(probe.y).value);
  if (Number.isFinite(px) && Number.isFinite(py) && Math.abs(px) <= W && Math.abs(py) <= W) s += `<circle class="c3-probe" cx="${X(px)}" cy="${Y(py)}" r="6"/>`;
  $('#c3-dom').innerHTML = s;
  setText($('#c3-dom-d'), `Seen from above, x from −${W} to ${W} left to right and y from −${W} to ${W} bottom to top. Green: f is defined (darker where every condition was shown to hold throughout a small cell, lighter at an edge). Grey: f is not defined.${F.conditions.some((c) => c.rel === '!=0') ? ' Red: points where a denominator is 0, which are not in the domain.' : ''} ${F.conditions.length ? '' : 'Here f is defined everywhere, so the whole square is green.'}`);
}
function sampledRange() {
  let lo = Infinity, hi = -Infinity;
  for (const v of grid ? grid.values : []) if (Number.isFinite(v)) { if (v < lo) lo = v; if (v > hi) hi = v; }
  return lo <= hi ? `sampled in the window: from about ${sig(lo, 4)} to about ${sig(hi, 4)}. This is not the range: values between grid points or outside the window are not seen.` : 'no value was sampled in the window';
}
function showProbe(byLearner) {
  const x = readNumber(probe.x, { name: 'x₀' }), y = readNumber(probe.y, { name: 'y₀' });
  setText($('#c3-p-msg'), x.error || y.error || '');
  if (x.error || y.error || !F) return;
  const r = valueAt(F, { x: probe.x, y: probe.y });
  const el = $('#c3-value'); setText(el, describeResult(r)); el.dataset.kind = r.kind;
  if (view) view.labels(Number.isFinite(r.value) && Math.abs(r.value) <= Z && Math.abs(x.value) <= W && Math.abs(y.value) <= W ? markPoint([x.value, y.value, r.value], '(x₀, y₀)') : []);
  writeHash({ f: $('#c3-f').value, p: [probe.x, probe.y], w: W, z: Z });
  check({ F, r, fromPreset }, byLearner);
}
function setProbe(x, y, byLearner) {
  probe.x = x; probe.y = y; $('#c3-x0').value = x; $('#c3-y0').value = y;
  showProbe(byLearner); domainMap();
  if (byLearner) announce(`Point (${x}, ${y}): f = ${$('#c3-value').textContent}`);
}
function describe() {
  if (!F) return '';
  const r = $('#c3-range').textContent;
  return `The graph of z = ${S.pretty(F.expr)} for x and y from −${W} to ${W}, coloured from navy (low) through green to gold (high). Domain: ${$('#c3-domain').textContent}. Range: ${r}. ${$('#c3-notes').textContent}`;
}

chips($('#c3-presets'), PRESETS, (p) => { preset = p; fromPreset = true; input.set(p.src, false); announce(`${p.name}. Domain: ${p.domain}.`); });
const input = expressionInput($('#c3-f'), { variables: ['x', 'y'], msg: $('#c3-f-msg'), readAs: $('#c3-f-read'), onChange: async (G, { byLearner }) => {
  F = G; f = S.compileFloat(G);
  if (byLearner) { fromPreset = false; preset = PRESETS.find((p) => p.src.replace(/\s/g, '') === $('#c3-f').value.replace(/\s/g, '')) || null; }
  setText($('#c3-domain'), preset ? preset.domain : F.conditions.length ? `where ${F.conditions.map(S.describeCondition).join('; ')}` : 'all of ℝ² (no condition)');
  await ensureView(); draw();
  setText($('#c3-range'), preset ? preset.range : sampledRange());
  if (view) view.describe();   // a newer change may be replacing the view (a window change from a link)
  showProbe(byLearner);
} });
for (const id of ['#c3-x0', '#c3-y0']) $(id).addEventListener('change', () => setProbe($('#c3-x0').value.trim(), $('#c3-y0').value.trim(), true));
for (const id of ['#c3-w', '#c3-z']) $(id).addEventListener('change', async () => { W = +$('#c3-w').value; Z = +$('#c3-z').value; await ensureView(); draw(); setText($('#c3-range'), preset ? preset.range : sampledRange()); if (view) view.describe(); });
linkButton($('#c3-link'), $('#c3-link-status'));

// investigations: a disc-shaped domain (sampled on a 60 × 60 grid of cell centres, then compared with the disc of the
// same area about the region's centre), a hole exactly at the origin, a point where f is exactly 0
function isDiscDomain(G) {
  if (!G.conditions.length) return false;
  const ok = conditionTester(G.conditions), M = 60, h = (2 * W) / M, pts = [];
  for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const p = [-W + (i + 0.5) * h, -W + (j + 0.5) * h]; pts.push([p, ok(p), i, j]); }
  const inn = pts.filter((q) => q[1]);
  if (inn.length < 12 || inn.some((q) => q[2] === 0 || q[3] === 0 || q[2] === M - 1 || q[3] === M - 1)) return false;
  const cx = inn.reduce((s, q) => s + q[0][0], 0) / inn.length, cy = inn.reduce((s, q) => s + q[0][1], 0) / inn.length, r = Math.sqrt(inn.length * h * h / Math.PI);
  return pts.every(([p, v]) => { const d = Math.hypot(p[0] - cx, p[1] - cy); return d < r - 1.5 * h ? v : d > r + 1.5 * h ? !v : true; });
}
function holeAtOrigin(G) {
  const at0 = valueAt(G, { x: '0', y: '0' }); if (at0.kind !== 'undefined' && at0.kind !== 'indeterminate') return false;
  const g = S.compileFloat(G);
  return [0.001, 0.01, 0.1].every((rr) => Array.from({ length: 16 }, (_, k) => [rr * Math.cos(k * Math.PI / 8 + 0.1), rr * Math.sin(k * Math.PI / 8 + 0.1)]).every((p) => Number.isFinite(g(p))));
}
check = await setupInvestigations('functions-of-two-variables', [
  { id: 'disc-domain', title: 'A disc', when: (s) => !s.fromPreset && isDiscDomain(s.F) },
  { id: 'hole-origin', title: 'A hole above the origin', when: (s) => !s.fromPreset && holeAtOrigin(s.F) },
  { id: 'probe-zero', title: 'On the floor', when: (s) => s.r.kind === 'exact' && s.r.value === 0 },
]);

const H = readHash();
if (H.get('w') && ['2', '3', '5', '10'].includes(H.get('w'))) { W = +H.get('w'); $('#c3-w').value = H.get('w'); }
if (H.get('z') && ['2', '3', '5', '10', '20'].includes(H.get('z'))) { Z = +H.get('z'); $('#c3-z').value = H.get('z'); }
if (H.get('p') && H.get('p').split(',').length === 2) { const [a, b] = H.get('p').split(','); if (!readNumber(a).error && !readNumber(b).error) { probe.x = a; probe.y = b; $('#c3-x0').value = a; $('#c3-y0').value = b; } }
if (H.get('f')) { try { S.fromText(H.get('f'), ['x', 'y']); preset = PRESETS.find((p) => p.src.replace(/\s/g, '') === H.get('f').replace(/\s/g, '')) || null; fromPreset = true; input.set(H.get('f'), false); } catch (e) { setText($('#c3-f-msg'), `The link's function could not be used: ${e.message}`); } }

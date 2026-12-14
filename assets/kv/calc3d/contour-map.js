// Reference page: a contour map beside its surface (Milestone 3A.0, developer only).
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { describe as describeResult } from '../calc/result.js';
import { sampleGraph, contours, pieces } from '../calc/sample.js';
import { gridSurface, segments, ramp } from '../view3d/meshes.js';
import { $, expressionInput, view3d, snap, dec, setText } from './devlab.js';

const BOUNDS = { x: [-3, 3], y: [-3, 3], z: [-2, 3] };
const PRESETS = [['2exp(-((x-1)^2+y^2)) + 1.6exp(-((x+1.2)^2+(y-0.5)^2)/0.6) - 0.5exp(-(x^2+(y+1.4)^2))', 'Two peaks and a saddle'], ['x^2 + y^2', 'Circles'], ['x^2 - y^2', 'Hyperbolas'], ['sin(x) sin(y)', 'Peaks and pits'], ['y - x^2', 'Parabolas']];
let F = null, f = null, grid = null, c = 0.5, probe = null;
const view = await view3d($('#c3-view'), { bounds: BOUNDS, label: 'A surface with its contour lines', describe });
view.on('pick', ({ point }) => { probe = [snap(point[0]), snap(point[1])]; showProbe(); });
view.on('backend', () => { if (F) draw(); });

const LEVELS = () => { const out = []; for (let k = -8; k <= 12; k++) { const v = k * 0.25; if (v >= BOUNDS.z[0] && v <= BOUNDS.z[1]) out.push(v); } return out; };
function draw() {
  grid = sampleGraph(f, BOUNDS, view.detail.contour, { zWindow: BOUNDS.z, domain: F });
  view.set('surface', gridSurface(grid, { color: (p) => ramp((p[2] - BOUNDS.z[0]) / (BOUNDS.z[1] - BOUNDS.z[0])), opacity: 1 }), { pickable: true });
  levels();
}
function levels() {
  const lv = LEVELS(), all = contours(f, grid, [...lv, c]), hi = all[all.length - 1];
  const lift = 0.01, floor = BOUNDS.z[0];
  const pairs = [], under = [];
  lv.forEach((v, i) => all[i].forEach(([a, b]) => pairs.push(Object.assign([[a[0], a[1], v + lift], [b[0], b[1], v + lift]], { color: [0.32, 0.35, 0.42] }))));
  hi.forEach(([a, b]) => { pairs.push(Object.assign([[a[0], a[1], c + lift], [b[0], b[1], c + lift]], { color: [0.76, 0.25, 0.05] })); under.push(Object.assign([[a[0], a[1], floor], [b[0], b[1], floor]], { color: [0.76, 0.25, 0.05] })); });
  // Without WebGL the level curves on the surface are drawn over it in one pass (overlay), which is fast but lets
  // lines behind a hill show through; the page says so. The copy on the floor stays depth-sorted.
  // the level curves on the surface can be hidden: without WebGL they are drawn over the surface, so hidden ones show
  if ($('#c3-on-surface').checked) view.set('contours', Object.assign(segments(pairs), { overlay: view.detail.lines })); else view.remove('contours');
  view.set('contours-floor', segments(under));
  setText($('#c3-fallback'), view.isFallback ? 'Drawn without WebGL: the level curves on the surface are drawn on top of it, so curves behind a hill show through. Untick "Show the level curves on the surface" to hide them; the highlighted level stays on the floor, and the contour map below is exact to its vertices.' : '');
  const n = hi.length ? pieces(hi) : 0;
  setText($('#c3-c-out'), dec(c));
  const st = all.stats[all.length - 1], lost = st.unresolved;
  const what = n ? `${n} piece${n === 1 ? '' : 's'} in the window (pieces that meet at a crossing count as one)` : st.plateau ? 'no curve: f equals this value on a whole region' : 'f does not take this value in the drawn part of the window';
  setText($('#c3-pieces'), `${what}${st.plateau && n ? `; f equals this value on part of the window, which is not drawn as a line` : ''}${lost ? `; ${lost} crossing${lost === 1 ? '' : 's'} could not be located to tolerance and ${lost === 1 ? 'is' : 'are'} left out` : ''}`);
  setText($('#c3-levels'), `every 0.25 from ${dec(lv[0])} to ${dec(lv[lv.length - 1])}, drawn thin and grey`);
  map(lv, all, hi);
  view.describe();
}
function map(lv, all, hi) {
  const X = (x) => ((x - BOUNDS.x[0]) / (BOUNDS.x[1] - BOUNDS.x[0])) * 400, Y = (y) => 400 - ((y - BOUNDS.y[0]) / (BOUNDS.y[1] - BOUNDS.y[0])) * 400;
  const path = (segs) => segs.map(([a, b]) => `M${X(a[0]).toFixed(1)} ${Y(a[1]).toFixed(1)}L${X(b[0]).toFixed(1)} ${Y(b[1]).toFixed(1)}`).join('');
  let s = `<title id="c3-map-t">Contour map: the level curves of f seen from above</title><path class="c3-axis" d="M0 ${Y(0)}H400M${X(0)} 0V400"/>`;
  lv.forEach((v, i) => { s += `<path class="c3-level" d="${path(all[i])}"/>`; });
  s += `<path class="c3-level-hi" d="${path(hi)}"/>`;
  if (probe) s += `<circle class="c3-probe" cx="${X(probe[0])}" cy="${Y(probe[1])}" r="6"/>`;
  $('#c3-map').innerHTML = s;
  setText($('#c3-map-d'), `x runs from −3 to 3 left to right and y from −3 to 3 bottom to top. The orange curve is the level f = ${dec(c)}; the grey curves are the other levels, 0.25 apart in height, so where they crowd together the surface is steep.`);
}
function showProbe() {
  if (!probe) return;
  const r = valueAt(F, { x: dec(probe[0]), y: dec(probe[1]) });
  setText($('#c3-probe'), `(${dec(probe[0])}, ${dec(probe[1])}): f = ${describeResult(r)}`);
  if (Number.isFinite(r.value)) view.labels([{ position: [probe[0], probe[1], r.value], text: '●  probe' }]);
  levels();
}
function describe() { return F ? ($('#c3-on-surface').checked ? `The surface z = ${S.pretty(F.expr)} with its contour lines: grey every 0.25 in height, orange at the highlighted level ${dec(c)}, which is also drawn on the floor. ${$('#c3-pieces').textContent}.` : `The surface z = ${S.pretty(F.expr)}, with the level curves on it hidden; the highlighted level ${dec(c)} is drawn on the floor. ${$('#c3-pieces').textContent}.`) : ''; }
$('#c3-c').addEventListener('input', (e) => { c = +e.target.value; levels(); });
$('#c3-on-surface').addEventListener('change', () => { levels(); view.describe(); });
const presets = $('#c3-presets');
for (const [src, name] of PRESETS) { const b = document.createElement('button'); b.type = 'button'; b.className = 'la-chip'; b.textContent = name; b.addEventListener('click', () => input.set(src)); presets.append(b); }
const input = expressionInput($('#c3-f'), { variables: ['x', 'y'], msg: $('#c3-f-msg'), readAs: $('#c3-f-read'), onChange: (G) => { F = G; f = S.compileFloat(G); draw(); } });

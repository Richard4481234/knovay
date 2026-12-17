// Explorer D2: line integrals (Milestone 3D). ∫_C f ds with respect to arc length, and ∫_C F · dr along an oriented
// curve, both turned into one integral in the parameter (calc/lineint.js): exact where the integrand and the ends
// are polynomials over K = Q(√2, √3)[π], otherwise by quadrature with its error. The curve is drawn as a tube
// coloured by what each piece contributes, with the field's arrows along it, and the contributions are plotted
// against the parameter beside it.
import * as S from '../calc/sym.js';
import { sig, isNumber } from '../calc/result.js';
import { curve, invariants } from '../calc/curves.js';
import { field as makeField, SPACE } from '../calc/vector.js';
import { work, scalar, contributions } from '../calc/lineint.js';
import { tubes, arrows, arrowLines, hex, ramp } from '../view3d/meshes.js';
import { $, explorerView, setText, setupInvestigations, announce, readHash, writeHash, linkButton, chips } from './explorer.js';
import { showResult, planeFrame, pathOf } from './intkit.js';

const PRESETS = [
  { name: 'Work round the circle', kind: 'work', F: ['-y', 'x', '0'], r: ['cos(t)', 'sin(t)', '0'], t: ['0', '2*pi'], note: 'Exactly 2π: the field is always along the direction of travel, and the circle has length 2π.' },
  { name: 'A radial field, round a circle', kind: 'work', F: ['x', 'y', '0'], r: ['cos(t)', 'sin(t)', '0'], t: ['0', '2*pi'], note: 'Exactly 0: the field is perpendicular to the circle everywhere, so nothing is added up.' },
  { name: 'Up a straight segment', kind: 'work', F: ['x', 'y', '0'], r: ['t', '2*t', '0'], t: ['0', '1'], note: 'Exactly 5/2. Travel it the other way and it becomes −5/2.' },
  { name: 'The length of a circle', kind: 'arc', f: '1', r: ['cos(t)', 'sin(t)', '0'], t: ['0', '2*pi'], note: 'With f = 1 the integral is the length: exactly 2π.' },
  { name: 'A wire that gets heavier', kind: 'arc', f: 'x + y', r: ['t', '2*t', '0'], t: ['0', '1'], note: 'The mass of a wire whose density grows along it: 3√5/2, computed numerically because √5 is not one of the numbers held exactly here.' },
  { name: 'One turn of a helix', kind: 'arc', f: '1', r: ['cos(t)', 'sin(t)', 't/3'], t: ['0', '2*pi'], note: 'The speed is constant, so the length is that speed times 2π.' },
  { name: 'A corner: r′ = 0 in the middle', kind: 'arc', f: '1', r: ['t^3', 't^2', '0'], t: ['-1', '1'], note: 'At t = 0 the parameterization stands still (r′ = 0), and the curve has a cusp. The arc-length integral is still right: |r′| is 0 exactly where no length is being covered.' },
  { name: 'A path that stands still', kind: 'work', F: ['1', '1', '0'], r: ['1', '1', '0'], t: ['0', '3'], note: 'A degenerate path: r is constant, so r′ = 0 and both integrals are exactly 0, however long the parameter runs.' },
  { name: 'Against the field', kind: 'work', F: ['1', '0', '0'], r: ['-t', '0', '0'], t: ['0', '2'], note: 'Walking against a constant field: the work is negative, exactly −2.' },
];

let kind = 'work', Fsrcs = ['-y', 'x', '0'], fsrc = '1', rsrcs = ['cos(t)', 'sin(t)', '0'], ends = ['0', '2*pi'];
let sub = 160, view = null, check = null, fromPreset = true, C = null, fld = null, fexpr = null, result = null, contrib = null;

const numberOf = (t) => { try { return S.toFloat(S.fromText(String(t), []).expr, {}); } catch (e) { return NaN; } };

function readAll({ byLearner = false } = {}) {
  setText($('#c3-F-msg'), ''); setText($('#c3-c-msg'), '');
  try {
    C = curve(rsrcs.map((s) => s || '0'), 't');
  } catch (e) { setText($('#c3-c-msg'), e.message); C = null; return; }
  const a = numberOf(ends[0]), b = numberOf(ends[1]);
  if (!Number.isFinite(a) || !Number.isFinite(b)) { setText($('#c3-c-msg'), 'Both ends of the parameter must be numbers (0, 2*pi, −1 are all fine).'); return; }
  try {
    if (kind === 'work') { fld = makeField(Fsrcs, SPACE); fexpr = null; }
    else { fexpr = S.fromText(fsrc, SPACE); fld = null; }
  } catch (e) { setText($('#c3-F-msg'), e.message); return; }
  setText($('#c3-c-read'), `Read as r(t) = (${C.comps.map((c) => S.pretty(c.expr)).join(', ')}), from t = ${S.pretty(S.fromText(ends[0], []).expr)} to t = ${S.pretty(S.fromText(ends[1], []).expr)}.`);
  compute(a, b);
  draw(a, b);
  writeHash({ k: kind, f: kind === 'work' ? Fsrcs.join('|') : fsrc, r: rsrcs.join('|'), t: ends.join(','), n: String(sub) });
  check && check({}, byLearner);
}

function compute(a, b) {
  const opts = { loText: ends[0], hiText: ends[1] };
  result = kind === 'work' ? work(C, fld, a, b, opts) : scalar(C, fexpr, a, b, opts);
  setText($('#c3-int-name'), kind === 'work' ? '∫ F · dr' : '∫ f ds');
  showResult($('#c3-int'), result, { name: kind === 'work' ? 'The work along the curve' : 'The integral with respect to arc length' });
  setText($('#c3-integrand'), `${kind === 'work' ? 'F(r(t)) · r′(t)' : 'f(r(t)) |r′(t)|'} = ${S.pretty(result.integrand.expr)}, integrated ${a <= b ? `from ${ends[0]} to ${ends[1]}` : `from ${ends[1]} to ${ends[0]}`}${kind === 'arc' ? ' (with respect to arc length: the direction of travel does not change it)' : ''}.`);
  const lo = kind === 'arc' ? Math.min(a, b) : a, hi = kind === 'arc' ? Math.max(a, b) : b;
  contrib = contributions(result.integrand, lo, hi, sub);
  const diff = Number.isFinite(result.value) ? Math.abs(contrib.trapezium - result.value) : NaN;
  setText($('#c3-sum'), `${sig(contrib.trapezium, 6)} from ${sub} pieces${Number.isFinite(diff) ? `, which differs from the integral by ${sig(diff, 2)}` : ''}. A cruder estimate from the same samples as the picture, for comparison only.`);
  // the length is the same integral with f = 1, so it is exact on the same terms as the rest of this page
  const L = scalar(C, S.fromText('1', SPACE), Math.min(a, b), Math.max(a, b), { loText: a <= b ? ends[0] : ends[1], hiText: a <= b ? ends[1] : ends[0] });
  showResult($('#c3-len'), L, { name: 'The length of the curve' });
  const sp = invariants(C).speed;
  setText($('#c3-speed'), `${S.pretty(sp.expr)}${isConstantSpeed(sp) ? ' — constant, so the curve is covered at an even rate' : ''}`);
}
function isConstantSpeed(sp) { try { return S.freeOf(sp.expr, 't'); } catch (e) { return false; } }

function draw(a, b) {
  if (!view || !C) return;
  const lo = Math.min(a, b), hi = Math.max(a, b), n = Math.max(40, Math.min(400, sub));
  const pts = [], vals = [];
  const g = S.compileFloat(result.integrand, ['t']);
  for (let k = 0; k <= n; k++) { const t = lo + ((hi - lo) * k) / n, p = C.r(t); if (p.every(Number.isFinite)) { pts.push(p); vals.push(g([t])); } }
  if (pts.length < 2) { view.remove('curve'); view.remove('field'); setText($('#c3-notes'), 'The curve could not be drawn: it is not defined anywhere on this interval.'); return; }
  const finite = vals.filter(Number.isFinite), top = Math.max(1e-12, ...finite.map(Math.abs));
  view.set('curve', tubes([pts], { radius: 0.035, colorAt: (u) => { const v = vals[Math.min(vals.length - 1, Math.round(u * (vals.length - 1)))]; return ramp(Math.min(1, Math.abs(Number.isFinite(v) ? v : 0) / top)); } }));
  // the field's arrows along the curve, and the direction of travel
  if (kind === 'work') {
    const list = [];
    const step = Math.max(1, Math.floor(pts.length / 14));
    for (let i = 0; i < pts.length; i += step) {
      const v = fld.F(pts[i]);
      if (v && v.some((c) => c !== 0)) list.push({ origin: pts[i], vector: v.map((c) => (c * 0.4) / Math.max(1e-9, Math.hypot(...v))), length: Math.hypot(...v) });
    }
    view.set('field', view.detail.lines ? Object.assign(arrowLines(list, { color: hex('#C2410C') }), { width: 2 }) : arrows(list, { color: hex('#C2410C') }));
  } else view.remove('field');
  const end = pts[pts.length - 1], before = pts[Math.max(0, pts.length - 2)];
  const dir = [0, 1, 2].map((i) => end[i] - before[i]), dl = Math.hypot(...dir) || 1;
  view.set('way', view.detail.lines
    ? Object.assign(arrowLines([{ origin: before, vector: dir.map((c) => (c * 0.35) / dl) }], { color: hex('#1D4ED8') }), { width: 3 })
    : arrows([{ origin: before, vector: dir.map((c) => (c * 0.35) / dl) }], { color: hex('#1D4ED8') }));
  const neg = vals.filter((v) => Number.isFinite(v) && v < 0).length;
  setText($('#c3-notes'), `The curve from t = ${ends[0]} to t = ${ends[1]}, in ${n} pieces. ${neg ? `${neg} of them contribute a negative amount.` : 'Every piece contributes a positive amount or none.'}${view.isFallback ? ' Drawn without WebGL.' : ''}`);
  plot(lo, hi);
  view.describe();
}

// the integrand against the parameter, with the running total
function plot(lo, hi) {
  const svg = $('#c3-plot'); if (!svg || !contrib) return;
  const s = contrib.samples.filter((p) => Number.isFinite(p.value));
  if (s.length < 2) { svg.innerHTML = '<title id="c3-plot-t">Nothing to plot</title>'; setText($('#c3-plot-d'), 'The integrand is not defined anywhere on this interval.'); return; }
  const top = Math.max(...s.map((p) => Math.abs(p.value))) || 1;
  const fr = planeFrame({ x: [lo, hi], y: [-top, top] }, 200);
  const line = pathOf(s.map((p) => [p.t, p.value]), fr.T);
  const zero = pathOf([[lo, 0], [hi, 0]], fr.T);
  const area = `${line}L${fr.T([hi, 0]).map((v) => v.toFixed(1)).join(' ')}L${fr.T([lo, 0]).map((v) => v.toFixed(1)).join(' ')}Z`;
  svg.setAttribute('viewBox', '0 0 200 200');
  svg.innerHTML = `<title id="c3-plot-t">The integrand against the parameter</title>${fr.svg}`
    + `<path class="c3-region-fill" d="${area}"/>`
    + `<path class="c3-curve" d="${line}"/><path class="c3-axis" d="${zero}"/>`;
  const totals = contrib.samples[contrib.samples.length - 1];
  setText($('#c3-plot-d'), `The integrand ${kind === 'work' ? 'F(r(t)) · r′(t)' : 'f(r(t)) |r′(t)|'} from t = ${sig(lo, 4)} to ${sig(hi, 4)}, between −${sig(top, 3)} and ${sig(top, 3)}. The shaded area between the curve and the line at 0 is the integral, counted negative below the line; its running total ends at ${sig(totals.running, 5)}.`);
}

// ---------------------------------------------------------------- the page
function describe() {
  if (!C) return 'The curve could not be read, so nothing is drawn.';
  return `The curve r(t) = (${C.comps.map((c) => S.pretty(c.expr)).join(', ')}) from t = ${ends[0]} to t = ${ends[1]}, drawn as a tube coloured by what each piece contributes. ${kind === 'work' ? 'Orange arrows are the field along the curve; the integral adds up the part of each along the curve.' : 'The integral adds up the function times the length of each piece.'} ${$('#c3-notes').textContent}`;
}

function fillInputs() {
  $('#c3-kind').value = kind;
  $('#c3-fieldwrap').hidden = kind !== 'work'; $('#c3-scalarwrap').hidden = kind === 'work';
  $('#c3-P').value = Fsrcs[0]; $('#c3-Q').value = Fsrcs[1]; $('#c3-R').value = Fsrcs[2];
  $('#c3-f').value = fsrc;
  $('#c3-x').value = rsrcs[0]; $('#c3-y').value = rsrcs[1]; $('#c3-z').value = rsrcs[2];
  $('#c3-t0').value = ends[0]; $('#c3-t1').value = ends[1];
}

view = await explorerView($('#c3-view'), { bounds: { x: [-2, 2], y: [-2, 2], z: [-2, 2] }, label: 'A curve with a field along it', describe });
view.on('backend', () => { if (C) readAll({ byLearner: false }); });

chips($('#c3-presets'), PRESETS, (p) => {
  fromPreset = true; kind = p.kind;
  if (p.F) Fsrcs = p.F.slice(); if (p.f) fsrc = p.f;
  rsrcs = p.r.slice(); ends = p.t.slice();
  fillInputs(); readAll({ byLearner: false });
  announce(`${p.name}. ${p.note}`);
  setText($('#c3-c-read'), `${$('#c3-c-read').textContent} ${p.note}`);
});
$('#c3-kind').addEventListener('change', (e) => { kind = e.target.value === 'arc' ? 'arc' : 'work'; fromPreset = false; fillInputs(); readAll({ byLearner: true }); });
for (const [id, set] of [['#c3-P', (v) => { Fsrcs[0] = v; }], ['#c3-Q', (v) => { Fsrcs[1] = v; }], ['#c3-R', (v) => { Fsrcs[2] = v; }], ['#c3-f', (v) => { fsrc = v; }],
  ['#c3-x', (v) => { rsrcs[0] = v; }], ['#c3-y', (v) => { rsrcs[1] = v; }], ['#c3-z', (v) => { rsrcs[2] = v; }], ['#c3-t0', (v) => { ends[0] = v; }], ['#c3-t1', (v) => { ends[1] = v; }]]) {
  $(id).addEventListener('change', () => { set($(id).value.trim()); fromPreset = false; readAll({ byLearner: true }); });
}
$('#c3-reverse').addEventListener('click', () => {
  ends = [ends[1], ends[0]]; fromPreset = false; fillInputs(); readAll({ byLearner: true });
  announce(kind === 'work' ? 'Travelling the other way: the work changes sign.' : 'Travelling the other way: the integral with respect to arc length does not change.');
});
$('#c3-double').addEventListener('click', () => {
  // the same path at twice the speed: r(2t) on half the interval
  rsrcs = rsrcs.map((s) => s.replace(/\bt\b/g, '(2*t)'));
  ends = [`(${ends[0]})/2`, `(${ends[1]})/2`];
  fromPreset = false; fillInputs(); readAll({ byLearner: true });
  announce('The same path, covered twice as fast, on half the interval.');
});
$('#c3-sub').addEventListener('input', (e) => { sub = Math.max(20, Math.min(640, +e.target.value || 160)); setText($('#c3-sub-read'), String(sub)); if (C) readAll({ byLearner: false }); });
linkButton($('#c3-link'), $('#c3-link-status'));

const H = readHash();
if (H.get('k') === 'arc') kind = 'arc';
if (H.get('f')) { const parts = H.get('f').split('|').map((t) => t.slice(0, 120)); if (kind === 'work' && parts.length === 3) Fsrcs = parts; else fsrc = parts[0]; }
if (H.get('r')) { const parts = H.get('r').split('|').map((t) => t.slice(0, 120)); if (parts.length === 3) { rsrcs = parts; fromPreset = true; } }
if (H.get('t')) { const parts = H.get('t').split(',').map((t) => t.slice(0, 60)); if (parts.length === 2 && parts.every((t) => Number.isFinite(numberOf(t)))) ends = parts; }
if (H.get('n') && /^\d{1,3}$/.test(H.get('n'))) { sub = Math.max(20, Math.min(640, +H.get('n'))); }
$('#c3-sub').value = String(sub); setText($('#c3-sub-read'), String(sub));
fillInputs();
readAll({ byLearner: false });

check = await setupInvestigations('line-integrals', [
  { id: 'sign-flips', title: 'Turn it round', when: () => !fromPreset && kind === 'work' && result && Number.isFinite(result.value) && Math.abs(result.value) > 1e-9 && result.orientation === 'reversed' },
  { id: 'speed-no-matter', title: 'Speed does not matter', when: () => !fromPreset && kind === 'arc' && result && Number.isFinite(result.value) && !isConstantSpeed(invariants(C).speed) },
  { id: 'zero-work', title: 'No work at all', when: () => !fromPreset && kind === 'work' && result && Number.isFinite(result.value) && Math.abs(result.value) < 1e-12 && fieldNeverZero() },
]);
function fieldNeverZero() {
  if (!fld || !C) return false;
  const a = numberOf(ends[0]), b = numberOf(ends[1]);
  for (let k = 0; k <= 64; k++) { const t = a + ((b - a) * k) / 64, p = C.r(t); const v = p.every(Number.isFinite) ? fld.F(p) : null; if (!v || Math.hypot(...v) < 1e-9) return false; }
  return true;
}
check({}, false);

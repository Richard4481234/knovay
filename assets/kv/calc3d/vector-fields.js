// Explorer D1: the Vector Field Laboratory (Milestone 3D). A field in the plane or in space, drawn as arrows with
// the two usual conventions, with flow lines, a probe, the Jacobian matrix and its two parts, the divergence (the
// trace) and the curl (from the antisymmetric part). The mathematics is in calc/vector.js, the flow lines in
// calc/fieldline.js, and the exact "is this zero everywhere?" in calc/ratfun.js.
import * as S from '../calc/sym.js';
import { sig, isNumber, describe as describeResult } from '../calc/result.js';
import { sampleField } from '../calc/sample.js';
import { field as makeField, jacobianAt, parts, vanishes, at as valueOfExpr, PLANE, SPACE } from '../calc/vector.js';
import { flowThrough } from '../calc/fieldline.js';
import { arrows, arrowLines, polylines, hex, ramp } from '../view3d/meshes.js';
import { $, explorerView, setText, dec, setupInvestigations, announce, readHash, writeHash, linkButton, chips } from './explorer.js';
import { esc } from './intkit.js';

const PRESETS = [
  { name: 'Constant', dim: 2, F: ['1', '1/2'], note: 'Every arrow the same: divergence 0 and curl 0. Nothing spreads and nothing turns.' },
  { name: 'Radial source', dim: 2, F: ['x', 'y'], note: 'div F = 2 everywhere, curl 0: a blob grows, and nothing turns.' },
  { name: 'Radial sink', dim: 2, F: ['-x', '-y'], note: 'div F = −2 everywhere: a blob shrinks.' },
  { name: 'Pure rotation', dim: 2, F: ['-y', 'x'], note: 'curl 2 everywhere, div 0: a blob turns and keeps its area. Flow lines are circles.' },
  { name: 'Rotation and expansion', dim: 2, F: ['x - y', 'x + y'], note: 'The family with a = 1 and b = 1: div 2 and curl 2. Flow lines are spirals.' },
  { name: 'Shear flow', dim: 2, F: ['y', '0'], note: 'Straight flow lines, and curl −1: a paddle wheel turns although nothing goes round. Curl is not the curvature of a flow line.' },
  { name: 'Saddle flow', dim: 2, F: ['x', '-y'], note: 'div 0 and curl 0, and still nothing like a constant field: the symmetric part of J stretches one way and squeezes the other.' },
  { name: 'Inverse distance', dim: 2, F: ['x/(x^2+y^2)', 'y/(x^2+y^2)'], note: 'Undefined at the origin. Away from it the divergence is 0, although every arrow points outwards.' },
  { name: 'Singular vortex', dim: 2, F: ['-y/(x^2+y^2)', 'x/(x^2+y^2)'], note: 'Flow lines are circles, and the curl is 0 wherever the field is defined — proved here, not sampled. The origin is left out, and that is what matters later for Green’s theorem.' },
  { name: 'Helical field (space)', dim: 3, F: ['-y', 'x', '0.4'], note: 'Rotation with a lift: flow lines are helices. curl F = (0, 0, 2) points along the axis they turn about.' },
];
const BOX2 = { x: [-2, 2], y: [-2, 2], z: [-0.4, 0.4] };
const BOX3 = { x: [-2, 2], y: [-2, 2], z: [-2, 2] };

let dim = 2, srcs = ['-y', 'x'], fld = null, probe = ['1/2', '1/2', '0'], style = 'prop', gridN = 9, showLines = true;
let view = null, check = null, fromPreset = true, preset = PRESETS[3], lineInfo = null, lastByLearner = false;

const vars = () => (dim === 2 ? PLANE : SPACE);
const box = () => (dim === 2 ? BOX2 : BOX3);
const probeNums = () => probe.slice(0, dim).map((t) => numberOf(t));
const numberOf = (t) => { try { return S.toFloat(S.fromText(String(t), []).expr, {}); } catch (e) { return NaN; } };
const pointObj = () => Object.fromEntries(vars().map((v, i) => [v, probe[i]]));

// ---------------------------------------------------------------- reading the field
function readField({ byLearner = false } = {}) {
  lastByLearner = byLearner;
  const texts = dim === 2 ? [$('#c3-P').value, $('#c3-Q').value] : [$('#c3-P').value, $('#c3-Q').value, $('#c3-R').value];
  try {
    fld = makeField(texts, vars());
    srcs = texts.slice();
    setText($('#c3-F-msg'), '');
    for (const id of ['#c3-P', '#c3-Q', '#c3-R']) $(id).removeAttribute('aria-invalid');
    setText($('#c3-F-read'), `Read as F = (${fld.comps.map((c) => S.pretty(c.expr)).join(', ')}).`);
  } catch (e) {
    fld = null;
    setText($('#c3-F-msg'), e.message);
    setText($('#c3-F-read'), '');
    for (const id of ['#c3-P', '#c3-Q', '#c3-R']) $(id).setAttribute('aria-invalid', 'true');
    view && view.remove('field');
    return;
  }
  draw(); readouts();
  writeHash({ d: String(dim), f: srcs.join('|'), p: probe.slice(0, dim).join(','), s: style, n: String(gridN) });
  check && check({}, byLearner);
}

// ---------------------------------------------------------------- the drawing
function draw() {
  if (!fld || !view) return;
  const B = box(), n = Math.min(gridN, view.detail.arrowsPerSide + 6);
  // in the plane the arrows sit on z = 0, one layer deep; the z range is still given a width, because the spacing
  // between arrows is taken from the smallest side of the box and a flat box would make every arrow zero long
  // the drawing is always in three dimensions, so a plane field's vector is given a third component of 0
  const sample = (p) => { const v = fld.F(dim === 2 ? [p[0], p[1]] : p); return v && (dim === 2 ? [v[0], v[1], 0] : v); };
  const sampled = sampleField(sample, { x: B.x, y: B.y, z: B.z }, n, { nz: dim === 2 ? 1 : n });
  const max = sampled.maxLength || 1;
  const list = sampled.arrows.map((a) => (style === 'prop' ? a : { ...a, vector: a.vector.map((c) => c * (a.length ? max / a.length : 1) * 0.8) }));
  const opts = style === 'prop' ? { colorOf: (i) => ramp(Math.sqrt(list[i].length / max)) } : { colorOf: (i) => ramp(Math.sqrt(list[i].length / max)) };
  view.set('field', view.detail.lines ? Object.assign(arrowLines(list, opts), { width: 2 }) : arrows(list, opts));
  drawLines();
  const undef = sampled.undefinedPoints || 0;
  setText($('#c3-notes'), `${list.length} arrow${list.length === 1 ? '' : 's'} on a grid ${n} across${dim === 3 ? ` (${n} × ${n} × ${n})` : ''}${undef ? `; no arrow at ${undef} point${undef === 1 ? '' : 's'}, where the field is not defined` : ''}. ${style === 'prop' ? `Lengths are proportional to |F|; the longest arrow is |F| ≈ ${sig(max, 3)}.` : 'All arrows are the same length: only colour shows |F|.'}${view.isFallback ? ' Drawn without WebGL, as lines.' : ''}`);
  setText($('#c3-style-read'), style === 'prop' ? 'Arrow lengths are proportional to |F|' : 'All arrows are drawn the same length');
  view.describe();
}

// flow lines from a spread of seeds, each bounded; the probe's own line is drawn thicker
function drawLines() {
  if (!showLines || !fld) { view.remove('lines'); view.remove('probeline'); setText($('#c3-line'), showLines ? '' : 'Flow lines are not drawn.'); return; }
  const B = box(), seeds = [];
  const k = dim === 2 ? 4 : 3;
  for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) {
    const u = B.x[0] + ((i + 0.5) / k) * (B.x[1] - B.x[0]), v = B.y[0] + ((j + 0.5) / k) * (B.y[1] - B.y[0]);
    if (dim === 2) seeds.push([u, v]); else for (let m = 0; m < 2; m++) seeds.push([u, v, B.z[0] + ((m + 0.5) / 2) * (B.z[1] - B.z[0])]);
  }
  const paths = [];
  for (const s of seeds) {
    const t = flowThrough(fld, s, { box: B, maxLength: 9, maxSteps: 900 });
    if (t.points.length > 2) paths.push(t.points.map((p) => (dim === 2 ? [p[0], p[1], 0] : p)));
  }
  view.set('lines', Object.assign(polylines(paths, { color: hex('#2563EB') }), { width: 1.5 }));
  const own = flowThrough(fld, probeNums().concat(dim === 2 ? [] : []), { box: B, maxLength: 12, maxSteps: 1200 });
  lineInfo = own;
  if (own.points.length > 2) view.set('probeline', Object.assign(polylines([own.points.map((p) => (dim === 2 ? [p[0], p[1], 0] : p))], { color: hex('#1D4ED8') }), { width: 3.5 }));
  else view.remove('probeline');
  const why = (s) => ({ closed: 'it came back to where it started: a closed orbit', rest: 'it reached a stationary point', box: 'it reached the edge of the box', domain: 'it reached a place where the field is not defined', undefinedField: 'the field is not defined at the probe', steps: 'it reached the step limit', length: 'it reached the length limit', unstable: 'the step could not be made small enough', cancelled: 'it was stopped' }[s] || s);
  setText($('#c3-line'), own.points.length > 2
    ? (own.forward.stop === 'closed'
      ? `A closed orbit, of length ${sig(own.forward.length, 4)}: the flow line comes back to where it started.`
      : `Length ${sig(own.length, 4)} in all. Backwards ${why(own.back.stop)}; forwards ${why(own.forward.stop)}.`)
    : `Not drawn: ${why(own.forward.stop)}.`);
}

// ---------------------------------------------------------------- the readouts
function readouts() {
  if (!fld) return;
  const pt = pointObj(), P = probeNums();
  const v = fld.comps.map((c) => valueOfExpr(fld, c, pt));
  setText($('#c3-Fv'), v.every(isNumber)
    ? `(${v.map((r) => (r.kind === 'exact' ? r.text : `≈ ${sig(r.value, 5)}`)).join(', ')})`
    : `Not defined at this point: ${describeResult(v.find((r) => !isNumber(r)))}`);
  const F = fld.F(P);
  setText($('#c3-Fl'), F ? `≈ ${sig(Math.hypot(...F), 5)}` : '—');

  const dz = vanishes(fld.div, fld.variables), cz = fld.planar ? vanishes(fld.curl, fld.variables) : null;
  const dv = valueOfExpr(fld, fld.div, pt);
  setText($('#c3-div'), `${S.pretty(fld.div.expr)} — here ${isNumber(dv) ? (dv.kind === 'exact' ? dv.text : `≈ ${sig(dv.value, 5)}`) : 'not defined'}. ${everywhere(dz, 'The divergence')}`);
  setText($('#c3-curl-name'), fld.planar ? 'curl F (the one number ∂Q/∂x − ∂P/∂y)' : 'curl F');
  if (fld.planar) {
    const cv = valueOfExpr(fld, fld.curl, pt);
    setText($('#c3-curl'), `${S.pretty(fld.curl.expr)} — here ${isNumber(cv) ? (cv.kind === 'exact' ? cv.text : `≈ ${sig(cv.value, 5)}`) : 'not defined'}. ${everywhere(cz, 'The curl')}`);
  } else {
    const cs = fld.curl.map((E) => valueOfExpr(fld, E, pt));
    const zs = fld.curl.map((E) => vanishes(E, fld.variables));
    const allZero = zs.every((z) => z.kind === 'zero');
    setText($('#c3-curl'), `(${fld.curl.map((E) => S.pretty(E.expr)).join(', ')}) — here ${cs.every(isNumber) ? `(${cs.map((r) => (r.kind === 'exact' ? r.text : `≈ ${sig(r.value, 5)}`)).join(', ')})` : 'not defined'}. ${allZero ? 'Every component is 0 everywhere, proved exactly.' : zs.some((z) => z.kind === 'unresolved') ? 'Whether every component is 0 everywhere could not be settled exactly here.' : 'It is not 0 everywhere.'}`);
  }
  jacobian(pt);
  view && view.handles([{ id: 'probe', label: 'Probe', position: dim === 2 ? [P[0], P[1], 0] : P, step: 0.25, color: '#C2410C',
    onMove: (q) => {
      const B = box();
      const r = [0, 1, 2].map((i) => { const name = SPACE[i]; const lim = B[name]; return Math.max(lim[0], Math.min(lim[1], Math.round(q[i] * 4) / 4)); });
      probe = r.map((x) => dec(x, 2));
      if (dim === 2) probe[2] = '0';
      $('#c3-px').value = probe[0]; $('#c3-py').value = probe[1]; if ($('#c3-pz')) $('#c3-pz').value = probe[2];
      queueMicrotask(() => { fromPreset = false; readouts(); drawLines(); writeHash({ d: String(dim), f: srcs.join('|'), p: probe.slice(0, dim).join(','), s: style, n: String(gridN) }); check && check({}, true); });
      return dim === 2 ? [r[0], r[1], 0] : r;
    } }]);
  view && view.describe();
}

const everywhere = (z, what) => (!z ? '' : z.kind === 'zero' ? `${what} is 0 everywhere, proved exactly: ${z.how}.` : z.kind === 'nonzero' ? `${what} is not 0 everywhere (${z.how}).` : `Whether ${what.toLowerCase()} is 0 everywhere could not be settled exactly here: ${z.how}.`);

function jacobian(pt) {
  const J = jacobianAt(fld, pt), { symmetric, antisymmetric } = parts(fld);
  const cell = (r) => (isNumber(r) ? (r.kind === 'exact' ? esc(r.text) : `≈ ${esc(sig(r.value, 4))}`) : '—');
  const names = vars();
  let html = `<table class="c3-table"><caption>J at the probe, with J<sub>ij</sub> = ∂F<sub>i</sub>/∂${esc(names[0])}…</caption><tbody>`;
  for (let i = 0; i < names.length; i++) html += `<tr>${J[i].map((r) => `<td>${cell(r)}</td>`).join('')}</tr>`;
  html += '</tbody></table>';
  html += `<p class="la-help">As formulas: ${fld.jac.map((row, i) => row.map((E, j) => `∂F<sub>${i + 1}</sub>/∂${esc(names[j])} = ${esc(S.pretty(E.expr))}`).join(', ')).join('; ')}.</p>`;
  html += `<p class="la-help">Symmetric part (J + Jᵀ)/2, which stretches and shears: ${symmetric.map((row) => `(${row.map((e) => esc(S.pretty(e))).join(', ')})`).join(' ')}. Antisymmetric part (J − Jᵀ)/2, which turns: ${antisymmetric.map((row) => `(${row.map((e) => esc(S.pretty(e))).join(', ')})`).join(' ')}.</p>`;
  $('#c3-jac').innerHTML = html;
  setText($('#c3-jac-note'), fld.planar
    ? 'The divergence is the trace of J, and the curl is twice the entry above the diagonal of the antisymmetric part. The same matrix, read as a change of area, is Linearia’s determinant.'
    : 'The divergence is the trace of J. The curl’s three components are twice the three entries above the diagonal of the antisymmetric part, in the order (2,3), (3,1), (1,2).');
}

// ---------------------------------------------------------------- the page
function describe() {
  if (!fld) return 'The field could not be read, so nothing is drawn.';
  return `The vector field F = (${fld.comps.map((c) => S.pretty(c.expr)).join(', ')}) ${dim === 2 ? 'in the plane' : 'in space'}, drawn as arrows on a grid from −2 to 2 in each direction. ${$('#c3-notes').textContent} ${showLines ? 'Blue curves are flow lines, which follow the field; the probe’s own flow line is drawn thicker.' : ''} The probe is at (${probe.slice(0, dim).join(', ')}).`;
}

async function start() {
  view = await explorerView($('#c3-view'), { bounds: box(), label: 'A vector field with its flow lines', describe, axisNames: dim === 2 ? ['x', 'y', ''] : ['x', 'y', 'z'] });
  view.on('backend', () => { if (fld) draw(); });
}

function setDimension(d, { byLearner = true } = {}) {
  dim = d;
  $('#c3-Rwrap').hidden = d === 2; $('#c3-pzwrap').hidden = d === 2;
  if (d === 2) probe[2] = '0';
  view = view.reset({ bounds: box(), label: 'A vector field with its flow lines', describe, axisNames: d === 2 ? ['x', 'y', ''] : ['x', 'y', 'z'] });
  readField({ byLearner });
}

function usePreset(p) {
  fromPreset = true; preset = p;
  if (p.dim !== dim) { dim = p.dim; $('#c3-dim').value = String(dim); $('#c3-Rwrap').hidden = dim === 2; $('#c3-pzwrap').hidden = dim === 2; view = view.reset({ bounds: box(), label: 'A vector field with its flow lines', describe, axisNames: dim === 2 ? ['x', 'y', ''] : ['x', 'y', 'z'] }); }
  $('#c3-P').value = p.F[0]; $('#c3-Q').value = p.F[1]; $('#c3-R').value = p.F[2] || '0';
  readField({ byLearner: false });
  announce(`${p.name}. ${p.note}`);
  setText($('#c3-F-read'), `Read as F = (${fld ? fld.comps.map((c) => S.pretty(c.expr)).join(', ') : p.F.join(', ')}). ${p.note}`);
}

await start();
chips($('#c3-presets'), PRESETS, usePreset);
for (const id of ['#c3-P', '#c3-Q', '#c3-R']) $(id).addEventListener('change', () => { fromPreset = false; readField({ byLearner: true }); });
$('#c3-dim').addEventListener('change', (e) => setDimension(e.target.value === '3' ? 3 : 2));
$('#c3-style').addEventListener('change', (e) => { style = e.target.value === 'unit' ? 'unit' : 'prop'; draw(); writeHash({ d: String(dim), f: srcs.join('|'), p: probe.slice(0, dim).join(','), s: style, n: String(gridN) }); });
$('#c3-n').addEventListener('input', (e) => { gridN = Math.max(4, Math.min(17, +e.target.value || 9)); setText($('#c3-n-read'), String(gridN)); draw(); });
$('#c3-show-lines').addEventListener('change', (e) => { showLines = e.target.checked; drawLines(); view.describe(); });
for (const [id, i] of [['#c3-px', 0], ['#c3-py', 1], ['#c3-pz', 2]]) {
  $(id).addEventListener('change', () => {
    const t = $(id).value.trim();
    if (!Number.isFinite(numberOf(t))) { setText($('#c3-p-msg'), 'The probe’s coordinates must be numbers (1/2, pi/4, −0.75 are all fine).'); $(id).setAttribute('aria-invalid', 'true'); return; }
    $(id).removeAttribute('aria-invalid'); setText($('#c3-p-msg'), '');
    probe[i] = t; fromPreset = false; readouts(); drawLines();
    writeHash({ d: String(dim), f: srcs.join('|'), p: probe.slice(0, dim).join(','), s: style, n: String(gridN) });
    check && check({}, true);
  });
}
$('#c3-ab-go').addEventListener('click', () => {
  const a = $('#c3-a').value.trim() || '0', b = $('#c3-b').value.trim() || '0';
  if (!Number.isFinite(numberOf(a)) || !Number.isFinite(numberOf(b))) { setText($('#c3-ab-msg'), 'a and b must be numbers.'); return; }
  setText($('#c3-ab-msg'), `div F = 2a = ${sig(2 * numberOf(a), 4)} and curl F = 2b = ${sig(2 * numberOf(b), 4)}, everywhere.`);
  if (dim !== 2) { dim = 2; $('#c3-dim').value = '2'; $('#c3-Rwrap').hidden = true; $('#c3-pzwrap').hidden = true; view = view.reset({ bounds: box(), label: 'A vector field with its flow lines', describe, axisNames: ['x', 'y', ''] }); }
  $('#c3-P').value = `(${a})*x - (${b})*y`; $('#c3-Q').value = `(${b})*x + (${a})*y`;
  fromPreset = false; readField({ byLearner: true });
});
linkButton($('#c3-link'), $('#c3-link-status'));

// ---------------------------------------------------------------- the link the page was opened with
const H = readHash();
if (H.get('d') === '3') { dim = 3; $('#c3-dim').value = '3'; $('#c3-Rwrap').hidden = false; $('#c3-pzwrap').hidden = false; view = view.reset({ bounds: box(), label: 'A vector field with its flow lines', describe, axisNames: ['x', 'y', 'z'] }); }
if (H.get('f')) {
  const list = H.get('f').split('|').slice(0, 3).map((t) => t.slice(0, 120));
  if (list.length >= dim) { $('#c3-P').value = list[0]; $('#c3-Q').value = list[1]; if (list[2]) $('#c3-R').value = list[2]; fromPreset = true; }
}
if (H.get('p')) { const ps = H.get('p').split(',').slice(0, 3); ps.forEach((t, i) => { if (Number.isFinite(numberOf(t))) probe[i] = t; }); $('#c3-px').value = probe[0]; $('#c3-py').value = probe[1]; $('#c3-pz').value = probe[2]; }
if (H.get('s') === 'unit') { style = 'unit'; $('#c3-style').value = 'unit'; }
if (H.get('n') && /^\d{1,2}$/.test(H.get('n'))) { gridN = Math.max(4, Math.min(17, +H.get('n'))); $('#c3-n').value = String(gridN); setText($('#c3-n-read'), String(gridN)); }

readField({ byLearner: false });

check = await setupInvestigations('vector-fields', [
  { id: 'spin-no-spread', title: 'Turn without spreading', when: () => !fromPreset && fld && fld.planar && vanishes(fld.div, fld.variables).kind === 'zero' && vanishes(fld.curl, fld.variables).kind === 'nonzero' },
  { id: 'spread-no-spin', title: 'Spread without turning', when: () => !fromPreset && fld && fld.planar && vanishes(fld.curl, fld.variables).kind === 'zero' && vanishes(fld.div, fld.variables).kind === 'nonzero' },
  { id: 'straight-but-turning', title: 'Straight flow lines, and still turning', when: () => !fromPreset && fld && fld.planar && vanishes(fld.curl, fld.variables).kind === 'nonzero' && straightLines() },
]);
// flow lines are straight when the probe's own line keeps one direction from end to end
function straightLines() {
  if (!lineInfo || lineInfo.points.length < 6) return false;
  const pts = lineInfo.points, a = pts[0], b = pts[pts.length - 1];
  const d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(...d);
  if (L < 1e-6) return false;
  return pts.every((p) => Math.abs((p[0] - a[0]) * d[1] - (p[1] - a[1]) * d[0]) / L < 1e-3);
}
check({}, false);

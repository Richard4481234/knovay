// Reference page: a vector field with divergence and curl (Milestone 3A.0, developer only).
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { describe as describeResult, isNumber, sig } from '../calc/result.js';
import { sampleField } from '../calc/sample.js';
import { arrows, arrowLines, hex, ramp } from '../view3d/meshes.js';
import { $, view3d, dec, setText } from './devlab.js';

const BOUNDS = { x: [-2, 2], y: [-2, 2], z: [-2, 2] }, V = ['x', 'y', 'z'];
const PRESETS = [[['-y', 'x', '0.3'], 'Rotation with lift'], [['x', 'y', 'z'], 'Source'], [['x/(x^2+y^2+z^2)^(3/2)', 'y/(x^2+y^2+z^2)^(3/2)', 'z/(x^2+y^2+z^2)^(3/2)'], 'Inverse square'], [['y', '0', '0'], 'Shear'], [['-y/(x^2+y^2)', 'x/(x^2+y^2)', '0'], 'Vortex (undefined on the z-axis)']];
let comps = null, field = null, probe = ['0.5', '0.5', '0.5'], mode = 'prop';
const view = await view3d($('#c3-view'), { bounds: BOUNDS, label: 'A vector field in space', describe });
view.on('backend', () => { if (comps) draw(); });

function read() {
  try {
    comps = ['#c3-P', '#c3-Q', '#c3-R'].map((id) => S.fromText($(id).value, V));
    const fs = comps.map((c) => S.compileFloat(c)); field = (p) => fs.map((g) => g(p));
    $('#c3-msg').textContent = ''; draw();
  } catch (e) { $('#c3-msg').textContent = e.message; }
}
function draw() {
  const n = view.detail.arrowsPerSide, s = sampleField(field, BOUNDS, n);
  const max = s.maxLength || 1, list = s.arrows.map((a) => (mode === 'prop' ? a : { ...a, vector: a.vector.map((c) => c * (s.maxLength && a.length ? (max / a.length) : 1) * 0.85) }));
  const style = mode === 'prop' ? { color: hex('#12305A') } : { colorOf: (i) => ramp(Math.sqrt(list[i].length / max)) };
  view.set('field', view.detail.lines ? Object.assign(arrowLines(list, style), { width: 2 }) : arrows(list, style));   // lines without WebGL: same lengths, directions and colours
  setText($('#c3-scale'), `${s.arrows.length} arrows on an ${n} × ${n} × ${n} grid${view.isFallback ? ' (fewer, and drawn as lines, because this view is drawn without WebGL)' : ''}. ${mode === 'prop' ? `Lengths are proportional to |F|: the longest, |F| ≈ ${sig(s.maxLength, 3)}, is drawn ${sig(0.9 * 4 / (n - 1), 2)} units long.` : `All arrows have the same length; colour shows |F|, from dark blue (small) to gold (largest, ≈ ${sig(s.maxLength, 3)}).`}${s.undefinedPoints ? ` ${s.undefinedPoints} grid point${s.undefinedPoints === 1 ? ' has' : 's have'} no arrow because F is undefined there.` : ''}`);
  probeAt();
}
function probeAt() {
  const pt = { x: probe[0], y: probe[1], z: probe[2] }, P = probe.map(Number);
  setText($('#c3-p'), `(${probe.join(', ')})`);
  const vals = comps.map((c) => valueAt(c, pt));
  setText($('#c3-Fv'), vals.every(isNumber) ? `(${vals.map((r) => (r.kind === 'exact' ? r.text : `≈ ${sig(r.value)}`)).join(', ')})` : `undefined here: ${describeResult(vals.find((r) => !isNumber(r)))}`);
  const d = (i, v) => S.derivative(comps[i], v);
  const div = { expr: S.add(d(0, 'x').expr, d(1, 'y').expr, d(2, 'z').expr), conditions: S.mergeConditions(...comps.map((c) => c.conditions), d(0, 'x').conditions, d(1, 'y').conditions, d(2, 'z').conditions), variables: V, formulaOnly: true };
  setText($('#c3-div'), `${S.pretty(div.expr)}; here ${describeResult(valueAt(div, pt))}`);
  const curlE = [S.sub(d(2, 'y').expr, d(1, 'z').expr), S.sub(d(0, 'z').expr, d(2, 'x').expr), S.sub(d(1, 'x').expr, d(0, 'y').expr)];
  const conds = S.mergeConditions(...comps.map((c) => c.conditions), ...curlE.map((e) => S.domain(e)));
  const cv = curlE.map((e) => valueAt({ expr: e, conditions: conds, variables: V, formulaOnly: true }, pt));
  setText($('#c3-curl'), `(${curlE.map(S.pretty).join(', ')}); here ${cv.every(isNumber) ? `(${cv.map((r) => (r.kind === 'exact' ? r.text : `≈ ${sig(r.value)}`)).join(', ')})` : describeResult(cv.find((r) => !isNumber(r)))}`);
  view.handles([{ id: 'probe', label: 'Probe', position: P, step: 0.25, color: '#C2410C', onMove: (q) => {
    const r = q.map((x, i) => Math.max(BOUNDS[V[i]][0], Math.min(BOUNDS[V[i]][1], Math.round(x * 4) / 4)));
    probe = r.map((x) => dec(x)); queueMicrotask(probeAt); return r;
  } }]);
  view.describe();
}
function describe() { return comps ? `The vector field F = (${comps.map((c) => S.pretty(c.expr)).join(', ')}) drawn as arrows on a grid from −2 to 2 in each direction. ${$('#c3-scale').textContent} At the probe (${probe.join(', ')}), F = ${$('#c3-Fv').textContent}.` : ''; }
const presets = $('#c3-presets');
for (const [F, name] of PRESETS) { const b = document.createElement('button'); b.type = 'button'; b.className = 'la-chip'; b.textContent = name; b.addEventListener('click', () => { ['#c3-P', '#c3-Q', '#c3-R'].forEach((id, i) => { $(id).value = F[i]; }); read(); }); presets.append(b); }
for (const id of ['#c3-P', '#c3-Q', '#c3-R']) $(id).addEventListener('change', read);
$('#c3-len').addEventListener('change', (e) => { mode = e.target.value; draw(); });
read();

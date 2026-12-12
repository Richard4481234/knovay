// Reference page: a space curve with its frame, curvature, torsion and length (Milestone 3A.0, developer only).
import * as S from '../calc/sym.js';
import { curve, at, frame, length } from '../calc/curves.js';
import { coordinate } from '../calc/evaluate.js';
import { describe as describeResult, sig } from '../calc/result.js';
import { sampleCurve } from '../calc/sample.js';
import { tubes, arrows, arrowLines, polylines, hex } from '../view3d/meshes.js';
import { $, view3d, dec, setText } from './devlab.js';

const BOUNDS = { x: [-3, 3], y: [-3, 3], z: [-1, 3.5] };
const PRESETS = [[['cos(t)', 'sin(t)', 't/4'], ['0', '4pi'], 'Helix'], [['t', 't^2', 't^3'], ['-1.2', '1.2'], 'Twisted cubic'], [['(2 + cos(3t))cos(2t)', '(2 + cos(3t))sin(2t)', 'sin(3t)'], ['0', '2pi'], 'Trefoil knot'], [['cos(t)', 'sin(t)', '1 - sin(t)'], ['0', '2pi'], 'Cylinder meets plane'], [['t^2', 't^3', '0'], ['-1.2', '1.2'], 'A cusp'], [['t', '2t', '3t'], ['-1', '1'], 'A line']];
let C = null, range = [0, 4 * Math.PI], t = 1;
const view = await view3d($('#c3-view'), { bounds: BOUNDS, label: 'A curve in space with its moving frame', describe });
view.on('backend', () => { if (C) draw(); });

function read() {
  try {
    C = curve([$('#c3-x').value, $('#c3-y').value, $('#c3-z').value]);
    const a = coordinate($('#c3-a').value.trim()), b = coordinate($('#c3-b').value.trim());
    if (a.error || b.error) throw new Error(`The interval: ${a.error || b.error}`);
    const A = a.node ? S.toFloat(a.node, {}) : a.float, B = b.node ? S.toFloat(b.node, {}) : b.float;
    if (!(B > A)) throw new Error('The interval needs “from” smaller than “to”.');
    range = [A, B]; $('#c3-msg').textContent = '';
    const slider = $('#c3-t'); slider.min = String(Math.ceil(A * 20) / 20); slider.max = String(Math.floor(B * 20) / 20);
    t = Math.min(Math.max(t, +slider.min), +slider.max); slider.value = String(t);
    draw();
  } catch (e) { $('#c3-msg').textContent = e.message; }
}
function draw() {
  const pieces = sampleCurve(C.r, range, { scale: 3, box: BOUNDS, maxChord: view.detail.curveChord, conditions: C.conditions, param: C.param });
  // without WebGL: a line with a white edge, so where the curve crosses itself the strand in front shows (as far as
  // sorting by depth can tell); the page says so
  view.set('curve', view.detail.lines ? Object.assign(polylines(pieces, { color: hex('#0A6E52') }), { width: 3, halo: true }) : tubes(pieces, { radius: 0.035, sides: view.detail.tubeSides, color: hex('#0A6E52') }));
  const notes = [];
  if (pieces.length > 1) notes.push(`The curve is drawn in ${pieces.length} pieces: between them it is undefined somewhere, or leaves the window.`);
  if (pieces.unresolved) notes.push(`${pieces.unresolved} short stretch${pieces.unresolved === 1 ? '' : 'es'} could not be shown to be defined throughout and ${pieces.unresolved === 1 ? 'is' : 'are'} not drawn.`);
  if (pieces.outside) notes.push('Parts outside the window are not drawn.');
  if (view.detail.lines) notes.push('Drawn without WebGL: the curve is a line with a white edge, so where it crosses itself the strand in front shows a gap in the one behind; the frame arrows are lines.');
  setText($('#c3-notes'), notes.join(' '));
  const L = length(C, range[0], range[1]);
  setText($('#c3-len'), describeResult(L));
  setText($('#c3-low'), L.lowerBound ? `at least ${sig(L.lowerBound.value)} (the inscribed polygon with ${L.lowerBound.chords} chords: a guaranteed lower bound, up to floating-point rounding)` : '—');
  point();
}
function point() {
  const tt = dec(t), p = C.r(t), inv = at(C, tt);
  setText($('#c3-t-out'), tt);
  setText($('#c3-r'), p.every(Number.isFinite) ? `(${p.map((x) => sig(x, 4)).join(', ')})` : 'undefined at this t');
  setText($('#c3-speed'), describeResult(inv.speed)); setText($('#c3-kappa'), describeResult(inv.curvature)); setText($('#c3-tau'), describeResult(inv.torsion));
  const fr = frame(C, t), list = [];
  if (fr && p.every(Number.isFinite)) {
    list.push({ origin: p, vector: fr.T.map((x) => x * 0.8), color: hex('#C2410C') });
    if (fr.N) list.push({ origin: p, vector: fr.N.map((x) => x * 0.8), color: hex('#1D4ED8') }, { origin: p, vector: fr.B.map((x) => x * 0.8), color: hex('#7E22CE') });
    view.set('frame', view.detail.lines ? Object.assign(arrowLines(list, { colorOf: (i) => list[i].color }), { width: 2.5 }) : arrows(list, { colorOf: (i) => list[i].color }));
    view.labels([{ position: p.map((x, i) => x + fr.T[i] * 0.9), text: 'T' }, ...(fr.N ? [{ position: p.map((x, i) => x + fr.N[i] * 0.9), text: 'N' }, { position: p.map((x, i) => x + fr.B[i] * 0.9), text: 'B' }] : [])]);
  } else { view.remove('frame'); view.labels([]); }
  view.describe();
}
function describe() { return C ? `The curve r(t) = (${C.comps.map((c) => S.pretty(c.expr)).join(', ')}) for t from ${dec(range[0])} to ${dec(range[1])}, drawn as a green tube. At t = ${dec(t)} the arrows show the tangent T, the normal N and the binormal B. Curvature ${$('#c3-kappa').textContent}.` : ''; }

const presets = $('#c3-presets');
for (const [r, [a, b], name] of PRESETS) { const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'la-chip'; btn.textContent = name; btn.addEventListener('click', () => { ['#c3-x', '#c3-y', '#c3-z'].forEach((id, i) => { $(id).value = r[i]; }); $('#c3-a').value = a; $('#c3-b').value = b; read(); }); presets.append(btn); }
for (const id of ['#c3-x', '#c3-y', '#c3-z', '#c3-a', '#c3-b']) $(id).addEventListener('change', read);
$('#c3-t').addEventListener('input', (e) => { t = +e.target.value; point(); });
read();

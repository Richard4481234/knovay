// Reference page: a surface z = f(x, y) (Milestone 3A.0, developer only).
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { describe as describeResult } from '../calc/result.js';
import { sampleGraph } from '../calc/sample.js';
import { gridSurface, ramp } from '../view3d/meshes.js';
import { readFragment, writeFragment } from '../calc/link.js';
import { $, expressionInput, show, view3d, snap, dec, setText } from './devlab.js';

const BOUNDS = { x: [-3, 3], y: [-3, 3], z: [-4, 4] };
const PRESETS = [['sin(x) cos(y)', 'Ripples'], ['4 - x^2 - y^2', 'Paraboloid'], ['(x^2 - y^2)/3', 'Saddle'], ['sqrt(x^2 + y^2)', 'Cone'], ['1/(x^2 + y^2)', 'A hole at the origin'], ['ln(x - y)', 'Defined on a half-plane'], ['sqrt(9 - x^2 - y^2)', 'A hemisphere'], ['tan(x)', 'Asymptotes']];
let F = null, f = null, probe = [0.5, 0.5], detail = null, grid = null;

const view = await view3d($('#c3-view'), { bounds: BOUNDS, label: 'Surface z = f(x, y)', describe });
view.on('pick', ({ point }) => moveProbe([point[0], point[1]]));
view.on('backend', () => { if (F) draw(); });   // a fallback redraws with a lighter mesh

function draw() {
  grid = sampleGraph(f, BOUNDS, detail || view.detail.surface, { zWindow: BOUNDS.z });
  const zmin = BOUNDS.z[0], zmax = BOUNDS.z[1];
  view.set('surface', gridSurface(grid, { color: (p) => ramp((p[2] - zmin) / (zmax - zmin)) }), { pickable: true });
  const notes = [];
  if (grid.undefinedCells) notes.push(`${grid.undefinedCells} cells are not drawn because f is undefined in them`);
  if (grid.broken) notes.push(`${grid.broken} cells are not drawn because f jumps across them`);
  if (grid.clipped) notes.push(`${grid.clipped} cells are outside the window −4 ≤ z ≤ 4 and are not drawn`);
  setText($('#c3-notes'), notes.length ? notes.join('; ') + '. The picture samples f, so a feature narrower than a cell can be missed; the values beside it are computed directly.' : 'Every cell is drawn.');
  updateProbe(); view.describe();
}
function moveProbe([x, y]) {
  const p = [Math.max(-3, Math.min(3, snap(x))), Math.max(-3, Math.min(3, snap(y)))];
  const z = f(p); if (!Number.isFinite(z)) { view.say('f is not defined there, so the probe stays where it was.'); return null; }
  probe = p; updateProbe(); if (F) share(); return [p[0], p[1], z];
}
function updateProbe() {
  const z = f(probe), pt = { x: dec(probe[0]), y: dec(probe[1]) };
  view.handles(Number.isFinite(z) ? [{ id: 'probe', label: 'Probe', position: [probe[0], probe[1], Math.max(-4, Math.min(4, z))], step: 0.05, color: '#C2410C', onMove: (q) => moveProbe(q) }] : []);
  setText($('#c3-p'), `(${pt.x}, ${pt.y})`);
  show($('#c3-val'), valueAt(F, pt));
  for (const [v, id] of [['x', '#c3-fx'], ['y', '#c3-fy']]) {
    try { const D = S.derivative(F, v); $(id).textContent = `${S.pretty(D.expr)}; here ${describeResult(valueAt(D, pt))}`; }
    catch (e) { $(id).textContent = e.message; }
  }
}
function describe() {
  if (!F) return '';
  const g = grid || { undefinedCells: 0, broken: 0, clipped: 0 };
  return `The surface z = ${S.pretty(F.expr)} over x and y from −3 to 3, with height shown by colour (dark blue low, green, gold high) and by shading. The probe is at x = ${dec(probe[0])}, y = ${dec(probe[1])}. ${g.undefinedCells + g.broken + g.clipped ? `Parts are not drawn: ${g.undefinedCells} undefined, ${g.broken} across a jump, ${g.clipped} outside the window.` : ''}`;
}

const presets = $('#c3-presets');
for (const [src, name] of PRESETS) { const b = document.createElement('button'); b.type = 'button'; b.className = 'la-chip'; b.textContent = name; b.addEventListener('click', () => input.set(src)); presets.append(b); }
$('#c3-detail').addEventListener('change', (e) => { detail = +e.target.value || null; draw(); });
// A shared link (#f=…&p=x,y) is untrusted: it is read by the safe reader and refused with a message if invalid.
const link = readFragment(location.hash, { variables: ['x', 'y'] });
if (link.f) $('#c3-f').value = link.f.source;
if (link.p) probe = link.p.map(Number);
const input = expressionInput($('#c3-f'), { variables: ['x', 'y'], msg: $('#c3-f-msg'), readAs: $('#c3-f-read'), conditions: $('#c3-f-cond'), onChange: (G) => { F = G; f = S.compileFloat(G); draw(); share(); } });
if (link.errors.length) $('#c3-f-msg').textContent = link.errors.join(' ');   // after the first reading, which clears the message
function share() { try { history.replaceState(null, '', writeFragment({ f: F.source, p: [dec(probe[0]), dec(probe[1])] })); } catch (e) { /* not essential */ } }


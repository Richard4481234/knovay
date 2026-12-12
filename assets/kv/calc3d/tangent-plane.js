// Reference page: a surface and its tangent plane (Milestone 3A.0, developer only).
import * as S from '../calc/sym.js';
import { valueAt, coordinate } from '../calc/evaluate.js';
import { describe as describeResult, isNumber } from '../calc/result.js';
import { sampleGraph } from '../calc/sample.js';
import { gridSurface, patch, ramp } from '../view3d/meshes.js';
import { $, expressionInput, view3d, snap, dec, setText } from './devlab.js';

const BOUNDS = { x: [-2, 2], y: [-2, 2], z: [-2, 2] };
let F = null, f = null, Fx = null, Fy = null, at = ['0.6', '0.5'];
// From the default camera the tangent plane at (0.6, 0.5) is seen exactly edge-on, so this page looks from the other side.
const view = await view3d($('#c3-view'), { bounds: BOUNDS, label: 'A surface and its tangent plane', describe, camera: { yaw: 0.6, pitch: -0.45 } });

view.on('backend', () => { if (F) { surface(); plane(); } });
function surface() {
  const grid = sampleGraph(f, BOUNDS, view.detail.surface, { zWindow: BOUNDS.z, domain: F });
  view.set('surface', gridSurface(grid, { color: (p) => ramp((p[2] + 2) / 4) }));
}
function plane() {
  const pt = { x: at[0], y: at[1] };
  const r0 = valueAt(F, pt), rx = valueAt(Fx, pt), ry = valueAt(Fy, pt);
  $('#c3-f0').textContent = describeResult(r0);
  $('#c3-fx').textContent = `${S.pretty(Fx.expr)}, here ${describeResult(rx)}`;
  $('#c3-fy').textContent = `${S.pretty(Fy.expr)}, here ${describeResult(ry)}`;
  if (![r0, rx, ry].every(isNumber)) { view.remove('plane'); view.handles([]); setText($('#c3-plane'), 'There is no tangent plane here: f or a partial derivative has no value at this point.'); return; }
  // The plane's equation, exact when all three numbers are: z = f0 + fx (x − a) + fy (y − b)
  const a = coordinate(at[0]).node || S.num(0), b = coordinate(at[1]).node || S.num(0);
  if ([r0, rx, ry].every((r) => r.kind === 'exact')) {
    const z = S.add(r0.node, S.mul(rx.node, S.sub(S.variable('x'), a)), S.mul(ry.node, S.sub(S.variable('y'), b)));
    setText($('#c3-plane'), `z = ${S.pretty(z)} (exact)`);
  } else setText($('#c3-plane'), `z ≈ ${r0.value.toPrecision(6)} + ${rx.value.toPrecision(6)}(x − ${at[0]}) + ${ry.value.toPrecision(6)}(y − ${at[1]})`);
  const A = S.toFloat(a, {}), B = S.toFloat(b, {});
  const u = [1.6, 0, 1.6 * rx.value], v = [0, 1.6, 1.6 * ry.value];
  view.set('plane', patch([A, B, r0.value], u, v, { color: [0.47, 0.63, 0.86], opacity: 0.72, n: 12 }));
  view.labels([{ position: [A, B, r0.value], text: 'P' }]);
  view.handles([{ id: 'p', label: 'Point of tangency P', position: [A, B, r0.value], step: 0.05, color: '#C2410C', onMove: (q) => {
    const x = Math.max(-2, Math.min(2, snap(q[0]))), y = Math.max(-2, Math.min(2, snap(q[1]))), z = f([x, y]);
    if (!Number.isFinite(z)) return null;
    at = [dec(x), dec(y)]; $('#c3-a').value = at[0]; $('#c3-b').value = at[1]; queueMicrotask(plane); return [x, y, z];
  } }]);
  const crossing = S.key(F.expr) === S.key(S.fromText('(x^2 - y^2)/3', ['x', 'y']).expr) ? ' For this saddle the plane meets the surface along two straight lines through P: look at where the colours change.' : '';
  setText($('#c3-note'), (view.isFallback ? 'Drawn without WebGL: where the plane crosses the surface, the picture may be inexact.' : 'Drawn with a depth buffer, so the crossing of plane and surface is exact up to the mesh.') + crossing);
  view.describe();
}
function describe() { return F ? `The surface z = ${S.pretty(F.expr)} and its tangent plane at x = ${at[0]}, y = ${at[1]}, drawn translucent blue. ${$('#c3-plane').textContent}` : ''; }
function readPoint() { at = [$('#c3-a').value.trim(), $('#c3-b').value.trim()]; plane(); }
$('#c3-a').addEventListener('change', readPoint); $('#c3-b').addEventListener('change', readPoint);
expressionInput($('#c3-f'), { variables: ['x', 'y'], msg: $('#c3-f-msg'), readAs: $('#c3-f-read'), onChange: (G) => { F = G; f = S.compileFloat(G); Fx = S.derivative(G, 'x'); Fy = S.derivative(G, 'y'); surface(); plane(); } });

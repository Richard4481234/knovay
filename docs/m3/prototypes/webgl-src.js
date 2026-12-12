// WebGL prototype with three.js (tree-shaken bundle). Same scene and camera as the SVG and Canvas prototypes.
import { WebGLRenderer, Scene, OrthographicCamera, Group, Mesh, BufferGeometry, BufferAttribute, MeshLambertMaterial,
  MeshBasicMaterial, DirectionalLight, AmbientLight, DoubleSide, LineSegments, LineBasicMaterial, InstancedMesh, ConeGeometry,
  Matrix4, Vector3, Quaternion, Color } from 'three';
import { surfaceGrid, tangentGrid, fieldArrows, project, shade } from './scene.js';

const q = new URLSearchParams(location.search), N = +(q.get('n') || 40), mode = q.get('scene') || 'surface', surf = q.get('surface') || 'wave', hybrid = q.has('hybrid');
const holder = document.getElementById('v');
let renderer;
try { renderer = new WebGLRenderer({ antialias: true, preserveDrawingBuffer: true }); } catch (e) { holder.textContent = 'WebGL is not available: ' + e.message; window.info = { renderer: 'webgl', error: String(e) }; window.ready = true; throw e; }
renderer.setPixelRatio(window.devicePixelRatio || 1); renderer.setSize(640, 640); renderer.setClearColor(0xffffff);
holder.appendChild(renderer.domElement);
renderer.domElement.setAttribute('role', 'img'); renderer.domElement.setAttribute('aria-label', 'Surface');
const scene = new Scene(), cam = new OrthographicCamera(-4.5, 4.5, 4.5, -4.5, -50, 50); cam.position.set(0, 0, 10);
const group = new Group(); group.matrixAutoUpdate = false; scene.add(group);
scene.add(new AmbientLight(0xffffff, 0.55)); const sun = new DirectionalLight(0xffffff, 0.9); sun.position.set(0.3, 0.6, 1); scene.add(sun);
let prims = 0;
if (mode === 'surface') {
  const g = surfaceGrid(surf, N), pos = new Float32Array(g.pts.length * 3), col = new Float32Array(g.pts.length * 3), idx = [];
  g.pts.forEach((p, i) => { pos.set(p, 3 * i); const c = shade(p[2], [0, 0, 1], 0, 0).map((x) => x / 255 / 1.0); col.set(c, 3 * i); });
  for (const [a, b, c, d] of g.quads) idx.push(a, b, c, a, c, d);
  const geo = new BufferGeometry(); geo.setAttribute('position', new BufferAttribute(pos, 3)); geo.setAttribute('color', new BufferAttribute(col, 3)); geo.setIndex(idx); geo.computeVertexNormals();
  group.add(new Mesh(geo, new MeshLambertMaterial({ vertexColors: true, side: DoubleSide })));
  prims = g.quads.length;
  if (q.get('plane')) {
    const t = tangentGrid(surf, 0.6, 0.5, Math.max(4, Math.round(N / 3))), tp = new Float32Array(t.pts.length * 3), ti = [];
    t.pts.forEach((p, i) => tp.set(p, 3 * i)); for (const [a, b, c, d] of t.quads) ti.push(a, b, c, a, c, d);
    const tg = new BufferGeometry(); tg.setAttribute('position', new BufferAttribute(tp, 3)); tg.setIndex(ti);
    group.add(new Mesh(tg, new MeshBasicMaterial({ color: 0x78a0dc, transparent: true, opacity: 0.75, side: DoubleSide, depthWrite: false })));
    prims += t.quads.length;
  }
} else {
  const arrows = fieldArrows(N), seg = new Float32Array(arrows.length * 6), segCol = new Float32Array(arrows.length * 6);
  const heads = new InstancedMesh(new ConeGeometry(0.06, 0.16, 10), new MeshLambertMaterial(), arrows.length);
  const m = new Matrix4(), up = new Vector3(0, 1, 0), qn = new Quaternion(), c = new Color();
  arrows.forEach(([p, v, mag], i) => {
    const e = p.map((x, k) => x + v[k]); seg.set([...p, ...e], 6 * i);
    const t = Math.min(1, mag / 3); c.setRGB((40 + 190 * t) / 255, (90 + 40 * t) / 255, (160 - 120 * t) / 255); segCol.set([c.r, c.g, c.b, c.r, c.g, c.b], 6 * i);
    qn.setFromUnitVectors(up, new Vector3(...v).normalize()); m.compose(new Vector3(...e), qn, new Vector3(1, 1, 1)); heads.setMatrixAt(i, m); heads.setColorAt(i, c);
  });
  const sg = new BufferGeometry(); sg.setAttribute('position', new BufferAttribute(seg, 3)); sg.setAttribute('color', new BufferAttribute(segCol, 3));
  group.add(new LineSegments(sg, new LineBasicMaterial({ vertexColors: true }))); group.add(heads); prims = arrows.length;
}
// hybrid: an SVG overlay for what must be text or focusable (axes and their labels), projected with the same camera
let overlay = null, ovEls = [];
if (hybrid) {
  overlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); overlay.setAttribute('viewBox', '-4.5 -4.5 9 9');
  overlay.style.cssText = 'position:absolute;left:0;top:0;width:640px;height:640px;pointer-events:none';
  holder.style.position = 'relative'; holder.appendChild(overlay);
  for (const [axis, v] of [['x', [3.5, 0, 0]], ['y', [0, 3.5, 0]], ['z', [0, 0, 2.2]]]) {
    const l = document.createElementNS(overlay.namespaceURI, 'line'), t = document.createElementNS(overlay.namespaceURI, 'text');
    l.setAttribute('stroke', '#333'); l.setAttribute('stroke-width', '0.02'); t.textContent = axis; t.setAttribute('font-size', '0.35'); overlay.append(l, t); ovEls.push([l, t, v]);
  }
}
window.renderAt = (yaw, pitch = -0.5) => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  group.matrix.set(cy, -sy, 0, 0, -sp * sy, -sp * cy, cp, 0, -cp * sy, -cp * cy, -sp, 0, 0, 0, 0, 1); group.matrixWorldNeedsUpdate = true;
  renderer.render(scene, cam);
  for (const [l, t, v] of ovEls) { const P = project(v, yaw, pitch); l.setAttribute('x1', 0); l.setAttribute('y1', 0); l.setAttribute('x2', P[0]); l.setAttribute('y2', -P[1]); t.setAttribute('x', P[0] * 1.08); t.setAttribute('y', -P[1] * 1.08); }
};
const gl = renderer.getContext(), dbg = gl.getExtension('WEBGL_debug_renderer_info');
window.info = { renderer: hybrid ? 'hybrid' : 'webgl', primitives: prims, gpu: dbg ? gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) : 'unknown', domNodes: () => document.getElementsByTagName('*').length };
window.renderAt(-0.6); window.ready = true;

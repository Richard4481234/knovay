// WebGL prototype with OGL (a small WebGL library): the surface scene only, same camera, to compare with three.js.
import { Renderer, Camera, Transform, Mesh, Program, Geometry, Mat4 } from 'ogl';
import { surfaceGrid, tangentGrid, project } from './scene.js';
const q = new URLSearchParams(location.search), N = +(q.get('n') || 40), surf = q.get('surface') || 'wave';
const renderer = new Renderer({ dpr: window.devicePixelRatio || 1, width: 640, height: 640, antialias: true, preserveDrawingBuffer: true });
const gl = renderer.gl; gl.clearColor(1, 1, 1, 1); document.getElementById('v').appendChild(gl.canvas);
gl.canvas.setAttribute('role', 'img'); gl.canvas.setAttribute('aria-label', 'Surface');
const cam = new Camera(gl, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: -50, far: 50 }); cam.position.z = 10;
const scene = new Transform(), group = new Transform(); group.setParent(scene);
const vert = `attribute vec3 position; attribute vec3 normal; attribute vec3 color; uniform mat4 modelViewMatrix; uniform mat4 projectionMatrix; uniform mat3 normalMatrix;
varying vec3 vN; varying vec3 vC; void main(){ vN = normalize(normalMatrix * normal); vC = color; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const frag = `precision highp float; varying vec3 vN; varying vec3 vC; uniform float uAlpha;
void main(){ float l = 0.55 + 0.45 * abs(dot(normalize(vN), normalize(vec3(0.3, 0.6, 1.0)))); gl_FragColor = vec4(vC * l, uAlpha); }`;
function meshOf(g, colorOf, alpha) {
  const pos = new Float32Array(g.pts.length * 3), nor = new Float32Array(g.pts.length * 3), col = new Float32Array(g.pts.length * 3), idx = [];
  g.pts.forEach((p, i) => { pos.set(p, 3 * i); nor.set(g.nrm ? g.nrm[i] : [0, 0, 1], 3 * i); col.set(colorOf(p), 3 * i); });
  for (const [a, b, c, d] of g.quads) idx.push(a, b, c, a, c, d);
  const geometry = new Geometry(gl, { position: { size: 3, data: pos }, normal: { size: 3, data: nor }, color: { size: 3, data: col }, index: { data: new Uint32Array(idx) } });
  const program = new Program(gl, { vertex: vert, fragment: frag, uniforms: { uAlpha: { value: alpha } }, cullFace: false, transparent: alpha < 1, depthWrite: alpha >= 1 });
  return new Mesh(gl, { geometry, program });
}
const ramp = (z) => { const t = Math.max(0, Math.min(1, (z + 1) / 2)); return [36 + 194 * t, 84 + 86 * t, 140 - 80 * t].map((x) => x / 255); };
const g = surfaceGrid(surf, N); meshOf(g, (p) => ramp(p[2]), 1).setParent(group);
let prims = g.quads.length;
if (q.get('plane')) { const t = tangentGrid(surf, 0.6, 0.5, Math.max(4, Math.round(N / 3))); meshOf(t, () => [0.47, 0.63, 0.86], 0.75).setParent(group); prims += t.quads.length; }
const M = new Mat4();
window.renderAt = (yaw, pitch = -0.5) => {
  const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  // column-major: the same rows as the three.js prototype
  M.set(cy, -sp * sy, -cp * sy, 0, -sy, -sp * cy, -cp * cy, 0, 0, cp, -sp, 0, 0, 0, 0, 1);
  group.matrix.copy(M); group.matrixAutoUpdate = false; group.worldMatrixNeedsUpdate = true;
  renderer.render({ scene, camera: cam });
};
window.info = { renderer: 'ogl', primitives: prims, domNodes: () => document.getElementsByTagName('*').length };
window.renderAt(-0.6); window.ready = true;

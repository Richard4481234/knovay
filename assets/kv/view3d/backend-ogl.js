// view3d drawing backend: WebGL through OGL 1.0.11 (vendored, Unlicense). It only uploads the CPU-built triangles
// and lines from meshes.js and draws them in the order the core gives; camera, picking, input and text are the core's.
import { Renderer, Program, Geometry, Mesh, Transform, Camera } from '../vendor/ogl/ogl-1.0.11.min.js';
import { MESH_VERT, MESH_FRAG, LINE_VERT, LINE_FRAG, rendererName } from './shaders.js';

export const NAME = 'ogl', VERSION = '1.0.11';

export function createBackend(canvas) {
  const renderer = new Renderer({ canvas, dpr: 1, alpha: false, antialias: true, premultipliedAlpha: false, preserveDrawingBuffer: false, autoClear: true, webgl: 2 });
  const gl = renderer.gl;
  if (!gl) throw new Error('WebGL is not available');
  gl.clearColor(1, 1, 1, 1);
  // surfaces sit a hair behind the lines drawn on them (mesh lines, curves on a surface), so the lines never flicker
  gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1, 2);
  const scene = new Transform(), camera = new Camera(gl), items = new Map();
  const uniforms = () => ({ uMVP: { value: new Float32Array(16) }, uRot: { value: new Float32Array(9) }, uAlpha: { value: 1 } });
  // One compiled program per kind of object (Milestone 3B, performance): triangles at a given opacity, or lines. Every
  // object in a frame has the same camera matrices and objects of one kind and opacity differ only in their buffers,
  // so they can share it; before, each new object compiled and linked its own shaders (several ms each in software
  // WebGL, on every slider step that rebuilds an object). The programs live as long as this backend.
  const programs = new Map();
  const programFor = (key, make) => { let pr = programs.get(key); if (!pr) { pr = make(); programs.set(key, pr); } return pr; };

  function add(id, obj) {
    remove(id);
    let mesh;
    if (obj.kind === 'triangles') {
      if (!obj.indices.length) { items.set(id, null); return; }
      const geometry = new Geometry(gl, { position: { size: 3, data: obj.positions }, normal: { size: 3, data: obj.normals }, color: { size: 3, data: obj.colors }, index: { data: obj.indices } });
      const transparent = obj.opacity < 1;
      const program = programFor(`t${obj.opacity}`, () => { const u = uniforms(); u.uAlpha.value = obj.opacity; return new Program(gl, { vertex: MESH_VERT, fragment: MESH_FRAG, uniforms: u, transparent, cullFace: null, depthTest: true, depthWrite: !transparent }); });
      mesh = new Mesh(gl, { geometry, program });
    } else {
      if (!obj.positions.length) { items.set(id, null); return; }
      const geometry = new Geometry(gl, { position: { size: 3, data: obj.positions }, color: { size: 3, data: obj.colors } });
      const program = programFor('lines', () => new Program(gl, { vertex: LINE_VERT, fragment: LINE_FRAG, uniforms: uniforms(), cullFace: null, depthTest: true, depthWrite: true }));
      mesh = new Mesh(gl, { geometry, program, mode: gl.LINES });
    }
    mesh.frustumCulled = false;
    items.set(id, mesh);
  }
  function remove(id) {
    const m = items.get(id); if (!m) { items.delete(id); return; }
    m.setParent(null); m.geometry.remove(); items.delete(id);   // the program is shared: removed in dispose
  }
  function render(vm, order) {
    // the scene holds exactly the meshes to draw, in the core's order (opaque first, then transparent back to front)
    while (scene.children.length) scene.children[0].setParent(null);
    for (const id of order) {
      const m = items.get(id); if (!m) continue;
      m.program.uniforms.uMVP.value.set(vm.mvp); m.program.uniforms.uRot.value.set(vm.rot);
      m.setParent(scene);
    }
    renderer.render({ scene, camera, sort: false, frustumCull: false });
  }
  function resize(w, h, dpr) { renderer.dpr = dpr; renderer.setSize(w, h); }
  function dispose() {
    for (const id of [...items.keys()]) remove(id);
    for (const pr of programs.values()) pr.remove(); programs.clear();
    const lose = gl.getExtension('WEBGL_lose_context'); if (lose) lose.loseContext();   // free the context at once
  }
  const info = () => ({ webgl: gl instanceof (window.WebGL2RenderingContext || Object) ? 2 : 1, renderer: rendererName(gl) });
  return { name: NAME, version: VERSION, gl, add, remove, render, resize, dispose, info };
}


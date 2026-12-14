// view3d drawing backend: WebGL through three.js 0.187.0 (vendored, MIT). Same shaders, same geometry and the same
// drawing order as the OGL backend, so the two can be compared on equal work.
import { WebGLRenderer, Scene, OrthographicCamera, BufferGeometry, BufferAttribute, Mesh, RawShaderMaterial, LineSegments, DoubleSide } from '../vendor/three/three-0.187.0.min.js';
import { MESH_VERT, MESH_FRAG, LINE_VERT, LINE_FRAG, rendererName } from './shaders.js';

export const NAME = 'three', VERSION = '0.187.0';

export function createBackend(canvas) {
  // three.js 0.187 needs WebGL 2; it throws when only WebGL 1 (or nothing) is available, and the core falls back.
  const renderer = new WebGLRenderer({ canvas, antialias: true, alpha: false, premultipliedAlpha: false, preserveDrawingBuffer: false });
  renderer.setClearColor(0xffffff, 1);
  renderer.sortObjects = false;   // draw in the scene's order, which the core sets
  const gl = renderer.getContext(), scene = new Scene(), camera = new OrthographicCamera(-1, 1, 1, -1, -10, 10), items = new Map();
  const uniforms = () => ({ uMVP: { value: new Float32Array(16) }, uRot: { value: new Float32Array(9) }, uAlpha: { value: 1 } });

  function add(id, obj) {
    remove(id);
    const g = new BufferGeometry();
    g.setAttribute('position', new BufferAttribute(obj.positions, 3));
    g.setAttribute('color', new BufferAttribute(obj.colors, 3));
    let m;
    if (obj.kind === 'triangles') {
      if (!obj.indices.length) { g.dispose(); items.set(id, null); return; }
      g.setAttribute('normal', new BufferAttribute(obj.normals, 3)); g.setIndex(new BufferAttribute(obj.indices, 1));
      const transparent = obj.opacity < 1, u = uniforms(); u.uAlpha.value = obj.opacity;
      m = new Mesh(g, new RawShaderMaterial({ vertexShader: MESH_VERT, fragmentShader: MESH_FRAG, uniforms: u, transparent, depthWrite: !transparent, side: DoubleSide, polygonOffset: true, polygonOffsetFactor: 1, polygonOffsetUnits: 2 }));
    } else {
      if (!obj.positions.length) { g.dispose(); items.set(id, null); return; }
      m = new LineSegments(g, new RawShaderMaterial({ vertexShader: LINE_VERT, fragmentShader: LINE_FRAG, uniforms: uniforms() }));
    }
    m.frustumCulled = false; m.matrixAutoUpdate = false;
    items.set(id, m);
  }
  function remove(id) {
    const m = items.get(id); if (!m) { items.delete(id); return; }
    scene.remove(m); m.geometry.dispose(); m.material.dispose(); items.delete(id);
  }
  function render(vm, order) {
    scene.children.length = 0;
    for (const id of order) {
      const m = items.get(id); if (!m) continue;
      m.material.uniforms.uMVP.value.set(vm.mvp); m.material.uniforms.uRot.value.set(vm.rot);
      scene.children.push(m); m.parent = scene;
    }
    renderer.render(scene, camera);
  }
  function resize(w, h, dpr) { renderer.setPixelRatio(dpr); renderer.setSize(w, h, false); }
  function dispose() {
    for (const id of [...items.keys()]) remove(id);
    renderer.dispose(); renderer.forceContextLoss();
  }
  const info = () => ({ webgl: 2, renderer: rendererName(gl) });
  return { name: NAME, version: VERSION, gl, add, remove, render, resize, dispose, info };
}

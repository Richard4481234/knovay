// view3d: Knovay's turnable 3D view for surfaces, curves and fields (Milestone 3A.0).
//
// One small interface in front of a replaceable drawing backend (WebGL through OGL or three.js, or Canvas 2D). The
// core owns everything that must not depend on the library: the camera and its controls (mouse, touch, keyboard and
// buttons), text labels and draggable points (real HTML and SVG, so they are focusable and readable), picking a point
// on a surface, the description screen readers hear, when to draw, and what to do when WebGL is missing or lost.
//
//   const view = await createView3d(el, { bounds, label, describe, backend: 'auto' });
//   view.set('surface', gridSurface(grid, ...), { pickable: true });
//   view.labels([{ position: [1, 0, 0], text: 'P' }]);
//   view.handles([{ id: 'p', position, label: 'Point P', onMove: (p) => p }]);
//   view.on('pick', ({ id, point }) => ...);
//
// Drawing happens only when something changed (demand-driven): no animation loop runs while the scene is still, and
// nothing is drawn while the tab is hidden.
import { CAMERAS, clampCamera, fit, viewMatrix, rayTriangle } from './camera.js';
import { axesAndFloor } from './meshes.js';
const MESH_SUFFIX = '~mesh';   // the id of a surface's mesh lines: the surface's own id with this suffix

export const BACKENDS = {
  ogl: () => import('./backend-ogl.js'),
  three: () => import('./backend-three.js'),
  canvas: () => import('./backend-canvas.js'),
};
// Mesh sizes for pages to use (Milestone 3A.0 benchmark, docs/m3/a0/07-performance-memory.md): WebGL keeps main-thread
// time near 1 ms whatever the size; the Canvas 2D fallback costs about 1 ms per 100 triangles on a slow phone's CPU, so
// it gets much lighter meshes. view.detail gives the set for the backend in use; pages redraw on the 'backend' event.
export const DETAIL = {
  webgl: { surface: 48, contour: 64, arrowsPerSide: 8, tubeSides: 8, curveChord: 0.1, lines: false },
  // lines: draw curves and arrows as lines rather than tubes and cones (the Canvas 2D fallback is slow with many
  // small triangles); pages that use it say so
  canvas: { surface: 16, contour: 24, arrowsPerSide: 4, tubeSides: 4, curveChord: 0.35, lines: true },
};
export const DEFAULT_BACKEND = 'ogl';   // provisional (owner's decision, 3A.0 brief Part 2), pending the 3A.0 validation
const STEP = { turn: Math.PI / 36, zoom: 1.15 };   // 5° per key press
let uid = 0;

// Pointer capture fails for pointers the browser no longer tracks (and for synthetic ones): dragging still works.
const capture = (node, id) => { try { node.setPointerCapture(id); } catch (e) { /* not essential */ } };
const el = (tag, attrs = {}, text) => { const e = document.createElement(tag); for (const [k, v] of Object.entries(attrs)) e.setAttribute(k, v); if (text != null) e.textContent = text; return e; };
const fmt = (x) => { const r = Math.round(x * 100) / 100; return (Object.is(r, -0) ? 0 : r).toLocaleString('en-US', { maximumFractionDigits: 2 }).replace('-', '−'); };
export const fmtPoint = (p) => `(${p.map(fmt).join(', ')})`;

export async function createView3d(container, opts = {}) {
  const id = `v3d-${++uid}`;
  let bounds = opts.bounds || { x: [-3, 3], y: [-3, 3], z: [-2, 2] };
  let fitted = fit(bounds);
  let cam = clampCamera({ ...CAMERAS.default, ...(opts.camera || {}) });
  const objects = new Map();          // id -> { obj, pickable, centroid }
  let labelList = [], handleList = [], axisNames = opts.axisNames || ['x', 'y', 'z'];
  const listeners = { pick: new Set(), camera: new Set(), render: new Set(), backend: new Set() };
  const emit = (k, v) => listeners[k].forEach((f) => f(v));
  const stats = { frames: 0, lastMs: 0, totalMs: 0, contextLosses: 0, restores: 0 };

  // ---------------------------------------------------------------- DOM
  container.classList.add('v3d');
  const stage = el('div', { class: 'v3d-stage', tabindex: '0', role: 'application', 'aria-roledescription': '3D view', 'aria-label': opts.label || '3D view', 'aria-describedby': `${id}-desc ${id}-keys` });
  let canvas = el('canvas', { class: 'v3d-canvas', 'aria-hidden': 'true' });
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); svg.setAttribute('class', 'v3d-labels'); svg.setAttribute('aria-hidden', 'true');
  const handleLayer = el('div', { class: 'v3d-handles' });
  stage.append(canvas, svg, handleLayer);
  const bar = el('div', { class: 'v3d-bar', role: 'group', 'aria-label': 'View controls' });
  const btn = (label, text, fn) => { const b = el('button', { type: 'button', class: 'v3d-btn', 'aria-label': label, title: label }, text); b.addEventListener('click', fn); bar.append(b); return b; };
  btn(CAMERAS.default.label, 'Reset', () => setCamera(CAMERAS.default));
  btn(CAMERAS.front.label, 'Front', () => setCamera(CAMERAS.front));
  btn(CAMERAS.side.label, 'Side', () => setCamera(CAMERAS.side));
  btn(CAMERAS.top.label, 'Top', () => setCamera(CAMERAS.top));
  btn('Turn left', '⟲', () => setCamera({ ...cam, yaw: cam.yaw + STEP.turn * 3 }));
  btn('Turn right', '⟳', () => setCamera({ ...cam, yaw: cam.yaw - STEP.turn * 3 }));
  btn('Tilt up', '▲', () => setCamera({ ...cam, pitch: cam.pitch + STEP.turn * 3 }));
  btn('Tilt down', '▼', () => setCamera({ ...cam, pitch: cam.pitch - STEP.turn * 3 }));
  btn('Zoom in', '+', () => setCamera({ ...cam, zoom: cam.zoom * STEP.zoom }));
  btn('Zoom out', '−', () => setCamera({ ...cam, zoom: cam.zoom / STEP.zoom }));
  const desc = el('p', { class: 'v3d-desc', id: `${id}-desc` });
  const keys = el('p', { class: 'v3d-keys', id: `${id}-keys` }, 'Keys: arrows turn the view, + and − zoom, 0 resets. Draggable points: Tab to a point, then arrows move it in x and y, and Shift with up or down moves it in z.');
  const note = el('p', { class: 'v3d-note', role: 'status' });
  const live = el('p', { class: 'v3d-live kv-visually-hidden', 'aria-live': 'polite' });
  container.append(stage, bar, note, desc, keys, live);

  // ---------------------------------------------------------------- backend
  let backend = null, backendName = null, size = { w: 1, h: 1, dpr: 1 };
  const wanted = opts.backend && opts.backend !== 'auto' ? opts.backend : DEFAULT_BACKEND;
  async function start(name, reason) {
    try {
      const mod = await BACKENDS[name]();
      if (destroyed) return false;   // destroyed while the backend's module loaded
      const b = mod.createBackend(canvas);
      if (backend) backend.dispose();
      backend = b; backendName = name;
      if (b.gl) watchContext(canvas);
      for (const [oid, o] of objects) backend.add(oid, o.obj);
      backend.resize(size.w, size.h, size.dpr);
      setNote(name === 'canvas' ? (reason || 'fallback') : null);
      emit('backend', { name, reason: reason || null });
      invalidate();
      return true;
    } catch (e) {
      if (name === 'canvas') { setNote('none'); throw e; }
      // A failed WebGL start: a fresh canvas for the fallback (a canvas holding a WebGL context cannot give a 2D one).
      replaceCanvas();
      return start('canvas', reason || 'unavailable');
    }
  }
  function replaceCanvas() {
    const c = el('canvas', { class: 'v3d-canvas', 'aria-hidden': 'true' });
    canvas.replaceWith(c); canvas = c;
  }
  function setNote(kind) {
    const text = {
      unavailable: 'This browser could not start WebGL, so the view is drawn more simply: where surfaces cross, the picture may be inexact. Every number and description is unaffected.',
      fallback: 'This view is drawn without WebGL: where surfaces cross, the picture may be inexact. Every number and description is unaffected.',
      lost: 'The 3D view could not be restored after the graphics card reset, so it is drawn more simply: where surfaces cross, the picture may be inexact. Every number and description is unaffected.',
      restoring: 'The graphics card reset; restoring the 3D view…',
      none: 'This browser cannot draw the 3D view. The description and the numbers below still describe it in full.',
    }[kind];
    note.textContent = text || ''; note.hidden = !text;
  }
  // WebGL context loss: keep the scene (it lives here, on the CPU), wait for the browser to restore the context, then
  // rebuild on a fresh canvas. If nothing comes back within 3 seconds, draw with Canvas 2D instead.
  let lostTimer = null;
  function watchContext(c) {
    // A destroyed view ignores both events: freeing its context on destroy fires 'webglcontextlost' afterwards, which
    // must not start a recovery (and a 'backend' event) on a view the page has already replaced.
    c.addEventListener('webglcontextlost', (e) => {
      if (c !== canvas || destroyed) return;
      e.preventDefault(); stats.contextLosses++; setNote('restoring');
      lostTimer = setTimeout(() => { lostTimer = null; if (c === canvas && !destroyed) { replaceCanvas(); start('canvas', 'lost'); } }, opts.restoreTimeout ?? 3000);
    });
    c.addEventListener('webglcontextrestored', () => {
      if (c !== canvas || destroyed) return;
      clearTimeout(lostTimer); lostTimer = null; stats.restores++;
      const name = backendName; backend = null; replaceCanvas();
      start(name).then(() => { setNote(null); say('The 3D view was restored.'); });
    });
  }

  // ---------------------------------------------------------------- drawing (demand-driven)
  let vm = null, pending = false, dirty = true, destroyed = false, lastFrameAt = 0, settleTimer = null;
  function invalidate() {
    dirty = true;
    if (pending || destroyed || document.hidden) return;   // a hidden tab draws when it is shown again
    pending = true;
    requestAnimationFrame(() => { pending = false; if (dirty) renderNow(); });
  }
  function order() {
    const opaque = [], clear = [];
    for (const [oid, o] of objects) (o.obj.kind === 'triangles' && o.obj.opacity < 1 ? clear : opaque).push(oid);
    clear.sort((a, b) => depthOf(objects.get(b)) - depthOf(objects.get(a)));
    return [...opaque, ...clear];
  }
  const depthOf = (o) => (vm ? vm.toScreen(o.centroid)[2] : 0);
  function renderNow() {
    if (!backend || destroyed) return;
    const t0 = performance.now();
    vm = viewMatrix(cam, fitted, size.w, size.h);
    // Frames closer than 150 ms apart mean the view is moving. The Canvas 2D fallback then draws at a lower pixel
    // resolution, and once nothing has moved for 200 ms the view is drawn again in full (the hint travels in vm, so the
    // backend interface keeps its five functions; the WebGL backends ignore it).
    vm.moving = backendName === 'canvas' && t0 - lastFrameAt < 150;
    lastFrameAt = t0;
    if (vm.moving) { clearTimeout(settleTimer); settleTimer = setTimeout(() => { settleTimer = null; lastFrameAt = 0; invalidate(); }, 200); }
    backend.render(vm, order());
    drawOverlay();
    const ms = performance.now() - t0;
    stats.frames++; stats.lastMs = ms; stats.totalMs += ms; dirty = false;
    emit('render', ms);
  }
  const onVisible = () => { if (!document.hidden && dirty) invalidate(); };
  document.addEventListener('visibilitychange', onVisible);
  const ro = new ResizeObserver(() => {
    const r = stage.getBoundingClientRect(), w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    if (w === size.w && h === size.h && dpr === size.dpr) return;
    size = { w, h, dpr };
    if (backend) backend.resize(w, h, dpr);
    invalidate();
  });

  // ---------------------------------------------------------------- overlay: axis names, labels, handles
  function drawOverlay() {
    svg.setAttribute('viewBox', `0 0 ${size.w} ${size.h}`); svg.setAttribute('width', size.w); svg.setAttribute('height', size.h);
    const parts = [];
    const o = ['x', 'y', 'z'].map((k) => Math.max(bounds[k][0], Math.min(bounds[k][1], 0)));
    ['x', 'y', 'z'].forEach((k, i) => {
      const tip = o.slice(); tip[i] = bounds[k][1];
      const s = vm.toScreen(tip), c = vm.toScreen(o), dx = s[0] - c[0], dy = s[1] - c[1], L = Math.hypot(dx, dy);
      if (L < 12) return;   // the axis points at the viewer: its name would sit on the origin
      parts.push(`<text class="v3d-axis" x="${(s[0] + dx / L * 12).toFixed(1)}" y="${(s[1] + dy / L * 12 + 4).toFixed(1)}" text-anchor="middle">${axisNames[i]}</text>`);
    });
    for (const l of labelList) {
      const s = vm.toScreen(l.position);
      parts.push(`<text class="v3d-label ${l.cls || ''}" x="${(s[0] + (l.dx ?? 8)).toFixed(1)}" y="${(s[1] + (l.dy ?? -8)).toFixed(1)}">${escapeXML(l.text)}</text>`);
    }
    svg.innerHTML = parts.join('');
    for (const b of handleEls.values()) {
      const s = vm.toScreen(b.__handle.position);
      b.style.transform = `translate(${s[0].toFixed(1)}px, ${s[1].toFixed(1)}px)`;
    }
  }
  const escapeXML = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  // Handles keep one element per id across updates, so a point that moves (and the page that redraws its handles
  // after every move) never takes keyboard focus away from it.
  const handleEls = new Map();
  function setHandles(list) {
    const keep = new Set(list.map((h) => h.id));
    for (const [hid, b] of handleEls) if (!keep.has(hid)) { b.remove(); handleEls.delete(hid); }
    handleList = list.map((h) => {
      let b = handleEls.get(h.id);
      if (!b) { b = makeHandle(h.id); handleEls.set(h.id, b); handleLayer.append(b); }
      if (h.color) b.style.setProperty('--v3d-handle', h.color);
      const H = { ...h, el: b, position: h.position.slice() };
      b.__handle = H;
      b.setAttribute('aria-label', `${h.label} at ${fmtPoint(H.position)}`);
      return H;
    });
    invalidate();
  }
  function makeHandle(hid) {
    const b = el('button', { type: 'button', class: 'v3d-handle', 'aria-roledescription': 'draggable point', 'data-handle': hid });
    const move = (p, announce) => {
      const H = b.__handle, q = H.onMove ? H.onMove(p) : p;
      if (!q || q.some((x) => !Number.isFinite(x))) return;   // the page refused the move (outside the domain)
      const cur = b.__handle;   // onMove may have redrawn the handles: update whichever definition is current
      cur.position = q.slice(); b.setAttribute('aria-label', `${cur.label} at ${fmtPoint(q)}`); invalidate();
      if (announce) say(`${cur.label} at ${fmtPoint(q)}`);
    };
    b.addEventListener('keydown', (e) => {
      const H = b.__handle, step = H.step || 0.1, p = H.position.slice();
      if (e.key === 'ArrowLeft') p[0] -= step; else if (e.key === 'ArrowRight') p[0] += step;
      else if (e.key === 'ArrowUp' && e.shiftKey) p[2] += step; else if (e.key === 'ArrowDown' && e.shiftKey) p[2] -= step;
      else if (e.key === 'ArrowUp') p[1] += step; else if (e.key === 'ArrowDown') p[1] -= step;
      else return;
      e.preventDefault(); e.stopPropagation(); move(p, true);
    });
    b.addEventListener('pointerdown', (e) => {
      e.preventDefault(); e.stopPropagation(); capture(b, e.pointerId); b.focus();
      let last = [e.clientX, e.clientY];
      const mv = (ev) => { const d = vm.screenDelta(ev.clientX - last[0], ev.clientY - last[1]); last = [ev.clientX, ev.clientY]; move(b.__handle.position.map((x, i) => x + d[i]), false); };
      const up = () => { b.removeEventListener('pointermove', mv); b.removeEventListener('pointerup', up); b.removeEventListener('pointercancel', up); say(`${b.__handle.label} at ${fmtPoint(b.__handle.position)}`); };
      b.addEventListener('pointermove', mv); b.addEventListener('pointerup', up); b.addEventListener('pointercancel', up);
    });
    return b;
  }

  // ---------------------------------------------------------------- camera input
  function setCamera(c, quiet) {
    cam = clampCamera({ ...cam, ...c });
    invalidate(); emit('camera', { ...cam });
    if (!quiet) say(describeCamera());
  }
  const deg = (r) => Math.round(r * 180 / Math.PI);
  const describeCamera = () => `View turned ${deg(cam.yaw)}°, tilted ${deg(-cam.pitch)}° down, zoom ${Math.round(cam.zoom * 100)}%.`;
  stage.addEventListener('keydown', (e) => {
    if (e.target !== stage) return;
    const k = e.key;
    if (k === 'ArrowLeft') setCamera({ yaw: cam.yaw + STEP.turn }); else if (k === 'ArrowRight') setCamera({ yaw: cam.yaw - STEP.turn });
    else if (k === 'ArrowUp') setCamera({ pitch: cam.pitch + STEP.turn }); else if (k === 'ArrowDown') setCamera({ pitch: cam.pitch - STEP.turn });
    else if (k === '+' || k === '=') setCamera({ zoom: cam.zoom * STEP.zoom }); else if (k === '-' || k === '_') setCamera({ zoom: cam.zoom / STEP.zoom });
    else if (k === '0' || k === 'Home') setCamera(CAMERAS.default);
    else return;
    e.preventDefault();
  });
  // Pointer: one finger or the mouse turns; two fingers pinch to zoom; a tap or click without moving picks a point.
  const pointers = new Map(); let gesture = null;
  stage.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.v3d-handle')) return;
    capture(stage, e.pointerId); pointers.set(e.pointerId, [e.clientX, e.clientY]);
    gesture = { start: [e.clientX, e.clientY], cam: { ...cam }, moved: false, dist: pinchDist() };
  });
  stage.addEventListener('pointermove', (e) => {
    if (!pointers.has(e.pointerId) || !gesture) return;
    pointers.set(e.pointerId, [e.clientX, e.clientY]);
    if (pointers.size >= 2) { const d = pinchDist(); if (gesture.dist && d) setCamera({ zoom: gesture.cam.zoom * d / gesture.dist }, true); gesture.moved = true; return; }
    const dx = e.clientX - gesture.start[0], dy = e.clientY - gesture.start[1];
    if (Math.hypot(dx, dy) > 4) gesture.moved = true;
    if (gesture.moved) setCamera({ yaw: gesture.cam.yaw - dx * 0.01, pitch: gesture.cam.pitch - dy * 0.01 }, true);
  });
  const endPointer = (e) => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (gesture && !gesture.moved && e.type === 'pointerup' && pointers.size === 0) pickAt(e.clientX, e.clientY);
    if (gesture && gesture.moved && pointers.size === 0) say(describeCamera());
    if (pointers.size === 0) gesture = null; else gesture = { start: [...pointers.values()][0], cam: { ...cam }, moved: true, dist: pinchDist() };
  };
  stage.addEventListener('pointerup', endPointer); stage.addEventListener('pointercancel', endPointer);
  function pinchDist() { if (pointers.size < 2) return 0; const [a, b] = [...pointers.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }
  // The wheel zooms only with Ctrl (or a trackpad pinch, which sends Ctrl), so scrolling the page is never trapped.
  stage.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); setCamera({ zoom: cam.zoom * Math.exp(-e.deltaY * 0.002) }, true); }, { passive: false });

  // Picking: the nearest triangle of a pickable object under a screen point (CPU, the same in every backend).
  function pickAt(clientX, clientY) {
    if (!vm || !listeners.pick.size) return null;
    const r = stage.getBoundingClientRect(), hit = pick(clientX - r.left, clientY - r.top);
    if (hit) emit('pick', hit);
    return hit;
  }
  function pick(px, py) {
    const { origin: o, dir: d } = vm.ray(px, py); let best = null;
    for (const [oid, ob] of objects) {
      if (!ob.pickable || ob.obj.kind !== 'triangles') continue;
      const P = ob.obj.positions, I = ob.obj.indices, v = (i) => [P[3 * i], P[3 * i + 1], P[3 * i + 2]];
      for (let t = 0; t < I.length; t += 3) {
        const s = rayTriangle(o, d, v(I[t]), v(I[t + 1]), v(I[t + 2]));
        if (s != null && (!best || s < best.t)) best = { t: s, id: oid };
      }
    }
    return best ? { id: best.id, point: [o[0] + d[0] * best.t, o[1] + d[1] * best.t, o[2] + d[2] * best.t] } : null;
  }

  let sayTimer = null;
  function say(text) { clearTimeout(sayTimer); sayTimer = setTimeout(() => { live.textContent = text; }, 120); }
  function refreshDescription() { desc.textContent = opts.describe ? opts.describe() : ''; }

  // ---------------------------------------------------------------- start
  if (opts.axes !== false) objects.set('__axes', { obj: axesAndFloor(bounds, opts.axesOptions), pickable: false, centroid: fitted.center });
  ro.observe(stage);
  { const r = stage.getBoundingClientRect(); size = { w: Math.max(1, Math.round(r.width)), h: Math.max(1, Math.round(r.height)), dpr: Math.min(2, window.devicePixelRatio || 1) }; }
  await start(wanted);
  refreshDescription();

  const api = {
    get backend() { return backendName; },
    get isFallback() { return backendName === 'canvas'; },
    get detail() { return backendName === 'canvas' ? DETAIL.canvas : DETAIL.webgl; },
    get camera() { return { ...cam }; },
    stage, stats,
    info: () => ({ backend: backendName, ...(backend ? backend.info() : {}) }),
    set(oid, obj, { pickable = false } = {}) {
      const P = obj.positions, n = P.length / 3, c = [0, 0, 0];
      for (let i = 0; i < n; i++) { c[0] += P[3 * i]; c[1] += P[3 * i + 1]; c[2] += P[3 * i + 2]; }
      const centroid = n ? c.map((x) => x / n) : fitted.center;
      objects.set(oid, { obj, pickable, centroid });
      if (backend) backend.add(oid, obj);
      // a surface's mesh lines (meshes.js) are drawn as their own object beside it, never picked
      const mid = oid + MESH_SUFFIX;
      if (obj.mesh) { objects.set(mid, { obj: obj.mesh, pickable: false, centroid }); if (backend) backend.add(mid, obj.mesh); }
      else if (objects.has(mid)) { objects.delete(mid); if (backend) backend.remove(mid); }
      invalidate();
    },
    remove(oid) {
      objects.delete(oid); if (backend) backend.remove(oid);
      const mid = oid + MESH_SUFFIX; if (objects.has(mid)) { objects.delete(mid); if (backend) backend.remove(mid); }
      invalidate();
    },
    has: (oid) => objects.has(oid),
    labels(list) { labelList = list.slice(); invalidate(); },
    handles: setHandles,
    moveHandle(hid, p) { const b = handleEls.get(hid); if (b) { b.__handle.position = p.slice(); b.setAttribute('aria-label', `${b.__handle.label} at ${fmtPoint(p)}`); invalidate(); } },
    setCamera, resetCamera: () => setCamera(CAMERAS.default),
    describe: refreshDescription, say,
    on(k, f) { listeners[k].add(f); return () => listeners[k].delete(f); },
    invalidate, renderNow, pick: (px, py) => { if (!vm) renderNow(); return pick(px, py); },
    project: (p) => (vm || viewMatrix(cam, fitted, size.w, size.h)).toScreen(p),
    async useBackend(name) { replaceCanvas(); return start(name); },   // for tests and the benchmark pages
    get destroyed() { return destroyed; },
    // A fresh start in the same place (Milestone 3B, performance): new bounds, label, description and camera, no
    // objects, labels, handles or listeners, exactly as a new view would have, but keeping the canvas and its WebGL
    // context, whose creation is the slowest part of making a view (tens of milliseconds, more in software WebGL).
    reset(newOpts = {}) {
      if (destroyed) return api;
      opts = { backend: opts.backend, restoreTimeout: opts.restoreTimeout, ...newOpts };
      bounds = opts.bounds || { x: [-3, 3], y: [-3, 3], z: [-2, 2] }; fitted = fit(bounds);
      for (const k of Object.keys(listeners)) listeners[k].clear();
      if (backend) for (const oid of objects.keys()) backend.remove(oid);
      objects.clear();
      if (opts.axes !== false) { const obj = axesAndFloor(bounds, opts.axesOptions); objects.set('__axes', { obj, pickable: false, centroid: fitted.center }); if (backend) backend.add('__axes', obj); }
      labelList = []; setHandles([]); axisNames = opts.axisNames || ['x', 'y', 'z'];
      clearTimeout(settleTimer); cam = clampCamera({ ...CAMERAS.default, ...(opts.camera || {}) });
      stage.setAttribute('aria-label', opts.label || '3D view');
      vm = null; invalidate(); refreshDescription();
      return api;
    },
    destroy() {
      destroyed = true; clearTimeout(lostTimer); clearTimeout(settleTimer); for (const k of Object.keys(listeners)) listeners[k].clear(); ro.disconnect(); document.removeEventListener('visibilitychange', onVisible);
      if (backend) backend.dispose(); backend = null; objects.clear();
      container.replaceChildren(); container.classList.remove('v3d');
    },
  };
  return api;
}

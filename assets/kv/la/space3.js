// A turnable 3D view in SVG for Linearia (orthographic projection, no library). Used by the span explorer and the
// fundamental subspaces explorer (Milestone 2C).
//
// Depth cues without a 3D engine: objects are drawn back to front (painter's order by depth), things farther from the
// viewer are lighter, the negative half of each axis is dashed, the origin is marked, and the floor grid shows the
// x–y plane. Camera presets (front, side, top) and a reset button make the view easy to recover.

import { fmtSvg, arrowMarkup, labelMarkup } from './plane.js';

export const CAMERAS = {
  default: { yaw: -0.6, pitch: -0.45, label: 'Reset view' },   // from above and to the side (pitch < 0 looks down)
  front: { yaw: 0, pitch: 0, label: 'Front (x across, z up)' },
  side: { yaw: -Math.PI / 2, pitch: 0, label: 'Side (y across, z up)' },
  top: { yaw: 0, pitch: -Math.PI / 2, label: 'Top (looking down z, y up)' },
};

export function createSpace(svg, { R = 3.2, onChange } = {}) {
  const cam = { ...CAMERAS.default };
  const W = R * 1.45;
  const P3 = { R: W, x: (x) => ((x + W) / (2 * W)) * 600, y: (y) => ((W - y) / (2 * W)) * 600 };
  P3.pt = (p) => `${fmtSvg(P3.x(p[0]))},${fmtSvg(P3.y(p[1]))}`;
  const proj = (p) => {
    const [x, y, z] = p, cy = Math.cos(cam.yaw), sy = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    const x1 = cy * x - sy * y, y1 = sy * x + cy * y;          // turn about the vertical z axis
    return [x1, cp * z - sp * y1, sp * z + cp * y1];         // screen x, screen y (up), depth (larger is farther)
  };
  const fade = (depth) => Math.max(0.45, Math.min(1, 0.78 - depth / (2.6 * R)));   // farther = lighter
  const orthonormal = (a, b) => {
    const na = Math.hypot(...a), e1 = a.map((x) => x / na);
    const d = b.reduce((s, x, i) => s + x * e1[i], 0), r = b.map((x, i) => x - d * e1[i]), nr = Math.hypot(...r);
    return [e1, r.map((x) => x / nr)];
  };

  // items: { kind: 'plane', basis: [u, v], cls, label } | { kind: 'line', dir, cls, label } | { kind: 'space', cls, label }
  //        | { kind: 'poly', pts, closed?, cls, depth? }
  //        | { kind: 'arrow', to, from?, cls, label, labelCls } | { kind: 'point', at, cls }
  function render(items, { title = '', desc = '' } = {}) {
    const drawn = [];   // [depth, markup]
    // floor grid z = 0 and axes, behind everything
    const fl = [];
    for (let t = -3; t <= 3; t++) { const a = proj([t, -3, 0]), b = proj([t, 3, 0]), c = proj([-3, t, 0]), d = proj([3, t, 0]); fl.push(`M${P3.pt(a)}L${P3.pt(b)}M${P3.pt(c)}L${P3.pt(d)}`); }
    const base = [`<path class="la-grid la-floor" d="${fl.join('')}"/>`];
    for (const [ax, name] of [[[1, 0, 0], 'x'], [[0, 1, 0], 'y'], [[0, 0, 1], 'z']]) {
      const neg = proj(ax.map((c) => -c * R)), pos = proj(ax.map((c) => c * R)), o = proj([0, 0, 0]);
      base.push(`<path class="la-grid-axis la-axis-neg" d="M${P3.pt(o)}L${P3.pt(neg)}"/><path class="la-grid-axis" d="M${P3.pt(o)}L${P3.pt(pos)}"/>`);
      if (Math.hypot(pos[0], pos[1]) > 0.25) base.push(`<text class="la-label la-axis-label" x="${fmtSvg(P3.x(pos[0]) + (pos[0] >= 0 ? 8 : -8))}" y="${fmtSvg(P3.y(pos[1]) - 6)}" text-anchor="${pos[0] >= 0 ? 'start' : 'end'}">${name}</text>`);
    }
    for (const it of items) {
      if (it.kind === 'space') {
        const s = R * 0.95, v = []; for (const x of [-s, s]) for (const y of [-s, s]) for (const z of [-s, s]) v.push([x, y, z]);
        const edges = [[0, 1], [0, 2], [0, 4], [1, 3], [1, 5], [2, 3], [2, 6], [3, 7], [4, 5], [4, 6], [5, 7], [6, 7]];
        drawn.push([99, `<path class="${it.cls || 'la-span-cube'}" d="${edges.map(([a, b]) => `M${P3.pt(proj(v[a]))}L${P3.pt(proj(v[b]))}`).join('')}"/>`]);
      } else if (it.kind === 'plane') {
        const [e1, e2] = orthonormal(it.basis[0], it.basis[1]), s = R * 0.95;
        const corners = [[s, s], [s, -s], [-s, -s], [-s, s]].map(([a, b]) => proj([0, 1, 2].map((i) => a * e1[i] + b * e2[i])));
        drawn.push([50, `<polygon class="${it.cls || 'la-span-fill la-span-plane'}" points="${corners.map(P3.pt).join(' ')}"/>`]);
      } else if (it.kind === 'line') {
        const n = Math.hypot(...it.dir), u = it.dir.map((c) => c / n);
        const a = proj(u.map((c) => -c * R * 1.3)), b = proj(u.map((c) => c * R * 1.3));
        drawn.push([40, `<path class="${it.cls || 'la-span-line'}" d="M${P3.pt(a)}L${P3.pt(b)}"/>`]);
      } else if (it.kind === 'arrow') {
        const from = it.from || [0, 0, 0], a = proj(from), b = proj(it.to), depth = (a[2] + b[2]) / 2;
        const mk = arrowMarkup(P3, a, b, it.cls, it.head ? { head: it.head, width: it.width } : undefined);
        const at = it.labelAt === 'mid' ? [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : b, dirv = it.labelAt === 'mid' ? [-(b[1] - a[1]), b[0] - a[0]] : b;
        const lab = it.label ? labelMarkup(P3, at, it.label, it.labelCls || 'la-label', dirv[0] || dirv[1] ? dirv : [1, 1]) : '';
        drawn.push([depth, `<g opacity="${fade(depth).toFixed(2)}">${mk}${lab}</g>`]);
      } else if (it.kind === 'poly') {   // Milestone 2D: a polyline or polygon in space (right-angle marks, faces)
        const pts = it.pts.map(proj), depth = it.depth !== undefined ? it.depth : pts.reduce((s2, p) => s2 + p[2], 0) / pts.length;
        drawn.push([depth, `<${it.closed ? 'polygon' : 'polyline'} class="${it.cls || 'la-right'}" points="${pts.map(P3.pt).join(' ')}"${it.closed ? '' : ' fill="none"'}/>`]);
      } else if (it.kind === 'point') {
        const p = proj(it.at);
        drawn.push([p[2], `<circle class="${it.cls || 'la-dot'}" cx="${fmtSvg(P3.x(p[0]))}" cy="${fmtSvg(P3.y(p[1]))}" r="5" opacity="${fade(p[2]).toFixed(2)}"/>`]);
      }
    }
    drawn.sort((x, y) => y[0] - x[0]);   // farthest first
    const o = proj([0, 0, 0]);
    const origin = `<circle class="la-origin" cx="${fmtSvg(P3.x(o[0]))}" cy="${fmtSvg(P3.y(o[1]))}" r="4"/><text class="la-tick" x="${fmtSvg(P3.x(o[0]) - 8)}" y="${fmtSvg(P3.y(o[1]) + 16)}" text-anchor="end">0</text>`;
    const labels = items.filter((it) => it.tag).map((it, i) => `<text class="la-label ${it.tagCls || 'la-label-image'}" x="14" y="${26 + 22 * i}">${it.tag}</text>`).join('');
    const esc = (t) => String(t).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
    const tid = (svg.getAttribute('aria-labelledby') || '').split(' ')[0], did = (svg.getAttribute('aria-describedby') || '').split(' ')[0];
    // a description kept outside the drawing (a page paragraph the SVG points to) is updated in place, so its id stays
    // unique; a title kept outside is the page's own wording and is left as it is (no second element with its id)
    const away = (id) => { const el = id && document.getElementById(id); return el && !svg.contains(el) ? el : null; };
    const outside = away(did), titleOutside = away(tid);
    if (outside && desc) outside.textContent = desc;
    svg.innerHTML = `${tid && !titleOutside ? `<title id="${tid}">${esc(title)}</title>` : ''}${did && !outside ? `<desc id="${did}">${esc(desc)}</desc>` : ''}${base.join('')}${drawn.map((d) => d[1]).join('')}${origin}${labels}`;
  }

  // turning: drag or arrow keys; camera presets
  let drag = null;
  const changed = () => onChange && onChange(cam);
  svg.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, yaw: cam.yaw, pitch: cam.pitch }; svg.setPointerCapture(e.pointerId); });
  svg.addEventListener('pointermove', (e) => { if (!drag) return; cam.yaw = drag.yaw + (e.clientX - drag.x) * 0.01; cam.pitch = Math.max(-Math.PI / 2, Math.min(1.45, drag.pitch - (e.clientY - drag.y) * 0.01)); changed(); });
  svg.addEventListener('pointerup', () => { drag = null; });
  svg.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-0.17, 0], ArrowRight: [0.17, 0], ArrowUp: [0, -0.17], ArrowDown: [0, 0.17] }[e.key];
    if (!d) return; e.preventDefault();
    cam.yaw += d[0]; cam.pitch = Math.max(-Math.PI / 2, Math.min(1.45, cam.pitch - d[1])); changed();
  });
  // The camera (from a few candidates) that shows the given lines and planes best: lines as long as possible on
  // screen, planes as open (not edge-on, not face-on to a line through them) as possible. Used when a new example is
  // loaded, never while the learner is typing, so the view does not jump under their hands.
  function bestCamera(lines = [], planeNormals = []) {
    let best = null;
    for (const yaw of [-0.6, 0.3, 1.1, -1.4, 2.3, -2.4]) for (const pitch of [-0.45, -0.25, -0.7]) {
      cam.yaw = yaw; cam.pitch = pitch;
      const view = [0, 0, 0].map((_, i) => { const e = [0, 0, 0]; e[i] = 1; return proj(e)[2]; });   // the viewing direction in world coordinates
      const lineScore = Math.min(1, ...lines.map((d) => { const n = Math.hypot(...d); const p = proj(d.map((c) => c / n)); return Math.hypot(p[0], p[1]); }));
      const planeScore = Math.min(1, ...planeNormals.map((nv) => { const n = Math.hypot(...nv); const c = Math.abs(nv.reduce((s, x, i) => s + (x / n) * view[i], 0)); return Math.min(c, Math.sqrt(1 - c * c)) * 2; }));
      const score = Math.min(lineScore, planeScore) + 0.01 * (yaw === -0.6 && pitch === -0.45 ? 1 : 0);
      if (!best || score > best.score + 1e-9) best = { yaw, pitch, score };
    }
    cam.yaw = best.yaw; cam.pitch = best.pitch;
  }
  const setCamera = (name) => { const c = CAMERAS[name]; if (!c) return; cam.yaw = c.yaw; cam.pitch = c.pitch; changed(); };
  // camera buttons: <div data-cameras-for="svgId"></div> filled here
  function cameraButtons(container, prefix = '') {
    container.innerHTML = '';
    container.setAttribute('role', 'group'); container.setAttribute('aria-label', `${prefix}Camera`);
    for (const [name, c] of [['front', CAMERAS.front], ['side', CAMERAS.side], ['top', CAMERAS.top], ['default', CAMERAS.default]]) {
      const b = document.createElement('button'); b.type = 'button'; b.className = 'kv-btn kv-btn--quiet la-btn-sm'; b.textContent = name === 'default' ? 'Reset view' : name[0].toUpperCase() + name.slice(1);
      b.setAttribute('aria-label', `${prefix}${c.label}`); b.dataset.camera = name; b.addEventListener('click', () => setCamera(name));
      container.append(b);
    }
  }
  return { cam, proj, P3, render, setCamera, cameraButtons, bestCamera };
}

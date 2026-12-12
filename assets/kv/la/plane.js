// A coordinate plane drawn in SVG, for the linear algebra explorers. World coordinates run from −R to R on both
// axes (equal scales, so angles and areas look true); the drawing is rebuilt layer by layer as strings, which is fast
// enough to redraw on every pointer move. Handles (the draggable points) are kept as live elements so that keyboard
// focus survives redraws.

const S = 600;                    // viewBox size
const NS = 'http://www.w3.org/2000/svg';
export const fmtSvg = (x) => (Math.round(x * 10) / 10).toString();
const escText = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createPlane(svg, { range = 5, layers = ['grid0', 'grid1', 'fill', 'lines', 'vectors', 'labels'] } = {}) {
  let R = range;
  const g = {};
  for (const name of [...layers, 'handles']) {
    const el = document.createElementNS(NS, 'g'); el.setAttribute('data-layer', name);
    if (name === 'handles') el.setAttribute('class', 'la-handles');
    svg.append(el); g[name] = el;
  }
  const P = {
    S, get R() { return R; }, set R(v) { R = v; },
    x: (x) => ((x + R) / (2 * R)) * S,
    y: (y) => ((R - y) / (2 * R)) * S,
    pt: (p) => `${fmtSvg(P.x(p[0]))},${fmtSvg(P.y(p[1]))}`,
    toWorld(evt) {
      const m = svg.getScreenCTM(); if (!m) return [0, 0];
      const p = new DOMPoint(evt.clientX, evt.clientY).matrixTransform(m.inverse());
      return [(p.x / S) * 2 * R - R, R - (p.y / S) * 2 * R];
    },
    set(layer, html) { g[layer].innerHTML = html; },
    layer: (name) => g[name],
  };
  return P;
}

// ---- pieces of markup (strings) ----

// Grid lines x = k and y = k for |k| ≤ R, with the axes stronger.
export function gridMarkup(P, { step = 1, cls = 'la-grid' } = {}) {
  const R = P.R, d = [];
  for (let k = -Math.floor(R / step) * step; k <= R + 1e-9; k += step) {
    if (Math.abs(k) < 1e-9) continue;
    d.push(`M${fmtSvg(P.x(k))} 0V${S}M0 ${fmtSvg(P.y(k))}H${S}`);
  }
  return `<path class="${cls}" d="${d.join('')}"/><path class="${cls}-axis" d="M${fmtSvg(P.x(0))} 0V${S}M0 ${fmtSvg(P.y(0))}H${S}"/>`;
}
// Axis numbers along the bottom-left edges, every `every` units.
export function tickMarkup(P, every = 1) {
  const R = P.R, out = [];
  for (let k = -Math.floor(R / every) * every; k <= R; k += every) {
    if (k === 0 || Math.abs(k) >= R) continue;
    out.push(`<text class="la-tick" x="${fmtSvg(P.x(k))}" y="${fmtSvg(Math.min(S - 6, P.y(0) + 16))}" text-anchor="middle">${k < 0 ? '−' + -k : k}</text>`);
    out.push(`<text class="la-tick" x="${fmtSvg(Math.max(6, P.x(0) - 6))}" y="${fmtSvg(P.y(k) + 4)}" text-anchor="end">${k < 0 ? '−' + -k : k}</text>`);
  }
  return out.join('');
}

// Clip the infinite line {p + t·d} to the visible square; returns [a, b] world points or null if it misses.
export function clipLine(P, p, d, margin = 0.05) {
  const R = P.R * (1 + margin);
  // Work with a unit direction, so "parallel to an axis" is a test on the direction alone, whatever its length
  // (directions such as (10^30, 10^−30) gave NaN coordinates before Milestone 2C).
  const nd = Math.hypot(d[0], d[1]);
  if (!(nd > 0) || !Number.isFinite(nd) || !Number.isFinite(p[0]) || !Number.isFinite(p[1])) return null;
  d = [d[0] / nd, d[1] / nd];
  let t0 = -Infinity, t1 = Infinity;
  for (let k = 0; k < 2; k++) {
    if (Math.abs(d[k]) < 1e-12) { if (Math.abs(p[k]) > R) return null; continue; }
    let a = (-R - p[k]) / d[k], b = (R - p[k]) / d[k];
    if (a > b) [a, b] = [b, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, b);
  }
  if (!(t0 < t1)) return null;
  return [[p[0] + t0 * d[0], p[1] + t0 * d[1]], [p[0] + t1 * d[0], p[1] + t1 * d[1]]];
}
export function lineMarkup(P, p, d, cls, extra = '') {
  const seg = clipLine(P, p, d);
  return seg ? `<path class="${cls}" d="M${P.pt(seg[0])}L${P.pt(seg[1])}"${extra}/>` : '';
}

// The images of the grid lines x = k (family 1) and y = k (family 2) under the matrix with columns a1, a2.
// The image of x = k is the line through k·a1 in direction a2. Lines are drawn only where they cross the view,
// and never more than `cap` per family: when a matrix squeezes them closer than that, every m-th line is drawn and
// `thinned` reports m, so the page can say so instead of drawing a solid smear. The work is bounded whatever the
// numbers (m is computed, not searched for: before Milestone 2C a tiny spacing made this loop run for minutes).
//
// Whether the plane collapses is a mathematical fact, not a drawing one: pass `rank` (exact, or the estimated
// numerical rank) when it is known. Without it (frames of an animation) the test is relative to the size of the
// columns, never an absolute threshold, so a tiny but invertible matrix is not drawn as a singular one.
export function imageGridMarkup(P, a1, a2, { cap = 70, cls = 'la-tgrid', rank } = {}) {
  const out = [], info = { thinned: 1, collapsed: false, tooDense: false };
  const n1 = Math.hypot(a1[0], a1[1]), n2 = Math.hypot(a2[0], a2[1]), big = Math.max(n1, n2);
  const det = a1[0] * a2[1] - a1[1] * a2[0];
  const rk = rank !== undefined ? rank
    : !(big > 0) ? 0 : (Math.abs(det) <= 1e-12 * n1 * n2 || Math.min(n1, n2) <= 1e-12 * big) ? 1 : 2;
  if (rk === 0) { info.collapsed = true; return { markup: `<circle class="la-collapse" cx="${fmtSvg(P.x(0))}" cy="${fmtSvg(P.y(0))}" r="6"/>`, info }; }
  if (rk === 1) {   // every grid line lands on one line: the span of the longer column
    info.collapsed = true;
    return { markup: lineMarkup(P, [0, 0], n1 >= n2 ? a1 : a2, cls) + lineMarkup(P, [0, 0], n1 >= n2 ? a1 : a2, cls + '-axis'), info };
  }
  const fam = (base, dir, nd) => {
    const spacing = Math.abs(det) / nd;                           // distance between neighbouring image lines
    const kmax = Math.floor((P.R * Math.SQRT2) / spacing) + 1;
    if (!(spacing > 0) || !Number.isFinite(kmax) || kmax > 1e9) { info.tooDense = true; info.thinned = Infinity; return []; }
    const step = Math.max(1, Math.ceil((2 * kmax) / cap));
    info.thinned = Math.max(info.thinned, step);
    const lines = [];
    for (let k = -kmax - (kmax % step); k <= kmax; k += step) if (k !== 0) lines.push(lineMarkup(P, [k * base[0], k * base[1]], dir, cls));
    return lines;
  };
  out.push(...fam(a1, a2, n2), ...fam(a2, a1, n1));
  out.push(lineMarkup(P, [0, 0], a1, cls + '-axis'), lineMarkup(P, [0, 0], a2, cls + '-axis'));   // the images of the axes, stronger
  return { markup: out.join(''), info };
}

// An arrow from p to q (world), drawn as a line plus a filled head so it looks the same in every browser.
export function arrowMarkup(P, p, q, cls, { head = 13, width = 7 } = {}) {
  const x1 = P.x(p[0]), y1 = P.y(p[1]), x2 = P.x(q[0]), y2 = P.y(q[1]);
  const L = Math.hypot(x2 - x1, y2 - y1);
  if (L < 1) return `<circle class="${cls}-dot" cx="${fmtSvg(x2)}" cy="${fmtSvg(y2)}" r="4"/>`;
  const ux = (x2 - x1) / L, uy = (y2 - y1) / L, hl = Math.min(head, L * 0.45);
  const bx = x2 - ux * hl, by = y2 - uy * hl;
  return `<g class="${cls}"><path d="M${fmtSvg(x1)} ${fmtSvg(y1)}L${fmtSvg(bx)} ${fmtSvg(by)}"/><polygon points="${fmtSvg(x2)},${fmtSvg(y2)} ${fmtSvg(bx - uy * width)},${fmtSvg(by + ux * width)} ${fmtSvg(bx + uy * width)},${fmtSvg(by - ux * width)}"/></g>`;
}
export const polygonMarkup = (P, pts, cls) => `<polygon class="${cls}" points="${pts.map((p) => P.pt(p)).join(' ')}"/>`;
export const polylineMarkup = (P, pts, cls) => `<polyline class="${cls}" points="${pts.map((p) => P.pt(p)).join(' ')}"/>`;
// A label near a world point, nudged away from the arrow direction and kept inside the view.
export function labelMarkup(P, p, text, cls = 'la-label', dir = [1, 1]) {
  const n = Math.hypot(dir[0], dir[1]) || 1;
  let x = P.x(p[0]) + (dir[0] / n) * 14, y = P.y(p[1]) - (dir[1] / n) * 14 + 5;
  x = Math.max(14, Math.min(S - 14, x)); y = Math.max(16, Math.min(S - 8, y));
  const anchor = dir[0] < -0.3 ? 'end' : dir[0] > 0.3 ? 'start' : 'middle';
  return `<text class="${cls}" x="${fmtSvg(x)}" y="${fmtSvg(y)}" text-anchor="${anchor}">${escText(text)}</text>`;
}
export const visible = (P, p) => Math.abs(p[0]) <= P.R && Math.abs(p[1]) <= P.R;

// ---- handles: draggable with a pointer, movable with the arrow keys ----
//
// opts: { id, cls, label(p) -> accessible name, get() -> [x, y], set([x, y], how) where how is 'drag' | 'key' | 'end',
//         snap(p) -> p, keyStep(shift) -> number }
export function addHandle(P, svg, opts) {
  const el = document.createElementNS(NS, 'g');
  el.setAttribute('class', 'la-handle ' + (opts.cls || ''));
  el.setAttribute('tabindex', '0');
  el.setAttribute('role', 'button');
  el.setAttribute('aria-roledescription', 'draggable point');
  el.innerHTML = '<circle class="la-handle-hit" r="22"/><circle class="la-handle-ring" r="9"/>';
  if (opts.id) el.id = opts.id;
  P.layer('handles').append(el);
  let dragging = false;
  const place = () => {
    const p = opts.get();
    // get() returns null (or non-finite numbers) when the point is not in play: the handle leaves the page and the tab order
    const off = !p || !Number.isFinite(p[0]) || !Number.isFinite(p[1]);
    el.style.display = off ? 'none' : ''; el.setAttribute('tabindex', off ? '-1' : '0');
    if (off) return;
    const x = Math.max(0, Math.min(S, P.x(p[0]))), y = Math.max(0, Math.min(S, P.y(p[1])));
    el.setAttribute('transform', `translate(${fmtSvg(x)} ${fmtSvg(y)})`);
    el.setAttribute('aria-label', opts.label(p));
    el.classList.toggle('is-offscreen', !visible(P, p));
  };
  el.addEventListener('pointerdown', (e) => { dragging = true; el.setPointerCapture(e.pointerId); el.classList.add('is-dragging'); e.preventDefault(); el.focus({ preventScroll: true }); });
  el.addEventListener('pointermove', (e) => { if (!dragging) return; opts.set(opts.snap(P.toWorld(e)), 'drag'); });
  const end = () => { if (!dragging) return; dragging = false; el.classList.remove('is-dragging'); opts.set(opts.get(), 'end'); };
  el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
  el.addEventListener('keydown', (e) => {
    const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key];
    if (!k) return;
    e.preventDefault();
    if (opts.key) { opts.key(k[0] + k[1] > 0 ? 1 : -1, e.shiftKey); return; }   // e.g. a point that turns round a circle
    const st = opts.keyStep(e.shiftKey), p = opts.get();
    opts.set(opts.snap([p[0] + k[0] * st, p[1] + k[1] * st]), 'key');
  });
  return { el, place };
}

// Shared pieces of the 3C explorers (Milestone 3C): forms for iterated bounds, integrals run in the background with
// progress and Cancel, results shown with how they were obtained, and drawings of regions in the plane and solids in
// space. No mathematics lives here: it is in calc/regions.js, calc/poly.js and calc/cubature.js.
import * as S from '../calc/sym.js';
import { parseRegion, mapper, SYMBOL, describeIntegral, labelOf } from '../calc/regions.js';
import { sig } from '../calc/result.js';
import { paramSurface } from '../view3d/meshes.js';
import { jobRunner } from './jobs.js';
import { runIntegralJob } from './integral-jobs.js';
import { $, setText, announce } from './explorer.js';

// 3C.1: let the browser handle input and paint between two parts of a long piece of work (a message to itself: no
// 4 ms clamp, unlike setTimeout)
export const nextTask = () => new Promise((resolve) => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); resolve(); }; c.port2.postMessage(0); });
// 3C.1: thousands with commas, without Intl (whose first use costs tens of milliseconds on a slow phone)
export const grouped = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const sym = (v) => SYMBOL[v] || v;

// ---------------------------------------------------------------- the bounds of an iterated integral
// boundsForm(el, { order, bounds, onChange, prefix }): one row per variable, outermost first, as the integral reads:
// "x from [0] to [1]", then "y from [x^2] to [x]". order is innermost first, as in regions.js. onChange(spec-like
// { order, bounds }, { byLearner }) runs after every change (debounced while typing).
export function boundsForm(el, { order, bounds, onChange, prefix = 'c3-b' }) {
  let cur = { order: order.slice(), bounds: JSON.parse(JSON.stringify(bounds)) }, timer = null;
  const render = () => {
    const outerFirst = cur.order.slice().reverse();
    el.innerHTML = outerFirst.map((v) => {
      const i = cur.order.indexOf(v), outer = cur.order.slice(i + 1).map(sym), uses = outer.length ? `may use ${outer.join(' and ')}` : 'a number';
      const [lo, hi] = cur.bounds[v] || ['', ''];
      return `<div class="c3-brow"><span class="c3-bvar">${esc(sym(v))}</span><label>from <input class="c3-input c3-bound" id="${prefix}-${v}-lo" data-var="${v}" data-end="0" value="${esc(lo)}" autocomplete="off" spellcheck="false" aria-label="Lower bound for ${esc(sym(v))} (${uses})"></label><label>to <input class="c3-input c3-bound" id="${prefix}-${v}-hi" data-var="${v}" data-end="1" value="${esc(hi)}" autocomplete="off" spellcheck="false" aria-label="Upper bound for ${esc(sym(v))} (${uses})"></label><span class="c3-buses">${esc(outer.length ? `(${uses})` : '(numbers)')}</span></div>`;
    }).join('');
    for (const inp of el.querySelectorAll('input')) {
      const read = (byLearner) => { cur.bounds[inp.dataset.var][+inp.dataset.end] = inp.value.trim(); onChange(api.spec, { byLearner }); };
      inp.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(() => read(true), 350); });
      inp.addEventListener('change', () => { clearTimeout(timer); read(true); });
    }
  };
  const api = {
    get spec() { return { order: cur.order.slice(), bounds: JSON.parse(JSON.stringify(cur.bounds)) }; },
    set(next, byLearner = false) { cur = { order: next.order.slice(), bounds: JSON.parse(JSON.stringify(next.bounds)) }; render(); onChange(api.spec, { byLearner }); },
    mark(field) {
      for (const inp of el.querySelectorAll('input')) inp.removeAttribute('aria-invalid');
      if (!field) return;
      const [v, k] = field.split('.'), inp = el.querySelector(`#${prefix}-${v}-${k}`);
      if (inp) inp.setAttribute('aria-invalid', 'true');
    },
  };
  render();
  return api;
}

// ---------------------------------------------------------------- integrals in the background
// integrals({ status, cancel, onDone }): run(items) sends a job (integral-jobs.js) to the worker; progress goes to
// status, Cancel ends it. onDone(results by key, { cancelled }) runs for the newest request only.
// 3C.1, announcements: the status line changes many times a second during a long integral, so it is not a live
// region (a screen reader would read every change). What is announced instead, through the page's polite live region:
// a calculation still running after 1.5 s (once), its cancellation, and its failure. Results are announced by their
// own live readouts when they arrive; input errors by their alerts.
export function integrals({ status, cancel, onDone }) {
  let started = 0, slowTimer = 0, req = 0;
  // 3C.1: when the Cancel button disappears while it has the focus (pressed, or the calculation ended), the focus moves
  // to the status line, which says what happened, instead of being lost
  const busy = (on) => {
    if (cancel) {
      if (!on && document.activeElement === cancel && status) { status.tabIndex = -1; status.focus({ preventScroll: true }); }
      cancel.hidden = !on;
    }
    document.documentElement.toggleAttribute('data-c3-busy', on); if (!on) clearTimeout(slowTimer);
  };
  const runner = jobRunner(new URL('./integral-worker.js', import.meta.url), runIntegralJob, {
    // 3C.2: a page whose onDone is asynchronous (C2 and C7 add exact sums and centres after the worker's results) stays
    // marked busy until that has finished and the results are shown, so that "not busy" always means "showing the
    // results of the latest inputs". A newer request or a cancellation takes over the mark.
    onDone: (out) => {
      const id = req; busy(false); setText(status, '');
      const by = {}; for (const it of out.items) by[it.key] = it.result;
      const p = onDone(by, { cancelled: false });
      if (p && typeof p.then === 'function') { document.documentElement.setAttribute('data-c3-busy', ''); p.finally(() => { if (id === req) document.documentElement.removeAttribute('data-c3-busy'); }); }
    },
    onError: (m) => { busy(false); setText(status, `The calculation failed: ${m}`); announce(`The calculation failed: ${m}`); onDone({}, { failed: m }); },
    onProgress: (p) => {
      const secs = ((performance.now() - started) / 1000).toFixed(1);
      const what = p.phase === 'bounding' ? 'computing the interval bound' : p.phase === 'confirming' ? 'confirming with a finer division' : p.phase === 'checking' ? 'checking the region' : p.phase === 'measuring' ? 'measuring the area' : p.phase === 'deciding' ? 'deciding the sign of det J and searching for overlaps' : 'integrating';
      setText(status, `Calculating${p.of > 1 ? ` (${p.item + 1} of ${p.of})` : ''}: ${what}${p.evaluations ? `, ${grouped(p.evaluations)} evaluations` : ''}${p.pieces ? ` on ${grouped(p.pieces)} pieces` : ''} (${secs} s).`);
    },
  });
  if (cancel) cancel.addEventListener('click', () => { req++; runner.cancel(); busy(false); const t = 'Cancelled. Nothing was computed for these settings; change a setting or choose an example to start again.'; setText(status, t); announce(t); onDone({}, { cancelled: true }); });
  return {
    // Supersede the previous job even when parsing fails before a new job can start.
    invalid() {
      req++; runner.cancel(); busy(false);
      document.documentElement.setAttribute('data-c3-invalid-results', '');
      setText(status, 'Check the inputs above. Results are hidden until the entries are valid.');
      setText(document.getElementById('c3-live'), '');
    },
    run(items) {
      document.documentElement.removeAttribute('data-c3-invalid-results');
      req++; started = performance.now(); busy(true); setText(status, 'Calculating…'); runner.request({ items });
      clearTimeout(slowTimer);
      slowTimer = setTimeout(() => { if (document.documentElement.hasAttribute('data-c3-busy')) announce('Still calculating. The Cancel button stops the calculation.'); }, 1500);
    },
    get usingWorker() { return runner.usingWorker; },
    cancel() { req++; runner.cancel(); busy(false); },
  };
}

// The region's check (made with the integrals, in the worker: integral-jobs.js) shown under the bounds: its problems
// and notes, or nothing when the check did not run (cancelled) or found nothing to say.
export function regionNotes(chk, el = document.querySelector('#c3-r-notes')) {
  if (!el) return;
  setText(el, chk && chk.kind === 'check' ? [...chk.problems, ...chk.notes].join(' ') : '');
}

// ---------------------------------------------------------------- results
// A result in a readout: the value with its kind in words, then the details (as a list) in a smaller paragraph.
// a note as a list item, its leading term (up to the first colon) in bold
const noteItem = (t) => { const m = /^([^:]{2,40}):\s(.*)$/s.exec(t); return `<li>${m ? `<b>${esc(m[1])}:</b> ${esc(m[2])}` : esc(t)}</li>`; };
export function showResult(el, r, { name = 'The integral', digits = 8, hint = '' } = {}) {
  if (!el) return;
  if (!r) { el.innerHTML = ''; el.dataset.kind = ''; return; }
  el.dataset.kind = r.kind === 'approx' ? (r.bound ? (r.conditional ? 'conditional' : 'bound') : 'estimate') : r.kind;
  const notes = resultNotes(r), hintHtml = hint ? `<span class="c3-hint">${hint}</span>` : '';
  if (r.kind !== 'exact' && r.kind !== 'approx') { el.innerHTML = `<span class="c3-rkind">${esc(labelOf(r).replace(/^./, (c) => c.toUpperCase()))}</span> <span class="c3-rnotes">${esc(String(r.reason || '').replace(/^./, (c) => c.toUpperCase()))}</span>${hintHtml}`; el.setAttribute('aria-label', `${name}: ${describeIntegral(r, { digits })}`); return; }
  el.innerHTML = `<span class="c3-rkind">${esc(labelOf(r).replace(/^./, (c) => c.toUpperCase()))}</span> <span class="c3-rval">${esc(r.kind === 'exact' ? r.text : r.kind === 'approx' ? `≈ ${sig(r.value, digits)}` : '')}</span>${r.kind === 'exact' && /[π√/]/.test(r.text) ? ` <span class="c3-rdec">≈ ${esc(sig(r.value, digits))}</span>` : ''}${notes.length ? `<ul class="c3-rnotes">${notes.map(noteItem).join('')}</ul>` : ''}${hintHtml}`;
  el.setAttribute('aria-label', `${name}: ${describeIntegral(r, { digits })}`);
}
// 3C.1: a pointer to the coordinates that suit a round region, shown under an unresolved result whose Cartesian bounds
// use square roots of x² and y² (a disc, a sphere): the same region in polar, cylindrical or spherical coordinates has
// constant bounds
export function roundRegionHint(r, system, boundsText) {
  if (!r || r.kind !== 'unresolved' || r.refused || !/^cartesian/.test(system || '')) return '';
  const text = String(boundsText || '').replace(/\s+/g, '');
  if (!/sqrt|√|\^\(?1\/2/.test(text) || !/[xyz]\^2|[xyz]\*[xyz]/.test(text)) return '';
  return system === 'cartesian3'
    ? 'Balls, hemispheres and cones have square-root bounds in Cartesian coordinates, which the numerical method finds hard near their edges. In spherical or cylindrical coordinates their bounds are constants: try this solid in <a href="/calculo-3d/cylindrical-spherical-integrals/">Cylindrical and spherical integrals</a>.'
    : 'Discs have square-root bounds in Cartesian coordinates, which the numerical method finds hard near their edges. In polar coordinates their bounds are constants: try this region in <a href="/calculo-3d/polar-double-integrals/">Double integrals in polar coordinates</a>.';
}
// 3C.1: the vertical scale of a 3D view, when it is not 1, on the drawing itself (hidden from screen readers: the view's
// description and the notes under it say the same in words)
export function scaleBadge(host, k, what = 'Heights') {
  if (!host) return;
  let b = host.querySelector(':scope > .c3-scale-badge');
  if (k === 1 || !k) { if (b) b.remove(); return; }
  if (!b) { b = document.createElement('p'); b.className = 'c3-scale-badge'; b.setAttribute('aria-hidden', 'true'); host.appendChild(b); }
  b.textContent = `${what} × ${k < 1 ? `1/${1 / k}` : k} (drawing only)`;
}
// how a check was established, in words (regions.js: validity)
const HOW = { exact: 'shown exactly', interval: 'shown by interval arithmetic', sampled: 'checked partly at sample points' };
export function resultNotes(r) {
  const out = [];
  if (r.kind === 'exact') {
    out.push('Exact: the integrand and the bounds are polynomials, so the iterated integral as written was computed in exact arithmetic.');
    const v = r.validity && r.validity.region;
    if (v && v.how === 'sampled') out.push(`That these bounds describe a region was ${HOW.sampled}: ${v.sampled.map((x) => x.what).join('; ')} was checked at sample points only, in thin pieces where it holds with equality. Elsewhere it was proved.`);
    else if (v) out.push(`That these bounds describe a region (each lower bound below its upper one) was ${HOW[v.how]}.`);
  }
  if (r.kind === 'approx') {
    out.push(`Estimated error ${sig(r.error.value, 2)}: what the method believes, from comparing two rules on ${grouped(r.pieces)} pieces and a finer division; not a guarantee.`);
    if (r.bound) {
      out.push(`Interval bound: interval arithmetic with outward rounding places the integral between ${sig(r.bound[0], 8)} and ${sig(r.bound[1], 8)}, usually a much wider range than the estimate. This is rigorous only if the browser's built-in functions (square roots, exp, sin and so on) are accurate to within 64 units in the last digit the computer stores; JavaScript does not guarantee that, although common browsers are far more accurate.`);
      if (r.conditional) out.push(`Conditional: the bound also assumes ${conditionalWhat(r)} in thin pieces where this was checked at sample points only, not proved.`);
    } else out.push('No interval bound: the interval enclosures were not finite everywhere.');
    if (r.edge) out.push(`Near ${r.edge.interior ? 'places where its conditions hold with equality' : 'the edge of the region'} (pieces totalling ${sig(r.edge.measure, 2)} of the region's own coordinates) the integrand's conditions were checked at sample points only; elsewhere they were shown by interval arithmetic.`);
    if (r.unsettled) out.push(`In ${r.unsettled.pieces} small piece${r.unsettled.pieces === 1 ? '' : 's'} the enclosures could not rule out a narrow feature between the samples; the interval bound includes whatever could be there, the estimate does not.`);
    if (r.notExact) out.push(`Not exact because ${r.notExact}.`);
  }
  if (r.overlap) out.push('The region overlaps itself: points covered twice are counted twice.');
  return out;
}
function conditionalWhat(r) {
  const parts = [];
  const v = r.validity || {};
  if (v.region && v.region.how === 'sampled') parts.push(...v.region.sampled.map((x) => x.what));
  if (r.edge) parts.push('that the integrand is defined');
  return parts.length ? parts.join(', and ') : 'that every condition holds';
}

// ---------------------------------------------------------------- drawing a plane region
// The region's outline: the image of the unit square's edges under its map, sampled finely. Returns a list of
// polylines [[x, y], …] (an edge that collapses to a point, such as r = 0, is left out).
export function outline(region, n = 160) {
  const m = mapper(region), pieces = [];
  for (const [fixed, val] of [[0, 0], [0, 1], [1, 0], [1, 1]]) {
    const pts = [];
    for (let k = 0; k <= n; k++) { const u = [0, 0]; u[fixed] = val; u[1 - fixed] = k / n; const p = m(u).p; if (p.every(Number.isFinite)) pts.push(p); }
    const len = pts.reduce((s, p, i) => (i ? s + Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0), 0);
    if (pts.length > 1 && len > 1e-9) pieces.push(pts);
  }
  return pieces;
}
// The region filled: a fine grid of its own coordinates, as small quadrilaterals (so non-convex regions and holes are
// right). Returns path data for a plane map with the transform T.
// The region's fill. 3C.1: one polygon, the image of the unit square's boundary, instead of 48 × 48 small quadrilaterals
// (a 2,304-part path, slow to build and to paint on a phone). For a region the checks accept, the map from the unit
// square keeps orientation (its Jacobian is (outer range) × (upper − lower bound) ≥ 0, times r in polar
// coordinates), so the boundary winds around each point of the plane once for each preimage, and SVG's nonzero rule
// fills exactly the points covered at least once, as the quadrilaterals did. Where the boundary has a point that is not
// finite, the quadrilaterals are used as before.
export function fillPath(region, T, n = 48) {
  const m = mapper(region), ring = [];
  for (const [a, b] of [[[0, 0], [1, 0]], [[1, 0], [1, 1]], [[1, 1], [0, 1]], [[0, 1], [0, 0]]]) {
    for (let k = 0; k < 4 * n; k++) { const w = k / (4 * n); ring.push(m([a[0] + (b[0] - a[0]) * w, a[1] + (b[1] - a[1]) * w]).p); }
  }
  if (ring.every((p) => p.every(Number.isFinite))) return `${pathOf(ring, T)}Z`;
  const P = [];
  for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) P.push(m([i / n, j / n]).p);
  let d = '';
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const q = [P[j * (n + 1) + i], P[j * (n + 1) + i + 1], P[(j + 1) * (n + 1) + i + 1], P[(j + 1) * (n + 1) + i]];
    if (!q.every((p) => p.every(Number.isFinite))) continue;
    d += `M${q.map((p) => T(p).map((v) => v.toFixed(1)).join(' ')).join('L')}Z`;
  }
  return d;
}
// 3C.4 (decision D5): textures, so that what a colour says is also said by the drawing itself. Each map carries its
// own copy under a number of its own, because the ids have to be unique in the page.
let frameSeq = 0;
const texDefs = (uid) => `<defs>`
  + `<pattern id="${uid}-h" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><path class="c3-hl c3-hl-region" d="M0 0V8"/></pattern>`
  + `<pattern id="${uid}-hr" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><path class="c3-hl c3-hl-region" d="M0 0V8"/></pattern>`
  + `<pattern id="${uid}-x" width="7" height="7" patternUnits="userSpaceOnUse"><path class="c3-hl c3-hl-cell" d="M0 0L7 7M7 0L0 7"/></pattern>`
  + `</defs>`;
// A plane map's frame: square, holding the box with a margin, ticks at whole numbers (or halves, or steps of 5).
export function planeFrame(box, size = 400) {
  const cx = (box.x[0] + box.x[1]) / 2, cy = (box.y[0] + box.y[1]) / 2, half = Math.max(box.x[1] - box.x[0], box.y[1] - box.y[0], 1e-6) / 2 * 1.15;
  const X0 = cx - half, Y0 = cy - half, k = size / (2 * half);
  const T = ([x, y]) => [(x - X0) * k, size - (y - Y0) * k];
  const span = 2 * half, step = span > 16 ? 5 : span > 6 ? 2 : span > 3 ? 1 : 0.5;
  let grid = '', ticks = '';
  for (let x = Math.ceil(X0 / step) * step; x <= X0 + span; x += step) { const [px] = T([x, 0]); grid += `M${px.toFixed(1)} 0V${size}`; ticks += `<text class="c3-tick" x="${(px + 3).toFixed(1)}" y="${size - 4}">${fmtTick(x)}</text>`; }
  for (let y = Math.ceil(Y0 / step) * step; y <= Y0 + span; y += step) { const [, py] = T([0, y]); grid += `M0 ${py.toFixed(1)}H${size}`; ticks += `<text class="c3-tick" x="3" y="${(py - 3).toFixed(1)}">${fmtTick(y)}</text>`; }
  const [ox, oy] = T([0, 0]);
  const axes = `<path class="c3-axis" d="${oy >= 0 && oy <= size ? `M0 ${oy.toFixed(1)}H${size}` : ''}${ox >= 0 && ox <= size ? `M${ox.toFixed(1)} 0V${size}` : ''}"/>`;
  const uid = `c3f${++frameSeq}`;
  // tex('region') hatches an integration region, tex('cell') cross-hatches a highlighted cell, tex('rev') hatches
  // the other way for a piece whose orientation is reversed. Used as a second path over the coloured one.
  const tex = (kind) => `url(#${uid}-${kind === 'cell' ? 'x' : kind === 'rev' ? 'hr' : 'h'})`;
  return { T, X0, Y0, span, uid, tex, texPath: (d, kind) => `<path class="c3-tex" fill="${tex(kind)}" d="${d}"/>`, svg: `${texDefs(uid)}<path class="c3-grid" d="${grid}"/>${axes}${ticks}`, inv: ([px, py]) => [X0 + px / k, Y0 + (size - py) / k] };
}
const fmtTick = (v) => (Math.abs(v) < 1e-9 ? '0' : Number.isInteger(Math.round(v * 2) / 2) && Math.abs(v - Math.round(v)) < 1e-9 ? String(Math.round(v)).replace('-', '−') : String(Math.round(v * 2) / 2).replace('-', '−'));
// the bounding box of points
export function boxOf(pieces) {
  let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
  for (const pts of pieces) for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return Number.isFinite(x0) ? { x: [x0, x1], y: [y0, y1] } : { x: [-1, 1], y: [-1, 1] };
}
export const pathOf = (pts, T) => `M${pts.map((p) => T(p).map((v) => v.toFixed(1)).join(' ')).join('L')}`;

// ---------------------------------------------------------------- drawing a solid
// The six faces of the unit cube, mapped by the region (a face that collapses, such as r = 0 or ρ = 0, and pairs of
// faces that coincide, such as θ = 0 and θ = 2π, are left out), as paramSurface meshes.
export function solidFaces(region, { n = 24, colorAt = null, color = [0.45, 0.62, 0.86], opacity = 1 } = {}) {
  const m = mapper(region), faces = [], P = (u) => m(u).p;
  for (let i = 0; i < 3; i++) for (const val of [0, 1]) {
    const [a, b] = [0, 1, 2].filter((k) => k !== i);
    const f = (s, t) => { const u = [0, 0, 0]; u[i] = val; u[a] = s; u[b] = t; return P(u); };
    faces.push({ i, val, f, sample: [[0.2, 0.3], [0.5, 0.5], [0.8, 0.7], [0.3, 0.9]].map(([s, t]) => f(s, t)) });
  }
  const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const area = (F) => { const c = F.f(0.5, 0.5), e1 = F.f(0.6, 0.5), e2 = F.f(0.5, 0.6); const u = [e1[0] - c[0], e1[1] - c[1], e1[2] - c[2]], v = [e2[0] - c[0], e2[1] - c[1], e2[2] - c[2]]; return Math.hypot(u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]); };
  const keep = faces.filter((F, k) => {
    if (!(area(F) > 1e-10) && !(area({ f: (s, t) => F.f(0.25 + s / 2, 0.25 + t / 2) }) > 1e-10)) return false;
    const twin = faces.find((G, j) => j !== k && G.i === F.i && G.sample.every((p, q) => dist(p, G.sample[q]) >= 0 && dist(p, F.sample[q]) < 1e-9 * (1 + Math.hypot(...p))));
    return !twin;
  });
  return keep.map((F) => paramSurface(F.f, [0, 1], [0, 1], n, n, { colorAt, color, opacity, mesh: opacity >= 1 }));
}

// ---------------------------------------------------------------- small helpers
// "∫₀¹ ∫_{x²}^{x} f dy dx" as plain readable text for a readout
export function iteratedText(spec, fText, factor = '') {
  const outerFirst = spec.order.slice().reverse();
  return `${outerFirst.map((v) => `∫[${sym(v)} = ${pretty(spec.bounds[v][0], spec, v)} to ${pretty(spec.bounds[v][1], spec, v)}]`).join(' ')} ${fText}${factor ? ` · ${factor}` : ''} ${spec.order.map((v) => `d${sym(v)}`).join(' ')}`;
}
function pretty(text, spec, v) {
  try { const i = spec.order.indexOf(v); return S.pretty(S.fromText(String(text), spec.order.slice(i + 1)).expr); } catch (e) { return String(text); }
}
export function parseSpec(system, spec) { return parseRegion({ system, ...spec }); }
// the region in words: "x from 0 to 1, and for each x, y from x² to x"
export function regionWords(spec) {
  const outerFirst = spec.order.slice().reverse();
  return outerFirst.map((v, k) => `${k ? `for each ${outerFirst.slice(0, k).map(sym).join(' and ')}, ` : ''}${sym(v)} from ${pretty(spec.bounds[v][0], spec, v)} to ${pretty(spec.bounds[v][1], spec, v)}`).join('; ');
}
export function busyButton(btn, on) { if (btn) { btn.disabled = !!on; } }
export { $ };

// Tabs with arrow keys (the pattern of 3A's coordinates explorer): ids in order, panel the tabpanel element.
export function tabs(ids, panel, onSelect) {
  const set = (k, focus) => {
    ids.forEach((id, i) => { const b = $(id); b.setAttribute('aria-selected', String(i === k)); b.tabIndex = i === k ? 0 : -1; });
    if (panel) panel.setAttribute('aria-labelledby', ids[k].slice(1));
    if (focus) $(ids[k]).focus();
  };
  ids.forEach((id, i) => {
    $(id).addEventListener('click', () => { set(i); onSelect(i, true); });
    $(id).addEventListener('keydown', (e) => { if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); const k = (i + (e.key === 'ArrowRight' ? 1 : ids.length - 1)) % ids.length; set(k, true); onSelect(k, true); } });
  });
  return { select(k) { set(k); } };
}
// An exact value from a result's components (regions.js), for exact comparisons on the page
export async function kpFrom(list) {
  const P = await import('../calc/poly.js'), { Q } = await import('../la/rational.js');
  const t = [];
  for (const [p, comps] of list) { while (t.length <= p) t.push(P.K.of(0)); t[p] = new P.K(comps.map((s) => Q.parse(s))); }
  return new P.KP(t);
}

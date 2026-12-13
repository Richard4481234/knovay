// Shared parts of the Milestone 3B explorers (multivariable differentiation): functions of (x, y) with their
// derivatives, values exact where the mathematics allows, functions defined separately at one point (the classical
// counterexamples), exact difference quotients, exact eigenvalues of a symmetric 2 × 2 matrix (Linearia's exact square
// roots), surfaces, and SVG maps and one-variable graphs. Nothing here decides a mathematical question by sampling
// alone: where sampling is used, the caller labels the result as evidence.
import * as S from '../calc/sym.js';
import { Q } from '../la/rational.js';
import { valueAt, coordinate } from '../calc/evaluate.js';
import { isNumber, exact } from '../calc/result.js';
import { derivativeAt } from '../calc/diffat.js';
import { domainDecider } from '../calc/enclose.js';
import { sampleGraph, contours } from '../calc/sample.js';
import { gridSurface, ramp, tubes, polylines, hex } from '../view3d/meshes.js';
import { sqrtQ, symText, symSpeech } from '../la/eig2.js';
import { sig, dec, readNumber, $ } from './explorer.js';
import { jobRunner } from './jobs.js';

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const num = (t) => readNumber(t).value;
// an exact number's value without the explorers' input limit (|value| ≤ 10⁶), for computations checked beyond it
export const numAny = (t) => { const c = coordinate(String(t).trim()); return c.node ? S.toFloat(c.node, {}) : c.float !== undefined ? c.float : NaN; };
export const node = (t) => (coordinate(String(t)).node || S.num(Q.ZERO));
const isZeroNode = (n) => n && n.t === 'n' && n.q.isZero();

// ---------------------------------------------------------------- functions of (x, y)
// A function: its expression, a float version, derivative expressions on demand, and optionally a value defined
// separately at one point where the formula does not apply (f(0, 0) = 0 for xy/(x² + y²)): { x, y, value } as texts.
// Parsed functions are kept (the last 24, by their text and special value), so switching back to an example reuses its
// derivatives, compiled forms and, through SvgMap's cache, its map (Milestone 3B, performance). They are never changed
// after they are made.
const FN2 = new Map();
export function fn2(src, special = null) {
  const key = `${src}|${special ? `${special.x},${special.y},${special.value}` : ''}`;
  if (FN2.has(key)) { const hit = FN2.get(key); FN2.delete(key); FN2.set(key, hit); return hit; }
  const made = makeFn2(src, special);
  FN2.set(key, made); if (FN2.size > 24) FN2.delete(FN2.keys().next().value);
  return made;
}
function makeFn2(src, special) {
  const F = S.fromText(src, ['x', 'y']), f0 = S.compileFloat(F), cache = new Map();
  const sp = special && { x: node(special.x), y: node(special.y), value: node(special.value), text: special };
  const spx = sp && S.toFloat(sp.x, {}), spy = sp && S.toFloat(sp.y, {}), spv = sp && S.toFloat(sp.value, {});
  const d = (...vs) => { const k = vs.join(''); if (!cache.has(k)) cache.set(k, vs.reduce((E, v) => S.derivative(E, v), F)); return cache.get(k); };
  const f = sp ? (p) => (p[0] === spx && p[1] === spy ? spv : f0(p)) : f0;
  return { src, F, f, special: sp, d, isSpecial: (x, y) => !!sp && isZeroNode(S.sub(node(x), sp.x)) && isZeroNode(S.sub(node(y), sp.y)) };
}
// f at an exact point (texts), using the separately defined value where it applies.
export function value(fn, x, y) {
  if (fn.isSpecial(x, y)) { const v = fn.special.value; return exact(S.toFloat(v, {}), S.pretty(v), { node: v, note: 'defined separately at this point' }); }
  return valueAt(fn.F, { x, y });
}
// A partial derivative at an exact point: existence kept apart from the formula (diffat). At the special point the
// formula says nothing, so the derivative is the limit of exact difference quotients, which the preset supplies as a
// proved fact (`facts`), never guessed from the quotients.
export function partialAt(fn, v, x, y, facts = null) {
  if (fn.isSpecial(x, y)) {
    const k = `f${v}`;
    if (facts && facts[k] != null) { const n = node(facts[k]); return exact(S.toFloat(n, {}), S.pretty(n), { node: n, existence: 'exists', how: 'limit', note: 'from the definition: the limit of the difference quotients (see the explanation)' }); }
    return { kind: 'unresolved', existence: 'unresolved', reason: 'the formula does not apply at the separately defined point' };
  }
  return derivativeAt(fn.F, v, { x, y });
}
// The second partial derivative ∂²f/∂b∂a (first a, then b) at a point, by its formula; null where it does not apply.
export const secondAt = (fn, a, b, x, y) => valueAt(fn.d(a, b), { x, y });

// Whether f is shown differentiable at (x, y): f and both partial-derivative formulas are defined on a whole box
// around the point (so the partial derivatives are continuous there, and a theorem gives differentiability).
export function provedDifferentiable(fn, x, y) {
  if (fn.special && fn.isSpecial(x, y)) return false;
  const a = num(x), b = num(y), d = 1e-6 * Math.max(1, Math.abs(a), Math.abs(b));
  const conds = S.mergeConditions(fn.F.conditions, fn.d('x').conditions, fn.d('y').conditions);
  return domainDecider(conds, ['x', 'y'])([[a - d, a + d], [b - d, b + d]]) === 'inside' && isNumber(valueAt(fn.F, { x, y }));
}

// Exact difference quotient (f(a + h·u₁, b + h·u₂) − f(a, b))/h for exact texts; approximate (with a cancellation
// flag) where a value is not exact.
export function quotient(fn, x, y, u, h) {
  const hx = S.mul(node(h), u[0]), hy = S.mul(node(h), u[1]);
  const xp = S.add(node(x), hx), yp = S.add(node(y), hy);
  const v1 = value(fn, S.text(xp), S.text(yp)), v0 = value(fn, x, y);
  if (!isNumber(v1) || !isNumber(v0)) return { kind: 'undefined', reason: 'f is not defined at one of the two points' };
  if (v1.kind === 'exact' && v0.kind === 'exact' && v1.node && v0.node) {
    const q = S.div(S.sub(v1.node, v0.node), node(h));
    const r = valueAt({ expr: q, conditions: S.domain(q), variables: [] }, {});
    if (isNumber(r)) return r;
  }
  const hv = num(h), val = (v1.value - v0.value) / hv;
  // cancellation: the two values agree in more than 7 digits; the rounding error of the quotient is about 10⁻¹⁶ of the
  // values' size over h (3B.1: both used max(1, |f|), so they compared h with f's units and were absolute for a small f)
  const big = Math.max(Math.abs(v0.value), Math.abs(v1.value));
  return { kind: 'approx', method: 'floating point', value: val, cancellation: cancels(v0.value, v1.value), error: { value: Math.abs(val) * 1e-12 + 1e-16 * big / Math.abs(hv) } };
}
// two floating-point values that agree in more than 7 digits: their difference has lost them
export const cancels = (v0, v1) => Math.abs(v1 - v0) < 1e-7 * Math.max(Math.abs(v0), Math.abs(v1));

// ---------------------------------------------------------------- exact symmetric 2 × 2 eigenvalues
// [[a, b], [b, d]] with exact rational entries: λ = (a + d)/2 ± √Δ/2, Δ = (a − d)² + 4b², written exactly
// (Linearia's sqrtQ and symText). Returns { text, speech, values: [λ₁ ≤ λ₂], exact, signs } or null if not rational.
export function eigSym2(a, b, d) {
  if (![a, b, d].every((n) => n && n.t === 'n')) return null;
  const A = a.q, B = b.q, D = d.q, t = A.add(D), disc = A.sub(D).mul(A.sub(D)).add(B.mul(B).mul(4));
  const r = sqrtQ(disc), p = t.div(2);
  if (r.rational) {
    const h = r.rational.div(2), l1 = p.sub(h), l2 = p.add(h);
    return { exact: true, rational: [l1, l2], values: [l1.toNumber(), l2.toNumber()], text: l1.eq(l2) ? `${l1.toString()} (twice)` : `${l1.toString()} and ${l2.toString()}`, speech: null };
  }
  const q = r.coef.div(2), fv = Math.sqrt(Number(r.f)), lo = p.toNumber() - q.toNumber() * fv, hi = p.toNumber() + q.toNumber() * fv;
  return { exact: true, values: [lo, hi], text: symText(p, q, r.f), speech: symSpeech(p, q, r.f), p, q, f: r.f, signs: [Math.sign(lo), Math.sign(hi)] };
}

// A curve (pieces of points) as the view draws curves: tubes with WebGL, or haloed lines in the Canvas fallback, where
// thousands of tube triangles would make every frame slow (Milestone 3B, performance).
export function curveMesh(view, pieces, { radius = 0.03, color = '#0A6E52' } = {}) {
  const c = typeof color === 'string' ? hex(color) : color;
  return view.detail.lines ? Object.assign(polylines(pieces, { color: c }), { width: 3, halo: true }) : tubes(pieces, { radius, sides: view.detail.tubeSides, color: c });
}

// ---------------------------------------------------------------- drawing
// Lets the browser paint and handle input before the next part of a page's first computation (3B.1, performance).
export const nextTask = () => new Promise((r) => setTimeout(r, 0));
export const zColor = (B) => (p) => ramp((p[2] - B.z[0]) / (B.z[1] - B.z[0]));
// The graph z = f(x, y) over the window, optionally only where inside(x, y) (a region), as a pickable surface.
export function drawSurface(view, name, fn, B, { inside = null, color = null, opacity = 1, pickable = true } = {}) {
  const f = inside ? (p) => (inside(p[0], p[1]) ? fn.f(p) : NaN) : fn.f;
  // with a region, cells with a corner outside it are left out like cells where f is undefined; f's own domain is still
  // decided by its conditions (3B.1: without them every edge was sampled for jumps, several times slower)
  const grid = sampleGraph(f, B, view.detail.surface, { zWindow: B.z, domain: fn.F, detail: false });   // the explorers B1–B7 do not report underResolved
  view.set(name, gridSurface(grid, { color: color || zColor(B), clipZ: B.z, opacity }), { pickable });
  return grid;
}

// The background levels of the maps (map-worker.js): f → the request waiting for its grid and levels.
const MAPJOBS = { runner: null, pending: new Map() };
export function runMapJob({ src, bounds, n, levels }) {
  const F = S.fromText(String(src), ['x', 'y']), f = S.compileFloat(F), grid = sampleGraph(f, bounds, n, { domain: F, detail: false });
  return { grid, heights: levels, segs: contours(f, grid, levels) };
}
function mapRunner() {
  if (!MAPJOBS.runner) MAPJOBS.runner = jobRunner(new URL('./map-worker.js', import.meta.url), runMapJob, {
    onDone: (res, r) => {
      const hit = [...MAPJOBS.pending.entries()].find(([, p]) => p.id === r.id); if (!hit) return;
      const [f, p] = hit, e = { grid: res.grid, levels: new Map(res.heights.map((h, i) => [h, res.segs[i]])) };
      p.byF.set(p.key, e); if (p.byF.size > 8) p.byF.delete(p.byF.keys().next().value);
      MAPJOBS.pending.delete(f);
      if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('kv-levels-ready', { detail: { f } }));
    },
    onError: () => { MAPJOBS.pending.clear(); SvgMap.background = false; if (typeof document !== 'undefined') document.dispatchEvent(new CustomEvent('kv-levels-ready', { detail: {} })); },
  });
  return MAPJOBS.runner;
}
// A map of the (x, y) window in an SVG of 400 × 400 user units. Collect parts, then render once.
const LEVELS = new WeakMap();   // f → (window and grid size → { grid, levels: height → segments })
export class SvgMap {
  constructor(svg, B, { size = 400 } = {}) { this.svg = svg; this.B = B; this.size = size; this.parts = []; }
  X(x) { return ((x - this.B.x[0]) / (this.B.x[1] - this.B.x[0])) * this.size; }
  Y(y) { return this.size - ((y - this.B.y[0]) / (this.B.y[1] - this.B.y[0])) * this.size; }
  inv([px, py]) { return [this.B.x[0] + (px / this.size) * (this.B.x[1] - this.B.x[0]), this.B.y[0] + ((this.size - py) / this.size) * (this.B.y[1] - this.B.y[0])]; }
  add(s) { this.parts.push(s); return this; }
  axes() { const { B } = this; if (B.y[0] <= 0 && B.y[1] >= 0) this.add(`<path class="c3-axis" d="M0 ${this.Y(0).toFixed(1)}H${this.size}"/>`); if (B.x[0] <= 0 && B.x[1] >= 0) this.add(`<path class="c3-axis" d="M${this.X(0).toFixed(1)} 0V${this.size}"/>`); return this; }
  segs(list, cls) { if (list.length) this.add(`<path class="${cls}" d="${list.map(([a, b]) => `M${this.X(a[0]).toFixed(1)} ${this.Y(a[1]).toFixed(1)}L${this.X(b[0]).toFixed(1)} ${this.Y(b[1]).toFixed(1)}`).join('')}"/>`); return this; }
  line(pts, cls) { const ok = pts.filter((p) => p.every(Number.isFinite)); if (ok.length > 1) this.add(`<path class="${cls}" d="M${ok.map((p) => `${this.X(p[0]).toFixed(1)} ${this.Y(p[1]).toFixed(1)}`).join('L')}"/>`); return this; }
  polygon(pts, cls) { this.add(`<path class="${cls}" d="M${pts.map((p) => `${this.X(p[0]).toFixed(1)} ${this.Y(p[1]).toFixed(1)}`).join('L')}Z"/>`); return this; }
  circle(c, r, cls) { this.add(`<ellipse class="${cls}" cx="${this.X(c[0]).toFixed(1)}" cy="${this.Y(c[1]).toFixed(1)}" rx="${(r / (this.B.x[1] - this.B.x[0]) * this.size).toFixed(1)}" ry="${(r / (this.B.y[1] - this.B.y[0]) * this.size).toFixed(1)}"/>`); return this; }
  dot(p, cls, r = 5, title = '') { if (p.every(Number.isFinite)) this.add(`<circle class="${cls}" cx="${this.X(p[0]).toFixed(1)}" cy="${this.Y(p[1]).toFixed(1)}" r="${r}">${title ? `<title>${esc(title)}</title>` : ''}</circle>`); return this; }
  text(p, s, cls = 'c3-tick', dx = 6, dy = -6) { if (p.every(Number.isFinite)) this.add(`<text class="${cls}" x="${(this.X(p[0]) + dx).toFixed(1)}" y="${(this.Y(p[1]) + dy).toFixed(1)}">${esc(s)}</text>`); return this; }
  // an arrow from p along v (map units), with a head drawn as a small triangle
  arrow(p, v, cls) {
    const x0 = this.X(p[0]), y0 = this.Y(p[1]), x1 = this.X(p[0] + v[0]), y1 = this.Y(p[1] + v[1]), L = Math.hypot(x1 - x0, y1 - y0);
    if (!(L > 2) || ![x0, y0, x1, y1].every(Number.isFinite)) return this;
    const ux = (x1 - x0) / L, uy = (y1 - y0) / L, hl = Math.min(12, L * 0.4), hw = hl * 0.45;
    const bx = x1 - ux * hl, by = y1 - uy * hl;
    return this.add(`<g class="${cls}"><path d="M${x0.toFixed(1)} ${y0.toFixed(1)}L${bx.toFixed(1)} ${by.toFixed(1)}"/><path class="c3-head" d="M${x1.toFixed(1)} ${y1.toFixed(1)}L${(bx - uy * hw).toFixed(1)} ${(by + ux * hw).toFixed(1)}L${(bx + uy * hw).toFixed(1)} ${(by - ux * hw).toFixed(1)}Z"/></g>`);
  }
  // level curves of f at the given heights (sampled on a grid, crossings located on f itself). The grid and each
  // level's curve are kept for the same function (Milestone 3B, performance): moving a point redraws the map without
  // tracing the same levels again; only a new height (the level through the point) is traced.
  // Milestone 3B.1 (performance): where a page has turned on SvgMap.background and passes f's source text (src), a
  // missing grid and its levels are computed in map-worker.js instead, the levels asked for are drawn when they arrive,
  // and 'kv-levels-ready' tells the page to redraw its map. Same functions, same numbers; without workers, as before.
  levels(f, list, cls = 'c3-level', { n = 72, domain = null, src = null } = {}) {
    let byF = LEVELS.get(f); if (!byF) { byF = new Map(); LEVELS.set(f, byF); }
    const key = `${this.B.x}|${this.B.y}|${n}|${domain ? 1 : 0}`;
    let e = byF.get(key);
    if (!e && src && domain && SvgMap.background && typeof Worker !== 'undefined') {
      const pend = MAPJOBS.pending.get(f);
      if (!pend || pend.key !== key) MAPJOBS.pending.set(f, { key, byF, id: mapRunner().request({ src, bounds: { x: this.B.x, y: this.B.y }, n, levels: [...new Set(list)] }) });
      this.waiting = true;
      return list.map(() => []);
    }
    if (!e) { e = { grid: sampleGraph(f, { x: this.B.x, y: this.B.y }, n, { domain, detail: false }), levels: new Map() }; byF.set(key, e); if (byF.size > 8) byF.delete(byF.keys().next().value); }
    const miss = [...new Set(list.filter((h) => !e.levels.has(h)))];
    if (miss.length) { const all = contours(f, e.grid, miss); miss.forEach((h, i) => e.levels.set(h, all[i])); while (e.levels.size > 64) e.levels.delete(e.levels.keys().next().value); }
    const all = list.map((h) => e.levels.get(h));
    all.forEach((segs) => this.segs(segs, cls));
    return all;
  }
  render(title, id) { this.svg.innerHTML = `<title id="${id}">${esc(title)}</title>${this.parts.join('')}`; this.parts = []; }
}

// Evenly spaced heights covering the values f takes on a coarse grid of the window (between zLo and zHi).
export function levelHeights(f, B, count = 12, z = null) {
  let lo = Infinity, hi = -Infinity;
  for (let j = 0; j <= 40; j++) for (let i = 0; i <= 40; i++) { const v = f([B.x[0] + (B.x[1] - B.x[0]) * i / 40, B.y[0] + (B.y[1] - B.y[0]) * j / 40]); if (Number.isFinite(v)) { lo = Math.min(lo, v); hi = Math.max(hi, v); } }
  if (z) { lo = Math.max(lo, z[0]); hi = Math.min(hi, z[1]); }
  if (!(hi > lo)) return [];
  const st = (hi - lo) / (count + 1);
  return Array.from({ length: count }, (_, k) => lo + st * (k + 1));
}

// A one-variable graph (an SVG 400 × 220): x from a to b, y range from the data unless given.
export class SvgPlot {
  constructor(svg, [a, b], [lo, hi], { w = 400, h = 220, pad = 24 } = {}) { Object.assign(this, { svg, a, b, lo, hi, w, h, pad, parts: [] }); }
  X(t) { return this.pad + ((t - this.a) / (this.b - this.a)) * (this.w - 2 * this.pad); }
  Y(v) { return this.h - this.pad - ((v - this.lo) / (this.hi - this.lo)) * (this.h - 2 * this.pad); }
  add(s) { this.parts.push(s); return this; }
  axes(xLabel = '', yLabel = '') {
    if (this.lo <= 0 && this.hi >= 0) this.add(`<path class="c3-axis" d="M${this.pad} ${this.Y(0).toFixed(1)}H${this.w - this.pad}"/>`);
    if (this.a <= 0 && this.b >= 0) this.add(`<path class="c3-axis" d="M${this.X(0).toFixed(1)} ${this.pad}V${this.h - this.pad}"/>`);
    this.add(`<text class="c3-tick" x="${this.w - this.pad}" y="${this.h - 6}" text-anchor="end">${esc(xLabel)}</text><text class="c3-tick" x="4" y="14">${esc(yLabel)}</text>`);
    this.add(`<text class="c3-tick" x="${this.pad}" y="${this.h - 6}">${esc(sig(this.a, 3))}</text><text class="c3-tick" x="4" y="${(this.h - this.pad).toFixed(1)}">${esc(sig(this.lo, 3))}</text><text class="c3-tick" x="4" y="${(this.pad + 10).toFixed(1)}">${esc(sig(this.hi, 3))}</text>`);
    return this;
  }
  curve(pts, cls) {
    let d = '', pen = false;
    for (const [t, v] of pts) { if (!Number.isFinite(v) || v < this.lo - 10 * (this.hi - this.lo) || v > this.hi + 10 * (this.hi - this.lo)) { pen = false; continue; } d += `${pen ? 'L' : 'M'}${this.X(t).toFixed(1)} ${this.Y(Math.max(this.lo - (this.hi - this.lo), Math.min(this.hi + (this.hi - this.lo), v))).toFixed(1)}`; pen = true; }
    if (d) this.add(`<path class="${cls}" d="${d}"/>`); return this;
  }
  seg(p, q, cls) { this.add(`<path class="${cls}" d="M${this.X(p[0]).toFixed(1)} ${this.Y(p[1]).toFixed(1)}L${this.X(q[0]).toFixed(1)} ${this.Y(q[1]).toFixed(1)}"/>`); return this; }
  dot(p, cls, r = 5, title = '') { if (p.every(Number.isFinite)) this.add(`<circle class="${cls}" cx="${this.X(p[0]).toFixed(1)}" cy="${this.Y(p[1]).toFixed(1)}" r="${r}">${title ? `<title>${esc(title)}</title>` : ''}</circle>`); return this; }
  vline(t, cls) { this.add(`<path class="${cls}" d="M${this.X(t).toFixed(1)} ${this.pad}V${this.h - this.pad}"/>`); return this; }
  render(title, id) { this.svg.innerHTML = `<title id="${id}">${esc(title)}</title><rect class="c3-plotbg" x="0" y="0" width="${this.w}" height="${this.h}"/>${this.parts.join('')}`; this.parts = []; }
}
// y range of sampled values, padded, falling back to [−1, 1]
export function rangeOf(vals, pad = 0.08) {
  const ok = vals.filter(Number.isFinite); if (!ok.length) return [-1, 1];
  // a range below 10⁻¹² of the values' size is rounding: pad it (by 1, or by half the size for small values); 3B.1:
  // was hi − lo < 10⁻⁹, so the plot of a small function was drawn flat
  let lo = Math.min(...ok), hi = Math.max(...ok); const m0 = Math.max(Math.abs(lo), Math.abs(hi));
  if (hi - lo <= 1e-12 * m0 || hi === lo) { const d = m0 > 0 ? Math.min(1, 0.5 * m0) : 1; lo -= d; hi += d; }
  const m = (hi - lo) * pad; return [lo - m, hi + m];
}

// Clicks and arrow keys on a map move a point (rounded to `step`), within the window.
export function mapPointer(svg, map, { step = 0.05, get, set }) {
  const clamp = (v, [a, b]) => Math.max(a, Math.min(b, v));
  const round = (v) => Math.round(v / step) * step;
  svg.addEventListener('click', (e) => {
    const r = svg.getBoundingClientRect(), px = ((e.clientX - r.left) / r.width) * map.size, py = ((e.clientY - r.top) / r.height) * map.size;
    const [x, y] = map.inv([px, py]); set([clamp(round(x), map.B.x), clamp(round(y), map.B.y)]);
  });
  svg.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 1], ArrowDown: [0, -1] }[e.key]; if (!d) return;
    e.preventDefault(); const [x, y] = get(), k = e.shiftKey ? 5 : 1;
    set([clamp(round(x + d[0] * step * k), map.B.x), clamp(round(y + d[1] * step * k), map.B.y)]);
  });
}
// A number as text the engine reads back exactly (snapped decimals)
export const t2 = (v) => dec(v, 3).replace('−', '-');
export { $ };

// A window centred on (a, b) with half-width `half` in x and y, and a z-window centred on f(a, b) whose half-height is
// between `half` and 1.5·half (so the box stays close to a cube; a steeper surface is cut at the window, as in A2).
export function windowAround(fn, a, b, half = 2, f0 = null) {
  const B = { x: [a - half, a + half], y: [b - half, b + half] }, vals = [];
  for (let j = 0; j <= 24; j++) for (let i = 0; i <= 24; i++) { const v = fn.f([B.x[0] + 2 * half * i / 24, B.y[0] + 2 * half * j / 24]); if (Number.isFinite(v)) vals.push(v); }
  vals.sort((u, v) => u - v);
  // centred on f(a, b) when it is given (so the point is in the middle of the box), else on the median value
  const c = Number.isFinite(f0) ? f0 : vals.length ? vals[vals.length >> 1] : 0;
  const spread = vals.length ? (vals[Math.ceil(vals.length * 0.9) - 1] - vals[Math.floor(vals.length * 0.1)]) / 2 : half;
  const zh = Math.max(half, Math.min(1.5 * half, spread * 1.1));
  const r = (v) => Math.round(v * 4) / 4;
  return { ...B, z: [r(c - zh), r(c - zh) + 2 * zh] };
}

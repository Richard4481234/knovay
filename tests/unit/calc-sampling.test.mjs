// Regression tests for the Milestone 3A.0 corrections to sampling (sample.js, enclose.js). Each test checks the
// geometry that is actually generated (the triangles from meshes.gridSurface, contour segments, curve chords) against
// the excluded set worked out by hand, not only whether the evaluator reports undefined values. The independent check
// with mpmath interval arithmetic is in tools/verify/calc3a0_check.py.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../assets/kv/calc/sym.js';
import { sampleGraph, contours, sampleCurve, continuousOn, edgeCheck, crossing, CELL } from '../../assets/kv/calc/sample.js';
import { compileEnclosure, domainDecider } from '../../assets/kv/calc/enclose.js';
import { curve } from '../../assets/kv/calc/curves.js';
import { gridSurface } from '../../assets/kv/view3d/meshes.js';

const F = (src) => S.fromText(src, ['x', 'y']);
const graph = (src, bounds, n, opts = {}) => { const G = F(src); return sampleGraph(S.compileFloat(G), bounds, n, { domain: G, ...opts }); };
const plain = (src, bounds, n) => sampleGraph(S.compileFloat(F(src)), bounds, n);   // sampling only, no conditions
const drawn = (g) => g.cells.reduce((a, b) => a + b, 0);
// The triangles of the mesh the page would draw, as [[x, y], [x, y], [x, y]].
function triangles(g) {
  const m = gridSurface(g), out = [];
  for (let i = 0; i < m.indices.length; i += 3) out.push([0, 1, 2].map((k) => { const v = m.indices[i + k]; return [m.positions[3 * v], m.positions[3 * v + 1]]; }));
  return out;
}
const range = (tri, k) => [Math.min(...tri.map((p) => p[k])), Math.max(...tri.map((p) => p[k]))];
const crosses = ([lo, hi], v) => lo <= v && v <= hi;   // closed: touching the excluded line counts
// distance from the origin (or c) to a triangle, and the largest distance (at a vertex: distance is convex)
function distToTriangle(tri, c = [0, 0]) {
  const P = tri.map(([x, y]) => [x - c[0], y - c[1]]);
  const seg = (a, b) => { const d = [b[0] - a[0], b[1] - a[1]], t = Math.max(0, Math.min(1, -(a[0] * d[0] + a[1] * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1))); return Math.hypot(a[0] + t * d[0], a[1] + t * d[1]); };
  const s = (a, b) => Math.sign(a[0] * b[1] - a[1] * b[0]), inside = s(P[0], P[1]) === s(P[1], P[2]) && s(P[1], P[2]) === s(P[2], P[0]);
  return inside ? 0 : Math.min(seg(P[0], P[1]), seg(P[1], P[2]), seg(P[2], P[0]));
}
const maxDist = (tri, c = [0, 0]) => Math.max(...tri.map(([x, y]) => Math.hypot(x - c[0], y - c[1])));
// many points of a triangle (barycentric grid), for checks without a closed form
function* dense(tri, k = 12) { for (let i = 0; i <= k; i++) for (let j = 0; j <= k - i; j++) { const a = i / k, b = j / k, c = 1 - a - b; yield [0, 1].map((q) => a * tri[0][q] + b * tri[1][q] + c * tri[2][q]); } }

const B = { x: [-3, 3], y: [-3, 3] }, Z = { zWindow: [-4, 4] };

test('the reported cases: (x − 0.5)/(x − 0.5) and (x − 0.25)/(x − 0.25) are not drawn across their excluded line on any tested grid', () => {
  const f = S.compileFloat(F('(x - 0.5)/(x - 0.5)'));
  assert.equal(continuousOn(f, [0, 0], [1, 0], f([0, 0]), f([1, 0]), 1), false, 'an edge is not accepted on its end values alone');
  assert.equal(edgeCheck(f, [0, 0], [1, 0], 1, 1, 1), 'undefined');
  for (const [src, a] of [['(x - 0.5)/(x - 0.5)', 0.5], ['(x - 0.25)/(x - 0.25)', 0.25]]) {
    for (const g of [graph(src, { x: [0, 1], y: [0, 1] }, 1), plain(src, { x: [0, 1], y: [0, 1] }, 1)]) {
      assert.equal(drawn(g), 0, `${src}: the single cell over [0, 1]² is not drawn`);
      assert.equal(g.kinds[0], CELL.EXCLUDED);
    }
    for (const n of [1, 2, 3, 7, 47, 48, 64]) {
      const g = graph(src, { x: [0, 1], y: [0, 1] }, n);
      for (const t of triangles(g)) assert.ok(!crosses(range(t, 0), a), `${src}, n = ${n}: a triangle meets x = ${a}`);
      assert.ok(drawn(g) > 0 || n < 3);
    }
  }
});

test('poles with equal values at both ends of an edge are found by sampling too', () => {
  for (const [src, p] of [['1/(x - 0.5)^2', 0.5], ['1/(x - 0.4)^2', 0.4], ['1/abs(x - 0.37)', 0.37]]) {
    const f = S.compileFloat(F(src));
    assert.notEqual(edgeCheck(f, [0, 0], [1, 0], f([0, 0]), f([1, 0]), 1), 'ok', src);
    const g = plain(src, { x: [0, 1], y: [0, 1] }, 4);
    for (const t of triangles(g)) assert.ok(!crosses(range(t, 0), p), `${src}: sampling drew across the pole`);
  }
});

test('domains as typed: x²/x², 1/(x − a), tan x, ln(x − y), √(x² + y² − 1)', () => {
  for (const n of [47, 48]) {
    for (const [src, a] of [['x^2/x^2', 0], ['1/(x - 0.3)', 0.3], ['1/(x + 1/3)', -1 / 3], ['(x - 1/7)/(x - 1/7)', 1 / 7]]) {
      const g = graph(src, B, n, Z);
      for (const t of triangles(g)) assert.ok(!crosses(range(t, 0), a), `${src}, n = ${n}`);
      assert.ok(g.excluded >= n, `${src}: a column of cells is excluded (${g.excluded})`);
    }
    const tan = graph('tan(x)', B, n, Z);
    for (const t of triangles(tan)) for (const k of [-1, 0]) assert.ok(!crosses(range(t, 0), Math.PI / 2 + k * Math.PI), `tan, n = ${n}`);
    const ln = graph('ln(x - y)', B, n, Z);
    for (const t of triangles(ln)) for (const [x, y] of t) assert.ok(x - y > 0, 'ln(x − y): every vertex in x > y (a convex region, so every triangle)');
    assert.ok(ln.excluded > 1000 && drawn(ln) > 1000 && ln.domainEdge > 0);
    const ring = graph('sqrt(x^2 + y^2 - 1)', B, n, Z);
    for (const t of triangles(ring)) assert.ok(distToTriangle(t) >= 1, '√(x² + y² − 1): no triangle enters the open unit disc');
  }
});

test('excluded interior curves: a circle and a parabola', () => {
  const circle = graph('1/(x^2 + y^2 - 2)', B, 48, Z);
  for (const t of triangles(circle)) assert.ok(distToTriangle(t) > Math.SQRT2 || maxDist(t) < Math.SQRT2, 'no triangle meets the circle r = √2');
  const parab = graph('1/(y - x^2)', B, 48, Z);
  for (const t of triangles(parab)) {
    const s = [...dense(t)].map(([x, y]) => Math.sign(y - x * x));
    assert.ok(s.every((v) => v === s[0]) && s[0] !== 0, 'no triangle meets y = x²');
  }
  assert.ok(circle.excluded > 0 && parab.excluded > 0);
});

test('small and disconnected domain components', () => {
  // defined only on a disc of radius 0.1: too small for a 0.125 grid, so nothing is drawn, and the page is told why
  const tiny = graph('sqrt(0.01 - (x - 0.31)^2 - (y - 0.27)^2)', B, 48, Z);
  assert.equal(drawn(tiny), 0); assert.ok(tiny.domainEdge > 0);
  // the same disc on a finer grid: drawn, and only inside the disc
  const fine = graph('sqrt(0.01 - (x - 0.31)^2 - (y - 0.27)^2)', { x: [0, 1], y: [0, 1] }, 64);
  assert.ok(drawn(fine) > 0);
  for (const t of triangles(fine)) assert.ok(maxDist(t, [0.31, 0.27]) <= 0.1 + 1e-12);
  // a checkerboard of components: √(sin 3x · sin 3y), defined where the two signs agree
  const chk = graph('sqrt(sin(3x)*sin(3y))', B, 48, Z), L = Math.PI / 3;
  assert.ok(drawn(chk) > 500);
  for (const t of triangles(chk)) {
    for (const k of [0, 1]) { const [lo, hi] = range(t, k); assert.ok(Math.floor(lo / L + 1e-12) === Math.floor(hi / L - 1e-12) || Math.abs(hi - lo) < 1e-12, 'a triangle stays within one square'); }
    const [cx, cy] = [0, 1].map((k) => (t[0][k] + t[1][k] + t[2][k]) / 3);
    assert.ok(Math.sin(3 * cx) * Math.sin(3 * cy) >= 0);
  }
});

test('steep but continuous functions are drawn in full, with or without conditions', () => {
  for (const src of ['atan(200(x - 0.3))', 'atan(50x)', 'exp(3x)', 'x^9']) {
    const g = graph(src, { x: [-1, 1], y: [-1, 1] }, 48), p = plain(src, { x: [-1, 1], y: [-1, 1] }, 48);
    assert.equal(drawn(g), 48 * 48, src); assert.equal(g.excluded + g.unresolved + g.broken, 0, src);
    assert.equal(p.broken + p.excluded, 0, `${src} by sampling`);
  }
});

test('narrow peaks and fast oscillation: drawn, and reported as possibly missing detail', () => {
  const peak = graph('exp(-2000((x - 0.31)^2 + (y - 0.27)^2))', B, 48, Z);
  assert.equal(drawn(peak), 48 * 48);
  assert.ok(peak.underResolved >= 1, 'the cell holding the peak is flagged');
  const osc = graph('sin(40x)', B, 48, Z);
  assert.equal(drawn(osc), 48 * 48); assert.equal(osc.underResolved, 48 * 48);
  for (const src of ['sin(5x)*cos(5y)', 'x^2 - y^2', '4 - x^2 - y^2']) assert.equal(graph(src, B, 48, Z).underResolved, 0, `${src} is resolved by the grid`);
});

test('the categories are kept apart: excluded, unresolved, clipped, drawn', () => {
  const g = graph('1/(x - 0.3)', B, 48, Z);
  const k = [...g.kinds].reduce((m, v) => ((m[v] = (m[v] || 0) + 1), m), {});
  assert.equal(k[CELL.DRAWN], drawn(g)); assert.equal(k[CELL.EXCLUDED], g.excluded); assert.equal(k[CELL.CLIPPED], g.clipped);
  assert.equal(drawn(g) + g.excluded + g.clipped + g.unresolved + g.broken, 48 * 48);
  assert.ok(g.clipped > 0 && g.excluded > 0);
  // a cell touching a domain boundary that it never crosses cannot be decided by enclosures: unresolved, not drawn
  const ring = graph('sqrt(x^2 + y^2 - 1)', B, 48, Z);
  assert.ok(ring.unresolved > 0);
  // (x − 1)² + 1 never vanishes, but on wide cells its enclosure overlaps 0, so the cells must be split to decide;
  // with no budget for splitting they are left unresolved rather than guessed
  const wide = graph('1/(x^2 - 2x + 2)', B, 4), tight = graph('1/(x^2 - 2x + 2)', B, 4, { budget: 0 });
  assert.equal(drawn(wide), 16); assert.equal(wide.unresolved, 0);
  assert.ok(tight.budgetExhausted && tight.unresolved > 0 && drawn(tight) < 16);
});

test('enclosures contain the values; the decider never calls a box inside when it is not', () => {
  const rnd = ((s) => () => ((s = (s * 48271) % 2147483647) / 2147483647))(7);
  for (const src of ['sin(x)*cos(y)', 'tan(x) + y', 'x^(1/3) - y^2', 'ln(x^2 + y) * exp(-x)', 'asin(x/2) + acos(y/3)', 'abs(x - y)^(3/2)', 'x^y', 'sqrt(x)/(y - 1)']) {
    const G = F(src), f = S.compileFloat({ expr: G.expr, conditions: [] }, ['x', 'y']), enc = compileEnclosure(G.expr, ['x', 'y']);
    for (let k = 0; k < 300; k++) {
      const x0 = rnd() * 6 - 3, y0 = rnd() * 6 - 3, w = rnd() * 0.5, box = [[x0, x0 + w], [y0, y0 + w]], E = enc(box);
      for (let j = 0; j < 20; j++) {
        const v = f([x0 + w * rnd(), y0 + w * rnd()]);
        if (Number.isFinite(v)) assert.ok(E && v >= E[0] && v <= E[1], `${src}: value ${v} outside ${E} on ${JSON.stringify(box)}`);
      }
    }
  }
  const d = domainDecider(F('1/(x - 0.25)').conditions, ['x', 'y']);
  assert.equal(d([[0, 1], [0, 1]]), 'meets'); assert.equal(d([[0.3, 1], [0, 1]]), 'inside'); assert.equal(d([[0, 0.25], [0, 1]]), 'meets');
});

test('contour crossings are checked: x³⁰ on [0, 1]², every grid, every level', () => {
  const f = S.compileFloat(F('x^30'));
  for (const n of [1, 2, 3, 4, 5, 8, 16, 32]) {
    const g = graph('x^30', { x: [0, 1], y: [0, 1] }, n), levels = [1e-6, 0.001, 0.1, 0.5, 0.9, 0.999];
    const segs = contours(f, g, levels);
    levels.forEach((c, i) => {
      assert.equal(segs.unresolved[i], 0);
      for (const s of segs[i]) for (const p of s) assert.ok(Math.abs(f(p) - c) <= 1e-9 * Math.max(1, c) || Math.abs(p[0] - Math.pow(c, 1 / 30)) <= 1e-11, `n = ${n}, level ${c}: residual ${Math.abs(f(p) - c)}`);
    });
  }
  // the finder refuses rather than returns an unchecked point
  assert.equal(crossing(() => NaN, [0, 0], [1, 0], -1, 1, 0), null);
  assert.equal(crossing((p) => p[0], [0, 0], [1, 0], 0.5, 1, 0), null, 'no sign change: nothing to find');
  const r = crossing((p) => p[0] ** 30, [0, 0], [1, 0], -0.1, 0.9, 0.1);
  assert.ok(r && Math.abs(r.p[0] ** 30 - 0.1) <= 1e-9);
});

test('contours are drawn only on drawn cells: never along an excluded line', () => {
  const src = '(x - 0.25)*y/(x - 0.25)', G = F(src), f = S.compileFloat(G);
  for (const n of [1, 3, 8, 40]) {
    const g = graph(src, { x: [0, 1], y: [0, 1] }, n), [segs] = contours(f, g, [0.5]);
    for (const [a, b] of segs) assert.ok(!crosses([Math.min(a[0], b[0]), Math.max(a[0], b[0])], 0.25) || n === 1, `n = ${n}`);
    if (n === 1) assert.equal(segs.length, 0);
  }
});

test('curves: chords across excluded parameters are left out, and pieces reach close to them', () => {
  const box = { x: [-3, 3], y: [-5, 5], z: [-1, 1] };
  const hole = curve(['t', '(t - 0.5)/(t - 0.5)', '0']);
  const ph = sampleCurve(hole.r, [0, 1], { conditions: hole.conditions, box });
  assert.equal(ph.length, 2);
  for (const piece of ph) for (let i = 1; i < piece.ts.length; i++) assert.ok(!crosses([piece.ts[i - 1], piece.ts[i]], 0.5));
  assert.ok(0.5 - ph[0].ts[ph[0].ts.length - 1] < 1e-6 && ph[1].ts[0] - 0.5 < 1e-6, 'the gap is narrow');
  const tan = curve(['t', 'tan(t)', '0']), pt = sampleCurve(tan.r, [-3, 3], { conditions: tan.conditions, box });
  assert.equal(pt.length, 3);
  for (const piece of pt) {
    for (const p of piece) assert.ok(Math.abs(p[1]) <= 5 + 1e-9);
    for (let i = 1; i < piece.ts.length; i++) for (const k of [-1, 0]) assert.ok(!crosses([piece.ts[i - 1], piece.ts[i]], Math.PI / 2 + k * Math.PI));
  }
  const ln = curve(['t', 'ln(t)', '0']), pl = sampleCurve(ln.r, [-1, 2], { conditions: ln.conditions, box });
  assert.equal(pl.length, 1); for (const t of pl[0].ts) assert.ok(t > 0);
  const helix = curve(['cos(t)', 'sin(t)', 't/4']);
  assert.equal(sampleCurve(helix.r, [0, 4 * Math.PI], { conditions: helix.conditions }).length, 1);
});

test('§5, the original regression: x³⁰ on one cell over [0, 1]², level 0.01', () => {
  const G = F('x^30'), f = S.compileFloat(G), g = graph('x^30', { x: [0, 1], y: [0, 1] }, 1), out = contours(f, g, [0.01]);
  const want = Math.pow(0.01, 1 / 30);   // 0.8576958985908941; the old refinement gave 0.6655141 (residual −0.009995)
  assert.equal(out[0].length, 1, 'one segment, from the bottom edge to the top edge');
  for (const v of out[0][0]) { assert.ok(Math.abs(v[0] - want) <= 1e-12, `vertex at x = ${v[0]}`); assert.ok(Math.abs(f(v) - 0.01) <= 1e-9 * 0.01 + 1e-15); }
  const st = out.stats[0];
  assert.equal(st.unresolved, 0); assert.equal(st.residual, 2, 'both crossings accepted by residual, with the position pinned too');
  assert.ok(st.maxBracket <= 1e-9, `a crossing within ${st.maxBracket} of each vertex`);
});

test('§5: residual and bracket acceptance are different guarantees', () => {
  // flat: (x − 0.5)⁹ has |f| < 10⁻⁹ as far as 0.1 from its root, so a small residual must not end the search
  const flat = S.compileFloat(F('(x - 0.5)^9'));
  for (const [a, b] of [[0, 0.9], [0.13, 1], [0, 1]]) {
    const r = crossing(flat, [a, 0], [b, 0], flat([a, 0]), flat([b, 0]), 0);
    assert.ok(r && Math.abs(r.p[0] - 0.5) <= r.bracket && r.bracket <= 1e-9, JSON.stringify(r));
  }
  // steep: atan(10⁸(x − 0.3)) = 0.5 cannot reach a residual of 10⁻⁹ in floating point; accepted by its bracket instead
  const steep = S.compileFloat(F('atan(100000000(x - 0.3))')), root = 0.3 + Math.tan(0.5) / 1e8;
  const q = crossing(steep, [0, 0], [1, 0], steep([0, 0]) - 0.5, steep([1, 0]) - 0.5, 0.5);
  assert.ok(q && Math.abs(q.p[0] - root) <= 1e-12 + 1e-16, JSON.stringify(q));
  assert.ok(q.accepted === 'bracket' || q.residual <= 1e-9, 'a large residual is only ever accepted with a bracket of at most 1e-12');
  // an end exactly on the level is the crossing; no sign change means nothing to find; an undefined point is never returned
  assert.equal(crossing(flat, [0.5, 0], [1, 0], 0, 1, 0).accepted, 'endpoint');
  assert.equal(crossing(flat, [0, 0], [1, 0], 1, 2, 0), null);
  assert.equal(crossing(() => NaN, [0, 0], [1, 0], -1, 1, 0), null);
  assert.equal(crossing(flat, [0, 0], [0, 0], -1, 1, 0), null, 'a degenerate edge');
});

test('§5: unresolved edges counted once, degenerate segments dropped, plateaus reported, saddles resolved', () => {
  // f is undefined inside the edges (as no drawn cell allows): unresolved, counted once per edge, nothing drawn
  const g1 = graph('x - 0.4', { x: [0, 1], y: [0, 1] }, 1), bad = contours((p) => (p[0] === 0 || p[0] === 1 ? p[0] - 0.4 : NaN), g1, [0]);
  assert.equal(bad.stats[0].unresolved, 2); assert.equal(bad[0].length, 0);
  // a contour that only touches a corner: four cells, each would give a zero-length segment at (1/2, 1/2)
  const cap = graph('-((x - 0.5)^2 + (y - 0.5)^2)', { x: [0, 1], y: [0, 1] }, 2), [cs] = contours(S.compileFloat(F('-((x - 0.5)^2 + (y - 0.5)^2)')), cap, [0]);
  assert.equal(cs.length, 0); assert.equal(contours(S.compileFloat(F('-((x - 0.5)^2 + (y - 0.5)^2)')), cap, [0]).stats[0].degenerate, 4);
  // f = c on a whole region: not drawn as a line, and reported
  const flat = graph('1 + 0*x', { x: [0, 1], y: [0, 1] }, 3);
  assert.equal(contours(() => 1, flat, [1]).stats[0].plateau, 9);
  // a line through grid points: crossings at the ends of edges
  const line = graph('x - 0.5', { x: [0, 1], y: [0, 1] }, 2), lc = contours(S.compileFloat(F('x - 0.5')), line, [0]);
  assert.ok(lc.stats[0].endpoint >= 2); for (const [a, b] of lc[0]) assert.ok(a[0] === 0.5 && b[0] === 0.5);
  // a saddle cell: (x − 0.1)(y − 0.1) = 0.05 on one cell over [−1, 1]²; each segment stays on one branch of the hyperbola
  const sad = graph('(x - 0.1)*(y - 0.1)', { x: [-1, 1], y: [-1, 1] }, 1), sf = S.compileFloat(F('(x - 0.1)*(y - 0.1)')), [ss] = contours(sf, sad, [0.05]);
  assert.equal(ss.length, 2);
  for (const [a, b] of ss) { assert.equal(Math.sign(a[0] - 0.1), Math.sign(b[0] - 0.1)); assert.ok(Math.abs(sf(a) - 0.05) <= 1e-9 && Math.abs(sf(b) - 0.05) <= 1e-9); }
});

test('§5: the rendered gap around an excluded line is whole cells wide, and float32 does not close it', () => {
  for (const [n, cellsWide] of [[48, 2], [47, 1]]) {
    const g = graph('(x - 0.25)/(x - 0.25)', B, n, Z), tris = triangles(g);   // float32 positions, as drawn
    const left = Math.max(...tris.flat().map((p) => p[0]).filter((x) => x < 0.25)), right = Math.min(...tris.flat().map((p) => p[0]).filter((x) => x > 0.25));
    assert.ok(left < 0.25 && right > 0.25 && Math.fround(left) === left && Math.fround(right) === right, 'the gap strictly contains x = 1/4 in float32');
    assert.ok(Math.abs((right - left) - cellsWide * 6 / n) < 1e-6, `n = ${n}: the gap is ${cellsWide} cell(s) wide (${right - left}), not the width of a line`);
  }
});

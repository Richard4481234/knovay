// Sampling functions for drawing, made so as not to join what the mathematics separates (Milestone 3A.0, corrected).
// Sampling is finite: what it guarantees, and what it cannot see, is stated below.
//
// Two ways of deciding whether a cell of a surface, or a chord of a curve, may be drawn:
//
// 1. With the expression's domain conditions (the normal case: every Calculo 3D expression has them, recorded from
//    the expression as typed, before any simplification). Each cell is tested as a closed box by interval
//    enclosures of the conditions (enclose.js): it is drawn only if every condition provably holds on the whole cell.
//    Every supported function is continuous on its domain, so f is then continuous on the cell, and the cell does
//    not cross a hole, a pole or a boundary of the domain, as far as the enclosures are reliable (see enclose.js:
//    reliable in practice, not a formal proof). A cell where a condition is found to fail is "excluded"; one that
//    could not be decided within the depth and budget limits is "unresolved"; neither is drawn. This test does not
//    use f's value, so a simplification such as (x − 1/2)/(x − 1/2) = 1 cannot hide the excluded line.
// 2. Without conditions (a plain function, as in some tests): by sampling (edgeCheck). An edge is never accepted
//    on its end values alone: it is sampled at up to 256 points and accepted only if the changes between neighbouring
//    samples shrink as the samples get closer. This can miss an undefined point or a jump narrower than 1/256 of an
//    edge, and it says so.
//
// Neither way can see detail that the grid itself is too coarse to show (a narrow peak between grid points). Where
// the expression is known, a drawn cell is also checked by an enclosure of f: if f may go well beyond the values at
// the cell's corners, the cell is counted as "underResolved" so the page can say that the picture may miss detail.
//
// Functions are plain JS functions of an array point, returning NaN where undefined (sym.compileFloat does that).
import { domainDecider, compileEnclosure } from './enclose.js';


// Sampling test of the segment a→b (no conditions known). fa, fb: values at the ends; scale: the size of a change
// that matters in the picture. Returns 'ok', 'undefined' (a sample is undefined) or 'jump' (a jump or a pole).
// Never decided on the end values alone: the segment is sampled uniformly at 16, 64 and then 256 points, and M, the
// largest change between neighbouring samples, is compared. For a continuous function M shrinks as the samples get
// closer (by about 4 each time where f is smooth, by 4^(1/3) for a cube root): the segment is accepted if M at 256
// points is at most 0.7 of M at 64, or below a thousandth of the scale. Across a jump M stays the same; across a pole
// it grows. A feature narrower than 1/256 of the segment can still be missed, and a continuous function steeper than
// that resolution, or with a root of order 8 or more, can be taken for a jump (it is then not drawn).
export function edgeCheck(f, a, b, fa, fb, scale) {
  if (!Number.isFinite(fa) || !Number.isFinite(fb)) return 'undefined';
  const at = (s) => a.map((x, i) => x + (b[i] - x) * s), tiny = 1e-3 * scale;
  let M64 = Infinity;
  for (const N of [16, 64, 256]) {
    let M = 0, last = fa;
    for (let i = 1; i <= N; i++) {
      const v = i === N ? fb : f(at(i / N));
      if (!Number.isFinite(v)) return 'undefined';
      const d = Math.abs(v - last); if (d > M) M = d; last = v;
    }
    if (M <= tiny) return 'ok';
    if (N === 64) M64 = M;
    if (N === 256) return M <= 0.7 * M64 ? 'ok' : 'jump';
  }
  return 'jump';
}
export const continuousOn = (f, a, b, fa, fb, scale) => edgeCheck(f, a, b, fa, fb, scale) === 'ok';

// What happened to each cell of a sampled graph.
export const CELL = Object.freeze({ DRAWN: 1, EXCLUDED: 2, UNRESOLVED: 3, CLIPPED: 4, BROKEN: 5 });

// A grid over [x0, x1] × [y0, y1] for z = f(x, y).
//   n: cells per side. zWindow: [zmin, zmax]; a cell with a corner outside it is not drawn (clipped).
//   domain: the expression ({ expr, conditions, variables }, as sym.fromText returns it): its conditions decide which
//     cells may be drawn (see the top of this file). Without it, cells are tested by sampling.
// Returns { nx, ny, points (xyz, NaN where undefined), values, cells (1 = draw), kinds (a CELL value per cell), and
//   counts: excluded (meets the excluded set), domainEdge (of those, cells with a defined corner, where the surface
//   stops short of the edge of f's domain), unresolved, clipped, broken (a jump or pole found by sampling, without
//   conditions), underResolved (drawn, but f may have detail finer than the cell), budgetExhausted }.
export function sampleGraph(f, { x: [x0, x1], y: [y0, y1] }, n = 48, { zWindow = null, domain = null, budget = null, detail = true } = {}) {
  const nx = n + 1, ny = n + 1, points = new Float64Array(nx * ny * 3), values = new Float64Array(nx * ny);
  const X = (i) => x0 + (x1 - x0) * i / n, Y = (j) => y0 + (y1 - y0) * j / n;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const x = X(i), y = Y(j), z = f([x, y]), k = j * nx + i;
    values[k] = z; points[3 * k] = x; points[3 * k + 1] = y; points[3 * k + 2] = z;
  }
  let lo = Infinity, hi = -Infinity;
  for (const v of values) if (Number.isFinite(v)) { if (v < lo) lo = v; if (v > hi) hi = v; }
  const scale = zWindow ? zWindow[1] - zWindow[0] : hi >= lo ? Math.max(1e-9, hi - lo) : 1;
  const order = domain ? domain.variables || ['x', 'y'] : null;
  const decide = domain ? domainDecider(domain.conditions || [], order, { budget: budget ?? Math.max(20000, 12 * n * n) }) : null;
  // detail: false skips the test for detail finer than the grid (underResolved), for a caller that never reports it
  const encF = detail && domain && domain.expr ? compileEnclosure(domain.expr, order) : null;
  const cells = new Uint8Array(n * n), kinds = new Uint8Array(n * n);
  const count = { excluded: 0, domainEdge: 0, unresolved: 0, clipped: 0, broken: 0, underResolved: 0 };
  const edgeMemo = new Map();
  const edge = (ka, kb) => {
    const key = ka < kb ? ka * 1e7 + kb : kb * 1e7 + ka;
    if (!edgeMemo.has(key)) edgeMemo.set(key, edgeCheck(f, [points[3 * ka], points[3 * ka + 1]], [points[3 * kb], points[3 * kb + 1]], values[ka], values[kb], scale));
    return edgeMemo.get(key);
  };
  const mark = (c, kind, what) => { kinds[c] = kind; count[what]++; };
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
    const c = j * n + i, a = j * nx + i, b = a + 1, cc = a + nx, d = cc + 1, vs = [values[a], values[b], values[cc], values[d]];
    const box = [[X(i), X(i + 1)], [Y(j), Y(j + 1)]];
    if (decide) {
      const r = decide(box);
      if (r === 'meets') { mark(c, CELL.EXCLUDED, 'excluded'); if (vs.some(Number.isFinite)) count.domainEdge++; continue; }
      if (r === 'unresolved') { mark(c, CELL.UNRESOLVED, 'unresolved'); continue; }
      // inside: f is defined and continuous on the closed cell; a corner that is still not finite overflowed
      if (vs.some((v) => !Number.isFinite(v))) { mark(c, CELL.CLIPPED, 'clipped'); continue; }
    } else {
      if (vs.some((v) => !Number.isFinite(v))) { mark(c, CELL.EXCLUDED, 'excluded'); if (vs.some(Number.isFinite)) count.domainEdge++; continue; }
      const e = [edge(a, b), edge(cc, d), edge(a, cc), edge(b, d)];
      if (e.includes('undefined')) { mark(c, CELL.EXCLUDED, 'excluded'); count.domainEdge++; continue; }
      if (e.includes('jump')) { mark(c, CELL.BROKEN, 'broken'); continue; }
      // the cell's interior too: a hole or spike strictly inside it
      const fc = f([(box[0][0] + box[0][1]) / 2, (box[1][0] + box[1][1]) / 2]);
      if (!Number.isFinite(fc)) { mark(c, CELL.EXCLUDED, 'excluded'); count.domainEdge++; continue; }
    }
    if (zWindow && vs.some((v) => v < zWindow[0] || v > zWindow[1])) { mark(c, CELL.CLIPPED, 'clipped'); continue; }
    kinds[c] = CELL.DRAWN; cells[c] = 1;
    if (encF && mayHideDetail(encF, box, vs, scale)) count.underResolved++;
  }
  return { nx, ny, points, values, cells, kinds, scale, ...count, budgetExhausted: decide ? decide.stats().exhausted : false };
}
// Could f, on this drawn cell, go more than 5% of the picture's height beyond the values at its corners? Tested by an
// enclosure, refined once by quarters (an enclosure over-estimates, so this says "may", never "does").
function mayHideDetail(enc, box, vs, scale) {
  const vmin = Math.min(...vs), vmax = Math.max(...vs), tol = 0.05 * scale;
  const over = (E) => E !== null && (E[0] < vmin - tol || E[1] > vmax + tol);
  if (!over(enc(box))) return false;
  const [[a, b], [c, d]] = box, mx = (a + b) / 2, my = (c + d) / 2;
  return [[[a, mx], [c, my]], [[mx, b], [c, my]], [[a, mx], [my, d]], [[mx, b], [my, d]]].some((q) => over(enc(q)));
}

// Where a contour crosses the edge a→b of a drawn cell: the point where f − c changes sign. fa, fb: f − c at the ends,
// of opposite signs (or one is 0). Illinois-modified false position; any step that does not halve the bracket is
// followed at once by a bisection, so each halving costs at most two evaluations; at most maxEval evaluations. The bracket always keeps a sign change, so (f being
// continuous on a drawn cell) it always contains a crossing. Returns { p, residual, bracket, accepted, evaluations },
// or null when no point could be accepted (the crossing is unresolved and not drawn). Accepted means one of:
//   'endpoint'  f − c is exactly 0 at an end of the edge (or at a sample point: 'exact');
//   'residual'  |f − c| ≤ tolF·max(1, |c|) at p AND the bracket around p is at most tolPos·max(1, edge length) long.
//               A small residual alone is not enough: where f is flat (x⁹ near 0) a point with a tiny residual can lie
//               far from the crossing;
//   'bracket'   the bracket is at most tolX·max(1, edge length) long, so a crossing lies within that distance of p.
//               |f − c| at p can still be large where f is steep.
// `bracket` is the length of the final bracket: a bound on the distance from p to a crossing in every case. A point
// where f is undefined is never returned.
export function crossing(f, a, b, fa, fb, c, { tolF = 1e-9, tolPos = 1e-9, tolX = 1e-12, maxEval = 100 } = {}) {
  if (fa === 0) return { p: a, residual: 0, bracket: 0, accepted: 'endpoint', evaluations: 0 };
  if (fb === 0) return { p: b, residual: 0, bracket: 0, accepted: 'endpoint', evaluations: 0 };
  if (!(Number.isFinite(fa) && Number.isFinite(fb)) || (fa < 0) === (fb < 0)) return null;
  const len = Math.hypot(...a.map((x, i) => b[i] - x)), at = (s) => a.map((x, i) => x + (b[i] - x) * s);
  if (!(len > 0)) return null;   // a degenerate edge
  const tF = tolF * Math.max(1, Math.abs(c)), tP = tolPos * Math.max(1, len), tX = tolX * Math.max(1, len);
  // v0, v1: f − c at the bracket's ends; g0, g1: the same, scaled down by the Illinois rule (used only for the next step)
  let s0 = 0, s1 = 1, v0 = fa, v1 = fb, g0 = fa, g1 = fb, side = 0, evals = 0, done = null, failed = false;
  const step = (s) => {   // evaluate at s inside the bracket, keep the half with the sign change, test acceptance
    if (!(s > s0 && s < s1)) s = (s0 + s1) / 2;
    if (!(s > s0 && s < s1)) { failed = true; return; }   // the bracket cannot be split further in floating point
    evals++;
    const v = f(at(s)) - c;
    if (!Number.isFinite(v)) { failed = true; return; }   // cannot happen on a drawn cell; never return such a point
    if (v === 0) { done = { p: at(s), residual: 0, bracket: 0, accepted: 'exact', evaluations: evals }; return; }
    if ((v < 0) === (v0 < 0)) { s0 = s; v0 = g0 = v; if (side === -1) g1 /= 2; side = -1; } else { s1 = s; v1 = g1 = v; if (side === 1) g0 /= 2; side = 1; }
    const w = (s1 - s0) * len;
    if (Math.abs(v) <= tF && w <= tP) done = { p: at(s), residual: Math.abs(v), bracket: w, accepted: 'residual', evaluations: evals };
    else if (w <= tX) { const end = Math.abs(v0) <= Math.abs(v1) ? 0 : 1; done = { p: at(end ? s1 : s0), residual: Math.abs(end ? v1 : v0), bracket: w, accepted: 'bracket', evaluations: evals }; }
  };
  while (evals < maxEval && !done && !failed) {
    const before = s1 - s0;
    step((s0 * g1 - s1 * g0) / (g1 - g0));   // Illinois false position
    // a step that did not halve the bracket is followed by a bisection, so each halving costs at most two evaluations
    if (!done && !failed && evals < maxEval && s1 - s0 > 0.5 * before) step((s0 + s1) / 2);
  }
  if (done) return done;
  return null;
}

// Contour lines of a sampled graph at the given levels, by marching squares on the cells that are drawn. Each
// crossing is located on its edge by crossing() on f itself, once per edge and level, so neighbouring cells share the
// vertex. An ambiguous (saddle) cell is resolved by the value of f at the cell's centre. Segments are [[x, y], [x, y]]
// per level: straight chords between accurate vertices. A chord is not the curve: between its vertices the level
// curve can bend away from it (by up to about a cell where the curve turns sharply), so accurate vertices do not
// make an accurate polyline.
// out.stats[level]: how each crossing was accepted (endpoint, exact, residual, bracket), unresolved edges (their
// segments are not drawn), degenerate segments dropped (both ends at the same point: the curve only touches a corner),
// plateau cells (f = c at all four corners: f may equal c on a region, which is not drawn as a line), the largest
// residual and the largest positional bound. out.unresolved[level] repeats the unresolved count.
export function contours(f, grid, levels) {
  const { nx, points, values, cells } = grid, n = nx - 1, out = levels.map(() => []);
  const P = (k) => [points[3 * k], points[3 * k + 1]];
  out.stats = levels.map((c, li) => {
    const st = { endpoint: 0, exact: 0, residual: 0, bracket: 0, unresolved: 0, degenerate: 0, plateau: 0, maxResidual: 0, maxBracket: 0 };
    const memo = new Map();
    const cross = (ka, kb) => {
      const key = ka < kb ? `${ka},${kb}` : `${kb},${ka}`;
      if (!memo.has(key)) {
        const r = crossing(f, P(ka), P(kb), values[ka] - c, values[kb] - c, c);
        if (r) { st[r.accepted]++; st.maxResidual = Math.max(st.maxResidual, r.residual); st.maxBracket = Math.max(st.maxBracket, r.bracket); } else st.unresolved++;
        memo.set(key, r && r.p);
      }
      return memo.get(key);
    };
    const push = (p, q) => { if (p[0] === q[0] && p[1] === q[1]) st.degenerate++; else out[li].push([p, q]); };
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) {
      if (!cells[j * n + i]) continue;
      const k = [j * nx + i, j * nx + i + 1, (j + 1) * nx + i + 1, (j + 1) * nx + i];   // counter-clockwise
      if (k.every((q) => values[q] === c)) { st.plateau++; continue; }
      const above = k.map((q) => values[q] >= c);
      const edges = [];
      for (let e = 0; e < 4; e++) if (above[e] !== above[(e + 1) % 4]) edges.push(cross(k[e], k[(e + 1) % 4]));
      if (edges.some((p) => !p)) continue;
      if (edges.length === 2) push(edges[0], edges[1]);
      else if (edges.length === 4) {
        const centre = f([(points[3 * k[0]] + points[3 * k[2]]) / 2, (points[3 * k[0] + 1] + points[3 * k[2] + 1]) / 2]);
        // corners 0 and 2 on the same side; if the centre agrees with corner 0, the region joins 0 and 2 across the
        // centre, so the curves separate corners 1 and 3
        const join02 = (centre >= c) === above[0];
        const [e0, e1, e2, e3] = edges;
        if (join02) { push(e0, e1); push(e2, e3); } else { push(e3, e0); push(e1, e2); }
      }
    }
    return st;
  });
  out.unresolved = out.stats.map((s) => s.unresolved);
  return out;
}
// Number of separate pieces of a set of segments (endpoints closer than tol are the same point).
export function pieces(segs, tol = 1e-7) {
  const parent = new Map(), find = (a) => { while (parent.get(a) !== a) { parent.set(a, parent.get(parent.get(a))); a = parent.get(a); } return a; };
  const id = (p) => { const k = `${Math.round(p[0] / tol)},${Math.round(p[1] / tol)}`; if (!parent.has(k)) parent.set(k, k); return k; };
  for (const [a, b] of segs) { const ra = find(id(a)), rb = find(id(b)); if (ra !== rb) parent.set(ra, rb); }
  return new Set([...parent.keys()].map(find)).size;
}

// A parametric curve r(t) (r returns [x, y, z] or NaN components where undefined), sampled adaptively: start with
// 64 pieces, split where the turn between chords exceeds 3° or a chord is longer than maxChord, up to maxPoints.
// The result is a list of pieces (each a list of points, with .ts their parameters; a point cut at the box's edge
// carries the parameter of the chord end beyond it, so each drawn segment covers the parameters between its two
// entries). A chord is drawn only if:
//   with conditions (the curve's domain conditions in t): they provably hold on the chord's whole parameter
//     interval; where a chord meets the excluded set, the piece is extended towards the boundary by bisection on the
//     parameter (at most 30 steps), so it stops close to the hole or pole instead of a whole chord short;
//   without: each coordinate passes the sampling test of edgeCheck.
// Given a box, the curve is cut where it leaves the box. out.outside counts points outside the box, out.excluded the
// chords that meet the excluded set, out.unresolved those that could not be decided, out.broken sampled jumps.
export function sampleCurve(r, [a, b], { maxChord = 0.1, maxPoints = 4096, scale = 1, box = null, conditions = null, param = 't' } = {}) {
  const ok = (p) => p && p.every(Number.isFinite);
  let ts = []; for (let i = 0; i <= 64; i++) ts.push(a + (b - a) * i / 64);
  let pts = ts.map(r);
  for (let pass = 0; pass < 8 && ts.length < maxPoints; pass++) {
    const nts = [ts[0]], npts = [pts[0]]; let changed = false;
    for (let i = 1; i < ts.length; i++) {
      const p = pts[i - 1], q = pts[i], o = pts[i - 2], len = ok(p) && ok(q) ? Math.hypot(q[0] - p[0], q[1] - p[1], q[2] - p[2]) : 0;
      let split = ok(p) && ok(q) && len > maxChord, mid = null;
      // A chord of length 0 has no direction, so the turn test says nothing about it (before Milestone 3B it always
      // split, so a zero-length interval or a stretch where r is constant filled up to maxPoints). It is split only
      // if r at the middle of its parameters is a different point: the curve went somewhere and came back.
      if (!split && ok(p) && ok(q) && len === 0) {
        if (ts[i] !== ts[i - 1]) { const m = r((ts[i - 1] + ts[i]) / 2); split = ok(m) && (m[0] !== p[0] || m[1] !== p[1] || m[2] !== p[2]); mid = m; }
      } else if (!split && o && ok(o) && ok(p) && ok(q)) {
        const u = [p[0] - o[0], p[1] - o[1], p[2] - o[2]], v = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], nu = Math.hypot(...u), nv = Math.hypot(...v);
        if (nu > 0 && nv > 0) split = (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / (nu * nv) < Math.cos(3 * Math.PI / 180);
      }
      if (split && nts.length + (ts.length - i) < maxPoints) { const tm = (ts[i - 1] + ts[i]) / 2; nts.push(tm); npts.push(mid || r(tm)); changed = true; }
      nts.push(ts[i]); npts.push(q);
    }
    ts = nts; pts = npts; if (!changed) break;
  }
  const decide = conditions ? domainDecider(conditions, [param], { budget: 40 * ts.length + 20000 }) : null;
  const inBox = (p) => !box || ['x', 'y', 'z'].every((k, i) => p[i] >= box[k][0] - 1e-9 && p[i] <= box[k][1] + 1e-9);
  const toEdge = (a, b) => {   // the point where the chord from a (inside) to b (outside) crosses the box
    let t = 1; ['x', 'y', 'z'].forEach((k, i) => { for (const lim of box[k]) { const d = b[i] - a[i]; if (d) { const s = (lim - a[i]) / d; if (s > 0 && s < t && (d > 0 ? b[i] > lim : b[i] < lim)) t = s; } } });
    return a.map((x, i) => x + (b[i] - x) * t);
  };
  // the furthest parameter from t0 towards t1 such that [t0, t] is provably inside the domain (or t0 itself)
  const reach = (t0, t1) => {
    let good = t0, bad = t1;
    for (let k = 0; k < 30; k++) { const m = (good + bad) / 2; if (decide([[Math.min(t0, m), Math.max(t0, m)]]) === 'inside') good = m; else bad = m; }
    return good;
  };
  const out = []; let cur = [], curT = [], outside = 0, excluded = 0, unresolved = 0, broken = 0;
  const close = () => { if (cur.length > 1) out.push(Object.assign(cur, { ts: curT })); cur = []; curT = []; };
  const add = (p, t) => { cur.push(p); curT.push(t); };
  for (let i = 0; i < pts.length; i++) {
    const p = pts[i], t1 = ts[i];
    let verdict = 'inside';
    if (i > 0) {
      const t0 = ts[i - 1], q = pts[i - 1];
      if (decide) verdict = decide([[t0, t1]]);
      else if (!ok(p) || !ok(q)) verdict = 'meets';
      else {
        const e = [0, 1, 2].map((c) => edgeCheck((s) => { const v = r(s[0]); return ok(v) ? v[c] : NaN; }, [t0], [t1], q[c], p[c], scale));
        verdict = e.includes('undefined') ? 'meets' : e.includes('jump') ? 'jump' : 'inside';
      }
      if (verdict !== 'inside') {
        if (verdict === 'meets') excluded++; else if (verdict === 'unresolved') unresolved++; else broken++;
        if (decide && verdict === 'meets' && cur.length) {   // go on towards the boundary, as far as can be shown
          const te = reach(t0, t1), pe = r(te);
          if (te > t0 && ok(pe)) add(inBox(pe) ? pe : toEdge(cur[cur.length - 1], pe), te);
        }
        close();
        if (decide && verdict === 'meets' && ok(p) && inBox(p)) {   // and start again as close to it as can be shown
          const ts2 = reach(t1, t0), ps = r(ts2);
          if (ts2 < t1 && ok(ps)) add(inBox(ps) ? ps : toEdge(p, ps), ts2);
        }
      }
    }
    if (!ok(p)) { close(); continue; }
    if (!inBox(p)) {
      outside++;
      if (cur.length) { add(toEdge(cur[cur.length - 1], p), t1); close(); }
      continue;
    }
    if (!cur.length && i > 0 && verdict === 'inside' && ok(pts[i - 1]) && !inBox(pts[i - 1])) add(toEdge(p, pts[i - 1]), ts[i - 1]);
    add(p, t1);
  }
  close();
  return Object.assign(out, { outside, excluded, unresolved, broken });
}

// A vector field on a grid of n³ points (or n² when nz = 1). F returns [P, Q, R] or NaN components where undefined.
// Lengths are scaled so that the longest arrow is about 0.9 of the grid spacing; scale says by how much, so the page
// can state it. Undefined points get no arrow. Each arrow is a value at one point, so arrows do not bridge anything.
export function sampleField(F, bounds, n = 7, { nz = n } = {}) {
  const pts = [], step = Math.min(...['x', 'y', 'z'].map((k) => (bounds[k][1] - bounds[k][0]) / (k === 'z' && nz === 1 ? 1 : n - 1)));
  const at = (k, i, m) => (m === 1 ? (bounds[k][0] + bounds[k][1]) / 2 : bounds[k][0] + (bounds[k][1] - bounds[k][0]) * i / (m - 1));
  let maxLen = 0, undefinedPoints = 0;
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (let k = 0; k < nz; k++) {
    const p = [at('x', i, n), at('y', j, n), at('z', k, nz)], v = F(p);
    if (!v || !v.every(Number.isFinite)) { undefinedPoints++; continue; }
    const L = Math.hypot(...v); maxLen = Math.max(maxLen, L); pts.push({ origin: p, value: v, length: L });
  }
  const scale = maxLen > 0 ? (0.9 * step) / maxLen : 1;
  return { arrows: pts.map((a) => ({ origin: a.origin, vector: a.value.map((c) => c * scale), length: a.length })), scale, maxLength: maxLen, undefinedPoints };
}

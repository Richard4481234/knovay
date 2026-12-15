// Integration over the unit square and the unit cube for Calculo 3D (Milestone 3C): adaptive cubature with an error
// estimate, a narrow-feature test and, where the integrand has interval enclosures, an interval bound.
//
// Every region of the 3C explorers is mapped onto [0, 1]² or [0, 1]³ by its own bounds (regions.js), so this module
// only ever integrates over the unit square or cube.
//
// The rule is Genz and Malik's degree-7 rule with an embedded degree-5 rule (17 points in two dimensions, 33 in three),
// as used by the standard adaptive cubature codes; a piece is split in half across the direction in which the
// integrand's fourth difference is largest. Three things keep it honest:
//   1. ESTIMATE. The difference between the two rules, summed over the pieces, is what the method believes its error
//      to be. It is never presented as a bound.
//   2. CONVERGENCE. Refinement continues until the estimate is below the tolerance AND two successive refinements
//      (the second to a tolerance eight times smaller) agree to that tolerance, so one lucky pair of rules cannot stop
//      it. The tolerance is relative to the size of the integrand (the largest |f| sampled), never absolute, so
//      multiplying the integrand or the region by a constant changes nothing but the scale.
//   3. FEATURES AND BOUNDS. With an enclosure of the integrand (enclose.js), a piece whose enclosure goes far beyond
//      its samples may hide a narrow peak between them, and is split further. After convergence the enclosures give an
//      INTERVAL BOUND: on every piece the integral lies between the piece's volume times the enclosure's ends, so the
//      sums of those bound the whole integral, rounding included. It is rigorous under the enclosures' one numerical
//      assumption (enclose.js: the browser's built-in functions are within 64 units in the last place, which the
//      JavaScript standard does not guarantee), and only where the integrand is defined; regions.js says when its
//      conditions were checked only at sample points, and then calls the bound conditional (3C.1). Interval
//      enclosures overestimate, so the bound is usually much wider than the estimate; it is refined within a budget
//      and shown beside the estimate.
// No finite method finds every narrow feature of every function: a result says how far apart its samples were.
import { approx, estimate, unresolved } from './result.js';

const L2 = Math.sqrt(9 / 70), L4 = Math.sqrt(9 / 10), L5 = Math.sqrt(9 / 19);
const W2 = 980 / 6561, W4 = 200 / 19683, E2 = 245 / 486, E4 = 25 / 729, RATIO = (L2 * L2) / (L4 * L4);
const WEIGHTS = (d) => ({
  w1: (12824 - 9120 * d + 400 * d * d) / 19683, w3: (1820 - 400 * d) / 19683, w5: 6859 / 19683 / 2 ** d,
  e1: (729 - 950 * d + 50 * d * d) / 729, e3: (265 - 100 * d) / 1458,
});
export const POINTS = { 2: 17, 3: 33 };
// The largest distance from a point of a piece to the nearest sample, as a fraction of its half-width: the corners of
// a piece are √(Σ (1 − λ5)²) away from the nearest sample, which is the worst case.
const GAP = (d) => Math.sqrt(d) * (1 - L5);

// rounding outward, as enclose.js does
const R = 2 ** -46, TINY = 2.2250738585072014e-308;
const down = (v) => (Number.isFinite(v) ? v - Math.abs(v) * R - TINY : v);
const up = (v) => (Number.isFinite(v) ? v + Math.abs(v) * R + TINY : v);

// One piece: centre c, half-widths h. Returns its rule values, the samples' range and the axis to split.
function rule(g, c, h, d, W) {
  const p = c.slice();
  const at = (k) => { const v = g(p); if (v < lo) lo = v; if (v > hi) hi = v; return v; };
  let lo = Infinity, hi = -Infinity;
  const f0 = at(); let s2 = 0, s3 = 0, s4 = 0, s5 = 0, axis = 0, best = -1;
  for (let i = 0; i < d; i++) {
    p[i] = c[i] - L2 * h[i]; const a = at(); p[i] = c[i] + L2 * h[i]; const b = at();
    p[i] = c[i] - L4 * h[i]; const e = at(); p[i] = c[i] + L4 * h[i]; const f = at(); p[i] = c[i];
    s2 += a + b; s3 += e + f;
    const diff = Math.abs(a + b - 2 * f0 - RATIO * (e + f - 2 * f0));
    if (diff > best * (1 + 1e-12) || (Math.abs(diff - best) <= 1e-12 * best && h[i] > h[axis])) { best = diff; axis = i; }
  }
  for (let i = 0; i < d; i++) for (let j = i + 1; j < d; j++) for (const si of [-1, 1]) for (const sj of [-1, 1]) {
    p[i] = c[i] + si * L4 * h[i]; p[j] = c[j] + sj * L4 * h[j]; s4 += at(); p[i] = c[i]; p[j] = c[j];
  }
  for (let m = 0; m < 2 ** d; m++) { for (let i = 0; i < d; i++) p[i] = c[i] + ((m >> i) & 1 ? L5 : -L5) * h[i]; s5 += at(); }
  let vol = 1; for (let i = 0; i < d; i++) vol *= 2 * h[i];
  const v7 = vol * (W.w1 * f0 + W2 * s2 + W.w3 * s3 + W4 * s4 + W.w5 * s5), v5 = vol * (W.e1 * f0 + E2 * s2 + W.e3 * s3 + E4 * s4);
  // a piece whose four rule differences are all zero splits across its widest side
  if (!(best > 0)) { axis = 0; for (let i = 1; i < d; i++) if (h[i] > h[axis]) axis = i; }
  return { c: c.slice(), h: h.slice(), vol, value: v7, err: Math.abs(v7 - v5), lo, hi, axis, bad: !Number.isFinite(v7) };
}

// a binary max-heap on key
function heap(key) {
  const a = [];
  const swap = (i, j) => { const t = a[i]; a[i] = a[j]; a[j] = t; };
  return {
    get size() { return a.length; }, items: a,
    push(x) { a.push(x); let i = a.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (key(a[p]) >= key(a[i])) break; swap(i, p); i = p; } },
    pop() { const top = a[0], last = a.pop(); if (a.length) { a[0] = last; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < a.length && key(a[l]) > key(a[m])) m = l; if (r < a.length && key(a[r]) > key(a[m])) m = r; if (m === i) break; swap(i, m); i = m; } } return top; },
  };
}

const boxOf = (cell) => cell.c.map((ci, i) => [ci - cell.h[i], ci + cell.h[i]]);
function splitBox(box, axis) { const m = (box[axis][0] + box[axis][1]) / 2; const a = box.map((x) => x.slice()), b = box.map((x) => x.slice()); a[axis][1] = m; b[axis][0] = m; return [a, b]; }
// natural ∩ centred enclosure over a box (the centred form g(c) + ∇g(box)·(box − c) needs encloseGrad)
export function tightEnclosure(enc, grad) {
  if (!grad) return enc;
  return (box) => {
    const E = enc(box); if (!E) return E;
    const G = grad(box), Ec = enc(box.map(([a, b]) => { const m = (a + b) / 2; return [m, m]; }));
    if (!G || !Ec || !G.every((Gi) => Gi && Number.isFinite(Gi[0]) && Number.isFinite(Gi[1]))) return E;
    let rem = 0, axis = 0, most = -1;
    G.forEach((Gi, i) => { const t = Math.max(Math.abs(Gi[0]), Math.abs(Gi[1])) * (box[i][1] - box[i][0]) / 2; rem += t; if (t > most) { most = t; axis = i; } });
    rem = up(rem * (1 + 2 ** -40));
    const lo = Math.max(E[0], down(Ec[0] - rem)), hi = Math.min(E[1], up(Ec[1] + rem));
    const out = lo <= hi ? [lo, hi] : E.slice();
    out.axis = axis;   // the direction that contributes most to the width: the one to split
    return out;
  };
}
// an enclosure of the integrand over a piece: the union of its enclosures over the 2^d halves (tighter than one box)
function encloseCell(enc, box, d) {
  let parts = [box];
  for (let i = 0; i < d; i++) parts = parts.flatMap((b) => splitBox(b, i));
  let lo = Infinity, hi = -Infinity, any = false, axis, wid = -1;
  for (const b of parts) { const E = enc(b); if (E) { any = true; if (E[0] < lo) lo = E[0]; if (E[1] > hi) hi = E[1]; if (E.axis !== undefined && E[1] - E[0] > wid) { wid = E[1] - E[0]; axis = E.axis; } } }
  if (!any) return null;
  const out = [lo, hi]; out.axis = axis; return out;
}

// cubatureSteps(g, d, options): a generator. It yields { phase, evaluations, pieces } now and then, so that a worker
// can report progress and the page fallback can run in short slices, and returns the result (a result.js object).
//   g: (point) → number on [0, 1]^d; d: 2 or 3
//   tol: relative tolerance (default 1e−9): the estimate must fall below tol × S, where S is the largest |g| sampled
//   maxEval: the evaluation budget; initial: pieces per side at the start
//   enclose: (box) → [lo, hi] or null (an enclosure of g over a box), for the feature test and the interval bound
//   boundBudget: the budget of enclosure evaluations for the interval bound (0 for none)
export function* cubatureSteps(g, d, { tol = 1e-9, maxEval = 400000, initial = d === 2 ? 4 : 3, enclose = null, encloseGrad = null, boundBudget = 20000 } = {}) {
  if (d !== 2 && d !== 3) throw new Error('cubature: d must be 2 or 3');
  const W = WEIGHTS(d), per = POINTS[d];
  const tight = enclose ? tightEnclosure(enclose, encloseGrad) : null;
  let evals = 0, scale = 0, badAt = null;
  const G = (p) => { const v = g(p); if (!Number.isFinite(v)) { if (badAt === null) badAt = p.slice(); return NaN; } const a = Math.abs(v); if (a > scale) scale = a; return v; };
  const withOver = (cell) => {
    cell.over = 0;
    if (enclose) { const E = encloseCell(tight, boxOf(cell), d); cell.E = E; cell.over = E ? Math.max(E[1] - cell.hi, cell.lo - E[0], 0) : Infinity; }
    return cell;
  };
  const make = (c, h) => { evals += per; return withOver(rule(G, c, h, d, W)); };
  const cells = heap((x) => x.err);
  // running totals (recomputed exactly at every check) and the pieces flagged by the feature test when made
  let runT = 0, runE = 0, sus = [];
  // Pieces smaller than hmin are no longer split for the feature test: where the integrand is not smooth (a square
  // root reaching 0 on the edge), enclosures stay loose however small the pieces get, and splitting would never end.
  // Such pieces are counted as unsettled; their possible contribution is inside the interval bound.
  const hmin = d === 2 ? 2 ** -9 : 2 ** -4;
  // A piece is flagged when its enclosure exceeds its samples by more than four times their spread and by more than
  // 0.2% of the integrand's largest sampled size (below that, enclosures' own overestimation near a smooth maximum
  // would flag every piece there), and that excess could matter at the tolerance.
  const flagged = (x) => x.over > Math.max(4 * (x.hi - x.lo), 0.002 * scale) && x.vol * x.over > tol * scale;
  const splitAxis = (x) => { if (x.E && x.E.axis !== undefined) return x.E.axis; let a = 0; for (let i = 1; i < d; i++) if (x.h[i] > x.h[a]) a = i; return a; };
  const hides = (x) => flagged(x) && x.h[splitAxis(x)] > hmin;
  const addCell = (x) => { cells.push(x); runT += x.value; runE += x.err; if (enclose && x.over > 0) sus.push(x); };
  const n0 = Math.max(1, Math.min(8, initial)), h0 = 1 / (2 * n0);
  const idx = new Array(d).fill(0);
  for (let m = 0; m < n0 ** d; m++) {
    let t = m; for (let i = 0; i < d; i++) { idx[i] = t % n0; t = Math.floor(t / n0); }
    addCell(make(idx.map((k) => (2 * k + 1) * h0), new Array(d).fill(h0)));
  }
  const failBad = () => unresolved(`the integrand is undefined or infinite at a sample point (${badAt.map((v) => v.toPrecision(4)).join(', ')} in the region's own coordinates)`, { evaluations: evals });
  if (badAt) return failBad();
  const total = () => { let v = 0, e = 0; for (const x of cells.items) if (!x.dead) { v += x.value; e += x.err; } runT = v; runE = e; return [v, e]; };
  const popLive = () => { for (;;) { const x = cells.pop(); if (!x) return null; if (!x.dead) return x; } };
  const liveCount = () => cells.items.reduce((n, x) => n + (x.dead ? 0 : 1), 0);
  // The loop: refine the piece with the largest estimate until the estimates sum to less than the target; then split
  // EVERY piece once (a uniform refinement, chosen without the estimates) and compare. A piece whose halves disagree
  // with it keeps that disagreement as its estimate, so a piece whose estimate was too optimistic is found and refined.
  // It ends when a uniform refinement agrees with the result before it to the tolerance.
  let refinedForFeatures = 0, phases = [], level = 0;
  const split = (w, axis) => {
    const h = w.h.slice(); h[axis] /= 2;
    const cA = w.c.slice(), cB = w.c.slice(); cA[axis] -= h[axis]; cB[axis] += h[axis];
    if (!(cA[axis] < w.c[axis] && cB[axis] > w.c[axis])) return null;
    return [make(cA, h), make(cB, h)];
  };
  const noSplit = () => unresolved('a piece could not be divided further in floating point', { evaluations: evals });
  for (let iter = 0; ; iter++) {
    let w = null, feature = false;
    while (sus.length && !w) { const x = sus.pop(); if (!x.dead && hides(x)) { w = x; feature = true; } }
    if (!w && runE <= Math.max(tol * scale / (level ? 8 : 1), 64 * Number.EPSILON * scale * 4)) {
      const [T, E] = total(), n = liveCount();
      const floor = 64 * Number.EPSILON * scale * Math.sqrt(n), target = Math.max(tol * scale / (level ? 8 : 1), floor);
      const suspects = enclose ? cells.items.filter((x) => !x.dead && hides(x)) : [];
      if (suspects.length) { sus.push(...suspects); continue; }
      if (E <= target) {
        if (evals + per * n > maxEval) return unresolved(`the cubature reached its tolerance (≈ ${T.toPrecision(6)}), but the budget of ${maxEval} evaluations ran out before a uniform refinement could confirm it`, { evaluations: evals });
        const old = cells.items.splice(0).filter((x) => !x.dead); let fine = 0; runT = 0; runE = 0;
        for (const x of old) {
          const kids = split(x, x.axis); if (!kids) return noSplit();
          const diff = Math.abs(kids[0].value + kids[1].value - x.value);
          for (const k of kids) { k.err = Math.max(k.err, diff / 2); addCell(k); }
          fine += kids[0].value + kids[1].value;
        }
        if (badAt) return failBad();
        const [, E2] = total();
        phases.push({ value: fine, coarse: T, estimate: E2, pieces: liveCount(), evaluations: evals });
        yield { phase: 'confirming', evaluations: evals, pieces: liveCount() };
        const agree = Math.abs(fine - T) <= Math.max(tol * scale, floor) && E2 <= Math.max(tol * scale, floor);
        if (agree && !(enclose && cells.items.some((x) => !x.dead && hides(x)))) break;
        if (agree) continue;   // the new pieces still need the feature test; the refinement before agreed
        level++;
        if (level > 12) return unresolved(`successive refinements kept disagreeing (last two: ${T.toPrecision(8)} and ${fine.toPrecision(8)})`, { evaluations: evals });
        continue;
      }
    }
    if (evals + 2 * per > maxEval) {
      const [T, E] = total();
      if (feature) return unresolved(`the samples give ≈ ${T.toPrecision(6)}, but an interval enclosure shows the integrand may be much larger than the samples near (${w.c.map((v) => v.toPrecision(3)).join(', ')}) in the region's own coordinates, and the budget of ${maxEval} evaluations ran out before that was settled`, { evaluations: evals });
      return unresolved(`the cubature did not reach its tolerance in ${maxEval} evaluations (estimated error ${E.toPrecision(2)}); the integrand may vary too fast or have a narrow feature`, { evaluations: evals });
    }
    if (!w) w = popLive();
    if (!w) return unresolved('no pieces left', { evaluations: evals });
    w.dead = true; runT -= w.value; runE -= w.err;
    if (feature) refinedForFeatures++;
    let axis = w.axis;
    if (feature) axis = splitAxis(w);
    const kids = split(w, axis); if (!kids) return noSplit();
    addCell(kids[0]); addCell(kids[1]);
    if (badAt) return failBad();
    if (iter % 256 === 0) { total(); if (cells.items.length > 4 * liveCount() + 64) { const live = cells.items.filter((x) => !x.dead); cells.items.length = 0; for (const x of live) cells.push(x); } yield { phase: 'integrating', evaluations: evals, pieces: liveCount() }; }
  }
  const items = cells.items.filter((x) => !x.dead);
  let value = 0, err = 0; for (const x of items) { value += x.value; err += x.err; }
  const last = phases[phases.length - 1];
  err = Math.max(err, Math.abs(last.value - last.coarse));   // the uniform refinement's change is part of the estimate
  err = Math.max(err, 1e-15 * Math.max(Math.abs(value), scale) * Math.sqrt(items.length));
  const gap = Math.max(...items.map((x) => Math.max(...x.h))) * GAP(d);
  const extra = { evaluations: evals, pieces: items.length, gap, refinedForFeatures, scale, levels: phases.length };
  if (enclose) {
    const un = items.filter(flagged);
    if (un.length) extra.unsettled = { pieces: un.length, possible: un.reduce((t, x) => t + x.vol * x.over, 0) };
  }
  if (enclose && boundBudget > 0) {
    yield { phase: 'bounding', evaluations: evals, pieces: items.length };
    const cert = yield* intervalBound(enclose, encloseGrad, items, d, boundBudget, err);
    if (cert) {
      if (value < cert[0] - err || value > cert[1] + err) return unresolved(`the cubature (≈ ${value.toPrecision(6)}) lies outside the interval bound [${cert[0].toPrecision(6)}, ${cert[1].toPrecision(6)}] from the enclosures, so neither can be trusted here`, extra);
      extra.bound = cert;
    } else extra.bound = null;
  }
  return approx(value, `adaptive cubature (Genz–Malik degree-7 rule, ${items.length} pieces)`, estimate(err), extra);
}

// The interval bound. On a piece B (centre c, half-widths a, volume V), two enclosures of ∫_B g are combined:
//   - V × [min, max] of the enclosure of g over B (first order: its width shrinks like the piece);
//   - the centred form, where g is continuously differentiable on B (encloseGrad gives enclosures G_i of ∂g/∂u_i
//     over B): g(p) − g(c) = ∫₀¹ ∇g(c + t(p − c))·(p − c) dt, and ∫_B m_i (p_i − c_i) dp = 0 for the midpoint m_i of
//     G_i, so ∫_B g ∈ V·g(c) ± V·Σ r_i a_i/2, with r_i the radius of G_i. Its width shrinks like the square of the
//     piece, and it is exact for linear integrands.
// Both hold, so their intersection does. The pieces contributing the most width are split (across their longest
// side) until the width is within 1000 estimated errors or the budget of enclosure evaluations runs out.
function* intervalBound(enc, grad, items, d, budget, est) {
  const q = heap((x) => x.w);
  let used = 0;
  const point = (box) => enc(box.map(([a, b]) => { const m = (a + b) / 2; return [m, m]; }));
  const cellBound = (box, E) => {
    if (!E || !Number.isFinite(E[0]) || !Number.isFinite(E[1])) return null;
    let vol = 1; for (const [a, b] of box) vol *= b - a;
    let lo = down(vol * E[0]), hi = up(vol * E[1]);
    if (grad) {
      const G = grad(box), fc = point(box); used += 2;
      if (G && fc && G.every((Gi) => Gi && Number.isFinite(Gi[0]) && Number.isFinite(Gi[1]))) {
        let rem = 0; G.forEach((Gi, i) => { rem = up(rem + up(((Gi[1] - Gi[0]) / 2) * ((box[i][1] - box[i][0]) / 2) / 2)); });
        const clo = down(vol * fc[0] - up(vol * rem)), chi = up(vol * fc[1] + up(vol * rem));
        if (clo > lo) lo = clo; if (chi < hi) hi = chi;
      }
    }
    return { box, lo, hi, w: hi - lo };
  };
  for (const x of items) { const b = cellBound(boxOf(x), x.E); if (!b) return null; q.push(b); }
  const sum = () => { let L = 0, U = 0; for (const x of q.items) { L = down(L + x.lo); U = up(U + x.hi); } return [L, U]; };
  let width = q.items.reduce((s, x) => s + x.w, 0);
  const goal = Math.max(1000 * est, 1e-13 * Math.max(...q.items.map((x) => Math.max(Math.abs(x.lo), Math.abs(x.hi)))) * q.size);
  while (width > goal && used + 2 <= budget) {
    const x = q.pop(); let axis = 0; for (let i = 1; i < d; i++) if (x.box[i][1] - x.box[i][0] > x.box[axis][1] - x.box[axis][0]) axis = i;
    const halves = splitBox(x.box, axis); used += 2;
    const A = cellBound(halves[0], enc(halves[0])), B = A && cellBound(halves[1], enc(halves[1]));
    if (!A || !B) return null;
    q.push(A); q.push(B);
    width += A.w + B.w - x.w;
    if (used % 512 < 6) { width = q.items.reduce((s, y) => s + y.w, 0); yield { phase: 'bounding', enclosures: used }; }
  }
  return sum();
}

// The synchronous form: runs the generator to the end.
export function cubature(g, d, opts) {
  const it = cubatureSteps(g, d, opts);
  for (;;) { const r = it.next(); if (r.done) return r.value; }
}

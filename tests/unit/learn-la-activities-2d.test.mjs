// The facts the Milestone 2D guided activities state in their task, reveal and explanation texts, checked against
// the models the simulations use and against the Linearia engine (ortho.js), plus the property every task relies
// on: its answer lies on the controls' grid, and no other grid position completes it.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fit2, gs2, FIT_DATA, FIT_LINE } from '../../assets/kv/learn/models.js';
import { Q } from '../../assets/kv/la/rational.js';
import * as O from '../../assets/kv/la/ortho.js';

const grid = (lo, hi, step) => Array.from({ length: Math.round((hi - lo) / step) + 1 }, (_, i) => Math.round((lo + i * step) * 1e9) / 1e9);

test('how close can you get: the closest point on the line is at t = 1, and only there', () => {
  const at = (t) => fit2({ t, c0: 0, c1: 1, data: 'A' });
  assert.deepEqual([at(1).dist2, at(1).dot, at(1).near], [5, 0, 1]);
  const ts = grid(-2, 3, 0.25);
  assert.deepEqual(ts.filter((t) => at(t).near), [1]);
  for (const t of ts) assert.ok(at(t).dist2 >= 5, `t = ${t}`);
  // t = (b·u)/(u·u) from the engine's exact projection
  const u = FIT_LINE.u.map((x) => Q.of(x)), b = FIT_LINE.b.map((x) => Q.of(x));
  const pr = O.projectExact([u], b);
  assert.deepEqual(pr.p.map(String), ['2', '1']);
});

test('how close can you get: the quoted best lines are the exact least-squares lines, reachable on the quarter grid, and unique there', () => {
  const quoted = { A: [0.5, 2, 1], B: [0, 2.5, 7.5], C: [3, -1, 0] };
  for (const [d, [c0, c1, ssr]] of Object.entries(quoted)) {
    const pts = FIT_DATA[d].pts, A = pts.map(([x]) => [Q.ONE, Q.of(x)]), y = pts.map(([, v]) => Q.of(v));
    const ls = O.lstsqExact(A, y);
    assert.deepEqual(ls.x.map((x) => x.toNumber()), [c0, c1], d);
    assert.equal(ls.rss.toNumber(), ssr, d);
    const s = fit2({ t: 0, c0, c1, data: d });
    assert.equal(s.best, 1); assert.equal(s.ssr, ssr); assert.equal(s.sumRes, 0); assert.equal(s.sumXRes, 0);
    // on the whole control grid, only the quoted line is "best", and nothing has a smaller SSR
    let bests = 0;
    for (const a of grid(-2, 4, 0.25)) for (const b of grid(-1, 3, 0.25)) { const t = fit2({ t: 0, c0: a, c1: b, data: d }); bests += t.best; assert.ok(t.ssr >= ssr - 1e-12); }
    assert.equal(bests, 1, d);
  }
  // data set A: the best line misses all four points; residuals ±1/2; it passes through the mean point
  const a = fit2({ t: 0, c0: 0.5, c1: 2, data: 'A' });
  assert.equal(a.onLine, 0); assert.equal(a.my, a.b0 + a.b1 * a.mx);
  // the explanation's normal equations for A: AᵀA = [[4, 6], [6, 14]], Aᵀb = (14, 31)
  const pts = FIT_DATA.A.pts;
  assert.deepEqual([pts.length, pts.reduce((s, p) => s + p[0], 0), pts.reduce((s, p) => s + p[0] ** 2, 0)], [4, 6, 14]);
  assert.deepEqual([pts.reduce((s, p) => s + p[1], 0), pts.reduce((s, p) => s + p[0] * p[1], 0)], [14, 31]);
  // "without (3, 9) the other three lie on y = 1 + x"
  for (const [x, v] of FIT_DATA.B.pts.slice(0, 3)) assert.equal(v, 1 + x);
  // the experiment task "Σr = 0 but not the best" has solutions on the grid (for example c₁ = 3/2, c₀ = 3/2)
  const s = fit2({ t: 0, c0: 1.5, c1: 1.5, data: 'B' });
  assert.equal(s.sumRes, 0); assert.equal(s.best, 0);
  // the default settings (c₀ = 0, c₁ = 1) are not already below SSR 3
  assert.ok(fit2({ t: 0, c0: 0, c1: 1, data: 'A' }).ssr >= 3);
});

test('undo the tilt: the quoted c values, w₂ and normalizations, and they are the only ones on the grid', () => {
  const base = { a1x: 2, a1y: 1, a2x: 1, a2y: 3, s: 1, swap: false, eps: 'e2' };
  const perpCs = grid(-3, 3, 0.25).filter((c) => gs2({ ...base, c }).perp);
  assert.deepEqual(perpCs, [1]);
  const g = gs2({ ...base, c: 1 });
  assert.deepEqual([g.w2x, g.w2y], [-1, 2]);
  // the same step from the engine's exact Gram–Schmidt
  const ex = O.gramSchmidtExact([[Q.of(2), Q.of(1)], [Q.of(1), Q.of(3)]]);
  assert.deepEqual(ex.W[1].w.map(String), ['−1', '2']);
  // swapped order: c = 1/2, w = (−1/2, 3/2)
  const sw = { a1x: 1, a1y: 2, a2x: 3, a2y: 1, s: 1, swap: true, eps: 'e2' };
  assert.deepEqual(grid(-3, 3, 0.25).filter((c) => gs2({ ...sw, c }).perp), [0.5]);
  assert.deepEqual([gs2({ ...sw, c: 0.5 }).w2x, gs2({ ...sw, c: 0.5 }).w2y], [-0.5, 1.5]);
  // dependent pair: only c = 2 leaves nothing
  const dp = { a1x: 1, a1y: 2, a2x: 2, a2y: 4, s: 1, swap: false, eps: 'e2' };
  assert.deepEqual(grid(-3, 3, 0.25).filter((c) => gs2({ ...dp, c }).w2zero), [2]);
  // normalizing (3, 4): only s = 1/5 gives length 1
  const nm = { a1x: 3, a1y: 4, a2x: 0, a2y: 1, c: 0, swap: false, eps: 'e2' };
  assert.deepEqual(grid(0, 1, 0.05).filter((s) => gs2({ ...nm, s }).unit), [0.2]);
  // the explanation's R = [[√5, √5], [0, √5]] for a₁ = (2, 1), a₂ = (1, 3)
  const qr = O.qrExact([[Q.of(2), Q.of(1)], [Q.of(1), Q.of(3)]]);
  assert.deepEqual(qr.R.map((r) => r.map(O.radText)), [['√5', '√5'], ['0', '√5']]);
});

test('undo the tilt: the rounding part shows what its texts say (ε = 10⁻⁸: classical 0.5, modified about 10⁻⁸, Householder near rounding)', () => {
  const at = (eps) => gs2({ a1x: 2, a1y: 1, a2x: 1, a2y: 3, c: 0, s: 1, swap: false, eps });
  const e8 = at('e8');
  assert.ok(Math.abs(e8.cgs - 0.5) < 1e-6);
  assert.ok(e8.mgs > 1e-9 && e8.mgs < 1e-7);
  assert.ok(e8.hh < 1e-14);
  // the task "classical is off by more than 0.01" is not met at the starting ε (10⁻²), and is met at 10⁻⁸ and 10⁻¹⁰
  assert.ok(at('e2').cgs <= 0.01);
  assert.deepEqual(['e2', 'e4', 'e6', 'e8', 'e10'].filter((e) => at(e).cgs > 0.01), ['e8', 'e10']);
  // as ε shrinks, classical grows fastest, and Householder stays at rounding level
  for (const e of ['e2', 'e4', 'e6', 'e8', 'e10']) { const s = at(e); assert.ok(s.hh <= s.mgs && s.mgs <= s.cgs, e); assert.ok(s.hh < 1e-14, e); }
});

test('which directions matter most: the quoted singular and eigen-directions are the only whole-degree hits, and the picture facts hold', async () => {
  const { svd2 } = await import('../../assets/kv/learn/models.js');
  const base = { a: 3, b: 0, c: 4, d: 5, pic: 'cross', k: 1 };
  const at = (theta, o = {}) => svd2({ ...base, ...o, theta });
  const all = Array.from({ length: 360 }, (_, t) => t);
  assert.deepEqual(all.filter((t) => at(t).isMax), [45, 225]);
  assert.deepEqual(all.filter((t) => at(t).isMin), [135, 315]);
  assert.deepEqual(all.filter((t) => at(t).eigdir), [90, 270]);
  assert.ok(Math.abs(at(45).stretch - Math.sqrt(45)) < 1e-12 && Math.abs(at(135).stretch - Math.sqrt(5)) < 1e-12 && Math.abs(at(90).stretch - 5) < 1e-12);
  // the explanation: AᵀA = [[25, 20], [20, 25]] has eigenvalues 45 and 5; (1, −2) is an eigenvector of A for 3
  assert.deepEqual([3 * 3 + 4 * 4, 3 * 0 + 4 * 5, 0 + 25], [25, 20, 25]);
  assert.deepEqual([3 * 1 + 0 * -2, 4 * 1 + 5 * -2], [3, -6]);
  // symmetric [[2, 1], [1, 2]]: the most stretched directions are eigen-directions, σ₁ = 3
  const sym = { a: 2, b: 1, c: 1, d: 2 };
  assert.deepEqual(all.filter((t) => at(t, sym).isMax), [45, 225]);
  assert.ok(at(45, sym).eigdir && Math.abs(at(45, sym).stretch - 3) < 1e-12);
  // the reflection question: σ = 1, 1
  const r = at(0, { a: 1, b: 0, c: 0, d: -1 }); assert.ok(Math.abs(r.s1 - 1) < 1e-12 && Math.abs(r.s2 - 1) < 1e-12);
  // pictures: the plus sign has rank 2; the face has rank 3, k = 2 keeps about 90.5% and k = 1 about 63%
  const pic = (p, k) => svd2({ ...base, theta: 0, pic: p, k });
  assert.equal(pic('cross', 1).rank, 2); assert.equal(pic('cross', 1).exactK, 0); assert.equal(pic('cross', 2).exactK, 1);
  assert.equal(pic('face', 1).rank, 3);
  assert.ok(Math.abs(pic('face', 2).energy - 0.905) < 0.001 && Math.abs(pic('face', 1).energy - 0.63) < 0.001);
  assert.equal(pic('face', 3).exactK, 1);
  assert.equal(pic('stripes', 1).exactK, 1);
  // the default settings complete nothing: θ = 0 is neither extreme nor an eigen-direction
  assert.deepEqual([at(0).isMax, at(0).isMin, at(0).eigdir], [0, 0, 0]);
});

test('when volume disappears: the quoted formulas, and every task has exactly the answers the texts give', async () => {
  const { vol3 } = await import('../../assets/kv/learn/models.js');
  const H = Array.from({ length: 13 }, (_, i) => -3 + i / 2);
  const all = (box, s = 1) => H.flatMap((x) => H.flatMap((y) => H.map((z) => vol3({ box, x, y, z, s }))));
  // box A: det A = 4z (only the height counts)
  for (const st of all('A')) assert.equal(st.det, 4 * st.z);
  assert.ok(all('A').filter((st) => st.det === 8).every((st) => st.z === 2));
  // box B: det A = z − x − y, 0 exactly on the plane z = x + y
  for (const st of all('B')) assert.equal(st.det, st.z - st.x - st.y);
  for (const st of all('B')) assert.equal(st.rank === 3, st.det !== 0);
  // scaling a₁ by s multiplies det by s; the task's answer s = −2 is on the grid and unique
  const sols = H.filter((s) => { const st = vol3({ box: 'B', x: 0, y: 0, z: 2, s }); return st.det1 !== 0 && st.det + 2 * st.det1 === 0; });
  assert.deepEqual(sols, [-2]);
  // box C: rank ≤ 2 always; rank 1 exactly when a₃ is on the line of (1, 1, 0) (and not 0, for the task)
  for (const st of all('C')) { assert.ok(st.rank <= 2); assert.equal(st.det, 0); if (st.rank === 1 && !st.a3zero) assert.ok(st.x === st.y && st.z === 0); }
  // the explanation's cross products
  assert.equal(vol3({ box: 'A', x: 0, y: 0, z: 1, s: 1 }).det, 4);
  // the starting settings complete nothing: A starts at det 4 (not 8, not negative), B at det 2 (not flat), C not rank 1
  assert.equal(vol3({ box: 'A', x: 0, y: 0, z: 1, s: 1 }).det, 4);
  assert.equal(vol3({ box: 'B', x: 0, y: 0, z: 2, s: 1 }).rank, 3);
  assert.equal(vol3({ box: 'C', x: 0, y: 0, z: 1, s: 1 }).rank, 2);
});

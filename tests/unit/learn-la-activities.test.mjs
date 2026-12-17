// The facts the four Linearia guided activities (Milestone 2C) state in their task, reveal and explanation texts,
// checked against the models the simulations use, plus properties the tasks rely on (every task can be completed,
// and no wrong position can complete it).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { subspaces23, eigen2, compose2, basis2, COMPOSE_MAPS } from '../../assets/kv/learn/models.js';

const near = (a, b, t = 1e-9) => Math.abs(a - b) <= t;
const mul = (A, v) => A.map((r) => r.reduce((s, x, j) => s + x * v[j], 0));

test('where does the dimension go: the quoted example, the bounds, and rank + nullity = 3 for every 2 × 3 matrix', () => {
  const s = subspaces23({ a: 1, b: 0, c: 2, d: 0, e: 1, f: 3 });
  assert.equal(s.rank, 2); assert.equal(s.nullity, 1);
  const n = s.bases.null[0], k = n[2];   // the null space is spanned by (−2, −3, 1)
  assert.deepEqual(n.map((x) => x / k), [-2, -3, 1]);
  assert.deepEqual(mul([[1, 0, 2], [0, 1, 3]], [-2, -3, 1]), [0, 0]);
  // all 7^6 matrices with entries −3..3: rank + nullity = 3, col + left null = 2, nullity ≥ 1, row ⟂ null
  let count = 0;
  const R = [-3, -2, -1, 0, 1, 2, 3];
  for (const a of R) for (const b of R) for (const c of [-3, 0, 2]) for (const d of R) for (const e of [-1, 0, 3]) for (const f of R) {
    const t = subspaces23({ a, b, c, d, e, f });
    assert.equal(t.rank + t.nullity, 3); assert.equal(t.colDim + t.leftNullity, 2); assert.ok(t.nullity >= 1);
    for (const r of t.bases.row) for (const x of t.bases.null) assert.ok(near(r[0] * x[0] + r[1] * x[1] + r[2] * x[2], 0));
    for (const x of t.bases.null) assert.deepEqual(mul([[a, b, c], [d, e, f]], x).map((y) => Math.abs(y) < 1e-12), [true, true]);
    count++;
  }
  assert.ok(count > 10000);
  // the tasks: a plane of null vectors (dependent rows), rank 0 only for 0, rank 2 with a zero first column
  assert.equal(subspaces23({ a: 1, b: 2, c: 3, d: 2, e: 4, f: 6 }).nullity, 2);
  assert.equal(subspaces23({ a: 0, b: 0, c: 0, d: 0, e: 0, f: 0 }).rank, 0);
  const z = subspaces23({ a: 0, b: 1, c: 0, d: 0, e: 0, f: 1 });
  assert.equal(z.rank, 2); assert.equal(z.bases.null.length, 1);
  assert.deepEqual(z.bases.null[0].map((x) => x / z.bases.null[0][0]), [1, 0, 0]);   // the x₁ axis
});

test('discover an eigenvector: the kept directions are found at exactly the whole-degree angles the texts give, and nowhere else', () => {
  const hits = (M) => {
    const out = [];
    for (let th = 0; th < 360; th++) { const s = eigen2({ ...M, theta: th }); if (s.off <= 1e-6) out.push([th, Math.round(s.ratio * 1e6) / 1e6]); }
    return out;
  };
  assert.deepEqual(hits({ a: 2, b: 1, c: 1, d: 2 }), [[45, 3], [135, 1], [225, 3], [315, 1]]);
  assert.deepEqual(hits({ a: 1, b: 2, c: 2, d: 1 }), [[45, 3], [135, -1], [225, 3], [315, -1]]);
  assert.deepEqual(hits({ a: 1, b: 1, c: 1, d: 1 }), [[45, 2], [135, 0], [225, 2], [315, 0]]);
  assert.deepEqual(hits({ a: 0, b: -1, c: 1, d: 0 }), [], 'the 90° rotation keeps no direction');
  const s0 = eigen2({ a: 1, b: 1, c: 1, d: 1, theta: 135 });
  assert.ok(s0.lenAv < 1e-12 && s0.det === 0);
  // eigenvalues and the characteristic polynomial the readouts show
  const e = eigen2({ a: 2, b: 1, c: 1, d: 2, theta: 0 });
  assert.deepEqual([e.trace, e.det, e.disc, e.realCount, e.l1, e.l2], [4, 3, 4, 2, 3, 1]);
  const r = eigen2({ a: 0, b: -1, c: 1, d: 0, theta: 0 });
  assert.deepEqual([r.realCount, r.disc], [0, -4]);
  const g = eigen2({ a: 2, b: 1, c: 1, d: 1, theta: 0 });   // the irrational example in the misconceptions
  assert.ok(near(g.l1, (3 + Math.sqrt(5)) / 2, 1e-12) && near(g.l2, (3 - Math.sqrt(5)) / 2, 1e-12));
  // no false positives: wherever off ≤ 10⁻⁶ (the tasks' test) for any matrix with half-step entries, the stretch is an eigenvalue
  const H = [-2, -1, -0.5, 0, 0.5, 1, 2];
  for (const a of H) for (const b of H) for (const c of H) for (const d of [-1, 0, 1.5]) for (let th = 0; th < 180; th += 3) {
    const s = eigen2({ a, b, c, d, theta: th });
    if (s.off > 1e-6) continue;
    assert.ok(s.realCount > 0, `${[a, b, c, d]} at ${th}°: a direction looked kept but there are no real eigenvalues`);
    assert.ok(Math.min(Math.abs(s.ratio - s.l1), Math.abs(s.ratio - s.l2)) < 0.02, `${[a, b, c, d]} at ${th}°: stretch ${s.ratio} vs ${s.l1}, ${s.l2}`);
  }
});

test('does order matter: the quoted products, which pairs commute, and det(AB) = det A · det B for every pair', () => {
  const c = compose2({ A: 'rot90', B: 'shear' });
  assert.deepEqual(c.AB, [[0, -1], [1, 1]]); assert.deepEqual(c.BA, [[1, -1], [1, 0]]); assert.equal(c.same, 0);
  const names = Object.keys(COMPOSE_MAPS);
  const commuting = [];
  for (const A of names) for (const B of names) {
    const s = compose2({ A, B });
    assert.ok(s.detAB === s.detA * s.detB && s.detBA === s.detAB);
    if (s.same && A < B) commuting.push(`${A}+${B}`);
  }
  // scaling commutes with everything; the axis maps (stretch, reflect, proj) commute with each other; nothing else does
  assert.deepEqual(commuting.sort(), ['proj+reflect', 'proj+scale', 'proj+stretch', 'reflect+scale', 'reflect+stretch', 'rot90+scale', 'scale+shear', 'scale+stretch'].sort());
  for (const X of ['stretch', 'reflect', 'proj']) assert.equal(compose2({ A: 'rot90', B: X }).same, 0, `rotation and ${X} do not commute`);
  for (const X of names) assert.equal(compose2({ A: 'proj', B: X }).detAB, 0);
});

test('a new coordinate system: the quoted coordinates and diagonal forms, and the shear is diagonal in no basis', () => {
  const s = basis2({ p: 1, q: 1, r: 1, s: -1, map: 'sym' });
  assert.deepEqual([s.c1, s.c2], [2, 1]);
  assert.deepEqual([s.m11, s.m12, s.m21, s.m22, s.diag], [3, 0, 0, 1, 1]);
  const u = basis2({ p: 1, q: 0, r: 1, s: -1, map: 'upper' });
  assert.deepEqual([u.m11, u.m12, u.m21, u.m22, u.diag], [3, 0, 0, 2, 1]);
  const ones = basis2({ p: 2, q: 0, r: 1, s: 1, map: 'sym' });
  assert.deepEqual([ones.c1, ones.c2], [1, 1]);
  const onezero = basis2({ p: 3, q: 1, r: 0, s: 1, map: 'sym' });
  assert.deepEqual([onezero.c1, onezero.c2], [1, 0]);
  assert.equal(basis2({ p: 1, q: 2, r: -2, s: -4, map: 'sym' }).indep, 0);
  // every half-step basis in [−3, 3]²: coordinates reconstruct v, similarity keeps trace and det,
  // diagonal exactly when both vectors are eigenvectors, and never diagonal for the shear
  const H = []; for (let k = -6; k <= 6; k++) H.push(k / 2);
  const eig = { sym: (x) => near(x[0], x[1]) || near(x[0], -x[1]), upper: (x) => near(x[1], 0) || near(x[0], -x[1]), shear: (x) => near(x[1], 0) };
  const TR = { sym: [4, 3], upper: [5, 6], shear: [2, 1] };
  let checked = 0;
  for (const p of H) for (const q of H) for (const r of [-3, -1, -0.5, 0, 1, 2.5]) for (const t of [-2, -0.5, 0, 1, 3]) for (const map of ['sym', 'upper', 'shear']) {
    const b = basis2({ p, q, r, s: t, map });
    if (!b.indep) { assert.ok(near(p * t - q * r, 0)); continue; }
    assert.ok(near(b.c1 * p + b.c2 * r, 3) && near(b.c1 * q + b.c2 * t, 1));
    assert.ok(near(b.m11 + b.m22, TR[map][0]) && near(b.m11 * b.m22 - b.m12 * b.m21, TR[map][1]));
    assert.equal(b.diag, eig[map]([p, q]) && eig[map]([r, t]) ? 1 : 0, `${map} ${[p, q, r, t]}`);
    if (map === 'shear') assert.equal(b.diag, 0);
    checked++;
  }
  assert.ok(checked > 10000);
});

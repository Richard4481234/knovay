// Search behaviour, run against the real registry (data/registry.json).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const S = createRequire(import.meta.url)('../../assets/kv/kv-search.js');
const reg = JSON.parse(fs.readFileSync(new URL('../../data/registry.json', import.meta.url), 'utf8'));
const idx = S.create(reg);
const top = (q, n = 3, o) => idx.search(q, o).results.slice(0, n).map((r) => r.item.id);
const first = (q, o) => top(q, 1, o)[0];

test('the example searches from the brief find the right resource first', () => {
  assert.equal(first('Pythagorean theorem'), 'geoproof/pythagorean-theorem');
  assert.equal(first('Projectile trajectory'), 'physica/projectile');
  assert.equal(first('Riemann sums'), 'calculo/area-riemann');
  assert.equal(first('Electric fields'), 'physica/coulomb');
  assert.equal(first('UIL Number Sense'), 'uil/number-sense');
});
test('topics with no content yet say so instead of returning noise', () => {
  // Milestone 2D: Gram–Schmidt is an explorer now; topics still to come are announced exactly while their explorer is missing
  const gs = idx.search('Gram Schmidt process');
  assert.equal(gs.results[0].item.id, 'linear-algebra/gram-schmidt-qr');
  assert.equal(gs.planned.length, 0);
  const has = (id) => reg.items.some((i) => i.id === id);
  assert.equal(idx.search('singular value decomposition').planned.length, has('linear-algebra/singular-value-decomposition') ? 0 : 1);
  assert.equal(idx.search('least squares').planned.length, has('linear-algebra/least-squares') ? 0 : 1);
  assert.equal(idx.search('eigenvectors').planned.length, 0, 'eigenvectors are no longer planned (Milestone 2C)');
  const clt = idx.search('Central limit theorem');
  assert.ok(clt.planned.some((p) => p.label === 'A statistics module'));
  assert.ok(clt.results.length <= 3, 'at most a few loose matches');
  // Milestone 3D: vector calculus is found, not announced as planned
  for (const [q, id] of [['stokes theorem', 'calculo/stokes-theorem'], ['divergence theorem', 'calculo/divergence-theorem'],
    ['greens theorem', 'calculo/greens-theorem'], ['curl', 'calculo/vector-fields'], ['vector field', 'calculo/vector-fields'],
    ['flux', 'calculo/surface-integrals'], ['surface integral', 'calculo/surface-integrals'], ['line integral', 'calculo/line-integrals']]) {
    assert.equal(first(q), id, q); assert.equal(idx.search(q).planned.length, 0, q);
  }
  // Milestone 3C: multiple integrals are found, not announced as planned
  for (const [q, id] of [['double integral', 'calculo/double-integrals-volume'], ['iterated integral', 'calculo/iterated-integrals'], ['triple integral', 'calculo/triple-integrals'], ['jacobian', 'calculo/jacobian-transformations'], ['centre of mass', 'calculo/mass-centre-of-mass']]) { assert.equal(first(q), id, q); assert.equal(idx.search(q).planned.length, 0, q); }
  // release candidate: what Calculo 3D covers is found, not announced as planned
  for (const [q, id] of [['partial derivative', 'calculo/partial-derivatives'], ['lagrange multipliers', 'calculo/lagrange-multipliers'], ['tangent plane', 'calculo/tangent-planes'], ['gradient', 'calculo/gradient-directional']]) {
    assert.equal(first(q), id, q); assert.equal(idx.search(q).planned.length, 0, q);
  }
});
test('common misspellings', () => {
  assert.equal(first('pythagorian theorem'), 'geoproof/pythagorean-theorem');
  assert.equal(first('projectle motion'), 'physica/projectile');
  assert.equal(first('reimann sum'), 'calculo/area-riemann');
  assert.ok(top('inscibed angle').includes('geoproof/inscribed-angle'));
});
test('abbreviations and alternative terms', () => {
  assert.ok(top('ftc').includes('calculo/accumulation-ftc'));
  assert.ok(top('shm', 5).some((id) => id === 'physica/spring' || id === 'physica/pendulum'));
  assert.equal(first('monty hall'), 'games/doors');
  assert.ok(top('e&m', 10).every((id) => reg.items.find((i) => i.id === id).subjects.includes('electricity-and-magnetism')));
  assert.equal(first('pythagoras'), 'geoproof/pythagorean-theorem');
  assert.ok(top('ohms law').includes('physica/circuit'));
});
test('plurals and word forms', () => {
  assert.ok(top('triangles inequality').includes('geoproof/triangle-inequality'));
  assert.ok(top("kepler's laws").includes('physica/kepler-laws'));
});
test('search-as-you-type: a prefix of the last word matches', () => {
  assert.ok(top('pythag').includes('geoproof/pythagorean-theorem'));
  assert.ok(top('double sl').includes('physica/double-slit'));
});
test('symbols and accents normalise', () => {
  assert.equal(S.normalize('a² + b² = c²'), 'a2 b2 c2');
  assert.equal(S.normalize('Tangent ⟂ Radius'), 'tangent perpendicular radius');
  assert.equal(S.normalize("L'Hôpital's Rule"), 'lhopitals rule');
  assert.ok(top("l'hopital").includes('calculo/lhopital'));
});
test('filters narrow results and combine with the query', () => {
  const r = idx.search('angle', { filters: { product: 'physica' } }).results;
  assert.ok(r.length > 0 && r.every((x) => x.item.product === 'physica'));
  const g = idx.search('', { filters: { subject: 'geometry' }, limit: 1000 });
  assert.equal(g.mode, 'browse'); assert.equal(g.total, reg.counts.bySubject.geometry + reg.items.filter((i) => i.subjects.includes('geometry') && !['simulation', 'game', 'practice'].includes(i.type)).length);
  const adv = idx.search('', { filters: { level: 'Advanced' }, limit: 1000 }).results;
  assert.ok(adv.length > 0 && adv.every((x) => x.item.level === 'Advanced'));
  assert.equal(idx.search('pythagorean', { filters: { product: 'uil' } }).total, 0);
});
test('every query word must match, but a partial fallback rescues long queries', () => {
  const r = idx.search('pythagorean theorem quantum');
  assert.equal(r.mode, 'any');
  assert.ok(r.results.some((x) => x.item.id === 'geoproof/pythagorean-theorem'));
});
test('highlights point at whole matching words in the original text', () => {
  const r = idx.search('electric field').results[0];
  const t = r.item.title;
  assert.ok(r.hl.title.length >= 1);
  r.hl.title.forEach(([a, b]) => assert.match(t.slice(a, b), /^[A-Za-z]+$/));
});
test('related searches do not repeat the query or a subject under another spelling', () => {
  const r = idx.search('electric field');
  const labels = r.related.map((x) => S.normalize(x.label));
  assert.equal(new Set(labels).size, labels.length);
});
test('stop words alone return nothing rather than everything', () => {
  assert.equal(idx.search('how does the').results.length, 0);
});
test('edit distance', () => {
  assert.equal(S.editDistance('kitten', 'sitting', 5), 3);
  assert.equal(S.editDistance('ab', 'ba', 2), 1); // transposition
  assert.ok(S.editDistance('abcdef', 'uvwxyz', 1) > 1);
});
// 3C.1: measured in this process's CPU time, not wall-clock time. npm test runs the test files in parallel, and on a
// busy machine (CI, or 2 cores shared with a browser) the wall-clock time of this loop grew past the budget while the
// work did not change: reproduced in 7 of 8 runs with the CPU loaded (1.10–1.23 s wall clock; about 0.75 s unloaded).
test('performance: 200 searches over the full registry in well under a second of CPU time', () => {
  const qs = ['triangle', 'pythagorean theorem', 'electric fields', 'riemann sums', 'uil number sense', 'projectle', 'monty hall', 'circle angle'];
  const c0 = process.cpuUsage(), t0 = performance.now();
  for (let i = 0; i < 200; i++) idx.search(qs[i % qs.length]);
  const cpu = process.cpuUsage(c0), ms = (cpu.user + cpu.system) / 1000, wall = performance.now() - t0;
  assert.ok(ms < 1000, `took ${ms.toFixed(0)} ms of CPU time (${wall.toFixed(0)} ms wall clock)`);
});
test('the linear algebra lab and the guided lessons are found, simulations before lessons', () => {
  assert.equal(first('row reduction'), 'linear-algebra/row-reduction');
  assert.equal(first('gaussian elimination'), 'linear-algebra/row-reduction');
  assert.equal(first('rref'), 'linear-algebra/row-reduction');
  assert.equal(first('linear independence'), 'linear-algebra/vectors-span');
  assert.equal(first('span'), 'linear-algebra/vectors-span');
  assert.equal(first('matrix transformation'), 'linear-algebra/matrix-transformations');
  assert.ok(['linear-algebra/determinants-volume', 'linear-algebra/matrix-transformations'].includes(first('determinant')));
  assert.ok(top('determinant', 3).includes('linear-algebra/matrix-transformations'), 'the 2D flagship is still near the top');
  assert.equal(first('3x3 determinant volume'), 'linear-algebra/determinants-volume');
  const nLA = reg.items.filter((i) => i.product === 'linear-algebra').length;
  assert.ok(top('matrices', nLA + 2).includes('learn/matrices-as-transformations'), 'the lesson comes right after the explorers, which match too');
  assert.ok(top('matrices as transformations', 2).includes('learn/matrices-as-transformations'));
  assert.deepEqual(top('Riemann sums', 2), ['calculo/area-riemann', 'learn/riemann-sums'], 'the lab first, then the lesson built on it');
  assert.ok(top('guided lesson', 4).every((id) => id.startsWith('learn/')));
  assert.equal(idx.search('determinant').planned.length, 0, 'determinants are no longer "planned"');
  // Milestone 2C explorers
  assert.equal(first('eigenvector'), 'linear-algebra/eigenvalues-eigenvectors');
  assert.equal(first('fundamental subspaces'), 'linear-algebra/fundamental-subspaces');
  assert.equal(first('left null space'), 'linear-algebra/fundamental-subspaces');
  assert.equal(first('matrix multiplication'), 'linear-algebra/composition-inverses');
  assert.equal(first('change of basis'), 'linear-algebra/change-of-basis');
  assert.equal(first('diagonalization'), 'linear-algebra/change-of-basis');
  assert.equal(first('linearia'), first('linear algebra'), 'the name finds the lab');
});

test('query reuse preserves filters, limits, prefix semantics and fresh highlights', () => {
  const index = S.create(reg);
  for (const [q, opts] of [['triangle', { filters: { subject: 'physics' } }], ['triangle', { limit: 3 }],
    ['triangle', {}], ['tri', { prefix: false }], ['tri', { prefix: true }], ['tri', { prefix: false }],
    ['circle xylophone', {}], ['triangle', { filters: { product: 'geoproof' } }]]) {
    const result = index.search(q, opts);
    assert.deepEqual(result, S.create(reg).search(q, opts));
    if (result.results.length) result.results[0].hl.title.push([999, 1000]);
    assert.deepEqual(index.search(q, opts), S.create(reg).search(q, opts));
  }
});

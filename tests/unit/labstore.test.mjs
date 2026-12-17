// Progress storage after Milestone 3A.0: Linearia's existing records, the new per-lab stores, and the download file.
// "Knovay 2.2 code" in these tests is progress.js as released in 2.2: this branch does not change it, and the first
// test pins its hash, so every compatibility claim below is about the code learners have today.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import { createProgress, KEY } from '../../assets/kv/learn/progress.js';
import { createLabStore, exportAll, importAll, eraseAll, labIds, PREFIX, MAX } from '../../assets/kv/learn/labstore.js';

const fixture = (f) => fs.readFileSync(new URL(`../fixtures/progress/${f}`, import.meta.url), 'utf8');
// localStorage in memory, with key()/length, and optional quota and blocking
function storage({ quota = Infinity, blocked = false } = {}) {
  const m = new Map();
  const used = () => [...m].reduce((n, [k, v]) => n + k.length + v.length, 0);
  return {
    get length() { if (blocked) throw new Error('SecurityError'); return m.size; },
    key: (i) => [...m.keys()][i] ?? null,
    getItem: (k) => { if (blocked) throw new Error('SecurityError'); return m.has(k) ? m.get(k) : null; },
    setItem: (k, v) => { if (blocked) throw new Error('SecurityError'); const s = String(v); if (used() - (m.get(k) || '').length + s.length > quota) { const e = new Error('QuotaExceededError'); e.name = 'QuotaExceededError'; throw e; } m.set(k, s); },
    removeItem: (k) => { m.delete(k); }, dump: () => Object.fromEntries(m),
  };
}

test('progress.js is the code released in Knovay 2.2 (unchanged by Milestone 3A.0)', () => {
  const h = crypto.createHash('sha256').update(fs.readFileSync(new URL('../../assets/kv/learn/progress.js', import.meta.url))).digest('hex');
  assert.equal(h, 'df407b82684281bab212d27289f3ce166b66d9f76940dbc2504fe671f9ddb5ca');
});

test('a 2.2 browser record (lessons + 13 Linearia explorers) loads unchanged, and the new code never rewrites it', () => {
  const s = storage(); s.setItem(KEY, fixture('kv-learn-2.2.json').trim());
  const before = s.getItem(KEY);
  const P = createProgress(s);
  assert.equal(P.notice(), null);
  assert.equal(Object.keys(P.data().labs).length, 13);
  assert.equal(P.labDone('eigenvalues-eigenvectors', 'inv-2'), true);
  assert.equal(P.data().lessons['matrices-as-transformations'].mastery.passed, true);
  // using a lab store, exporting and erasing another lab touch only the lab entries
  const L = createLabStore('calculo-3d', s); L.visit('surface'); L.complete('surface', 'find-saddle');
  exportAll(P, s, Date.UTC(2026, 11, 3));
  assert.equal(s.getItem(KEY), before, 'kv-learn is byte-identical');
});

test('old-format download files import as before; new-format files load in 2.2 code and in the new code', () => {
  const old = fixture('export-2.2.json');
  const s1 = storage(), P1 = createProgress(s1);
  const r1 = importAll(P1, old, 'merge', s1);
  assert.equal(r1.ok, true); assert.equal(r1.labStores, 0); assert.equal(Object.keys(P1.data().labs).length, 13);
  // new export with a lab store
  const s2 = storage(), P2 = createProgress(s2); P2.importText(old, 'replace');
  const L = createLabStore('calculo-3d', s2); L.complete('tangent-plane', 'find-flat');
  const text = exportAll(P2, s2, Date.UTC(2026, 11, 3)), file = JSON.parse(text);
  assert.equal(file.format, 'knovay-learning-progress'); assert.equal(file.version, 1);
  assert.deepEqual(Object.keys(file.labStores), ['calculo-3d']);
  // 2.2 code (progress.js alone) loads it, keeps Linearia's progress, and ignores labStores
  const s3 = storage(), P3 = createProgress(s3), r3 = P3.importText(text, 'merge');
  assert.equal(r3.ok, true); assert.equal(Object.keys(P3.data().labs).length, 13); assert.equal(s3.getItem(PREFIX + 'calculo-3d'), null);
  // the new code loads everything
  const s4 = storage(), P4 = createProgress(s4), r4 = importAll(P4, text, 'merge', s4);
  assert.equal(r4.labStores, 1); assert.equal(createLabStore('calculo-3d', s4).done('tangent-plane', 'find-flat'), true);
  // with no lab progress the download is exactly what 2.2 wrote
  const s5 = storage(), P5 = createProgress(s5); P5.importText(old, 'replace');
  assert.equal(exportAll(P5, s5, Date.UTC(2026, 11, 2)), P5.exportText(Date.UTC(2026, 11, 2)));
});

test('upgrade and rollback: lab entries survive a return to 2.2 code and are found again after upgrading', () => {
  const s = storage(); s.setItem(KEY, fixture('kv-learn-2.2.json').trim());
  createLabStore('calculo-3d', s).complete('surface', 'probe');          // upgraded code writes a lab entry
  const P = createProgress(s); P.labComplete('vectors-span', 'inv-9');   // 2.2 code after a rollback writes kv-learn
  P.reset();                                                             // and even erases its own progress
  assert.equal(s.getItem(KEY), null);
  assert.ok(s.getItem(PREFIX + 'calculo-3d'), '2.2 code never reads or removes lab entries');
  assert.equal(createLabStore('calculo-3d', s).done('surface', 'probe'), true, 'found again after the next upgrade');
  // the new "Erase my progress" removes both
  eraseAll(createProgress(s), s);
  assert.equal(s.getItem(PREFIX + 'calculo-3d'), null);
});

test('a full or blocked storage: progress is kept in memory for the visit and the store says so', () => {
  const s = storage({ quota: 120 }), L = createLabStore('calculo-3d', s);
  L.visit('surface'); assert.equal(L.status(), 'saved');
  for (let i = 0; i < 10; i++) L.complete('surface', `investigation-${i}`);
  assert.equal(L.status(), 'not-saved'); assert.equal(L.done('surface', 'investigation-9'), true);
  const b = storage({ blocked: true }), B = createLabStore('calculo-3d', b);
  assert.equal(B.status(), 'blocked'); B.complete('surface', 'x'); assert.equal(B.done('surface', 'x'), true); assert.equal(B.status(), 'not-saved');
});

test('damaged, foreign, newer or oversized records are set aside, never crash a page, and are reported', () => {
  const cases = [['{not json', 'damaged'], [JSON.stringify({ v: 1, lab: 'other-lab', explorers: {} }), 'damaged'], [JSON.stringify({ v: 2, lab: 'calculo-3d', explorers: {} }), 'newer'], [JSON.stringify([1, 2]), 'damaged'], ['"x"'.padEnd(MAX.textBytes + 10, ' '), 'damaged']];
  for (const [text, notice] of cases) {
    const s = storage(); s.setItem(PREFIX + 'calculo-3d', text);
    const L = createLabStore('calculo-3d', s);
    assert.equal(L.notice(), notice, text.slice(0, 30)); assert.deepEqual(L.data().explorers, {});
    if (text.length < MAX.textBytes) assert.equal(s.getItem(PREFIX + 'calculo-3d:unreadable'), text);
  }
  // hand-edited values are trimmed to what the format allows
  const s = storage(); s.setItem(PREFIX + 'calculo-3d', JSON.stringify({ v: 1, lab: 'calculo-3d', explorers: { surface: { visited: 'yesterday', done: { ok: 5, 'Bad Id': 1, nan: 'x' } }, '__proto__': { visited: 1 }, 'BAD': {} } }));
  const L = createLabStore('calculo-3d', s);
  assert.deepEqual(L.data().explorers, { surface: { visited: null, done: { ok: 5 } } });
  assert.equal(({}).visited, undefined, 'no prototype pollution');
});

test('malicious or oversized import files are refused; ids, sizes and counts are capped', () => {
  const s = storage(), P = createProgress(s);
  assert.equal(importAll(P, 'x'.repeat(MAX.textBytes + 1), 'merge', s).ok, false);
  assert.equal(importAll(P, JSON.stringify({ format: 'something-else' }), 'merge', s).ok, false);
  assert.equal(importAll(P, '{"format":"knovay-learning-progress","version":99,"progress":{}}', 'merge', s).ok, false);
  const many = {}; for (let i = 0; i < 300; i++) many[`e${i}`] = { visited: 1, done: Object.fromEntries(Array.from({ length: 80 }, (_, j) => [`d${j}`, j])) };
  const evil = { format: 'knovay-learning-progress', version: 1, progress: { v: 1, lessons: {}, bookmarks: [], last: null, labs: {} },
    labStores: { 'calculo-3d': { v: 1, lab: 'calculo-3d', explorers: many }, 'linear-algebra': { v: 1, lab: 'linear-algebra', explorers: { x: { visited: 1, done: {} } } }, '../../etc': { v: 1 }, constructor: { v: 1 } } };
  const r = importAll(P, JSON.stringify(evil), 'merge', s);
  assert.equal(r.ok, true); assert.equal(r.labStores, 1);
  const d = createLabStore('calculo-3d', s).data();
  assert.equal(Object.keys(d.explorers).length, MAX.explorers);
  assert.ok(Object.values(d.explorers).every((x) => Object.keys(x.done).length <= MAX.done));
  assert.deepEqual(labIds(s), ['calculo-3d'], 'no entry for Linearia, a path or a prototype name');
});

test('labs are kept apart: one lab cannot read, change or erase another', () => {
  const s = storage(), A = createLabStore('calculo-3d', s), B = createLabStore('physica-3d', s);
  A.complete('surface', 'one'); B.complete('surface', 'two');
  assert.equal(A.done('surface', 'two'), false); assert.equal(B.done('surface', 'one'), false);
  B.reset(); assert.equal(createLabStore('calculo-3d', s).done('surface', 'one'), true);
  assert.throws(() => createLabStore('linear-algebra', s), /kv-learn/);
  assert.throws(() => createLabStore('Bad Lab', s));
  // replace mode removes lab entries the file does not contain
  const P = createProgress(s), r = importAll(P, fixture('export-2.2.json'), 'replace', s);
  assert.equal(r.ok, true); assert.deepEqual(labIds(s), []);
});

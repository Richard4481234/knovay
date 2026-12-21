// The three pilot lessons as content: valid, complete, and their generated questions always make sense.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateLesson } from '../../assets/kv/learn/schema.js';
import { compile } from '../../assets/kv/learn/expr.js';
import { drawParams, fill, close } from '../../assets/kv/learn/check.js';
import { SIMS } from '../../assets/kv/learn/sims/manifest.js';
import { triangle, projectile, bestAngle, riemann, errorRatio, matrix2, subspaces23, eigen2, compose2, basis2, fit2, gs2, svd2, vol3 } from '../../assets/kv/learn/models.js';
import { mountainState } from '../../assets/kv/learn/sims/mountain.js';
import { helixState } from '../../assets/kv/learn/sims/helix.js';
import { uphillState } from '../../assets/kv/learn/sims/uphill.js';
import { saddleState } from '../../assets/kv/learn/sims/saddle.js';
import { boxState } from '../../assets/kv/learn/sims/box.js';
import { order2State } from '../../assets/kv/learn/sims/order2.js';
import { unwrapState } from '../../assets/kv/learn/sims/unwrap.js';
import { fluidState } from '../../assets/kv/learn/sims/fluid.js';
import { pathsState } from '../../assets/kv/learn/sims/paths.js';
import { growth, steps, recovery } from '../../assets/kv/ode/lesson-models.js';
import { boundaryState } from '../../assets/kv/learn/sims/boundary.js';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const reg = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/registry.json'), 'utf8'));
const dir = path.join(ROOT, 'content/lessons');
const lessons = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));
const questionsOf = (l) => l.stages.flatMap((s) => s.blocks.flatMap((b) => (b.type === 'question' ? [b.question] : b.type === 'mastery' ? b.pool : [])));

test('the lesson catalog and differential equations activities are complete and valid', () => {
  const ids0 = lessons.map((l) => l.id);
  for (const id of ['a-new-coordinate-system', 'discover-an-eigenvector', 'does-order-matter', 'matrices-as-transformations', 'projectile-motion', 'pythagorean-theorem', 'riemann-sums', 'where-does-the-dimension-go']) assert.ok(ids0.includes(id), `${id} is still there`);
  const M2D = ['how-close-can-you-get', 'undo-the-tilt', 'which-directions-matter-most', 'when-volume-disappears'];
  // Milestone 3A: Calculo 3D's two activities, which belong to a development lab ("lab": "calculo-3d")
  // Milestone 3B: three more, in the same development lab
  // Milestone 3C: two more, for C2 and C3
  // Milestone 3D: two more, for the vector calculus explorers
  const M3A = ['read-the-mountain', 'ride-the-helix', 'walk-uphill-fastest', 'is-it-a-saddle', 'best-box-on-a-budget', 'turn-the-order-around', 'unwrap-the-disc', 'where-does-the-fluid-go', 'does-the-path-matter', 'the-boundary-tells-the-story'];
  const M4A = ['predict-the-future', 'why-smaller-steps-matter', 'will-the-system-recover'];
  assert.equal(ids0.length, 8 + M2D.length + M3A.length + M4A.length);
  for (const id of [...M2D, ...M3A, ...M4A]) assert.ok(ids0.includes(id), id);
  for (const l of lessons) assert.equal(l.lab || '', M3A.includes(l.id) ? 'calculo-3d' : M4A.includes(l.id) ? 'calculo-ode' : '', l.id);
  const ids = new Set(reg.items.map((i) => i.id));
  const labIds = (l) => (l.lab ? JSON.parse(fs.readFileSync(path.join(ROOT, `content/${l.lab}/lab.json`), 'utf8')).explorers.map((e) => `calculo/${e.slug}`) : []);
  for (const l of lessons) { const r = validateLesson(l, { registryIds: new Set([...ids, ...labIds(l)]) }); assert.ok(r.ok, `${l.id}:\n${r.errors.join('\n')}`); }
});
test('each lesson meets the quality bar: objectives, prerequisites, misconceptions, experiments, explanation, practice of both kinds, final assessment', () => {
  for (const l of lessons) {
    const kinds = l.stages.map((s) => s.kind);
    for (const k of ['intro', 'predict', 'explore', 'experiment', 'observe', 'explain', 'practice', 'mastery']) assert.ok(kinds.includes(k), `${l.id} lacks ${k}`);
    assert.ok(l.objectives.length >= 3 && l.prerequisites.length >= 2 && l.misconceptions.length >= 3, l.id);
    const qs = questionsOf(l);
    assert.ok(qs.some((q) => q.type === 'concept') && qs.some((q) => q.type === 'computation'), `${l.id}: concept and computation questions`);
    const blocks = l.stages.flatMap((s) => s.blocks);
    assert.ok(blocks.filter((b) => b.type === 'task').length >= 3, `${l.id}: at least 3 experiment tasks`);
    assert.ok(blocks.some((b) => b.type === 'record'), `${l.id}: collects observations`);
    assert.ok(blocks.some((b) => b.type === 'callout' && ['misconception', 'assumption', 'evidence', 'proof'].includes(b.kind)) || l.id === 'riemann-sums', `${l.id}: states assumptions or the evidence/proof distinction`);
    const m = blocks.find((b) => b.type === 'mastery');
    assert.ok(m.pool.length > m.items, `${l.id}: the mastery pool is larger than one test, so attempts differ`);
  }
});
test('generated questions: answers are finite, templates fill completely, misconceptions are distinguishable', () => {
  for (const l of lessons) for (const q of questionsOf(l)) {
    let distinct = 0, n = 0;
    for (let seed = 1; seed <= 300; seed++) {
      const p = q.params ? drawParams(q.params, seed, q.reject) : {};
      for (const m of q.misconceptions || []) for (const k of Object.keys(p)) assert.ok(!fill(m.feedback, p).includes(`{${k}}`), `${l.id}/${q.id}: feedback placeholder {${k}} unfilled`);
      for (const t of [q.prompt, ...(q.hints || []), q.solution || '', ...(q.options || [])]) assert.doesNotMatch(fill(t, p), /\{=?[A-Za-z][^}]*\}/, `${l.id}/${q.id} seed ${seed}: unfilled in "${fill(t, p)}"`);
      if (q.kind !== 'number') continue;
      const ans = compile(q.answer).evaluate(p);
      assert.ok(Number.isFinite(ans), `${l.id}/${q.id} seed ${seed}: answer ${ans} for ${JSON.stringify(p)}`);
      assert.ok(ans > 0 || q.id.includes('dx') === false, `${l.id}/${q.id}: answer should be positive`);
      for (const m of q.misconceptions || []) { n++; if (!close(compile(m.answer).evaluate(p), ans, q.tol)) distinct++; }
      if (!q.params) break;
    }
    if (n) assert.ok(distinct / n >= 0.9, `${l.id}/${q.id}: misconception answers coincide with the right answer too often (${distinct}/${n})`);
  }
});
test('choice questions name a correct option and give feedback for every option in practice', () => {
  for (const l of lessons) for (const s of l.stages) for (const b of s.blocks) if (b.type === 'question' && b.question.kind === 'choice') {
    assert.ok(b.question.feedback && b.question.feedback.length === b.question.options.length, `${l.id}/${b.question.id}: feedback per option`);
  }
});

// The state a simulation reports for given settings, computed directly from the models (as the sims do).
function stateFor(sim, v) {
  if (sim === 'right-triangle') return { ...triangle(v), changes: 0 };
  if (sim === 'projectile') return { ...projectile(v), best: bestAngle(v), launches: 0, kept: 0, changes: 0 };
  if (sim === 'matrix2') return { ...matrix2(v), changes: 0 };
  if (sim === 'subspaces23') { const { bases, ...st } = subspaces23(v); return { ...st, changes: 0 }; }
  if (sim === 'eigen2') return { ...eigen2(v), swept: 0, changes: 0 };
  if (sim === 'compose2') { const { AB, BA, MA, MB, ...st } = compose2(v); return { ...st, shown: v.both ? 1 : 0, changes: 0 }; }
  if (sim === 'basis2') return { ...basis2(v), changes: 0 };
  if (sim === 'fit2') return { ...fit2(v), view: v.view, changes: 0 };
  if (sim === 'gs2') return { ...gs2(v), view: v.view, changes: 0 };
  if (sim === 'svd2') return { ...svd2(v), view: v.view, swept: 0, changes: 0 };
  if (sim === 'vol3') return { ...vol3(v), changes: 0 };
  if (sim === 'mountain') return { ...mountainState(v), changes: 0 };
  if (sim === 'helix') return { ...helixState(v), changes: 0 };
  if (sim === 'uphill') return { ...uphillState(v), changes: 0 };
  if (sim === 'saddle') return { ...saddleState(v), changes: 0 };
  if (sim === 'box') return { ...boxState(v), changes: 0 };
  if (sim === 'order2') return { ...order2State(v), changes: 0 };
  if (sim === 'unwrap') return { ...unwrapState(v), changes: 0 };
  if (sim === 'fluid') return { ...fluidState(v), changes: 0 };
  if (sim === 'paths') return { ...pathsState(v), changes: 0 };
  if (sim === 'odegrowth') return { ...growth(v), changes: 0 };
  if (sim === 'odesteps') return { ...steps(v), changes: 0 };
  if (sim === 'oderecovery') return { ...recovery(v), changes: 0 };
  if (sim === 'boundary') return { ...boundaryState(v), changes: 0 };
  const r = riemann(v.fn, v.n, v.method); return { fn: v.fn, method: v.method, n: r.n, approx: r.approx, exact: r.exact, error: r.error, absError: r.absError, ratio: errorRatio(v.fn, r.n, v.method), changes: 0 };
}
function holds(c, st) {
  if (c.all) return c.all.every((x) => holds(x, st)); if (c.any) return c.any.some((x) => holds(x, st)); if ('not' in c) return !holds(c.not, st);
  if (c.choice) return st[c.choice] === c.equals; if (c.records) return false;
  const x = compile(c.expr).evaluate(Object.fromEntries(Object.entries(st).filter(([, v]) => typeof v !== 'string'))), tol = c.tol ?? 1e-9;
  return { '<': x < c.value, '<=': x <= c.value + tol, '>': x > c.value, '>=': x >= c.value - tol, '=': Math.abs(x - c.value) <= tol, '!=': Math.abs(x - c.value) > tol }[c.op];
}
test('no experiment task is already complete when its simulation is set up (each needs the learner to act)', () => {
  const defaults = { 'right-triangle': { a: 3, b: 4, C: 90 }, projectile: { v: 20, theta: 45, g: 9.81, h: 0 }, riemann: { fn: 'square', method: 'left', n: 4 }, matrix2: { a: 1, b: 0, c: 0, d: 1 },
    subspaces23: { a: 1, b: 0, c: 0, d: 0, e: 1, f: 0 }, eigen2: { a: 2, b: 1, c: 1, d: 2, theta: 0 }, compose2: { A: 'rot90', B: 'shear', both: false }, basis2: { p: 1, q: 0, r: 0, s: 1, map: 'sym' },
    fit2: { view: 'line', t: 0, data: 'A', c0: 0, c1: 1, showRes: true, showBest: false }, gs2: { view: 'tilt', a1x: 2, a1y: 1, a2x: 1, a2y: 3, c: 0, s: 1, swap: false, eps: 'e2' },
    svd2: { view: 'turn', a: 3, b: 0, c: 4, d: 5, theta: 0, showSV: false, showEig: false, pic: 'cross', k: 1 },
    vol3: { box: 'A', x: 0, y: 0, z: 1, s: 1 }, mountain: { h: 2, d: 1, c: 1, px: 0.5, py: 0.5, pick: 'none' }, helix: { a: 1, b: 0.25, t: 1, kind: 'steady', vectors: true },
    uphill: { px: 1, py: 0.5, theta: 0, showGrad: false }, saddle: { surf: 'cubic', k: 1, which: 'right', verdict: 'none' }, box: { x: 1, y: 3, S: 12 },
    order2: { order: 'yx', lo: '0', hi: '1', s: 0.5 }, unwrap: { R: 1, n: 6, rule: 'inner', k: 3 },
    fluid: { a: 0, b: 1, cx: 0.6, cy: 0.4, h: 0.6 }, paths: { field: 'vortex', path: 'short', r: 1, theta: 2 },
    odegrowth: { start: 1, rate: 1 }, odesteps: { level: 0, rate: 5 }, oderecovery: { damping: 0, offset: 2 },
    boundary: { k: 0.8, field: 'spin', mode: 'cap' } };
  for (const l of lessons) for (const s of l.stages) {
    let v = { ...defaults[l.sim] };
    for (const b of s.blocks) {
      if (b.type === 'sim' && b.config && b.config.set) v = { ...v, ...b.config.set };
      if (b.type === 'task') assert.equal(holds(b.when, stateFor(l.sim, v)), false, `${l.id}/${b.id} is already true at ${JSON.stringify(v)}`);
    }
  }
});
test('every simulation control a lesson sets exists, and the lesson pages are generated with the lesson data', () => {
  for (const l of lessons) {
    const html = fs.readFileSync(path.join(ROOT, `learn/${l.id}/index.html`), 'utf8');
    assert.doesNotMatch(html, /name="robots" content="noindex/);
    assert.equal(fs.existsSync(path.join(ROOT, `dev/learn/${l.id}/index.html`)), false);
    if (l.lab === 'calculo-ode') assert.ok(html.includes('/assets/kv/ode/activity.js?v='));
    assert.ok(html.includes('id="kl-lesson"') && html.includes('type="module"'), l.id);
    for (const s of l.stages) assert.ok(html.includes(`id="${s.id}-h"`), `${l.id}: stage ${s.id}`);
    assert.doesNotMatch(html.replace(/<script type="application\/(ld\+)?json"[\s\S]*?<\/script>/g, ''), /<script>(?!\/\*kv-dark\*\/)/, `${l.id}: no inline scripts besides the theme snippet`);
    assert.ok(Object.keys(SIMS).includes(l.sim));
  }
  const sitemap = fs.readFileSync(path.join(ROOT, 'sitemap.xml'), 'utf8');
  for (const l of lessons) assert.equal(sitemap.includes(`https://knovay.com/learn/${l.id}/`), true, `publication status of ${l.id}`);
});

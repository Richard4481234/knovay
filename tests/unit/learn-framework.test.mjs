// Lesson framework (Milestone 2A): the safe expression language, answer checking, reproducible parameters,
// the lesson schema and the local progress store.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compile, evaluate, readNumber, ExprError } from '../../assets/kv/learn/expr.js';
import { checkNumber, checkChoice, drawParams, fill, close } from '../../assets/kv/learn/check.js';
import { createProgress, memoryStorage, KEY, FORMAT } from '../../assets/kv/learn/progress.js';
import { validateLesson } from '../../assets/kv/learn/schema.js';
import { inline, math } from '../../assets/kv/learn/render.js';

test('expressions: arithmetic, precedence, functions, implicit multiplication, degrees', () => {
  const cases = [['1 + 2 * 3', 7], ['(1 + 2) * 3', 9], ['2^3^2', 512], ['-2^2', -4], ['2^-1', 0.5], ['2pi', 2 * Math.PI], ['3sqrt(2)', 3 * Math.SQRT2],
    ['√41', Math.sqrt(41)], ['2√2', 2 * Math.SQRT2], ['sqrt 16', 4], ['sind(30)', 0.5], ['cosd(60)', 0.5], ['atand(1)', 45], ['ln(e)', 1], ['log(1000)', 3],
    ['max(2, 7)', 7], ['hypot(3, 4)', 5], ['10 − 3 × 2 ÷ 4', 8.5], ['4²', 16], ['1.5e3', 1500], ['.5', 0.5]];
  for (const [src, want] of cases) assert.ok(Math.abs(evaluate(src) - want) < 1e-12, `${src} = ${evaluate(src)}, want ${want}`);
  assert.equal(compile('sqrt(a^2 + b^2)').evaluate({ a: 5, b: 12 }), 13);
  assert.deepEqual(compile('a*b + c').vars.sort(), ['a', 'b', 'c']);
});
test('expressions: nothing outside the language is reachable', () => {
  const bad = ['alert(1)', 'constructor', '__proto__(1)', 'toString(1)', 'a.b', 'x = 1', '"x"', '`x`', 'fetch("/")', 'window', 'this', '[]', '{}', '1;2', 'a => a', 'eval(1)', 'Function(1)',
    '('.repeat(30) + '1' + ')'.repeat(30), '1+'.repeat(150) + '1', 'x'.repeat(201)];
  for (const src of bad) assert.throws(() => compile(src).evaluate({}), (e) => e instanceof ExprError, src);
  assert.throws(() => evaluate('y', { x: 1 }), /Unknown name "y"/);
  assert.throws(() => evaluate('x', { x: 'not a number' }), /not a number/);
  assert.throws(() => evaluate('hasOwnProperty', {}), /Unknown name/);   // inherited names are not variables
});
test('reading a student’s typed number', () => {
  assert.deepEqual(readNumber('6.4'), { ok: true, value: 6.4 });
  assert.equal(readNumber('sqrt(41)').value, Math.sqrt(41));
  assert.equal(readNumber('1,000').value, 1000);
  assert.equal(readNumber('  ').ok, false);
  assert.match(readNumber('a+1').error, /numbers only/);
  assert.match(readNumber('1/0').error, /finite/);
  assert.match(readNumber('alert(1)').error, /Unknown function/);
});
test('answer checking: tolerance, misconceptions, choices', () => {
  const q = { answer: 'sqrt(a^2 + b^2)', tol: { rel: 0.002 }, misconceptions: [{ answer: 'a + b', feedback: 'add squares' }, { answer: 'a^2 + b^2', feedback: 'take the root' }] };
  const s = { a: 4, b: 7 };
  assert.equal(checkNumber('8.06', q, s).status, 'correct');
  assert.equal(checkNumber('sqrt(65)', q, s).status, 'correct');
  assert.equal(checkNumber('8.2', q, s).status, 'incorrect');
  assert.equal(checkNumber('11', q, s).message, 'add squares');
  assert.equal(checkNumber('65', q, s).message, 'take the root');
  assert.equal(checkNumber('eleven', q, s).status, 'invalid');
  assert.ok(close(1e-12, 0) && !close(0.01, 0));
  assert.equal(checkChoice(1, { correct: 1, feedback: ['no', 'yes'] }).message, 'yes');
  assert.equal(checkChoice(0, { correct: 1 }).status, 'incorrect');
});
test('parameters are reproducible from a seed, respect "reject", and fill templates', () => {
  const spec = { a: { int: [2, 12] }, b: { pick: [5, 6, 7] }, c: { step: [1, 5, 0.25] }, d: { expr: 'a + b' } };
  assert.deepEqual(drawParams(spec, 42), drawParams(spec, 42));
  let different = 0;
  for (let s = 1; s <= 200; s++) {
    const p = drawParams(spec, s);
    assert.ok(Number.isInteger(p.a) && p.a >= 2 && p.a <= 12 && [5, 6, 7].includes(p.b) && p.c >= 1 && p.c <= 5 && Math.abs(p.c * 4 - Math.round(p.c * 4)) < 1e-9 && p.d === p.a + p.b);
    if (JSON.stringify(p) !== JSON.stringify(drawParams(spec, 1))) different++;
  }
  assert.ok(different > 150);
  for (let s = 1; s <= 50; s++) { const p = drawParams({ a: { int: [1, 3] }, b: { int: [1, 3] } }, s, '1 - min(abs(a - b), 1)'); assert.notEqual(p.a, p.b); }   // reject equal values
  assert.equal(fill('legs {a} and {b}: {=sqrt(a^2+b^2):3}', { a: 3, b: 5 }), 'legs 3 and 5: 5.831');
  assert.equal(fill('{missing} stays', {}), '{missing} stays');
});
test('lesson text: escaped, math rendered, only Knovay links', () => {
  assert.equal(inline('<script>x</script>'), '&lt;script&gt;x&lt;/script&gt;');
  assert.match(inline('so $a^2 + b^2 = c^2$'), /<var>a<\/var><sup>2<\/sup>/);
  assert.match(math('sqrt(9)'), /√\(9\)/);
  // matrices written [[a, b], [c, d]] (Milestone 2B): a grid in row order, a spoken reading, escaping kept
  const m = inline('$A = [[2, -3], [1, 4]]$');
  assert.match(m, /<span class="kl-vh">the 2 × 2 matrix with rows 2, −3; then 1, 4<\/span>/);
  assert.match(m, /class="kl-mat-v kl-mat-c2" aria-hidden="true"><span>2<\/span><span>−3<\/span><span>1<\/span><span>4<\/span>/);
  assert.match(math('[[a, b], [c, d]]'), /<span><var>a<\/var><\/span><span><var>b<\/var><\/span>/);
  assert.match(math('[[1, 2, 3], [4, 5, 6]]'), /the 2 × 3 matrix with rows 1, 2, 3; then 4, 5, 6/);
  assert.equal(math('[[1, 2], [3]]'), '<span class="kv-math">[[1, 2], [3]]</span>', 'ragged rows stay as text');
  assert.doesNotMatch(inline('$[[<b>x</b>, 1], [2, 3]]$'), /<b>/);
  assert.match(inline('[lab](https://geoproof.knovay.com/x.html)'), /<a href="https:\/\/geoproof\.knovay\.com\/x\.html">lab<\/a>/);
  assert.doesNotMatch(inline('[x](https://evil.example/)'), /<a /);
  assert.doesNotMatch(inline('[x](javascript:alert(1))'), /<a /);
});

/* ---------------------------------------------------------------- schema */
const minimal = () => ({
  id: 't', title: 'T', summary: 'S', subject: 'geometry', level: 'Introductory', minutes: 10, sim: 'right-triangle',
  prerequisites: ['p'], objectives: ['o1', 'o2'], misconceptions: [{ belief: 'b', correction: 'c' }, { belief: 'b2', correction: 'c2' }],
  stages: [
    { id: 's1', kind: 'intro', title: 'I', blocks: [{ type: 'text', text: 'hello' }] },
    { id: 's2', kind: 'experiment', title: 'E', blocks: [{ type: 'sim', config: { set: { a: 3 }, lock: ['C'] } }, { type: 'task', id: 't1', text: 'do', done: 'ok', when: { expr: 'a', op: '>', value: 4 } }] },
    { id: 's3', kind: 'practice', title: 'P', blocks: [
      { type: 'question', question: { id: 'q1', kind: 'number', prompt: 'x', answer: 'a + 1', params: { a: { int: [1, 3] } } } },
      { type: 'question', question: { id: 'q2', kind: 'choice', prompt: 'y', options: ['a', 'b'], correct: 0 } }] },
    { id: 's4', kind: 'mastery', title: 'M', blocks: [{ type: 'mastery', id: 'm', text: 't', items: 3, pass: 3, pool: [
      { id: 'm1', kind: 'number', prompt: 'x', answer: '1' }, { id: 'm2', kind: 'number', prompt: 'x', answer: '2' }, { id: 'm3', kind: 'choice', prompt: 'x', options: ['a', 'b'], correct: 1 }] }] },
  ],
});
test('schema: a minimal complete lesson is valid', () => { const r = validateLesson(minimal()); assert.ok(r.ok, r.errors.join('\n')); });
test('schema: unsafe or broken lessons are refused', () => {
  const tweak = (f) => { const d = minimal(); f(d); return validateLesson(d); };
  const expectErr = (f, re) => { const r = tweak(f); assert.ok(!r.ok && r.errors.some((e) => re.test(e)), `${re}: ${r.errors.join(' | ')}`); };
  expectErr((d) => { d.stages[0].blocks[0].text = '<img src=x onerror=alert(1)>'; }, /contains < or >/);
  expectErr((d) => { d.stages[0].blocks[0].text = '[x](https://evil.example/)'; }, /not a Knovay address/);
  expectErr((d) => { d.stages[0].blocks[0].text = '[x](http://physica.knovay.localhost:8080/a.html)'; }, /not a Knovay address/);
  { // a staging copy may pass its own hosts; nothing else gets through that way
    const d = minimal(); d.stages[0].blocks[0].text = '[x](http://physica.knovay.localhost:8080/a.html)';
    assert.ok(validateLesson(d, { extraLinks: /^https?:\/\/([a-z0-9-]+\.)*knovay\.localhost(:\d+)?\/[^\s"'<>]*$/ }).ok);
    d.stages[0].blocks[0].text = '[x](https://evil.example/)';
    assert.ok(!validateLesson(d, { extraLinks: /^https?:\/\/([a-z0-9-]+\.)*knovay\.localhost(:\d+)?\/[^\s"'<>]*$/ }).ok);
  }
  expectErr((d) => { d.stages[0].blocks.push({ type: 'script', src: 'x.js' }); }, /unknown block type/);
  expectErr((d) => { d.stages[0].blocks[0].onclick = 'alert(1)'; }, /unknown key "onclick"/);
  expectErr((d) => { d.stages[1].blocks[1].when = { expr: 'window.alert(1)', op: '>', value: 0 }; }, /Unexpected character/);
  expectErr((d) => { d.stages[1].blocks[1].when = { expr: 'secret', op: '>', value: 0 }; }, /uses "secret"/);
  expectErr((d) => { d.stages[1].blocks[0].config.set.a = 99; }, /must be a number from 1 to 12/);
  expectErr((d) => { d.stages[1].blocks[0].config.lock = ['nope']; }, /not a control/);
  expectErr((d) => { d.stages[2].blocks[0].question.answer = 'b + 1'; }, /uses "b"/);
  expectErr((d) => { d.stages[3].blocks[0].pool[0].hints = ['h']; }, /mastery questions have no hints/);
  expectErr((d) => { d.stages[3].blocks[0].pass = 1; }, /three quarters/);
  expectErr((d) => { d.stages.pop(); }, /needs a mastery check/);
  expectErr((d) => { d.objectives = ['only one']; }, /at least 2/);
  expectErr((d) => { d.stages[2].blocks[1].question.correct = 5; }, /index of an option/);
  expectErr((d) => { d.stages[1].blocks[1].id = 's1'; }, /duplicate id/);
  expectErr((d) => { d.stages[1].blocks.push({ type: 'task', id: 't2', text: 'x', done: 'y', when: { records: 'none', min: 2 } }); }, /no observation table/);
});

/* ---------------------------------------------------------------- progress */
test('progress: records activity, attempts, predictions, observations, mastery, bookmarks and resume', () => {
  let t = 1000; const st = memoryStorage(); const P = createProgress(st, { now: () => ++t });
  P.setStage('lesson-a', 'explore'); P.activity('lesson-a', 't1'); P.activity('lesson-a', 't1');
  P.predict('lesson-a', 'p1', 14); P.attempt('lesson-a', 'q1', false); P.attempt('lesson-a', 'q1', true);
  P.record('lesson-a', 'r1', { a: 3, b: 4, method: 'left', bad: { x: 1 } });
  P.mastery('lesson-a', 50, false); P.mastery('lesson-a', 100, true);
  assert.equal(P.toggleBookmark('lesson-a'), true);
  const l = P.lesson('lesson-a');
  assert.equal(l.stage, 'explore'); assert.ok(l.activities.t1); assert.equal(l.predictions.p1, 14);
  assert.deepEqual(l.attempts.q1.n, 2); assert.equal(l.attempts.q1.correct, 1);
  assert.deepEqual(l.records.r1, [{ a: 3, b: 4, method: 'left' }]);
  assert.deepEqual([l.mastery.passed, l.mastery.best, l.mastery.tries], [true, 100, 2]);
  assert.deepEqual(P.resume(), { lesson: 'lesson-a', stage: 'explore' });
  // survives a reload
  const P2 = createProgress(st); assert.equal(P2.lesson('lesson-a').predictions.p1, 14); assert.ok(P2.isBookmarked('lesson-a'));
});
test('progress: damaged, hostile or newer data never breaks a page', () => {
  for (const raw of ['{', 'null', '[]', '"x"', '{"v":1,"lessons":"nope"}', JSON.stringify({ v: 99, lessons: {} })]) {
    const st = memoryStorage(); st.setItem(KEY, raw);
    const P = createProgress(st);
    assert.doesNotThrow(() => P.activity('x', 'y'));
    if (raw !== '{"v":1,"lessons":"nope"}') assert.ok(['damaged', 'newer'].includes(P.notice()), raw);
  }
  const st = memoryStorage();
  st.setItem(KEY, JSON.stringify({ v: 1, lessons: { ok: { stage: 'explore', activities: { t1: 5, 'BAD ID': 6 }, attempts: { q: { n: -5, correct: 99 } }, records: { r: [{ a: 1, s: 'x'.repeat(1000), o: { deep: 1 } }] }, mastery: { passed: 'yes', best: 900 } }, '__proto__': { x: 1 }, 'Bad Id': {} }, bookmarks: ['ok', 'ok', '../x', 7] }));
  const P = createProgress(st), d = P.data();
  assert.deepEqual(Object.keys(d.lessons), ['ok']);
  assert.deepEqual(d.lessons.ok.activities, { t1: 5 });
  assert.deepEqual(d.lessons.ok.attempts.q, { n: 0, correct: 0, last: null });
  assert.equal(d.lessons.ok.records.r[0].s.length, 120); assert.equal(d.lessons.ok.records.r[0].o, undefined);
  assert.deepEqual([d.lessons.ok.mastery.passed, d.lessons.ok.mastery.best], [false, 100]);
  assert.deepEqual(d.bookmarks, ['ok']);
  // storage that throws on every call: the page keeps working in memory
  const broken = { getItem() { throw new Error('denied'); }, setItem() { throw new Error('denied'); }, removeItem() { throw new Error('denied'); } };
  const P3 = createProgress(broken); P3.activity('a', 'b'); assert.ok(P3.lesson('a').activities.b);
});
test('progress: export, import (merge and replace) and reset', () => {
  const A = createProgress(memoryStorage(), { now: () => 10 });
  A.activity('l1', 't1'); A.mastery('l1', 100, true); A.toggleBookmark('l1');
  const file = A.exportText(0);
  assert.equal(JSON.parse(file).format, FORMAT);
  const B = createProgress(memoryStorage(), { now: () => 20 });
  B.activity('l1', 't2'); B.activity('l2', 'x');
  assert.equal(B.importText(file, 'merge').ok, true);
  assert.deepEqual(Object.keys(B.lesson('l1').activities).sort(), ['t1', 't2']);
  assert.equal(B.lesson('l1').mastery.passed, true); assert.ok(B.lesson('l2')); assert.ok(B.isBookmarked('l1'));
  assert.equal(B.importText(file, 'replace').ok, true); assert.equal(B.lesson('l2'), null);
  for (const bad of ['nope', '{}', JSON.stringify({ format: FORMAT, version: 9, progress: {} }), JSON.stringify({ format: FORMAT, version: 1, progress: { v: 1, lessons: 5 } })]) assert.equal(B.importText(bad).ok, bad === JSON.stringify({ format: FORMAT, version: 1, progress: { v: 1, lessons: 5 } }), bad);
  B.reset(); assert.equal(B.lesson('l1'), null); assert.deepEqual(B.data().bookmarks, []);
});

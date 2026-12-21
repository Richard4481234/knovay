// Tests for the device-check harness itself (4A.0 section 3).
//
// Milestone 3D lost two device-check runs to defects in the harness rather than in the site: activities were
// opened under the lab's path and measured a 404, the tap-detection timeout inflated every flat page's
// calculation time, graphics-reset failures were reported for pages that were never drawn, and the cancellation
// check never executed. None of those were caught by anything, because nothing tested the harness.
//
// Each test below corresponds to one of those failures.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  coveredMs, isValid, worstOf, STATUS, urlOf, byHandQuestions, grade, retain, legacyAnswers,
  ROUTE, ROUTE_3C, ROUTE_3D, COMMON_3C, COMMON_3D,
} from '../../dev/device-test/lib/engine.js';

const BASE = { lab: '/calculo-3d/', learn: '/learn/' };

// ---------------------------------------------------------------- activity URLs
// The 3D.1 defect: every activity was opened under the lab and measured a 404 page.
test('an activity is opened under /learn/, at the stage holding its simulation', () => {
  const a = ROUTE.find((p) => p.id === 'A1');
  assert.equal(urlOf(a, BASE), '/learn/where-does-the-fluid-go/#explore');
});

test('an explorer is opened under the lab, with no fragment', () => {
  const e = ROUTE.find((p) => p.id === 'D6');
  assert.equal(urlOf(e, BASE), '/calculo-3d/surface-integrals/');
});

test('no activity is ever addressed under the lab', () => {
  for (const p of ROUTE.filter((q) => q.kind === 'activity')) {
    const url = urlOf(p, BASE);
    assert.ok(!url.startsWith(BASE.lab), `${p.id} was addressed under the lab: ${url}`);
    assert.ok(url.includes('#explore'), `${p.id} would open at the wrong stage: ${url}`);
  }
});

test('urlOf returns null rather than a broken path when the base is unknown', () => {
  assert.equal(urlOf(ROUTE[0], null), null);
});

test('the Canvas variant asks the page for its simpler drawing, before any fragment', () => {
  const e = ROUTE.find((p) => p.id === 'D6');
  assert.equal(urlOf(e, BASE, { canvas: true }), '/calculo-3d/surface-integrals/?renderer=canvas');
  const a = ROUTE.find((p) => p.id === 'A1');
  // a query string must never land after the fragment, or the page never sees it
  assert.equal(urlOf(a, BASE, { canvas: true }), '/learn/where-does-the-fluid-go/?renderer=canvas#explore');
});

test('the packaged claude.ai copy addresses each page as a file', () => {
  const e = ROUTE.find((p) => p.id === 'C1');
  assert.equal(urlOf(e, BASE, { copy: true }), '/calculo-3d/double-integrals-volume/index.html');
  const a = ROUTE.find((p) => p.id === 'A3');
  assert.equal(urlOf(a, BASE, { copy: true, canvas: true }),
    '/learn/the-boundary-tells-the-story/index.html?renderer=canvas#explore');
});

// ---------------------------------------------------------------- hidden-tab detection
// The 3C.3 and 3D.3 defects: time when the page was hidden, minimized or scrolled out of view must be counted,
// and overlapping spans must not be double counted.
test('overlapping hidden spans are merged, not added twice', () => {
  assert.equal(coveredMs([[0, 100], [50, 150]], 0, 200), 150);
});

test('hidden time outside the measured window is not counted', () => {
  assert.equal(coveredMs([[0, 100]], 200, 300), 0);
  assert.equal(coveredMs([[150, 250]], 200, 300), 50);
});

test('a span that wholly contains the window counts as the whole window', () => {
  assert.equal(coveredMs([[0, 1000]], 200, 300), 100);
});

test('no spans means no hidden time', () => {
  assert.equal(coveredMs([], 0, 500), 0);
});

test('touching but non-overlapping spans both count', () => {
  assert.equal(coveredMs([[0, 50], [50, 100]], 0, 100), 100);
});

// ---------------------------------------------------------------- the five states
// The authorization requires that invalid and untested results are never reported as passes or failures.
test('only passed and failed count as evidence', () => {
  assert.equal(isValid({ status: STATUS.passed }), true);
  assert.equal(isValid({ status: STATUS.failed }), true);
  assert.equal(isValid({ status: STATUS.invalid }), false);
  assert.equal(isValid({ status: STATUS.untested }), false);
  assert.equal(isValid({ status: STATUS.skipped }), false);
  assert.equal(isValid(null), false);
});

test('a roll-up reports the worst state present, and never hides a failure behind passes', () => {
  assert.equal(worstOf([{ status: STATUS.passed }, { status: STATUS.failed }]), STATUS.failed);
  assert.equal(worstOf([{ status: STATUS.passed }, { status: STATUS.invalid }]), STATUS.invalid);
  assert.equal(worstOf([{ status: STATUS.passed }, { status: STATUS.untested }]), STATUS.untested);
  assert.equal(worstOf([{ status: STATUS.passed }, { status: STATUS.skipped }]), STATUS.skipped);
  assert.equal(worstOf([{ status: STATUS.passed }]), STATUS.passed);
});

test('an empty roll-up is untested, not passed', () => {
  assert.equal(worstOf([]), STATUS.untested);
});

test('a result with no status at all is treated as untested', () => {
  assert.equal(worstOf([{}]), STATUS.untested);
});

// ---------------------------------------------------------------- the cancellation check
// The 3D.2 defect: the cancellation check was written for 3C's pages and so never ran on any 3D page.
test('at least one page in each milestone carries the cancellation check', () => {
  assert.ok(ROUTE_3C.some((p) => p.cancel), '3C has no page flagged for the cancellation check');
  assert.ok(ROUTE_3D.some((p) => p.cancel), '3D has no page flagged for the cancellation check');
});

test('every page flagged for cancellation exists in the route', () => {
  for (const p of ROUTE.filter((q) => q.cancel)) {
    assert.ok(ROUTE.includes(p), `${p.id} is flagged for cancellation but is not in the route`);
  }
});

test('a page flagged for cancellation is an explorer, not an activity', () => {
  for (const p of ROUTE.filter((q) => q.cancel)) {
    assert.equal(p.kind, 'explorer', `${p.id} is flagged for cancellation but is an activity`);
  }
});

// ---------------------------------------------------------------- the by-hand questions
// The 3D.2 defect: two by-hand questions still named 3C's pages after the kit was copied.
test('every page named by a by-hand question exists in the route of its own milestone', () => {
  const ids = new Set(ROUTE.map((p) => p.id));
  for (const q of byHandQuestions()) {
    for (const named of pagesNamed(q.text)) {
      assert.ok(ids.has(named), `question ${q.id} names ${named}, which is not in the route`);
      const page = ROUTE.find((p) => p.id === named);
      assert.equal(page.milestone, q.milestone,
        `question ${q.id} belongs to ${q.milestone} but names ${named}, a ${page.milestone} page`);
    }
  }
});

/** Expand the page ids a question names, including ranges written "D5 to D8". */
function pagesNamed(text) {
  const out = new Set();
  for (const m of text.matchAll(/\b([CD])(\d)\s+to\s+\1(\d)\b/g)) {
    for (let n = Number(m[2]); n <= Number(m[3]); n += 1) out.add(`${m[1]}${n}`);
  }
  for (const m of text.match(/\b([CD]\d|A\d)\b/g) || []) out.add(m);
  return [...out];
}

test('a range of pages in a question is read as every page in it', () => {
  assert.deepEqual(pagesNamed('On D5 to D8, pressing Cancel').sort(), ['D5', 'D6', 'D7', 'D8']);
  assert.deepEqual(pagesNamed('On C1, Cancel stops it'), ['C1']);
});

test('the cancellation question of each milestone names a page that is actually flagged for it', () => {
  for (const [common, route] of [[COMMON_3C, ROUTE_3C], [COMMON_3D, ROUTE_3D]]) {
    const q = common.find((c) => c.id.endsWith('-cancel'));
    const named = pagesNamed(q.text);
    const flagged = route.filter((p) => p.cancel).map((p) => p.id);
    assert.ok(named.some((n) => flagged.includes(n)),
      `the cancellation question names ${named.join(', ')}, none of which is flagged for the check`);
  }
});

test('every question has a unique id, so one answer cannot overwrite another', () => {
  const ids = byHandQuestions().map((q) => q.id);
  assert.equal(new Set(ids).size, ids.length);
});

test('there is one page question per route item, plus ten common questions per milestone', () => {
  const qs = byHandQuestions();
  assert.equal(qs.filter((q) => q.kind === 'page').length, ROUTE.length);
  assert.equal(qs.filter((q) => q.kind === 'common' && q.milestone === '3C').length, 10);
  assert.equal(qs.filter((q) => q.kind === 'common' && q.milestone === '3D').length, 10);
  // 7 + 10 for 3C, 11 + 10 for 3D
  assert.equal(qs.length, 38);
});

// ---------------------------------------------------------------- the storage key
// The 3D kit was copied from the 3C kit and kept its localStorage key, so running one silently destroyed the
// other's saved answers. Found in 4A.0.
test('no two shipped kits share a localStorage key', () => {
  const files = [
    'dev/device-test/device-check.js',
    'dev/device-test/3c/device-check-3c.js',
    'dev/device-test/3d/device-check-3d.js',
    'dev/device-test/libraries/device-test.js',
    'dev/device-test/4a0/dashboard.js',
  ];
  const keys = new Map();
  for (const f of files) {
    let text;
    try { text = readFileSync(new URL(`../../${f}`, import.meta.url), 'utf8'); } catch { continue; }
    for (const m of text.matchAll(/const KEY = '([^']+)'/g)) {
      const seen = keys.get(m[1]);
      assert.equal(seen, undefined, `${f} stores under '${m[1]}', the same key as ${seen}`);
      keys.set(m[1], f);
    }
  }
  assert.ok(keys.size >= 4, 'expected each kit to declare a storage key');
});

// ---------------------------------------------------------------- route integrity
test('every route page has a distinct id and slug', () => {
  const ids = ROUTE.map((p) => p.id);
  const slugs = ROUTE.map((p) => p.slug);
  assert.equal(new Set(ids).size, ids.length);
  assert.equal(new Set(slugs).size, slugs.length);
});

test('the combined route covers both milestones in full', () => {
  assert.equal(ROUTE_3C.length, 7);
  assert.equal(ROUTE_3D.length, 11);
  assert.equal(ROUTE.length, 18);
});

// ---------------------------------------------------------------- the flat flags match the pages
// The first physical device run reported C6 as failed on both renderers. C6 draws two SVG frames and has no
// 3D view, but the route called it a 3D explorer, so the check waited thirty seconds for a frame that could
// never come and called a working page broken. The runner now detects this rather than trusting the route,
// and this test keeps the route honest as well, so the two cannot drift apart again.
test('every route page marked flat really has no 3D view, and every other one has one', () => {
  const root = new URL('../../', import.meta.url);
  for (const p of ROUTE) {
    if (p.kind !== 'explorer') continue;
    let src = '';
    for (const f of [`content/calculo-3d/${p.slug}.html`, `assets/kv/calc3d/${p.slug}.js`]) {
      try { src += readFileSync(new URL(f, root), 'utf8'); } catch { /* a page may be html-only */ }
    }
    assert.ok(src.length, `found no source for ${p.id} (${p.slug})`);
    const draws3d = /v3d-canvas|makeView3d|view3d/.test(src);
    assert.equal(draws3d, !p.flat,
      p.flat
        ? `${p.id} is marked flat but its source draws a 3D view`
        : `${p.id} is treated as a 3D explorer but its source draws no 3D view, so the check would wait for a frame that never comes`);
  }
});

test('timing and completion affect a verdict, even when the final pictures match', () => {
  const base = { page: 'D1', firstPictureMs: 50 };
  for (const x of [{ calcMaxMs: 32450 }, { cancel: { status: 'slow', ms: 2200 } },
    { reset: { status: 'slow', ms: 7700 } }, { rapid: { settledMs: null, showsLast: true } },
    { rapid: { settledMs: 125, showsLast: true, timedOut: true } }, { tapMedianMs: 500 },
    { examples: [{ calcMs: null }] }, { loadTimedOut: true }]) {
    assert.equal(grade({ ...base, ...x }).status, 'failed', JSON.stringify(x));
  }
  assert.equal(grade({ ...base, hiddenMs: 500, error: 'hidden' }).status, 'invalid');
  for (const page of ['C1', 'D6']) {
    const required = { ...base, page };
    assert.equal(grade(required).status, 'invalid');
    assert.equal(grade({ ...required, cancel: { status: 'n/a' } }).status, 'invalid');
    assert.equal(grade({ ...required, cancel: { status: 'pass', ms: 15, stayedCancelled: true } }).status, 'passed');
    assert.equal(grade({ ...required, canvas: true }).status, 'passed');
  }
});

test('a retry preserves the complete original and all intervening invalid attempts', () => {
  const original = { page: 'C1', firstPictureMs: 413, cancel: { status: 'fail', ms: 801 }, reset: { ms: 274 }, calcMaxMs: 875 };
  const again = retain(original, { page: 'C1', hiddenMs: 401, error: 'out of sight' });
  assert.equal(again.cancel.ms, 801);
  const last = retain(again, { page: 'C1', firstPictureMs: 77, cancel: { status: 'pass', ms: 2, stayedCancelled: true } });
  assert.equal(grade(last).status, 'passed');
  assert.deepEqual(last.previous.find((r) => r.state === 'failed'), { ...original, state: 'failed' });
  assert.equal(last.previous.find((r) => r.state === 'invalid').error, 'out of sight');
  assert.ok(last.previous.every((r) => !r.previous));
});

test('shared legacy keys require evidence of which kit supplied the common answers', () => {
  const key = 'kv-device-check-3c1';
  const form = { touch: 'Works', 'touch-note': 'kept' };
  assert.deepEqual(legacyAnswers(key, form, []), {});
  for (const [page, lab] of [['C1', '3C'], ['D1', '3D'], ['A1', '3D']]) {
    const q = `page-${page}`;
    assert.deepEqual(legacyAnswers(key, { ...form, [q]: 'Problem' }, []),
      { [q]: 'Problem', [`${lab}-touch`]: 'Works', [`${lab}-touch-note`]: 'kept' });
  }
  assert.deepEqual(legacyAnswers(key, form, [{ page: 'C1' }, { page: 'D1' }]), {});
});

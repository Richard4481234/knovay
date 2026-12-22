// The calculation lifecycle against the real worker and the real pages (4A.0 final hardening).
//
// The deterministic half of these behaviours is pinned in tests/unit/jobs-lifecycle.test.mjs with a stub
// worker. This half checks the things only a browser can show: that the measured 29.7-second wait is gone,
// that every explorer sharing jobs.js still works, and that leaving a page mid-calculation is clean.
//
// None of the timings here describe a phone. The browser renders in software on a shared machine; these are
// bounds that catch a regression, and the authorization's instruction not to claim physical-device
// performance from them is kept throughout.

import { test, expect } from './fixtures.mjs';
import fs from 'node:fs';
import { createRequire } from 'node:module';

// Load the scanner only in its tests. A full run still requires the same dependency.
const axeSource = () => fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
test.use({ launchOptions: { args: ['--disable-background-networking', '--no-proxy-server', '--enable-unsafe-swiftshader'] } });

const HEAVY = 'sin(60*u)*cos(60*v)';
const url = (p) => `/calculo-3d/${p}/`;
const drawn = (page) => page.waitForFunction(() => window.kvView3d && window.kvView3d.stats.frames > 0, null, { timeout: 30000 });
const settled = (page, ms = 120000) => page.waitForFunction(() => !document.documentElement.hasAttribute('data-c3-busy'), null, { timeout: ms });
const busy = (page) => page.waitForFunction(() => document.documentElement.hasAttribute('data-c3-busy'), null, { timeout: 20000 });

async function open3d(page, slug) {
  await page.goto(url(slug));
  await drawn(page);
  await settled(page);
}
const setSurface = async (page, v) => {
  await page.locator('#c3-x').fill(v);
  await page.locator('#c3-x').dispatchEvent('change');
};

// ---------------------------------------------------------------- the 29.7-second reproduction
// The exact case 4A.0 measured: a heavy surface integral superseded by a trivial one. Before the fix the page
// stayed busy for 29.7 s on an idle machine, because the abandoned calculation had to finish first. The bound
// below is generous enough to survive a loaded CI machine and far under what the defect produced.
test('a heavy calculation superseded by a simple one no longer holds up the page', async ({ page }) => {
  test.setTimeout(180000);
  await open3d(page, 'surface-integrals');

  await setSurface(page, HEAVY);
  await busy(page);
  await page.waitForTimeout(500); // let it get well into the heavy work

  const t0 = Date.now();
  await setSurface(page, 'u');
  await settled(page, 60000);
  const ms = Date.now() - t0;

  expect(ms, `superseding took ${ms} ms; the defect this replaces took 29,700 ms`).toBeLessThan(10000);

  // and the answer shown is the new one, and stays the new one
  const shown = (await page.locator('#c3-int').textContent()).trim();
  await page.waitForTimeout(4000);
  expect((await page.locator('#c3-int').textContent()).trim()).toBe(shown);
  expect(await page.evaluate(() => document.documentElement.hasAttribute('data-c3-busy'))).toBe(false);
});

// ---------------------------------------------------------------- stale readouts are marked
test('while recalculating, the previous numbers are marked as belonging to the old settings', async ({ page }) => {
  test.setTimeout(120000);
  await open3d(page, 'surface-integrals');
  await setSurface(page, HEAVY);
  await busy(page);

  expect(await page.evaluate(() => !!document.querySelector('.c3-readouts[data-c3-stale]')),
    'the readouts still show the previous settings and must say so').toBe(true);
  // the picture is deliberately left in place rather than blanked
  expect(await page.evaluate(() => window.kvView3d.stats.frames > 0)).toBe(true);

  await page.locator('#c3-cancel').click();
  await settled(page);
  expect(await page.evaluate(() => !!document.querySelector('.c3-readouts[data-c3-stale]'))).toBe(false);
});

// ---------------------------------------------------------------- the mark is readable
// The mark changes how every readout looks for as long as a calculation runs. The accessibility scans in
// calc3d-explorers.spec.mjs look at a page once it has settled, so they never saw that state. The first version
// of the mark dimmed the readouts with opacity, which took them to 2.8:1 against the page in the light theme and
// 4.1:1 in the dark one, below the 4.5:1 that text needs, and every scan still passed. It was found only when
// one of those scans happened to run during a calculation, on a loaded machine. This scans the state on purpose.
test.describe('the readouts stay readable while they are marked', () => {
  test.use({ bypassCSP: true });   // axe is injected as an inline script, as in calc3d-explorers.spec.mjs
  for (const slug of ['parametric-surfaces', 'surface-integrals']) {
    for (const theme of ['light', 'dark']) {
      test(`axe (${theme}) during a calculation: ${slug}`, async ({ page }, info) => {
        test.skip(info.project.name === 'tablet', 'desktop and phone, as for the other scans');
        test.setTimeout(120000);
        // reduced motion: the mark's colour change is then immediate, so the scan sees the colours that stay
        await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
        await open3d(page, slug);
        await page.addScriptTag({ content: axeSource() });
        await setSurface(page, HEAVY);
        await busy(page);
        const marked = () => page.evaluate(() => !!document.querySelector('.c3-readouts[data-c3-stale]'));
        expect(await marked(), 'the readouts are not marked, so there is nothing to scan').toBe(true);
        const found = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations
          .filter((x) => x.impact === 'serious' || x.impact === 'critical')
          .map((x) => `${x.id}: ${x.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} (${(n.any[0] && n.any[0].data && n.any[0].data.contrastRatio) || '?'}:1)`).join(' | ')}`));
        expect(await marked(), 'the calculation ended before the scan did, so the scan may not have seen the mark').toBe(true);
        expect(found).toEqual([]);
      });
    }
  }

  // All eight vector-calculus pages carry the mark, and a long calculation is not as easy to start on each of
  // them. Here the state is set the way vectorkit.js sets it - the mark on every list of readouts, and the busy
  // attribute that fades them - and each page is scanned in it.
  const VECTOR_PAGES = ['vector-fields', 'line-integrals', 'conservative-fields', 'greens-theorem', 'parametric-surfaces', 'surface-integrals', 'stokes-theorem', 'divergence-theorem'];
  for (const theme of ['light', 'dark']) {
    test(`axe (${theme}) with the mark set, on each of the eight vector-calculus pages`, async ({ page }, info) => {
      test.skip(info.project.name !== 'desktop', 'the mark is a colour, not a layout: one viewport is enough');
      test.setTimeout(240000);
      await page.emulateMedia({ colorScheme: theme, reducedMotion: 'reduce' });
      for (const slug of VECTOR_PAGES) {
        await page.goto(url(slug));
        await page.waitForFunction(() => document.querySelector('.c3-readouts dd') && !document.documentElement.hasAttribute('data-c3-busy'), null, { timeout: 60000 });
        const lists = await page.evaluate(() => {
          const all = [...document.querySelectorAll('.c3-readouts')];
          for (const dl of all) dl.setAttribute('data-c3-stale', '');
          document.documentElement.setAttribute('data-c3-busy', '');
          return all.length;
        });
        expect(lists, `${slug} has no readouts to mark`).toBeGreaterThan(0);
        await page.addScriptTag({ content: axeSource() });
        const found = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations
          .filter((x) => x.impact === 'serious' || x.impact === 'critical')
          .map((x) => `${x.id}: ${x.nodes.slice(0, 3).map((n) => `${n.target.join(' ')} (${(n.any[0] && n.any[0].data && n.any[0].data.contrastRatio) || '?'}:1)`).join(' | ')}`));
        expect(found, slug).toEqual([]);
      }
    });
  }
});

// ---------------------------------------------------------------- rapid changes
// Rapid interaction is driven from inside the page. Going through Playwright puts hundreds of milliseconds
// between changes, which is not rapid interaction at all: a first version of the test below did that and
// passed even with every protection removed from the runner, which made it worthless. Driving the events
// directly, with the changes spaced wider than the coalescing window so that each really does supersede the
// one before, it fails as it should - 14 workers for 16 supersedes with the protections off, against a
// bound of 5 with them on.

async function drive(page, { count, gapMs }) {
  const r = await page.evaluate(async ({ count: n, gapMs: gap }) => {
    const box = document.querySelector('#c3-x');
    const before = window.kvJobs.spawns;
    const sentBefore = window.kvJobs.sent;
    const t0 = performance.now();
    const values = Array.from({ length: n }, (_, i) => `u*${i + 1}`);
    for (const v of values) {
      box.value = v;
      box.dispatchEvent(new Event('input', { bubbles: true }));
      box.dispatchEvent(new Event('change', { bubbles: true }));
      await new Promise((res) => setTimeout(res, gap));
    }
    return { before, sentBefore, elapsed: performance.now() - t0, last: values[values.length - 1] };
  }, { count, gapMs });
  await settled(page, 120000);
  const spawns = (await page.evaluate(() => window.kvJobs.spawns)) - r.before;
  const sent = (await page.evaluate(() => window.kvJobs.sent)) - r.sentBefore;
  return { ...r, spawns, sent, count };
}

// There is deliberately no test here for a tight burst of changes becoming one calculation. One was written,
// and then removed: with every protection stripped out of the runner it still passed, because the original
// runner already merged a tight burst by replacing the waiting request. It asserted something that was never
// at risk, which is worse than no test - it reads like coverage and catches nothing.

test('sustained changes replace workers at a bounded rate, not one per change', async ({ page }) => {
  test.setTimeout(300000);
  await open3d(page, 'surface-integrals');
  // wider apart than the coalescing window, so each really does supersede the one before
  const r = await drive(page, { count: 16, gapMs: 150 });
  const MIN_GAP_MS = 800;
  const allowed = Math.ceil(r.elapsed / MIN_GAP_MS) + 2;
  expect(r.spawns, `started ${r.spawns} workers for 16 supersedes over ${Math.round(r.elapsed)} ms`)
    .toBeLessThanOrEqual(allowed);
  // and clearly fewer than one per change, which is what the unprotected runner did
  expect(r.spawns).toBeLessThan(r.count / 2);
});

test('switching between presets quickly ends on the last preset', async ({ page }) => {
  test.setTimeout(180000);
  await open3d(page, 'surface-integrals');
  const chips = page.locator('#c3-presets .la-chip');
  const n = await chips.count();
  expect(n, 'this page should offer presets').toBeGreaterThan(1);

  const read = () => page.evaluate(() => ['#c3-int', '#c3-left', '#c3-right', '#c3-area']
    .map((s) => (document.querySelector(s) || {}).textContent || '').join('|'));

  for (let i = 0; i < n; i += 1) { await chips.nth(i).click(); await page.waitForTimeout(30); }
  await settled(page, 60000);
  const rapid = await read();

  await chips.nth(n - 1).click();
  await settled(page, 60000);
  expect(await read()).toBe(rapid);
});

// ---------------------------------------------------------------- repeated cancellation
test('cancelling repeatedly always stops, and the page recovers each time', async ({ page }) => {
  test.setTimeout(180000);
  await open3d(page, 'surface-integrals');

  for (let i = 0; i < 3; i += 1) {
    await setSurface(page, HEAVY);
    await busy(page);
    await page.waitForTimeout(250);
    await page.locator('#c3-cancel').click();
    await settled(page, 30000);
    await expect(page.locator('#c3-status')).toContainText('Cancelled');
  }

  // and after all that, a normal calculation still works
  await setSurface(page, 'u');
  await settled(page, 60000);
  await expect(page.locator('#c3-status')).not.toContainText('Cancelled');
  expect(await page.evaluate(() => document.documentElement.hasAttribute('data-c3-busy'))).toBe(false);
});

test('a worker terminated for being obsolete is replaced, and the page keeps working', async ({ page }) => {
  test.setTimeout(180000);
  await open3d(page, 'surface-integrals');

  await setSurface(page, HEAVY);
  await busy(page);
  await page.waitForTimeout(400);
  await setSurface(page, 'u');
  await settled(page, 60000);

  const counts = await page.evaluate(() => ({ spawns: window.kvJobs.spawns, terminations: window.kvJobs.terminations }));
  // whichever route the detach took - the worker stopping when asked, or being terminated - the page works
  expect(counts.spawns).toBeGreaterThan(0);
  await expect(page.locator('#c3-int')).not.toHaveText('');

  // a further calculation after any replacement
  await setSurface(page, 'u*v');
  await settled(page, 60000);
  expect(await page.evaluate(() => document.documentElement.hasAttribute('data-c3-busy'))).toBe(false);
});

// ---------------------------------------------------------------- leaving mid-calculation
test('navigating away while calculating leaves nothing behind and the next page is clean', async ({ page }) => {
  test.setTimeout(180000);
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));

  await open3d(page, 'surface-integrals');
  await setSurface(page, HEAVY);
  await busy(page);
  await page.waitForTimeout(300);

  await page.goto(url('stokes-theorem'));
  await drawn(page);
  await settled(page, 60000);

  expect(errs, 'leaving a page mid-calculation raised an error').toEqual([]);
  expect(await page.evaluate(() => document.documentElement.hasAttribute('data-c3-busy'))).toBe(false);
});

test('coming back to a page after leaving it mid-calculation works', async ({ page }) => {
  test.setTimeout(180000);
  await open3d(page, 'surface-integrals');
  await setSurface(page, HEAVY);
  await busy(page);
  await page.waitForTimeout(300);
  await page.goto(url('vector-fields'));
  await drawn(page);
  await open3d(page, 'surface-integrals');
  const chip = page.locator('#c3-presets .la-chip').first();
  await chip.click();
  await settled(page, 60000);
  await expect(page.locator('#c3-int')).not.toHaveText('');
});

// ---------------------------------------------------------------- every explorer that shares jobs.js
// jobs.js is shared by diffkit, extreme-values, intkit, lagrange-multipliers and vectorkit. A change to the
// runner touches all of them, so one page from each family is exercised end to end.
const SHARED = [
  ['3C, intkit', 'double-integrals-volume'],
  ['3C, intkit', 'triple-integrals'],
  ['3C, intkit', 'jacobian-transformations'],
  ['3D, vectorkit', 'line-integrals'],
  ['3D, vectorkit', 'greens-theorem'],
  ['3D, vectorkit', 'divergence-theorem'],
];

for (const [family, slug] of SHARED) {
  test(`${slug} still calculates after the runner change (${family})`, async ({ page }) => {
    test.setTimeout(180000);
    const errs = [];
    page.on('pageerror', (e) => errs.push(e.message));
    await page.goto(url(slug));
    await page.waitForTimeout(400);
    await settled(page, 90000);

    const chips = page.locator('#c3-presets .la-chip');
    const n = await chips.count();
    if (n) {
      await chips.first().click();
      await settled(page, 90000);
      await chips.nth(Math.min(1, n - 1)).click();
      await settled(page, 90000);
    }
    expect(errs, `${slug} raised a script error`).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.hasAttribute('data-c3-busy'))).toBe(false);
  });
}

// ---------------------------------------------------------------- resources
test('repeated superseding does not leak workers or memory', async ({ page }) => {
  test.setTimeout(240000);
  await open3d(page, 'surface-integrals');

  const read = () => page.evaluate(() => ({
    spawns: window.kvJobs.spawns,
    terminations: window.kvJobs.terminations,
    heapMB: performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1048576) : null,
  }));
  const before = await read();

  for (let i = 0; i < 5; i += 1) {
    await setSurface(page, HEAVY);
    await busy(page);
    await page.waitForTimeout(200);
    await setSurface(page, `u+${i}`);
    await settled(page, 60000);
  }
  const after = await read();

  // one worker in play at a time: every worker started has been let go, bar the live one
  expect(after.spawns - after.terminations).toBeLessThanOrEqual(2);
  if (before.heapMB != null && after.heapMB != null) {
    expect(after.heapMB - before.heapMB,
      `the heap grew ${after.heapMB - before.heapMB} MB over five supersedes`).toBeLessThan(60);
  }
  expect(await page.evaluate(() => document.documentElement.hasAttribute('data-c3-busy'))).toBe(false);
});

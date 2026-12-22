// Performance regression for Calculo 3D (4A.0 section 3).
//
// WHAT THESE DO NOT SHOW. This browser renders WebGL in software and runs on a shared machine. Nothing here
// says how Calculo 3D performs on a phone, and nothing here may be quoted as if it did; the authorization is
// explicit that passing emulated benchmarks does not establish physical-device performance. Only the device
// check on real hardware does that.
//
// WHAT THEY DO SHOW. Most of what can go wrong here is not a timing at all, it is a logic property that holds
// or does not hold whatever the machine:
//
//   - a cancelled calculation stops, and stays stopped
//   - a result that arrives late never overwrites a newer one
//   - several changes in quick succession end on the last
//   - the heavy work leaves the main thread free, so the page still answers
//
// Those are tested exactly. The two that are genuinely timings - frame rate and main-thread blocking - are
// pinned at deliberately loose floors that catch a gross regression (a page drawing six times the geometry it
// should, work moved back out of the worker) and are not read as measurements of speed.

import { test, expect } from './fixtures.mjs';

test.use({ launchOptions: { args: ['--disable-background-networking', '--no-proxy-server', '--enable-unsafe-swiftshader'] } });

const url = (p, r) => `/calculo-3d/${p}/${r ? `?renderer=${r}` : ''}`;
const ready = (page) => page.waitForFunction(() => window.kvView3d && window.kvView3d.stats.frames > 0, null, { timeout: 30000 });
const settled = (page) => page.waitForFunction(() => !document.documentElement.hasAttribute('data-c3-busy'), null, { timeout: 60000 });
const busy = (page) => page.waitForFunction(() => document.documentElement.hasAttribute('data-c3-busy'), null, { timeout: 20000 });

// A surface heavy enough that the calculation lasts long enough to interrupt.
const HEAVY = 'sin(60*u)*cos(60*v)';

// ---------------------------------------------------------------- cancellation really cancels
// The 3D kit's cancellation check was written for 3C's pages and so never executed on any 3D page. Nothing
// tested Cancel on D5-D8 until the device check was fixed, and that only runs when a person runs it.
// Each page starts a long calculation by a different control: D6 by its surface, D7 and D8 by the field. The
// first version of this test looked only for D6's field box and SKIPPED on D7, silently - which is exactly how
// 3D's cancellation check came to be written for 3C's pages and never run on a 3D page at all. There is no skip
// here: a page that cannot be made to calculate is a failure, because then Cancel has never been exercised.
const HEAVY_FIELD = ['sin(40*y)*cos(40*z)', 'sin(40*z)*cos(40*x)', 'sin(40*x)*cos(40*y)'];

async function startHeavy(page) {
  const surface = page.locator('#c3-x');
  if (await surface.count()) {
    await surface.fill(HEAVY);
    await surface.dispatchEvent('change');
    return 'the surface';
  }
  const parts = ['#c3-P', '#c3-Q', '#c3-R'];
  let filled = 0;
  for (let i = 0; i < parts.length; i += 1) {
    const box = page.locator(parts[i]);
    if (!(await box.count())) continue;
    await box.fill(HEAVY_FIELD[i]);
    await box.dispatchEvent('change');
    filled += 1;
  }
  if (filled) return 'the field';
  throw new Error('no control on this page starts a calculation that can be cancelled');
}

for (const [id, slug] of [['D6', 'surface-integrals'], ['D7', 'stokes-theorem'], ['D8', 'divergence-theorem']]) {
  test(`${id}: Cancel stops the calculation and it stays cancelled`, async ({ page }) => {
    test.setTimeout(120000);
    await page.goto(url(slug));
    await ready(page);
    await settled(page);

    const secondary = id === 'D6' ? ['other', 'flip', 'area', 'integrand'] : ['right', 'cmp', 'hyp', 'pieces'];
    const readSecondary = () => page.evaluate((ids) => ids.map((key) => document.getElementById('c3-' + key).textContent.trim()), secondary);
    expect((await readSecondary()).some(Boolean)).toBe(true);
    await startHeavy(page);
    await busy(page);

    await page.locator('#c3-cancel').click();
    await settled(page);
    await expect(page.locator('#c3-status')).toContainText('Cancelled');

    // and it must not quietly finish and report a number two seconds later.
    // Each page names its answers differently (D6 has #c3-int, D7 has #c3-left and #c3-right), so this asks the
    // page which readouts it has rather than assuming one page's ids hold on another - the mistake that left
    // 3D's cancellation check pointed at 3C's pages.
    await page.waitForTimeout(2500);
    await expect(page.locator('#c3-status')).toContainText('Cancelled');
    const readouts = await page.evaluate(() => ['#c3-int', '#c3-left', '#c3-right', '#c3-area', '#c3-A', '#c3-B']
      .map((s) => ({ s, text: (document.querySelector(s) || {}).textContent }))
      .filter((r) => r.text != null));
    expect(await readSecondary()).toEqual(secondary.map(() => ''));
    await expect(page.locator('#c3-notes')).toContainText('earlier settings');
    expect(readouts.length, 'this page shows no readout the check knows about').toBeGreaterThan(0);
    expect(readouts.some((r) => /Cancelled/.test(r.text)),
      `no readout says the calculation was cancelled: ${readouts.map((r) => `${r.s}="${r.text.trim().slice(0, 30)}"`).join(', ')}`)
      .toBe(true);
    expect(await page.evaluate(() => document.documentElement.hasAttribute('data-c3-busy'))).toBe(false);
  });
}

for (const [id, slug] of [['D6', 'surface-integrals'], ['D7', 'stokes-theorem'], ['D8', 'divergence-theorem']]) {
  test(`${id}: invalid edits block late answers and recovery uses the current input`, async ({ page }) => {
    test.setTimeout(90000);
    await page.goto(url(slug));
    await ready(page);
    await settled(page);
    const main = page.locator(id === 'D6' ? '#c3-int' : '#c3-left');
    const input = id === 'D6' ? '#c3-x' : '#c3-P';
    const secondary = id === 'D6' ? '#c3-other' : '#c3-cmp';
    const original = await page.locator(input).inputValue();
    await page.evaluate(({ input, heavy }) => {
      const box = document.querySelector(input);
      for (const value of [heavy, 'x+']) {
        box.value = value;
        box.dispatchEvent(new Event('change', { bubbles: true }));
      }
    }, { input, heavy: id === 'D6' ? HEAVY : HEAVY_FIELD[0] });
    await expect(main).toHaveText('Check the input.');
    await expect(page.locator(secondary)).toBeEmpty();
    await expect(page.locator('html')).not.toHaveAttribute('data-c3-busy', /.*/);
    await expect(page.locator('#c3-notes')).not.toContainText('x+');
    await page.locator(input).fill(original);
    await page.locator(input).dispatchEvent('change');
    await settled(page);
    await expect(page.locator(secondary)).not.toBeEmpty();
    await expect(main).not.toHaveText('Check the input.');
  });
}

// ---------------------------------------------------------------- a late result never wins
// The worker returns results asynchronously. If a slow calculation's answer can land after a faster, newer one,
// the page shows a number belonging to an input the learner has already changed.
//
// What this found, and what it does not assert. Correctness holds: jobs.js stamps each request and delivers
// only the newest, so a superseded answer is never shown. Responsiveness does not: a superseded job is left to
// run to completion rather than being terminated, so the page stays "Calculating..." for as long as the
// abandoned work takes. Measured on an idle machine, superseding sin(60*u)*cos(60*v) with the trivial surface
// u left the page busy for 29.7 s before it settled, all of it spent on an answer that was then discarded.
// That is a real finding, recorded in docs/m4/4a0/08-report.md with a recommended fix; it is not asserted as a
// failure here, because the remedy touches jobs.js, which every explorer in the lab shares, and 4A.0 is
// hardening rather than a redesign of shared infrastructure.
//
// A lighter heavy input is used below so the test exercises the property without waiting out that latency.
test('D6: a slow calculation started first never overwrites the newer, faster one', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'one viewport is enough: this is logic, not layout');
  test.setTimeout(180000);
  await page.goto(url('surface-integrals'));
  await ready(page);
  await settled(page);

  const field = page.locator('#c3-x');
  expect(await field.count(), 'D6 has no free-text surface field').toBeGreaterThan(0);

  await field.fill('sin(24*u)*cos(24*v)');
  await field.dispatchEvent('change');
  await busy(page);

  // while that is still running, ask for something trivial
  await field.fill('u');
  await field.dispatchEvent('change');
  await page.waitForFunction(() => !document.documentElement.hasAttribute('data-c3-busy'), null, { timeout: 150000 });

  const shown = (await page.locator('#c3-int').textContent()).trim();
  // long enough for the superseded calculation to have finished and reported, had its result been accepted
  await page.waitForTimeout(5000);
  const after = (await page.locator('#c3-int').textContent()).trim();
  expect(after, 'a later-arriving result from the superseded calculation replaced the current one').toBe(shown);
  expect(await page.evaluate(() => document.documentElement.hasAttribute('data-c3-busy'))).toBe(false);
});

// ---------------------------------------------------------------- rapid changes end on the last
for (const [id, slug] of [['D5', 'parametric-surfaces'], ['D6', 'surface-integrals'], ['D8', 'divergence-theorem']]) {
  test(`${id}: tapping every example in quick succession ends showing the last one`, async ({ page }) => {
    test.setTimeout(120000);
    await page.goto(url(slug));
    await ready(page);
    await settled(page);

    const chips = page.locator('#c3-presets .la-chip');
    const n = await chips.count();
    // Not a skip: each of these three pages has several examples, so fewer than two means the examples have gone
    // missing or been renamed, and a check that quietly stopped running would say nothing at all.
    expect(n, `${id} offers ${n} example(s); the check needs at least two to tap in succession`).toBeGreaterThanOrEqual(2);

    const read = () => page.evaluate(() => ['#c3-int', '#c3-left', '#c3-right', '#c3-area', '#c3-A']
      .map((s) => (document.querySelector(s) || {}).textContent || '').join('|'));

    for (let i = 0; i < n; i += 1) { await chips.nth(i).click(); await page.waitForTimeout(40); }
    await settled(page);
    const afterRapid = await read();

    // now choose the last one on its own, unhurried
    await chips.nth(n - 1).click();
    await settled(page);
    const afterSlow = await read();

    expect(afterRapid, 'rapid taps did not end on the last example').toBe(afterSlow);
  });
}

// ---------------------------------------------------------------- the page answers while it calculates
// The surface and theorem integrals were moved into a worker in 3D precisely so that a heavy integral does not
// freeze the page. If that work ever moves back onto the main thread, this is what notices.
test('D6: the page still answers while a heavy integral runs', async ({ page }) => {
  test.setTimeout(120000);
  await page.goto(url('surface-integrals'));
  await ready(page);
  await settled(page);

  const field = page.locator('#c3-x');
  // Not a skip, for the same reason: D6 has this field, and without it nothing here would be measured.
  await expect(field, 'D6 has no surface field to type a heavy integral into').toHaveCount(1);
  await field.fill(HEAVY);
  await field.dispatchEvent('change');
  await busy(page);

  // the main thread must answer a trivial request promptly while the integral is running
  const worst = await page.evaluate(async () => {
    const waits = [];
    for (let i = 0; i < 12; i += 1) {
      const t = performance.now();
      await new Promise((r) => requestAnimationFrame(r));
      waits.push(performance.now() - t);
    }
    return Math.max(...waits);
  });
  // A loose bound: a frame every 1.5 s or worse means the main thread is doing the integral, not the worker.
  // It is not a statement about speed on any device.
  expect(worst, 'the main thread appears to be blocked by the calculation').toBeLessThan(1500);

  // and the Cancel button is actually reachable while it runs
  await expect(page.locator('#c3-cancel')).toBeVisible();
  await page.locator('#c3-cancel').click();
  await settled(page);
});

// ---------------------------------------------------------------- frame rate floor
// A floor, not a measurement. Software rendering on a shared machine is slow and varies; this catches a page
// that has become an order of magnitude worse, which is what the Canvas-detail defect did.
for (const renderer of [null, 'canvas']) {
  test(`D5 keeps drawing frames while it is turned${renderer ? ' (Canvas fallback)' : ''}`, async ({ page }) => {
    test.setTimeout(120000);
    await page.goto(url('parametric-surfaces', renderer));
    await ready(page);
    await settled(page);

    const turn = await page.evaluate(async () => {
      const v = window.kvView3d;
      const at = [performance.now()];
      for (let k = 0; k < 60; k += 1) {
        v.setCamera({ yaw: v.camera.yaw + 0.03 }, true);
        await new Promise((r) => requestAnimationFrame(r));
        at.push(performance.now());
      }
      const gaps = at.slice(1).map((x, i) => x - at[i]).sort((a, b) => a - b);
      return { median: gaps[Math.floor(gaps.length / 2)], frames: at.length - 1, total: at[at.length - 1] - at[0] };
    });

    expect(turn.frames).toBe(60);
    // 250 ms between frames is four frames a second: far below anything usable, and far above what software
    // rendering needs here. Crossing it means something structural has gone wrong, not that a machine was busy.
    expect(turn.median, 'the view has become drastically slower to turn').toBeLessThan(250);
  });
}

// ---------------------------------------------------------------- the worker is actually used
test('the heavy explorers compute off the page, in a worker', async ({ page }) => {
  test.setTimeout(120000);
  const workers = [];
  page.on('worker', (w) => workers.push(w.url()));
  await page.goto(url('surface-integrals'));
  await ready(page);
  await settled(page);
  const chip = page.locator('#c3-presets .la-chip').first();
  if (await chip.count()) { await chip.click(); await settled(page); }
  expect(workers.join(' '), 'no worker was started: the integrals are running on the page itself')
    .toMatch(/vector-worker|worker/i);
});

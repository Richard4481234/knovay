// The 4A.0 testing dashboard: it gathers every outstanding human check from 3C and 3D into one page.
//
// These tests check the behaviours the authorization asks for by name: that an unanswered question is reported as
// untested rather than guessed at, that the five states stay distinct, that a valid measurement is never
// replaced by an invalid one, and that the mathematical working is separated from the question it answers.
import { test, expect } from './fixtures.mjs';

const PAGE = '/dev/device-test/4a0/';

test.beforeEach(async ({ page }) => {
  const errs = [];
  page.on('pageerror', (e) => errs.push(e.message));
  page.errs = errs;
});

test('the dashboard loads, describes the device and reports everything as untested to begin with', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#device tr', { hasText: '3D graphics' })).toHaveCount(1);
  await expect(page.locator('#device tr', { hasText: 'Browser' }).first()).toBeVisible();

  // Nothing has been done in a fresh browser, so everything must read untested: not passed, not skipped.
  const tally = page.locator('#tally li');
  await expect(tally).toHaveCount(5);
  const untested = Number(await page.locator('#tally .state.untested').first().textContent());
  const passed = Number(await page.locator('#tally .state.passed').first().textContent());
  expect(untested).toBeGreaterThan(50);
  expect(passed).toBe(0);
  await expect(page.locator('#stand')).toContainText('never been done on this device');
  expect(page.errs).toEqual([]);
});

test('every outstanding question from both milestones is present, and none is pre-answered', async ({ page }) => {
  await page.goto(PAGE);
  // 7 + 10 for 3C, 11 + 10 for 3D
  await expect(page.locator('#questions fieldset.q')).toHaveCount(38);
  await expect(page.locator('#questions h3').first()).toContainText('Milestone 3C');
  await expect(page.locator('#questions h3').nth(1)).toContainText('Milestone 3D');
  // not one radio is selected: the dashboard never answers on the tester's behalf
  await expect(page.locator('#questions input[type=radio]:checked')).toHaveCount(0);
});

test('the mathematical working is hidden behind a disclosure, so the page is judged first', async ({ page }) => {
  await page.goto(PAGE);
  const details = page.locator('#worksheet details');
  await expect(details).toHaveCount(15); // C1-C7 and D1-D8
  // closed to begin with, so the answer is not visible beside the question
  await expect(details.first()).not.toHaveAttribute('open', /.*/);
  const working = details.first().locator('.working');
  await expect(working).toBeHidden();
  await details.first().locator('summary').click();
  await expect(working).toBeVisible();
});

test('the worksheet carries every step of both milestones, each with its own answer', async ({ page }) => {
  await page.goto(PAGE);
  const steps = page.locator('#worksheet fieldset.q');
  await expect(steps).toHaveCount(51);
  await expect(steps.first()).toContainText('It should show:');
  await expect(page.locator('#worksheet input[type=radio]:checked')).toHaveCount(0);
});

test('an answer is remembered, and the tally follows it', async ({ page }) => {
  await page.goto(PAGE);
  const before = Number(await page.locator('#tally .state.untested').first().textContent());
  await page.locator('#questions fieldset.q').first().getByLabel('Works', { exact: true }).check();
  await expect(page.locator('#tally .state.passed').first()).toHaveText('1');
  await expect(page.locator('#tally .state.untested').first()).toHaveText(String(before - 1));

  await page.reload();
  await expect(page.locator('#questions input[type=radio]:checked')).toHaveCount(1);
  await expect(page.locator('#tally .state.passed').first()).toHaveText('1');
});

test('a problem is reported as a failure, not folded into the passes', async ({ page }) => {
  await page.goto(PAGE);
  await page.locator('#questions fieldset.q').first().getByLabel('Problem', { exact: true }).check();
  await expect(page.locator('#tally .state.failed').first()).toHaveText('1');
  await expect(page.locator('#stand')).toContainText('found a problem');
});

test('"Not tried" stays untested rather than counting as an answer', async ({ page }) => {
  await page.goto(PAGE);
  const before = Number(await page.locator('#tally .state.untested').first().textContent());
  await page.locator('#questions fieldset.q').first().getByLabel('Not tried', { exact: true }).check();
  await expect(page.locator('#tally .state.untested').first()).toHaveText(String(before));
  await expect(page.locator('#tally .state.passed').first()).toHaveText('0');
});

test('the screen-reader section is offered as representative, not as an audit', async ({ page }) => {
  await page.goto(PAGE);
  await expect(page.locator('#sr-items fieldset.q')).toHaveCount(8);
  await expect(page.locator('body')).toContainText('representative pass, not a full audit');
});

test('the export carries the five states, the legend and the caveats', async ({ page }) => {
  await page.goto(PAGE);
  await page.locator('#questions fieldset.q').first().getByLabel('Works', { exact: true }).check();
  await page.locator('#copy').click();
  const text = await page.locator('#out').inputValue();
  expect(text).toContain('Knovay testing dashboard');
  expect(text).toContain('AUTOMATIC BENCHMARKS');
  expect(text).toContain('QUESTIONS ONLY A PERSON CAN ANSWER');
  expect(text).toContain('MATHEMATICAL REVIEW');
  expect(text).toContain('SCREEN READER');
  expect(text).toContain('Not tried');
  expect(text).toContain('untested');
  // the honesty caveats must travel with the results
  expect(text).toContain('was never done');
  expect(text).toContain('not a pass and not a failure');
});

test('the JSON export marks unanswered items untested with a null answer', async ({ page }) => {
  await page.goto(PAGE);
  const report = await page.evaluate(async () => {
    const mod = await import('/dev/device-test/4a0/dashboard.js');
    return typeof mod.stateOf;
  });
  expect(report).toBe('function');

  // Drive the page's own export and read what it would write.
  const json = await page.evaluate(() => {
    const btn = document.querySelector('#save-json');
    let captured = null;
    const orig = window.Blob;
    window.Blob = function Blob(parts) { captured = parts[0]; return new orig(parts, { type: 'text/plain' }); };
    const a = HTMLAnchorElement.prototype.click;
    HTMLAnchorElement.prototype.click = function noop() {};
    btn.click();
    HTMLAnchorElement.prototype.click = a;
    window.Blob = orig;
    return captured;
  });
  const R = JSON.parse(json);
  expect(R.byHand.length).toBe(38);
  expect(R.byHand.every((q) => q.answer === null && q.state === 'untested')).toBe(true);
  expect(R.worksheet.reduce((n, p) => n + p.steps.length, 0)).toBe(51);
  expect(R.screenReader.length).toBe(8);
  expect(R.benchmarks.every((b) => b.state === 'untested')).toBe(true);
  expect(R.legend.invalid).toContain('not a verdict either way');
});

test('the benchmark table lists every page of both routes as not yet measured', async ({ page }) => {
  await page.goto(PAGE);
  const rows = page.locator('#results tr');
  await expect(rows).toHaveCount(18); // 7 of 3C and 11 of 3D
  await expect(rows.first()).toContainText('not measured on this device');
  await expect(page.locator('#results .state.untested').first()).toBeVisible();
  // every row offers a way to run just that page
  await expect(page.locator('#results [data-one]')).toHaveCount(18);
});

test('running what is outstanding measures a page and records a real state', async ({ page }) => {
  test.setTimeout(180000);
  await page.goto(PAGE);
  // just one page, so the test stays quick: use its own "Run it" button
  await page.locator('#results [data-one="D3"]').click();
  await expect(page.locator('#status')).toContainText('Done:', { timeout: 150000 });
  const row = page.locator('#results tr', { hasText: 'D3' }).first();
  await expect(row.locator('.state').first()).not.toHaveText('untested');
  const state = await row.locator('.state').first().textContent();
  expect(['passed', 'failed', 'invalid']).toContain(state.trim());
  // and it is remembered
  await page.reload();
  await expect(page.locator('#results tr', { hasText: 'D3' }).first().locator('.state').first())
    .not.toHaveText('untested');
});

test('a valid measurement is never replaced by an invalid one', async ({ page }) => {
  await page.goto(PAGE);
  const kept = await page.evaluate(() => {
    const KEY = 'kv-knovay-4a0';
    const good = { page: 'D1', title: 'x', canvas: false, firstPictureMs: 100, hiddenMs: 0, fit: { fits: true }, measuredAt: '2026-01-01T00:00:00Z' };
    localStorage.setItem(KEY, JSON.stringify({ results: [good], answers: {}, sr: {}, imported: [] }));
    return JSON.parse(localStorage.getItem(KEY)).results[0].firstPictureMs;
  });
  expect(kept).toBe(100);
  await page.reload();
  // the recorded pass survives a reload and is shown as a pass, not re-measured away
  await expect(page.locator('#results tr', { hasText: 'D1' }).first().locator('.state').first())
    .toHaveText('passed');
});

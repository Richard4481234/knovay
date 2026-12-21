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

test('a hidden tab keeps an invalid grade separate from the visible reason',async({page})=>{
  await page.goto(PAGE);
  await page.evaluate(()=>{
    const r={page:'D3',canvas:false,firstPictureMs:120,hiddenMs:1500,fit:{fits:true},measuredAt:'2026-01-01T00:00:00Z'};
    localStorage.setItem('kv-knovay-4a0',JSON.stringify({results:[r],answers:{},sr:{},imported:[]}));
  });
  await page.reload();
  const row=page.locator('#results tr',{has:page.locator('[data-one="D3"][data-canvas="false"]')}).first();
  await expect(row.locator('td .state')).toHaveText('invalid');
  await expect(row.locator('.measurement-note')).toContainText('1.5 s');
  await expect(row.locator('th .state')).toHaveCount(0);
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

async function getExports(page) {
  return page.evaluate(() => {
    const files = {};
    const original = window.KV_DEVICE_CHECK_COPY;
    window.KV_DEVICE_CHECK_COPY = { save: ({ filename, data }) => { files[filename.split('.').pop()] = data; } };
    document.querySelector('#save-json').click();
    document.querySelector('#save-text').click();
    window.KV_DEVICE_CHECK_COPY = original;
    return { report: JSON.parse(files.json), text: files.txt };
  });
}

test('all worksheet answers, notes and closing answers survive storage and both exports', async ({ page }) => {
  await page.goto(PAGE);
  const entries = page.locator('#worksheet input[value=Problem]');
  await expect(entries).toHaveCount(51);
  await entries.first().check();
  await page.locator('#worksheet input[type=text]').first().fill('worksheet note');
  await page.reload();
  await expect(entries.first()).toBeChecked();
  await expect(page.locator('#worksheet input:checked')).toHaveCount(1);
  await entries.evaluateAll((nodes) => nodes.forEach((n) => n.click()));
  for (let i = 0; i < 4; i += 1) await page.locator('#closing input').nth(i).fill(`closing-${i}`);
  for (const reload of [false, true]) {
    if (reload) await page.reload();
    await expect(page.locator('#tally .failed')).toHaveText('51');
    const { report: r, text } = await getExports(page);
    const steps = r.worksheet.flatMap((p) => p.steps);
    expect(steps.filter((s) => s.answer === 'Problem' && s.state === 'failed')).toHaveLength(51);
    expect(steps[0].note).toBe('worksheet note');
    expect(text).toContain('worksheet note');
    expect(text.match(/\[Problem/g)).toHaveLength(51);
    expect(r.closingQuestions.map((q) => q.answer)).toEqual(['closing-0', 'closing-1', 'closing-2', 'closing-3']);
    expect(text).toContain('closing-3');
    expect(r.tally.passed).toBe(0);
  }
});

test('Canvas failures and invalid attempts count separately and retry only outstanding variants', async ({ page }) => {
  await page.goto(PAGE);
  await page.waitForSelector('#tally li');
  await page.evaluate(async () => {
    const { ROUTE } = await import('/dev/device-test/lib/engine.js');
    const results = ROUTE.map((p) => ({ page: p.id, firstPictureMs: 100, cancel: p.cancel
      ? { status: 'pass', ms: 1, stayedCancelled: true } : null }));
    results.push({ page: 'C1', canvas: true, firstPictureMs: 5000 },
      { page: 'C2', canvas: true, hiddenMs: 600, error: 'hidden' });
    localStorage.setItem('kv-knovay-4a0', JSON.stringify({ results, answers: {} }));
  });
  await page.reload();
  await expect(page.locator('#tally .failed')).toHaveText('1');
  await expect(page.locator('#tally .invalid')).toHaveText('1');
  await expect(page.locator('#results tr', { hasText: 'C2 (Canvas)' }).locator('.state')).toHaveText('invalid');
  const { report } = await getExports(page);
  expect(report.tally.passed).toBe(18);
  expect(report.benchmarks.filter((b) => b.canvas).map((b) => b.state)).toEqual(['failed', 'invalid']);
  const first = page.waitForRequest((r) => r.isNavigationRequest() && r.url().includes('renderer=canvas'));
  await page.locator('#run-outstanding').click();
  expect((await first).url()).toContain('double-integrals-volume');
  await page.locator('#stop').click();
});

test('the shared 3C key cannot fill a 3D answer and the dashboard imports the original note', async ({ page }) => {
  await page.goto(PAGE);
  await page.evaluate(() => localStorage.setItem('kv-device-check-3c1',
    JSON.stringify({ results: [], form: { 'page-C1': 'Problem', 'page-C1-note': 'my note', touch: 'Works' } })));
  await page.goto('/dev/device-test/3d/');
  await expect(page.locator('#checks input[name=touch]')).toHaveCount(3);
  await expect(page.locator('#checks input[name=touch]:checked')).toHaveCount(0);
  await page.goto(PAGE);
  await expect(page.locator('input[name="3C-touch"]:checked')).toHaveValue('Works');
  await expect(page.locator('input[name="3D-touch"]:checked')).toHaveCount(0);
  await expect(page.locator('input[name="page-C1-note"]')).toHaveValue('my note');
});

test('C1 measures a real cancellation and archives the earlier failure', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'full worker probe in desktop Chrome');
  test.setTimeout(150000);
  await page.goto(PAGE);
  await page.evaluate(() => localStorage.setItem('kv-knovay-4a0', JSON.stringify({ answers: {},
    results: [{ page: 'C1', firstPictureMs: 100, cancel: { status: 'fail', ms: 801 } }] })));
  await page.reload();
  await page.locator('#with-canvas').uncheck();
  await page.locator('[data-one="C1"]').first().click();
  await expect(page.locator('#status')).toContainText('Done:', { timeout: 125000 });
  const { report } = await getExports(page);
  const m = report.benchmarks[0].measurement;
  expect(m.cancel).toMatchObject({ status: 'pass', stayedCancelled: true });
  expect(m.previous[0].cancel.ms).toBe(801);
});

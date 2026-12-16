// Milestone 3D: the vector calculus explorers. Each test checks values the independent verification also checks
// (tools/verify/calc3d_check.py), here as the page shows them, one thing a learner does by keyboard, and a link
// that reopens the page as it was. WebGL in a test browser is software rendering: these tests check behaviour.
import { test, expect } from './fixtures.mjs';

const url = (p, r) => `/calculo-3d/${p}/${r ? `?renderer=${r}` : ''}`;
test.use({ launchOptions: { args: ['--disable-background-networking', '--no-proxy-server', '--enable-unsafe-swiftshader'] } });
const ready = (page) => page.waitForFunction(() => window.kvView3d && window.kvView3d.stats.frames > 0, null, { timeout: 25000 });
const chip = (page, name) => page.locator('#c3-presets .la-chip', { hasText: name });
const press = async (page, name) => { await chip(page, name).focus(); await page.keyboard.press('Enter'); };
const W = { timeout: 20000 };
const openLink = async (page, path) => { await page.goto('about:blank'); await page.goto(path); };

test('D1: rotation turns without spreading, shear is straight and still turns, and the vortex has curl 0 where it is defined', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('vector-fields')); await ready(page);
  await expect(page.locator('#c3-div')).toContainText('0 everywhere, proved exactly', W);
  await expect(page.locator('#c3-curl')).toContainText('2', W);
  await expect(page.locator('#c3-line')).toContainText('closed orbit', W);

  await press(page, 'Shear flow');                       // (y, 0): straight flow lines, curl −1
  await expect(page.locator('#c3-curl')).toContainText('−1', W);
  await expect(page.locator('#c3-div')).toContainText('0 everywhere, proved exactly', W);

  await press(page, 'Singular vortex');                  // curl 0 proved, not sampled
  await expect(page.locator('#c3-curl')).toContainText('The curl is 0 everywhere, proved exactly', W);
  await expect(page.locator('#c3-notes')).toContainText('no arrow at', W);   // the origin is left out

  await press(page, 'Saddle flow');
  await expect(page.locator('#c3-div')).toContainText('0 everywhere', W);
  await expect(page.locator('#c3-curl')).toContainText('0 everywhere', W);
  expect(errors).toEqual([]);
});

test('D1: the family (ax − by, bx + ay) has divergence 2a and curl 2b, set apart from each other', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('vector-fields')); await ready(page);
  await page.fill('#c3-a', '3'); await page.fill('#c3-b', '0');
  await page.locator('#c3-ab-go').click();
  await expect(page.locator('#c3-ab-msg')).toContainText('2a = 6', W);
  await expect(page.locator('#c3-div')).toContainText('6', W);
  await expect(page.locator('#c3-curl')).toContainText('The curl is 0 everywhere, proved exactly', W);
  await page.fill('#c3-a', '0'); await page.fill('#c3-b', '-2');
  await page.locator('#c3-ab-go').click();
  await expect(page.locator('#c3-div')).toContainText('The divergence is 0 everywhere, proved exactly', W);
  await expect(page.locator('#c3-curl')).toContainText('−4', W);
});

test('D1: the probe, the two arrow styles, space, and a link that reopens it', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('vector-fields')); await ready(page);
  await page.fill('#c3-px', '1/2'); await page.fill('#c3-py', '0');
  await page.locator('#c3-py').dispatchEvent('change');
  await expect(page.locator('#c3-Fv')).toContainText('(0, 1/2)', W);          // F = (−y, x) at (1/2, 0)
  await page.selectOption('#c3-style', 'unit');
  await expect(page.locator('#c3-notes')).toContainText('All arrows are the same length', W);
  await page.selectOption('#c3-dim', '3');
  await ready(page);
  await expect(page.locator('#c3-Rwrap')).toBeVisible();
  await press(page, 'Helical field (space)');
  await expect(page.locator('#c3-curl')).toContainText('(0, 0, 2)', W);
  const link = page.url();
  await openLink(page, link); await ready(page);
  await expect(page.locator('#c3-curl')).toContainText('(0, 0, 2)', W);
});

test('D2: the work round the unit circle is exactly 2π, and turning round changes its sign', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('line-integrals')); await ready(page);
  await expect(page.locator('#c3-int')).toContainText('2π', W);
  await expect(page.locator('#c3-int')).toContainText('Exact', W);
  await page.locator('#c3-reverse').click();
  await expect(page.locator('#c3-int')).toContainText('−2π', W);
  await press(page, 'A radial field, round a circle');    // perpendicular everywhere: exactly 0
  await expect(page.locator('#c3-int')).toContainText('0', W);
  expect(errors).toEqual([]);
});

test('D2: an arc-length integral does not change when the curve is travelled the other way', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('line-integrals')); await ready(page);
  await press(page, 'The length of a circle');
  await expect(page.locator('#c3-int')).toContainText('2π', W);
  await page.locator('#c3-reverse').click();
  await expect(page.locator('#c3-int')).toContainText('2π', W);
  await expect(page.locator('#c3-int')).not.toContainText('−2π', W);
  await expect(page.locator('#c3-integrand')).toContainText('the direction of travel does not change it', W);
});

test('D2: the same path covered twice as fast gives the same arc-length integral', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('line-integrals')); await ready(page);
  await press(page, 'A wire that gets heavier');
  const before = (await page.locator('#c3-int').textContent()).match(/[\d.]+/)[0];
  await page.locator('#c3-double').click();
  await expect(page.locator('#c3-speed')).not.toBeEmpty(W);
  const after = (await page.locator('#c3-int').textContent()).match(/[\d.]+/)[0];
  expect(Math.abs(Number(after) - Number(before))).toBeLessThan(1e-6);
});

test('D2: a path that stands still contributes nothing, and the picture says so', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('line-integrals')); await ready(page);
  await press(page, 'A path that stands still');
  await expect(page.locator('#c3-int')).toContainText('0', W);
  await expect(page.locator('#c3-len')).toContainText('0', W);
});

test('D1 and D2 draw with the Canvas fallback too', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  for (const slug of ['vector-fields', 'line-integrals']) {
    await page.goto(url(slug, 'canvas')); await ready(page);
    expect(await page.evaluate(() => window.kvView3d.isFallback)).toBe(true);
    await expect(page.locator('#c3-notes')).not.toBeEmpty(W);
  }
  expect(errors).toEqual([]);
});

// Work package 3D.2: conservative fields and Green's theorem.
test('D3: a gradient field gets a verified potential, and a field with curl does not', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('conservative-fields'));
  await expect(page.locator('#c3-phi')).toContainText('verified exactly', W);
  await expect(page.locator('#c3-curl')).toContainText('proved exactly', W);
  await expect(page.locator('#c3-domain')).toContainText('no holes', W);
  await press(page, 'Pure rotation');
  await expect(page.locator('#c3-curl')).toContainText('A field with curl is not conservative', W);
  await expect(page.locator('#c3-phi')).toContainText('None was found', W);
  await expect(page.locator('#c3-loop')).toContainText('Not zero', W);
  expect(errors).toEqual([]);
});

test('D3: the vortex has curl 0 everywhere it is defined and a loop of 2π round the origin', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('conservative-fields'));
  await press(page, 'The vortex: curl 0');
  await expect(page.locator('#c3-curl')).toContainText('proved exactly', W);
  await expect(page.locator('#c3-domain')).toContainText('something missing', W);
  const loop = await page.locator('#c3-loop').textContent();
  expect(Math.abs(Math.abs(Number(loop.match(/-?[\d.e+]+/)[0])) - 2 * Math.PI)).toBeLessThan(1e-4);
  await expect(page.locator('#c3-verdict')).toContainText('not conservative', W);
  // the same field, with a loop that misses the origin: now zero
  await press(page, 'The vortex, a loop missing');
  const loop2 = await page.locator('#c3-loop').textContent();
  expect(Math.abs(Number(loop2.match(/-?[\d.e+-]+/)[0]))).toBeLessThan(1e-6);
});

test('D3: a potential typed by the learner is verified, or found to be wrong', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('conservative-fields'));
  await press(page, 'The inverse-distance field');
  await page.fill('#c3-try', 'ln(x^2+y^2)/2');
  await page.locator('#c3-try').dispatchEvent('change');
  await expect(page.locator('#c3-try-read')).toContainText('∇φ = F exactly', W);
  await page.fill('#c3-try', 'x^2+y^2');
  await page.locator('#c3-try').dispatchEvent('change');
  await expect(page.locator('#c3-try-read')).toContainText('Not a potential', W);
});

test("D4: both sides of Green's theorem come out exactly equal on a disc, a rectangle and a triangle", async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('greens-theorem'));
  await expect(page.locator('#c3-left')).toContainText('2π', W);
  await expect(page.locator('#c3-right')).toContainText('2π', W);
  await expect(page.locator('#c3-cmp')).toContainText('agree', W);
  await expect(page.locator('#c3-cmp')).toContainText('not a proof', W);
  await press(page, 'A polynomial over a triangle');
  await expect(page.locator('#c3-left')).toContainText('1/6', W);
  await expect(page.locator('#c3-right')).toContainText('1/6', W);
  await press(page, 'A source over a disc');
  await expect(page.locator('#c3-left')).toContainText('8π', W);     // the flux form
  expect(errors).toEqual([]);
});

test('D4: reversing the boundary changes the sign of the boundary integral and the page says why', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('greens-theorem'));
  await expect(page.locator('#c3-left')).toContainText('2π', W);
  await page.locator('#c3-reverse').check();
  await expect(page.locator('#c3-left')).toContainText('−2π', W);
  await expect(page.locator('#c3-cmp')).toContainText('travelled the other way', W);
  await page.locator('#c3-reverse').uncheck();
  await expect(page.locator('#c3-cmp')).toContainText('agree', W);
});

test('D4: the vortex inside a disc is refused, and over a ring it is not', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('greens-theorem'));
  await press(page, 'The vortex inside a disc');
  await expect(page.locator('#c3-hyp')).toContainText('does not apply', W);
  await expect(page.locator('#c3-cmp')).toContainText('Not compared', W);
  await expect(page.locator('#c3-left')).toContainText('2π', W);
  await press(page, 'The same field over a ring');
  await expect(page.locator('#c3-hyp')).toContainText('Yes', W);
  await expect(page.locator('#c3-cmp')).toContainText('agree', W);
  await expect(page.locator('#c3-pieces')).toContainText('clockwise', W);   // the hole's boundary
});

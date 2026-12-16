// Milestone 3D: the vector calculus explorers. Each test checks values the independent verification also checks
// (tools/verify/calc3d_check.py), here as the page shows them, one thing a learner does by keyboard, and a link
// that reopens the page as it was. WebGL in a test browser is software rendering: these tests check behaviour.
import { test, expect } from './fixtures.mjs';

const url = (p, r) => `/calculo-3d/${p}/${r ? `?renderer=${r}` : ''}`;
test.use({ launchOptions: { args: ['--disable-background-networking', '--no-proxy-server', '--enable-unsafe-swiftshader'] } });
const ready = (page) => page.waitForFunction(() => window.kvView3d && window.kvView3d.stats.frames > 0, null, { timeout: 25000 });
const chip = (page, name, exact) => (exact
  ? page.locator('#c3-presets .la-chip').filter({ hasText: new RegExp(`^${name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) })
  : page.locator('#c3-presets .la-chip', { hasText: name }));
const press = async (page, name, exact) => { await chip(page, name, exact).focus(); await page.keyboard.press('Enter'); };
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

test('D5: the sphere\'s stretch is sin u, the patch matches the prediction, and the poles are singular parameters', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('parametric-surfaces')); await ready(page);
  await expect(page.locator('#c3-stretch')).toContainText('√3/2', W);        // sin(π/3)
  await expect(page.locator('#c3-sing')).toContainText('Yes', W);
  await page.locator('#c3-h').fill('0.05');
  await page.locator('#c3-h').dispatchEvent('input');
  await expect(page.locator('#c3-patch')).toContainText('the same to three figures', W);
  await expect(page.locator('#c3-area')).toContainText('12.56637', W);        // 4π

  await page.locator('#c3-pu').fill('0');                                     // the pole
  await page.locator('#c3-pu').press('Enter');
  await expect(page.locator('#c3-sing')).toContainText('No', W);
  await expect(page.locator('#c3-sing')).toContainText('separate question', W);
  expect(errors).toEqual([]);
});

test('D5: the cylinder does not stretch, the disc stretches by u, and a surface covered twice has twice the area', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('parametric-surfaces')); await ready(page);
  await press(page, 'A cylinder', true);
  await expect(page.locator('#c3-stretch')).toContainText('1', W);
  await expect(page.locator('#c3-area')).toContainText('4π', W);
  await press(page, 'A flat disc');
  await expect(page.locator('#c3-area')).toContainText('3.14159', W);
  await press(page, 'A cylinder covered twice');
  await expect(page.locator('#c3-area')).toContainText('8π', W);
  await expect(page.locator('#c3-area')).toContainText('counting anything covered twice twice over', W);
});

test('D5: the link reopens the surface and the point that were set', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('parametric-surfaces')); await ready(page);
  await page.locator('#c3-pv').fill('1/2');
  await page.locator('#c3-pv').press('Enter');
  await expect(page.locator('#c3-point')).toContainText('cos(1/2)', W);
  const hash = await page.evaluate(() => location.hash);
  expect(hash).toContain('p=pi%2F3%2C1%2F2');
  await openLink(page, `${url('parametric-surfaces')}${hash}`); await ready(page);
  await expect(page.locator('#c3-pv')).toHaveValue('1/2', W);
});

test('D6: the flux out of the sphere is 4π, the scalar integral does not change sign and the flux does', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('surface-integrals')); await ready(page);
  await expect(page.locator('#c3-int')).toContainText('12.56637', W);
  await expect(page.locator('#c3-flip')).toContainText('−12.56637', W);
  await page.locator('#c3-reverse').check();
  await expect(page.locator('#c3-int')).toContainText('−12.56637', W);
  await expect(page.locator('#c3-int-name')).toContainText('the other way out', W);
  await page.locator('#c3-reverse').uncheck();

  await press(page, 'The area of a sphere');
  await expect(page.locator('#c3-int')).toContainText('12.56637', W);
  await page.locator('#c3-reverse').check();
  await expect(page.locator('#c3-flip')).toContainText('unchanged', W);        // ∬ f dS has no side
  expect(errors).toEqual([]);
});

test('D6: a flux of zero is told apart: tangent everywhere, or contributions that cancel', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('surface-integrals')); await ready(page);
  await press(page, 'A field tangent to the cylinder');
  await expect(page.locator('#c3-int')).toContainText('0 (exact)', W);
  await expect(page.locator('#c3-other')).toContainText('mostly sliding along', W);
  await press(page, 'A field that cancels');
  await expect(page.locator('#c3-int')).toContainText('0 to the accuracy of this estimate', W);
  await expect(page.locator('#c3-notes')).toContainText('red where that is negative', W);
});

test('D6: a typed field and surface are integrated, and a field that cannot be read is reported', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('surface-integrals')); await ready(page);
  await page.locator('#c3-x').fill('u'); await page.locator('#c3-x').press('Enter');
  await page.locator('#c3-y').fill('v'); await page.locator('#c3-y').press('Enter');
  await page.locator('#c3-z').fill('0'); await page.locator('#c3-z').press('Enter');
  for (const [id, v] of [['#c3-u0', '0'], ['#c3-u1', '1'], ['#c3-v0', '0'], ['#c3-v1', '1']]) {
    await page.locator(id).fill(v); await page.locator(id).press('Enter');
  }
  await page.locator('#c3-P').fill('0'); await page.locator('#c3-P').press('Enter');
  await page.locator('#c3-Q').fill('0'); await page.locator('#c3-Q').press('Enter');
  await page.locator('#c3-R').fill('x^2 + y^2'); await page.locator('#c3-R').press('Enter');
  await expect(page.locator('#c3-int')).toContainText('2/3', W);               // ∬∫ (u²+v²) = 2/3
  await page.locator('#c3-R').fill('x^^'); await page.locator('#c3-R').press('Enter');
  await expect(page.locator('#c3-f-msg')).not.toBeEmpty(W);
});

test('D7: four surfaces on the same circle give the same flux of the curl, and the work round it matches', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('stokes-theorem')); await ready(page);
  await expect(page.locator('#c3-curl')).toContainText('(0, 0, 2)', W);
  await expect(page.locator('#c3-left')).toContainText('6.283185', W);
  await expect(page.locator('#c3-right')).toContainText('6.283185', W);
  await expect(page.locator('#c3-cmp')).toContainText('agree', W);
  await expect(page.locator('#c3-cmp')).toContainText('not a proof', W);
  for (const s of ['disc', 'paraboloid', 'cone']) {
    await page.selectOption('#c3-surface', s);
    await expect(page.locator('#c3-left')).toContainText('6.283185', W);
    await expect(page.locator('#c3-right')).toContainText('6.283185', W);
  }
  expect(errors).toEqual([]);
});

test('D7: a closed surface has no boundary, and the page says which edges are points and which are seams', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('stokes-theorem')); await ready(page);
  await expect(page.locator('#c3-pieces li')).toHaveCount(4, W);
  await expect(page.locator('#c3-pieces')).toContainText('a single point', W);
  await expect(page.locator('#c3-pieces')).toContainText('a seam', W);
  await page.selectOption('#c3-surface', 'sphere');
  await expect(page.locator('#c3-right')).toContainText('no boundary at all', W);
  await expect(page.locator('#c3-left')).toContainText('0', W);
});

test('D7: turning the surface over changes both sides together, so they still agree', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('stokes-theorem')); await ready(page);
  await page.locator('#c3-reverse').check();
  await expect(page.locator('#c3-left')).toContainText('−6.283185', W);
  await expect(page.locator('#c3-right')).toContainText('−6.283185', W);
  await expect(page.locator('#c3-cmp')).toContainText('agree', W);
});

test('D8: both sides of the divergence theorem agree, and the pieces are named with the side each faces', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('divergence-theorem')); await ready(page);
  await expect(page.locator('#c3-div')).toContainText('3', W);
  await expect(page.locator('#c3-left')).toContainText('4π', W);
  await expect(page.locator('#c3-right')).toContainText('12.56637', W);
  await expect(page.locator('#c3-cmp')).toContainText('agree', W);
  await page.selectOption('#c3-solid', 'cylinder');
  await expect(page.locator('#c3-pieces li')).toHaveCount(3, W);
  await expect(page.locator('#c3-pieces')).toContainText('points outward here', W);
  await expect(page.locator('#c3-pieces')).toContainText('turned over to face out', W);
  await expect(page.locator('#c3-cmp')).toContainText('agree', W);
  expect(errors).toEqual([]);
});

test('D8: a field with divergence 1 reads off a volume, and the solid’s size can be changed', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('divergence-theorem')); await ready(page);
  await press(page, 'Zero as a sum of opposites');      // (0, 0, z) over the box: div = 1, so the flux is the volume
  await expect(page.locator('#c3-div')).toContainText('1', W);
  await expect(page.locator('#c3-left')).toContainText('8', W);
  await page.locator('#c3-p-a').fill('2'); await page.locator('#c3-p-a').press('Enter');
  await expect(page.locator('#c3-left')).toContainText('32', W);   // (2·2)² × 2
  await expect(page.locator('#c3-cmp')).toContainText('agree', W);
});

test('D8: a divergence-free field leaves nothing, though its pieces need not be zero', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('divergence-theorem')); await ready(page);
  await page.locator('#c3-P').fill('x'); await page.locator('#c3-P').press('Enter');
  await page.locator('#c3-Q').fill('-y'); await page.locator('#c3-Q').press('Enter');
  await page.locator('#c3-R').fill('0'); await page.locator('#c3-R').press('Enter');
  await page.selectOption('#c3-solid', 'box');
  await expect(page.locator('#c3-div')).toContainText('0', W);
  await expect(page.locator('#c3-right')).toContainText('0', W);
  await expect(page.locator('#c3-cmp')).toContainText('agree', W);
  await expect(page.locator('#c3-pieces')).toContainText('4', W);  // the individual faces carry flux
});

test('the third 3D activity: the Stokes readouts do not move when the cap changes, and a task is not given away', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto('/learn/the-boundary-tells-the-story/#explore');
  await expect(page.locator('.kl-sim').first()).toBeVisible({ timeout: 15000 });
  await expect(page.locator('.kl-task-status').first()).toHaveText('Not done yet');   // opening a stage completes nothing
  const flux = page.locator('.kl-sim tbody tr:not([hidden])').nth(2);
  await expect(flux).toContainText('6.28319', W);
  const box = page.locator('.kl-sim [data-ctl="k"] input[type=number]');
  await box.fill('1.2'); await box.press('Enter');
  await expect(flux).toContainText('6.28319', W);                                      // the cap moved; the flux did not
  await box.fill('-1'); await box.press('Enter');
  await expect(flux).toContainText('6.28319', W);
  expect(errors).toEqual([]);
});

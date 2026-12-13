// Milestone 3B: the seven explorers B1–B7 and the three activities, beyond the checks every explorer gets in
// calc3d-explorers.spec.mjs (drawing in both backends, readouts, no errors, axe, phone width). Each test checks a
// value the independent verification also checks (tools/verify/calc3b_check.py), here as the page shows it, and one
// thing a learner does by keyboard. WebGL in a test browser is software rendering: these tests check behaviour.
import { test, expect } from './fixtures.mjs';

const url = (p, r) => `/dev/calculo-3d/${p}/${r ? `?renderer=${r}` : ''}`;
test.use({ launchOptions: { args: ['--disable-background-networking', '--no-proxy-server', '--enable-unsafe-swiftshader'] } });
async function ready(page) {
  await page.waitForFunction(() => window.kvView3d && window.kvView3d.stats.frames > 0, null, { timeout: 20000 });
}
const chip = (page, name, set = '#c3-presets') => page.locator(`${set} .la-chip`, { hasText: name });
const storageKeys = (page) => page.evaluate(() => Object.keys(localStorage).sort());

test('B1: partial derivatives exactly, the step h by keyboard, and the mixed partials that differ', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('partial-derivatives')); await ready(page);
  await expect(page.locator('#c3-pd')).toHaveText('4');
  await expect(page.locator('#c3-q')).toContainText('21/5');
  await page.locator('#c3-hk').focus(); await page.keyboard.press('ArrowRight');
  await expect(page.locator('#c3-hk-out')).toHaveText('10⁻²');
  await expect(page.locator('#c3-q')).toContainText('201/50');   // [f(1.01, 2) − f(1, 2)]/0.01 = 0.0402/0.01
  await expect(page.locator('#c3-clairaut')).toContainText('Hypothesis holds');
  await chip(page, 'Mixed partials that differ').click();
  await page.fill('#c3-px', '0'); await page.dispatchEvent('#c3-px', 'change'); await page.fill('#c3-py', '0'); await page.dispatchEvent('#c3-py', 'change');
  await expect(page.locator('#c3-clairaut')).toContainText('they differ');
  await expect(page.locator('#c3-second')).toContainText('−1');
  await chip(page, 'A crease').click();
  await expect(page.locator('#c3-pd')).toContainText('does not exist');
  expect(errors).toEqual([]);
});

test('B2: the plane is a tangent plane only where differentiability is proved; √|xy| has partials but no plane', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('tangent-planes')); await ready(page);
  await expect(page.locator('#c3-verdict')).toContainText('Differentiable here (proved)');
  await chip(page, 'A cone').click();
  await expect(page.locator('#c3-verdict')).toContainText('Not differentiable here (proved)');
  await chip(page, '√|xy|').click();
  await expect(page.locator('#c3-fx')).toContainText('0');
  await expect(page.locator('#c3-verdict')).toContainText('although both partial derivatives exist');
  await page.fill('#c3-deg', '45'); await page.dispatchEvent('#c3-deg', 'change');
  await expect(page.locator('#c3-ratio-table')).toContainText('√2/2');
  // zoom by keyboard
  await page.locator('#c3-zoom').focus(); await page.keyboard.press('ArrowRight');
  await expect(page.locator('#c3-zoom-out')).not.toHaveText('');
  expect(errors).toEqual([]);
});

test('B3: D_u f from the definition, the typed vector normalised, and directional derivatives without a gradient formula', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('gradient-directional')); await ready(page);
  await expect(page.locator('#c3-grad')).toContainText('(−2, −2)');
  await page.getByRole('radio', { name: 'a vector (it will be normalised)' }).check();
  await expect(page.locator('#c3-u')).toContainText('(3/5, 4/5)');
  await expect(page.locator('#c3-du')).toContainText('−14/5');
  await chip(page, 'no gradient formula').click();
  await page.getByRole('radio', { name: 'an angle' }).check();
  await page.fill('#c3-deg', '45'); await page.dispatchEvent('#c3-deg', 'change');
  await expect(page.locator('#c3-du')).toContainText(/1\/√2|√2\/2/);   // u₁²/u₂ = (1/2)/(1/√2)
  await expect(page.locator('#c3-dot')).toContainText('NOT D_u f');
  expect(errors).toEqual([]);
});

test('B4: the chain rule against the composite, through the cone tip; the Jacobian product; a singular point', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('multivariable-chain-rule')); await ready(page);
  await chip(page, 'Through the cone tip', '#c3-presets-path').click();
  await expect(page.locator('#c3-direct')).toContainText('does not exist');
  await chip(page, 'Through the tip, slowly', '#c3-presets-path').click();
  await expect(page.locator('#c3-direct')).toContainText('0');
  await expect(page.locator('#c3-agree')).toContainText('hypothesis fails');
  await page.locator('#c3-tab-jac').focus(); await page.keyboard.press('Enter');
  await chip(page, 'Polar coordinates, f = x² + y²', '#c3-presets-jac').click();
  await expect(page.locator('#c3-jac')).toContainText('[ 4   0 ]');
  await expect(page.locator('#c3-jac-note')).toContainText('equals the derivative of the composite');
  await page.locator('#c3-tab-imp').click();
  await chip(page, 'A folium', '#c3-presets-imp').click();
  await page.fill('#c3-ix', '0'); await page.dispatchEvent('#c3-ix', 'change'); await page.fill('#c3-iy', '0'); await page.dispatchEvent('#c3-iy', 'change');
  await expect(page.locator('#c3-dydx')).toContainText('singular point');
  expect(errors).toEqual([]);
});

test('B5: the second-derivative test by eigenvalues, its inconclusive case, and a numerical search that claims nothing more', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('hessian-critical-points')); await ready(page);
  await expect(page.locator('#c3-kind')).toContainText('local minimum');
  const k = page.locator('#c3-k'); await k.focus();
  for (let i = 0; i < 8; i++) await page.keyboard.press('ArrowRight');   // k from 1 to 3 in steps of 0.25
  await expect(page.locator('#c3-k-out')).toHaveText('3');
  await expect(page.locator('#c3-eig')).toContainText('−1 and 5');
  await expect(page.locator('#c3-kind')).toContainText('saddle');
  await chip(page, 'x⁴ + y⁴').click();
  await expect(page.locator('#c3-kind')).toContainText('INCONCLUSIVE');
  await chip(page, 'Egg crate').click();
  await expect(page.locator('#c3-crit')).toContainText('others may exist');
  await expect(page.locator('#c3-cplist')).not.toContainText('undefined');
  await expect(page.locator('#c3-det')).not.toContainText('undefined');
  expect(errors).toEqual([]);
});

test('B6: exact candidates on a rectangle; a typed function is "the largest value found", never a complete list', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('extreme-values')); await ready(page);
  await expect(page.locator('#c3-verdict')).toContainText('Maximum 9 at (3, 0)');
  await expect(page.locator('#c3-how')).toContainText('the list is complete');
  await page.fill('#c3-f', 'x^3 - 3*x + y^2'); await page.dispatchEvent('#c3-f', 'input'); await page.dispatchEvent('#c3-f', 'change');
  await expect(page.locator('#c3-verdict')).toContainText('found');
  await expect(page.locator('#c3-how')).not.toContainText('the list is complete');
  expect(errors).toEqual([]);
});

test('B7: the Lagrange solutions exactly, λ as a rate, and the cusp the method misses', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('lagrange-multipliers')); await ready(page);
  await expect(page.locator('#c3-sols')).toContainText('solved exactly');
  await expect(page.locator('#c3-rate')).toContainText('λ = 1/2');
  // moving along the constraint by keyboard
  const s = page.locator('#c3-s'); await s.focus(); await page.keyboard.press('ArrowRight');
  await expect(page.locator('#c3-mp')).not.toHaveText('');
  await chip(page, 'cusp').click();
  await expect(page.locator('#c3-sing')).toContainText('∇g = 0');
  await expect(page.locator('#c3-agree')).toContainText('singular point');
  await page.fill('#c3-g', 'x^2/4 + y^2'); await page.dispatchEvent('#c3-g', 'input'); await page.dispatchEvent('#c3-g', 'change');
  await page.fill('#c3-c', '1'); await page.dispatchEvent('#c3-c', 'input'); await page.dispatchEvent('#c3-c', 'change');
  await expect(page.locator('#c3-sols')).toContainText('others may exist');
  expect(errors).toEqual([]);
});

// Milestone 3B.1: the review case (x on the unit circle written at the scale 10⁻¹⁴), the background calculation with its
// "Calculating…" state, the newest request winning, and the same results without workers
test('3B.1, B7: the scaled review case gives exactly two solutions and no singular points', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('lagrange-multipliers') + '#f=1e-14*x&g=1e-14*(x%5E2%2By%5E2)&c=1e-14'); await ready(page);
  await expect(page.locator('#c3-sols')).toHaveAttribute('aria-busy', 'false', { timeout: 20000 });
  await expect(page.locator('#c3-sols tbody tr')).toHaveCount(2);
  await expect(page.locator('#c3-sols')).toContainText('≈ (−1, 0)');
  await expect(page.locator('#c3-sols')).toContainText('≈ (1, 0)');
  await expect(page.locator('#c3-sols')).not.toContainText('unconfirmed');
  await expect(page.locator('#c3-sing')).toContainText('none found');
  await expect(page.locator('#c3-agree')).toContainText('The two methods agree');
  expect(errors).toEqual([]);
});

test('3B.1, B6 and B7: "Calculating…" while the worker runs; the newest example wins; a curve of solutions is unconfirmed', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('lagrange-multipliers')); await ready(page);
  await expect(page.locator('#c3-sols')).toHaveAttribute('aria-busy', 'false', { timeout: 20000 });
  // three examples in a row: only the last one's solutions are shown
  await chip(page, 'xy on the circle').click(); await chip(page, 'x + y on the unit circle').click(); await chip(page, 'x² + 2y² on the line').click();
  await expect(page.locator('#c3-sols')).toHaveAttribute('aria-busy', 'false', { timeout: 20000 });
  await expect(page.locator('#c3-sols tbody tr')).toHaveCount(1);
  await expect(page.locator('#c3-sols')).toContainText('(2, 1)');
  // a typed problem whose solutions form a curve
  await page.fill('#c3-f', 'x'); await page.dispatchEvent('#c3-f', 'change');
  await page.fill('#c3-g', 'x*y'); await page.dispatchEvent('#c3-g', 'change');
  await page.fill('#c3-c', '0'); await page.dispatchEvent('#c3-c', 'change');
  await expect(page.locator('#c3-sols')).toContainText('a curve of solutions', { timeout: 20000 });
  await expect(page.locator('#c3-sols')).toContainText('(unconfirmed)');
  // B6: the busy state, then the candidates
  await page.goto(url('extreme-values')); await ready(page);
  await expect(page.locator('#c3-cands')).toHaveAttribute('aria-busy', 'false', { timeout: 20000 });
  await expect(page.locator('#c3-verdict')).toContainText('Maximum 9 at (3, 0)');
  expect(errors).toEqual([]);
});

test('3B.1: without workers, B6 and B7 compute the same results on the page', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.addInitScript(() => { window.Worker = undefined; });
  await page.goto(url('lagrange-multipliers') + '#f=1e-14*x&g=1e-14*(x%5E2%2By%5E2)&c=1e-14'); await ready(page);
  await expect(page.locator('#c3-sols')).toHaveAttribute('aria-busy', 'false', { timeout: 20000 });
  await expect(page.locator('#c3-sols tbody tr')).toHaveCount(2);
  await page.goto(url('extreme-values')); await ready(page);
  await expect(page.locator('#c3-verdict')).toContainText('Maximum 9 at (3, 0)', { timeout: 20000 });
  await expect(page.locator('#c3-map path.c3-level')).not.toHaveCount(0);
  expect(errors).toEqual([]);
});

test('the three new activities: nothing done on opening, answers not shown while a task asks for them, progress local', async ({ page, errors, blocked }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  for (const [slug, task] of [['walk-uphill-fastest', null], ['is-it-a-saddle', null], ['best-box-on-a-budget', null]]) {
    await page.goto(`/dev/learn/${slug}/#explore`);
    await expect(page.locator('.kl-sim')).toHaveCount(1, { timeout: 15000 });
    const statuses = await page.locator('#explore .kl-task .kl-task-status').allTextContents();
    expect(statuses.every((t) => t === 'Not done yet'), `${slug}: ${statuses}`).toBe(true);
    void task;
  }
  // the box: the best box and λ are not shown while the task asks the learner to find it
  await expect(page.locator('#explore .kl-readouts tr', { hasText: 'The best possible' })).toBeHidden();
  await expect(page.locator('#explore .kl-readouts tr', { hasText: 'λ at the best box' })).toBeHidden();
  await expect(page.locator('#explore .kl-readouts tr', { hasText: 'Volume V = xyz' })).toBeVisible();
  await expect(page.locator('#explore .v3d-desc')).not.toContainText('best possible');   // nor in the view's description
  expect(await storageKeys(page)).toEqual(['kv-learn:lessons:calculo-3d']);
  expect(blocked.filter((u) => /firebase|googleapis|gstatic/.test(u))).toEqual([]);
  expect(errors).toEqual([]);
});

test('reduced motion: the new explorers draw and answer without animation', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const slug of ['partial-derivatives', 'gradient-directional', 'lagrange-multipliers']) {
    await page.goto(url(slug)); await ready(page);
    await expect(page.locator('.v3d-desc')).not.toBeEmpty();
  }
  expect(errors).toEqual([]);
});

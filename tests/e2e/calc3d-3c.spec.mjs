// Milestone 3C: the seven explorers C1–C7 (multiple integrals) and the two activities, beyond the checks every
// explorer gets in calc3d-explorers.spec.mjs (drawing in both backends, readouts, no errors, axe, phone width). Each
// test checks values the independent verification also checks (tools/verify/calc3c_check.py), here as the page shows
// them, one thing a learner does by keyboard, and a link that reopens the page as it was. WebGL in a test browser is
// software rendering: these tests check behaviour.
import { test, expect } from './fixtures.mjs';

const url = (p, r) => `/calculo-3d/${p}/${r ? `?renderer=${r}` : ''}`;
test.use({ launchOptions: { args: ['--disable-background-networking', '--no-proxy-server', '--enable-unsafe-swiftshader'] } });
async function ready(page) {
  await page.waitForFunction(() => window.kvView3d && window.kvView3d.stats.frames > 0, null, { timeout: 20000 });
}
const chip = (page, name) => page.locator('#c3-presets .la-chip', { hasText: name });
const press = async (page, name) => { await chip(page, name).focus(); await page.keyboard.press('Enter'); };
const storageKeys = (page) => page.evaluate(() => Object.keys(localStorage).sort());
const W = { timeout: 20000 };
// a link opened in a fresh page load: going to the same address with a new fragment would only change the fragment
const openLink = async (page, path) => { await page.goto('about:blank'); await page.goto(path); };
const noneDone = async (page) => { for (const s of await page.locator('[data-inv] .la-inv-status').allTextContents()) expect(s).toBe('Not done yet'); };

test('C1: Riemann sums exactly, the integral exactly, midpoint sums of a plane, and a link', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('double-integrals-volume')); await ready(page);
  await expect(page.locator('#c3-sum')).toContainText('21/2');           // 4 × 4 midpoint sum of x² + y² over [0, 2]²
  await expect(page.locator('#c3-int')).toContainText('32/3', W);
  await expect(page.locator('#c3-int')).toContainText('Exact');
  await press(page, 'A plane: 6 − x − 2y');
  await expect(page.locator('#c3-sum')).toHaveText(/^8\b/);              // every midpoint sum of a plane is the integral
  await expect(page.locator('#c3-int')).toContainText('8', W);
  await expect(page.locator('#c3-diff')).toContainText('0');
  await noneDone(page);                                                    // an example completes no investigation
  await openLink(page, url('double-integrals-volume') + '#f=x*y&r=0,1,0,1&m=2&n=2&s=ll'); await ready(page);
  await expect(page.locator('#c3-sum')).toContainText('1/16');            // f at (½, ½) only, times ¼
  await expect(page.locator('#c3-int')).toContainText('1/4', W);
  expect(errors).toEqual([]);
});

test('C2: both orders agree on the same region; the swapped letters do not; Fubini\'s counterexample is refused', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('iterated-integrals')); await ready(page);
  await expect(page.locator('#c3-int')).toContainText('1/24', W);
  await expect(page.locator('#c3-cmp')).toContainText('The same region, proved for this example', W);
  await expect(page.locator('#c3-int2')).toContainText('conditional interval bound', W);   // √y − y ≥ 0 is only sampled at its ends
  await press(page, 'A mistake: swapping the letters');
  await expect(page.locator('#c3-cmp')).toContainText(/different regions/i, W);
  await expect(page.locator('#c3-cmp')).toContainText('(1/2, 3/8)');
  await press(page, 'Fubini’s counterexample');
  await expect(page.locator('#c3-int')).toContainText('Not computed', W);
  await expect(page.locator('#c3-fubini')).toContainText('0.785398');
  // the order tabs by keyboard
  await page.locator('#c3-tab-yx').focus(); await page.keyboard.press('ArrowRight');
  await expect(page.locator('#c3-tab-xy')).toHaveAttribute('aria-selected', 'true');
  expect(errors).toEqual([]);
});

test('C3: the factor r, the area without it, a cardioid exactly, and the polar cell by keyboard', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('polar-double-integrals')); await ready(page);
  await expect(page.locator('#c3-int')).toContainText('π', W);
  await expect(page.locator('#c3-nor')).toContainText('2π', W);
  await expect(page.locator('#c3-cart')).toContainText('3.14159', W);
  await press(page, 'Cardioid: r ≤ 1 + cos θ');
  await expect(page.locator('#c3-int')).toContainText('3π/2', W);
  const before = await page.locator('#c3-cell').textContent();
  await page.locator('#c3-ring').focus(); await page.keyboard.press('ArrowDown');
  await expect(page.locator('#c3-cell')).not.toHaveText(before);
  await expect(page.locator('#c3-cell')).toContainText('about r');
  expect(errors).toEqual([]);
});

test('C4: a tetrahedron in six orders, a wedge that gives 1/3 in every order, and a link to another order', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('triple-integrals')); await ready(page);
  await expect(page.locator('#c3-int')).toContainText('1/24', W);
  await expect(page.locator('#c3-vol')).toContainText('1/6', W);
  await press(page, 'A wedge: z');
  await expect(page.locator('#c3-orders')).toContainText('All 6 orders give exactly 1/3', { timeout: 30000 });
  const b = JSON.stringify({ x: ['0', '1 - y - z'], y: ['0', '1 - z'], z: ['0', '1'] });
  await openLink(page, url('triple-integrals') + `#f=x&o=xyz&b=${encodeURIComponent(b)}`); await ready(page);
  await expect(page.locator('#c3-order')).toHaveValue('xyz');
  await expect(page.locator('#c3-int')).toContainText('1/24', W);
  expect(errors).toEqual([]);
});

test('C5: the factor in dV, the integral without it, the ice-cream cone, and the systems by keyboard', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('cylindrical-spherical-integrals')); await ready(page);
  await expect(page.locator('#c3-int')).toContainText('2π', W);
  await expect(page.locator('#c3-nof')).toContainText('4π', W);
  await press(page, 'Ice-cream cone');
  await expect(page.locator('#c3-int')).toContainText('√3', W);           // (16 − 8√3)π/3
  await expect(page.locator('#c3-oth')).toContainText('2.24', W);         // the same solid in cylindrical coordinates
  await page.locator('#c3-tab-sph').focus(); await page.keyboard.press('ArrowLeft');
  await expect(page.locator('#c3-tab-cyl')).toHaveAttribute('aria-selected', 'true');
  expect(errors).toEqual([]);
});

test('C6: the Jacobian, a fold that covers its image twice, and the link to Linearia for a linear map', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('jacobian-transformations'));   // two flat maps, no 3D view
  await expect(page.locator('#c3-det')).not.toBeEmpty(W);
  await expect(page.locator('#c3-det')).toContainText('1/2');
  await expect(page.locator('#c3-sign')).toContainText('det J ≥ 0 on D (proved exactly)');
  await expect(page.locator('#c3-absint')).toContainText('π', W);
  await press(page, 'A fold: (u, v²)');
  await expect(page.locator('#c3-sign')).toContainText('Orientation change detected', W);
  await expect(page.locator('#c3-sign')).toContainText('Here T folds the square along v = 0');   // established for this example
  await expect(page.locator('#c3-inj')).toContainText('Not one-to-one, exactly', W);
  await expect(page.locator('#c3-inj')).toContainText('Numerically detected overlap');
  await expect(page.locator('#c3-absint')).toContainText('4', W);
  await expect(page.locator('#c3-direct')).toContainText('a ratio of 2', W);   // ∬_{T(D)} 1 = 2, half of ∬_D |det J| = 4
  await press(page, 'A linear map');
  const link = page.locator('#c3-lin a');
  await expect(link).toHaveCount(1);
  expect(await link.getAttribute('href')).toMatch(/linear-algebra|linearia/);
  // the square side by keyboard: the measured ratio approaches |det J| = 5
  await page.locator('#c3-h').focus(); await page.keyboard.press('ArrowDown');
  await expect(page.locator('#c3-sq')).toContainText('5');
  expect(errors).toEqual([]);
});

test('C7: an exact centre of mass, symmetry stated and checked, a half ball, and a link', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('mass-centre-of-mass')); await ready(page);
  await expect(page.locator('#c3-com')).toContainText('4/(3π)', W);
  await expect(page.locator('#c3-sym')).toContainText('x ↦ −x');
  await press(page, 'Half ball');
  await expect(page.locator('#c3-com')).toContainText('3/8', W);
  await press(page, 'Triangle, density x');
  await expect(page.locator('#c3-com')).toContainText('3/4', W);          // x̄ = (1/4)/(1/3)
  await expect(page.locator('#c3-sym')).not.toContainText('x ↦ −x');
  const b = JSON.stringify({ r: ['0', '1'], theta: ['0', 'pi/2'] });
  await openLink(page, url('mass-centre-of-mass') + `#s=polar&f=1&b=${encodeURIComponent(b)}`); await ready(page);
  await expect(page.locator('#c3-com')).toContainText('4/(3π)', W);       // the quarter disc: (4/(3π), 4/(3π))
  expect(errors).toEqual([]);
});

test('Cancel: a long numerical integral stops when cancelled and never reports back', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('double-integrals-volume')); await ready(page);
  await page.locator('#c3-f').fill('sin(50x)*cos(50y)*exp(x*y)'); await page.locator('#c3-f').dispatchEvent('change');
  await expect(page.locator('#c3-status')).toContainText('Calculating', W);
  // 3C.1: the status line is not a live region, because it changes many times a second
  expect(await page.locator('#c3-status').getAttribute('role')).toBeNull();
  // Cancel as soon as the button is there. The page's numerical budget is counted in evaluations, and on a quick
  // machine it runs out after about a second and a half, so a test that waits for the 'still calculating'
  // announcement before cancelling is racing the end of the calculation; the announcement has its own test below.
  await expect(page.locator('#c3-cancel')).toBeVisible(W);
  await page.locator('#c3-cancel').focus(); await page.keyboard.press('Enter');
  await expect(page.locator('#c3-status')).toContainText('Cancelled');
  await expect(page.locator('#c3-live')).toContainText('Cancelled. Nothing was computed');
  await expect(page.locator('#c3-status')).toBeFocused();   // 3C.1: not lost when the button disappears
  await page.waitForTimeout(2000);
  await expect(page.locator('#c3-status')).toContainText('Cancelled');
  await expect(page.locator('#c3-int')).toHaveText('Cancelled.');
  expect(errors).toEqual([]);
});

test('Cancel: a calculation still running after a second and a half says so, once', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  // The announcement is set for 1.5 s. To see it reliably the calculation has to last longer than that, so this
  // test takes the worker away — the page then computes on the main thread, as it does in a browser without
  // workers — and slows that thread down fourfold, which a worker would not have felt.
  await page.addInitScript(() => { Object.defineProperty(window, 'Worker', { value: undefined, configurable: true }); });
  await page.goto(url('double-integrals-volume')); await ready(page);
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  await page.locator('#c3-f').fill('sin(50x)*cos(50y)*exp(x*y)'); await page.locator('#c3-f').dispatchEvent('change');
  await expect(page.locator('#c3-live')).toHaveText('Still calculating. The Cancel button stops the calculation.', { timeout: 30000 });
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
});

test('the 3C activities: progress in Calculo 3D\'s own store, tasks only from the learner\'s actions', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  for (const slug of ['turn-the-order-around', 'unwrap-the-disc']) {
    await page.goto(`/learn/${slug}/#explore`);
    await expect(page.locator('.kl-sim').first()).toBeVisible({ timeout: 15000 });
    await expect(page.locator('.kl-task-status').first()).toHaveText('Not done yet');   // opening a stage completes nothing
  }
  expect((await storageKeys(page)).filter((k) => k !== 'kv-learn:lessons:calculo-3d')).toEqual([]);   // never the site's general store
  expect(errors).toEqual([]);
});

// Milestone 3C.1: the visual cues. A scale other than 1 is shown on the drawing; C7 labels its two points in two
// colours (one label where they coincide); C6 fills T(D) in D's colour; an unresolved Cartesian ball points to the
// spherical explorer; result notes are a list.
test('3C.1: scale badge, C7 labels, C6 image fill, the ball hint, and result notes as a list', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  test.setTimeout(90_000);
  await page.goto(url('double-integrals-volume') + '#f=100*x*y'); await ready(page);
  await expect(page.locator('#c3-view .c3-scale-badge')).toHaveText('Heights × 1/256 (drawing only)', W);
  await expect(page.locator('#c3-view .c3-scale-badge')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('#c3-notes')).toContainText('the numbers are not scaled');
  await openLink(page, url('double-integrals-volume')); await ready(page);
  await expect(page.locator('#c3-view .c3-scale-badge')).toHaveText('Heights × 1/4 (drawing only)', W);   // 0 to 8 over a side of 2
  await press(page, 'Saddle');
  await expect(page.locator('#c3-view .c3-scale-badge')).toHaveCount(0);                                 // −1 to 1: drawn at its size
  await page.goto(url('mass-centre-of-mass')); await ready(page);
  await expect(page.locator('#c3-view .v3d-label.c3-com-text')).toHaveText('centre of mass = centroid', W);   // density 1
  await press(page, 'Triangle, density x');
  await expect(page.locator('#c3-view .v3d-label.c3-com-text')).toHaveText('centre of mass', W);
  await expect(page.locator('#c3-view .v3d-label.c3-cen-text')).toHaveText('centroid');
  await page.goto(url('jacobian-transformations'));   // two flat maps, no 3D view
  await expect(page.locator('#c3-det')).not.toBeEmpty(W);
  await expect(page.locator('#c3-img .c3-imgcell')).toHaveCount(144, W);
  await expect(page.locator('#c3-img-d')).toContainText('covered more than once looks darker');
  await page.goto(url('iterated-integrals')); await ready(page);
  await expect(page.locator('#c3-int ul.c3-rnotes li b').first()).toHaveText('Exact:', W);
  const ball = JSON.stringify({ z: ['-sqrt(1 - x^2 - y^2)', 'sqrt(1 - x^2 - y^2)'], y: ['-sqrt(1 - x^2)', 'sqrt(1 - x^2)'], x: ['-1', '1'] });
  await openLink(page, url('triple-integrals') + `#f=1&o=zyx&b=${encodeURIComponent(ball)}`); await ready(page);
  await expect(page.locator('#c3-int .c3-rkind')).toHaveText('Unresolved', { timeout: 60000 });
  await expect(page.locator('#c3-int .c3-hint a')).toHaveAttribute('href', '/calculo-3d/cylindrical-spherical-integrals/');
  expect(errors).toEqual([]);
});

// Milestone 3C.2 (from the first device test): C2 and C7 finish their results after an await (exact sums, centres).
// "Not busy" must mean the latest example's results are shown, and an older completion must never overwrite them.
// Examples tapped as fast as possible, on a CPU slowed 4×; each page's state is compared, the moment it is no longer
// busy, with the same example chosen alone.
for (const [slug, ids] of [['mass-centre-of-mass', ['#c3-M', '#c3-V', '#c3-com', '#c3-cen']], ['iterated-integrals', ['#c3-int', '#c3-int2', '#c3-cmp']]]) {
  test(`3C.2: ${slug}: after rapid example taps, the page is not busy until it shows the last example`, async ({ page, errors }, info) => {
    test.skip(info.project.name !== 'desktop', 'desktop');
    test.setTimeout(120_000);
    await page.goto(url(slug)); await ready(page);
    const cdp = await page.context().newCDPSession(page); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const state = () => page.evaluate((sel) => sel.map((s) => document.querySelector(s).textContent).join(' | '), ids);
    const idle = () => page.waitForFunction(() => !document.documentElement.hasAttribute('data-c3-busy'), null, { timeout: 60000 });
    const n = await page.locator('#c3-presets .la-chip').count();
    await page.locator('#c3-presets .la-chip').nth(n - 1).click(); await page.waitForTimeout(100); await idle(); await page.waitForTimeout(1500);
    const truth = await state();
    expect(truth).not.toContain('Calculating');
    await page.locator('#c3-presets .la-chip').nth(0).click(); await page.waitForTimeout(100); await idle();
    // every moment the page stops being busy after the last tap is recorded as it happens (a mutation observer runs
    // before any later task), so a page that clears its mark before it shows the results is caught
    for (let round = 0; round < 3; round++) {
      await page.evaluate((sel) => {
        const seen = window.__idleStates = [], read = () => sel.map((s) => document.querySelector(s).textContent).join(' | ');
        window.__idleObserver && window.__idleObserver.disconnect();
        window.__idleObserver = new MutationObserver(() => { if (!document.documentElement.hasAttribute('data-c3-busy')) seen.push(read()); });
        window.__idleObserver.observe(document.documentElement, { attributes: true, attributeFilter: ['data-c3-busy'] });
        for (const c of document.querySelectorAll('#c3-presets .la-chip')) c.click();
      }, ids);
      await page.waitForTimeout(50); await idle(); await page.waitForTimeout(1500);
      const seen = await page.evaluate(() => { window.__idleObserver.disconnect(); return window.__idleStates; });
      expect(seen.length).toBeGreaterThan(0);
      for (const s of seen) expect(s).toBe(truth);
      expect(await state()).toBe(truth);
    }
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    expect(errors).toEqual([]);
  });
}

// Milestone 3C.4 (decisions D4 and D5): C1's choices are 44 px targets activated anywhere in the label, and what a
// colour says on the maps is also said by the drawing — hatching for a region, cross-hatching for a highlighted cell,
// a casing round the fold, and an arrow for the way a square's boundary is traced.
test('3C.4 (D4): C1\'s radio and checkbox labels are 44 px targets, activated at their edges', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('double-integrals-volume')); await ready(page);
  const labels = page.locator('.c3-tap .c3-radio, .c3-tap.c3-check label');
  expect(await labels.count()).toBe(5);
  for (let i = 0; i < 5; i++) expect((await labels.nth(i).boundingBox()).height).toBeGreaterThanOrEqual(44);
  for (const input of await page.locator('.c3-tap input').all()) {
    const box = await input.boundingBox();
    expect(Math.min(box.width, box.height)).toBeGreaterThanOrEqual(18);
  }
  // the far edge of a label, vertically centred, activates that label's own control
  const edge = async (sel) => { const b = await page.locator(sel).boundingBox(); await page.locator(sel).click({ position: { x: b.width - 4, y: b.height / 2 } }); };
  for (const sel of ['.c3-tap .c3-radio:nth-of-type(1)', '.c3-tap .c3-radio:nth-of-type(3)']) {
    await page.locator('.c3-tap .c3-radio:nth-of-type(2) input').check();
    await edge(sel);
    await expect(page.locator(`${sel} input`)).toBeChecked();
  }
  for (const sel of ['.c3-tap.c3-check label:nth-of-type(1)', '.c3-tap.c3-check label:nth-of-type(2)']) {
    const input = page.locator(`${sel} input`), before = await input.isChecked();
    await edge(sel);
    expect(await input.isChecked()).toBe(!before);
  }
});

test('3C.4 (D5): C3 hatches the region and cross-hatches the cell, on both maps', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('polar-double-integrals')); await ready(page);
  for (const map of ['#c3-map', '#c3-unw']) {
    const fills = await page.locator(`${map} .c3-tex`).evaluateAll((els) => els.map((e) => e.getAttribute('fill')));
    expect(fills.length).toBe(2);                            // the region and the highlighted cell
    const ids = fills.map((f) => f.replace(/^url\(#|\)$/g, ''));
    expect(ids.some((i) => i.endsWith('-h'))).toBe(true);     // hatched one way: the region
    expect(ids.some((i) => i.endsWith('-x'))).toBe(true);     // cross-hatched: the cell
    for (const id of ids) expect(await page.locator(`${map} #${id}`).count()).toBe(1);   // the pattern is in this map
  }
});

test('3C.4 (D5): C6 marks the fold with a casing and shows which way the square is traced', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('jacobian-transformations'));   // two flat maps, no 3D view
  await expect(page.locator('#c3-det')).not.toBeEmpty(W);
  await press(page, 'A fold');                       // T(u, v) = (u, v²): det J = 2v, so the fold is v = 0
  await expect(page.locator('#c3-det')).toContainText('1', W);
  expect(await page.locator('#c3-dom .c3-foldcase').count()).toBe(1);
  expect(await page.locator('#c3-dom .c3-fold').count()).toBe(1);
  expect((await page.locator('#c3-dom .c3-turn').textContent()).trim()).toBe('↺');   // D is traced anticlockwise
  expect((await page.locator('#c3-img .c3-turn').textContent()).trim()).toBe('↺');   // at v₀ = 1/2, det J > 0
  await page.fill('#c3-pv', '-1/2');                                                  // below the fold: det J < 0
  await expect(page.locator('#c3-sq')).toContainText('orientation reversed', W);
  expect((await page.locator('#c3-dom .c3-turn').textContent()).trim()).toBe('↺');
  expect((await page.locator('#c3-img .c3-turn').textContent()).trim()).toBe('↻');   // its image the other way
  await press(page, 'A linear map');                                                  // det J = 5 > 0, and no fold
  await expect(page.locator('#c3-sq')).not.toContainText('orientation reversed', W);
  expect((await page.locator('#c3-img .c3-turn').textContent()).trim()).toBe('↺');
  expect(await page.locator('#c3-dom .c3-foldcase').count()).toBe(0);
});

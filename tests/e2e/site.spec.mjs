// User workflows on the new knovay.com pages, at desktop, tablet and mobile sizes.
import { test, expect, registry, hasProducts, curation } from './fixtures.mjs';

const sumOf = (txt) => [...txt.matchAll(/=\s*(\d+)°/g)].slice(0, 3).reduce((a, m) => a + +m[1], 0);
const setRange = (page, sel, v) => page.locator(sel).evaluate((el, val) => { el.value = String(val); el.dispatchEvent(new Event('input', { bubbles: true })); }, v);

test('homepage renders the essentials with no script errors', async ({ page, errors }) => {
  await page.goto('/');
  await expect(page).toHaveTitle(/Knovay/);
  await expect(page.locator('h1')).toHaveText(/Math & physics,\s*in motion\./);
  await expect(page.getByRole('heading', {name:'What happens if you change one thing?'})).toBeVisible();
  const avail = registry.subjects.filter((s) => s.status === 'available');
  await expect(page.locator('#subjects .kv-tile')).toHaveCount(avail.length);
  const planned = registry.subjects.filter((s) => s.status !== 'available');
  if (planned.length) await expect(page.locator('#subjects .kv-coming')).toContainText(planned.map((s) => s.name).join(' and '));
  else await expect(page.locator('#subjects .kv-coming')).toHaveCount(0);   // release candidate: no subject is planned
  await expect(page.locator('#featured .kv-flagship')).toHaveCount(curation.flagships.length);
  // one panel per lab (product), and (3B.1) cards for both labs inside Calculo
  await expect(page.locator('#labs .kv-labpanel:not(.kv-labpanel--sub)')).toHaveCount(6);
  await expect(page.locator('#labs .kv-labpanel--sub')).toHaveCount(2);
  await expect(page.locator('#labs .kv-labpanel[data-product="calculo"] + .kv-labpanel--sub[data-lab="calculo-3d"]')).toHaveCount(1);
  await expect(page.locator('#labs [data-lab="calculo-ode"] .kv-labpanel-main')).toHaveAttribute('href', 'https://knovay.com/calculo/differential-equations/');
  await expect(page.locator('#labs [data-lab="calculo-3d"] .kv-labpanel-main')).toHaveAttribute('href', 'https://knovay.com/calculo-3d/');
  // each panel counts what lives at its own address (Calculo 3D is product calculo but at knovay.com/calculo-3d/)
  for (const p of Object.keys(registry.counts.byProduct)) {
    const n = registry.items.filter((i) => i.product === p && ['simulation', 'game', 'practice'].includes(i.type) && registry.products[p] && i.url.startsWith(registry.products[p].home)).length;
    await expect(page.locator(`#labs .kv-labpanel[data-product="${p}"] .kv-labpanel-count`)).toContainText(String(n));
  }
  await expect(page.locator('#labs .kv-section-head p')).toContainText(`${registry.counts.total} activities include`);
  await expect(page.locator('#labs .kv-section-head p')).toContainText(`Explore lists ${registry.items.length} resources`);
  await expect(page.locator('.kv-hero-stats')).toContainText(`${registry.counts.byTypeGroup.simulation} simulations`);
  await expect(page.locator('#paths .kv-path')).toHaveCount(registry.paths.length);
  await expect(page.locator('#paths .kv-path').first()).toContainText('Helps to know first');
  expect(errors).toEqual([]);
});

test('the Firebase SDK is not downloaded until someone sends feedback', async ({ page, blocked }) => {
  await page.goto('/'); await page.waitForTimeout(500);
  expect(blocked.filter((u) => u.includes('firebasejs'))).toEqual([]);
});

test('hero search suggests as you type and opens the chosen result', async ({ page }) => {
  await page.goto('/');
  const input = page.locator('#hero-q');
  await input.fill('pythagoras');
  const first = page.locator('#hero-q-list [role="option"]').first();
  await expect(first).toContainText('Pythagorean Theorem');
  await expect(input).toHaveAttribute('aria-expanded', 'true');
  await input.press('ArrowDown');
  await expect(first).toHaveAttribute('aria-selected', 'true');
  await expect(input).toHaveAttribute('aria-activedescendant', await first.getAttribute('id'));
  test.skip(!hasProducts, 'product sites not checked out');
  await input.press('Enter');
  await expect(page).toHaveURL('https://geoproof.knovay.com/GeoProof-Visual.html');
});

test('search forgives typos and shows a clear message for planned topics', async ({ page }) => {
  await page.goto('/');
  await page.locator('#hero-q').fill('projectle motion');
  await expect(page.locator('#hero-q-list [role="option"]').first()).toContainText('Projectile Motion');
  await page.locator('#hero-q').fill('hypothesis test');
  await expect(page.locator('#hero-q-list')).toContainText('A statistics module is planned but not available yet');
  await page.locator('#hero-q').fill('stokes theorem');   // available since Milestone 3D
  await expect(page.locator('#hero-q-list [role="option"]').first()).toContainText('Stokes');
  await page.locator('#hero-q').fill('double integral');   // available since Milestone 3C
  await expect(page.locator('#hero-q-list [role="option"]').first()).toContainText('Double integrals as volume');
  await page.locator('#hero-q').fill('gram schmidt');   // available since Milestone 2D
  await expect(page.locator('#hero-q-list [role="option"]').first()).toContainText('Gram–Schmidt');
  await page.locator('#hero-q').fill('eigenvectors');
  await expect(page.locator('#hero-q-list [role="option"]').first()).toContainText('Eigenvalues');
  await page.locator('#hero-q').fill('zzqxw');
  await expect(page.locator('#hero-q-list')).toContainText('No matches for');
});

test('pressing Enter without choosing a suggestion opens Explore with that query, and it is remembered', async ({ page }) => {
  await page.goto('/');
  await page.locator('#hero-q').fill('riemann');
  await page.locator('#hero-q').press('Enter');
  await expect(page).toHaveURL(/\/explore\/\?q=riemann/);
  await expect(page.locator('[data-kv-results] .kv-card').first()).toContainText('Area Under the Curve');
  await page.goto('/');
  await page.locator('#hero-q').focus();
  await expect(page.locator('#hero-q-list')).toContainText('Recent searches');
  await expect(page.locator('#hero-q-list [role="option"]').first()).toHaveText('riemann');
  await page.locator('[data-kv-clear-recent]').click();
  await expect(page.locator('#hero-q-list')).not.toContainText('riemann');
});

test('search palette: "/" opens it, Escape closes it and focus returns', async ({ page, isMobile }) => {
  test.skip(isMobile, 'keyboard shortcut is a desktop feature; mobile uses the search button');
  await page.goto('/');
  await page.keyboard.press('/');
  const dialog = page.locator('dialog.kv-palette');
  await expect(dialog).toBeVisible();
  await page.keyboard.type('double slit');
  await expect(dialog.locator('[role="option"]').first()).toContainText('Double-Slit');
  await page.keyboard.press('Escape'); // closes the suggestion list
  await page.keyboard.press('Escape'); // closes the dialog
  await expect(dialog).toBeHidden();
});

test('search button opens the palette on every viewport', async ({ page }) => {
  await page.goto('/subjects/');
  await page.locator('[data-kv-search-open]').click();
  await expect(page.locator('dialog.kv-palette')).toBeVisible();
  await expect(page.locator('#kv-pal-q')).toBeFocused();
});

test('explore: deep links restore query and filters, and filter changes update the URL', async ({ page }) => {
  await page.goto('/explore/?q=field&product=physica');
  await expect(page.locator('#kv-q')).toHaveValue('field');
  await expect(page.locator('input[name="product"][value="physica"]')).toBeChecked();
  const cards = page.locator('[data-kv-results] .kv-card');
  await expect(cards.first()).toBeVisible();
  for (const p of await cards.evaluateAll((els) => els.map((e) => e.dataset.product))) expect(p).toBe('physica');
  await page.locator('label.kv-toggle:has(input[name="level"][value="Advanced"])').click();
  await expect(page).toHaveURL(/level=Advanced/);
  await expect(page.locator('[data-kv-status]')).toContainText('at advanced level');
});

test('explore: no-results state offers a way out', async ({ page }) => {
  await page.goto('/explore/?q=pythagorean&product=uil');
  await expect(page.locator('[data-kv-planned]')).toContainText('No matches for “pythagorean” with these filters');
  await page.locator('[data-kv-clear]').click();
  await expect(page.locator('[data-kv-results] .kv-card').first()).toContainText('Pythagorean Theorem');
});

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });
  test('explore still lists every resource', async ({ page }) => {
    await page.goto('/explore/');
    await expect(page.locator('[data-kv-results] .kv-card')).toHaveCount(registry.items.length);
  });
  test('the hero search box submits to Explore', async ({ page }) => {
    await page.goto('/');
    await page.locator('#hero-q').fill('torque');
    await page.locator('#hero-q').press('Enter');
    await expect(page).toHaveURL(/\/explore\/\?q=torque/);
  });
});

test('geometry lab: dragging a corner changes the angles but never the 180° total', async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' }); // Keep the pointer target fixed while measuring it.
  await page.goto('/');
  const sum = page.locator('#geo-sum');
  const before = await sum.textContent();
  expect(sumOf(before)).toBe(180);
  const c = page.locator('#geo-stage .geo-vtx').nth(2);
  // The interactive bench follows the illustrated subject cards in Atlas.
  await c.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
  await expect(c).toBeInViewport();
  const box = await c.boundingBox();
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down(); await page.mouse.move(box.x + 120, box.y + 40, { steps: 8 }); await page.mouse.up();
  const after = await sum.textContent();
  expect(after).not.toBe(before);
  expect(sumOf(after)).toBe(180);
  await expect(page.locator('#geo-live')).toContainText('total 180 degrees');
});

test('corner C keeps a keyboard edit made during the opening demo', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  const t = new Date('2026-12-21T16:00:00Z');
  await page.clock.install({ time: t });
  await page.clock.pauseAt(new Date(t.getTime() + 2000));
  await page.goto('/');
  const c = page.locator('#geo-stage .geo-vtx').nth(2);
  await c.evaluate(n => n.scrollIntoView({ block: 'center', behavior: 'instant' }));
  const initial = await c.getAttribute('cx');
  await expect.poll(async () => {
    await page.clock.runFor(160);
    return c.getAttribute('cx');
  }).not.toBe(initial);
  const demo = await c.getAttribute('cx');
  await c.focus();
  await page.keyboard.press('ArrowRight');
  const edited = await c.getAttribute('cx');
  expect(Number(edited)).toBeGreaterThan(Number(demo));
  await page.clock.runFor(3000);
  expect(await c.getAttribute('cx')).toBe(edited);
  expect(sumOf(await page.locator('#geo-sum').textContent())).toBe(180);
});

test('geometry lab works from the keyboard', async ({ page }) => {
  await page.goto('/');
  const a = page.locator('#geo-stage .geo-vtx').first();
  const label = await a.getAttribute('aria-label');
  await a.focus();
  for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowRight');
  await expect(a).not.toHaveAttribute('aria-label', label);
  expect(sumOf(await page.locator('#geo-sum').textContent())).toBe(180);
});

test('calculus lab: sums approach the exact area and the error is shown honestly', async ({ page }) => {
  await page.goto('/');
  await page.locator('#tab-calc').click();
  await expect(page.locator('#panel-calc')).toBeVisible();
  await setRange(page, '#calc-n', 1);
  await expect(page.locator('#calc-readout')).toContainText('Left sum with 1 piece: 6.0000'); // 4 × f(0) = 4 × 1.5
  await setRange(page, '#calc-n', 4);
  await expect(page.locator('#calc-readout')).toContainText('6.3000');
  await page.locator('label:has(input[name="calc-m"][value="mid"])').click();
  await setRange(page, '#calc-n', 40);
  const txt = await page.locator('#calc-readout').textContent();
  const err = Math.abs(parseFloat(txt.match(/Error:\s*([+−-]?[\d.]+)/)[1].replace('−', '-')));
  expect(err).toBeLessThan(0.001);
  await expect(page.locator('#calc-stage rect')).toHaveCount(40);
});

test('physics lab: complementary launch angles land at the same range', async ({ page }) => {
  // The demo reads the preference at startup. The immediate landing assertion
  // below is meaningful only if this browser actually emulates reduced motion.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
  await page.locator('#tab-phys').click();
  const range = async () => (await page.locator('#phys-readout').textContent()).match(/=\s*([\d.]+) m/)[1];
  await setRange(page, '#phys-a', 30); const r30 = await range();
  await setRange(page, '#phys-a', 60); const r60 = await range();
  expect(r30).toBe(r60);
  await setRange(page, '#phys-v', 20); await setRange(page, '#phys-a', 45);
  expect(await range()).toBe('40.8'); // 20² / 9.81
  await page.locator('#phys-go').click(); // reduced motion: jumps straight to the landing point
  const cx = +(await page.locator('#phys-stage circle').last().getAttribute('cx'));
  expect(Math.abs(cx - (44 + (400 / 9.81) * 5))).toBeLessThan(0.01);
});

test('lab tabs follow the ARIA tabs pattern', async ({ page }) => {
  await page.goto('/');
  await page.locator('#tab-geo').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#tab-calc')).toBeFocused();
  await expect(page.locator('#tab-calc')).toHaveAttribute('aria-selected', 'true');
  await expect(page.locator('#lab-cap a[data-cap="calc"]')).toBeVisible();
  await page.keyboard.press('End');
  await expect(page.locator('#tab-phys')).toHaveAttribute('aria-selected', 'true');
});

test('theme button cycles device → light → dark and shares the settings cookie', async ({ page, context }) => {
  await page.goto('/');
  const btn = page.locator('[data-kv-theme]');
  await btn.click();
  expect((await context.cookies()).find((c) => c.name === 'kv_look').value).toBe('light-100');
  await expect(page.locator('html')).not.toHaveAttribute('data-dark', '');
  await btn.click();
  await expect(page.locator('html')).toHaveAttribute('data-dark', '');
  await page.goto('/subjects/');
  await expect(page.locator('html')).toHaveAttribute('data-dark', '');
  await page.locator('[data-kv-theme]').click();
  expect((await context.cookies()).find((c) => c.name === 'kv_look').value).toBe('device-100');
});

test('small screens: the menu opens, closes with Escape, and nothing scrolls sideways', async ({ page, isMobile }) => {
  for (const url of ['/', '/explore/', '/subjects/', '/subjects/geometry/']) {
    await page.goto(url);
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `${url} horizontal overflow`).toBeLessThanOrEqual(0);
  }
  test.skip(!isMobile, 'menu button only shows on small screens');
  await page.goto('/');
  const btn = page.locator('.kv-menubtn');
  await btn.click();
  await expect(page.locator('#kv-nav')).toBeVisible();
  await expect(btn).toHaveAttribute('aria-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('#kv-nav')).toBeHidden();
  await expect(btn).toBeFocused();
});

test('report an issue opens an accessible dialog and returns focus when closed', async ({ page }) => {
  await page.goto('/');
  const footerBtn = page.locator('footer [data-kv-report]');
  await footerBtn.click();
  const dlg = page.locator('#kv-report-card[role="dialog"]');
  await expect(dlg).toBeVisible();
  await expect(page.locator('#kv-msg')).toBeFocused();
  await expect(page.locator('.kv-rsend')).toBeDisabled();
  await page.keyboard.press('Escape');
  await expect(dlg).toBeHidden();
  await expect(footerBtn).toBeFocused();
});

test('feedback form asks for a rating before sending', async ({ page }) => {
  await page.goto('/#feedback');
  await page.locator('#kvs-submit').click();
  await expect(page.locator('#kvs-note')).toHaveText('Choose a rating from 1 to 5 first.');
  await page.locator('#kvs-rate [data-v="4"]').click();
  await expect(page.locator('#kvs-rate [data-v="4"]')).toHaveAttribute('aria-checked', 'true');
});

test('subject pages list their resources by topic with breadcrumbs', async ({ page }) => {
  await page.goto('/subjects/geometry/');
  await expect(page.locator('h1')).toHaveText('Geometry');
  await expect(page.locator('.kv-crumbs')).toContainText('Subjects');
  await expect(page.locator('.kv-topic:not([aria-labelledby="t-lessons"]) .kv-card')).toHaveCount(registry.counts.bySubject.geometry + 2); // + quiz and guided paths
  await expect(page.locator('[aria-labelledby="t-lessons"] .kv-card a')).toHaveAttribute('href', '/learn/pythagorean-theorem/'); // the guided lesson, listed separately
});

test('existing URLs and anchors keep working', async ({ page }) => {
  for (const [url, title] of [['/games/', /Math Games/], ['/privacy.html', /Privacy/], ['/settings/', /Settings/], ['/index.html', /Knovay/]]) {
    const res = await page.goto(url); expect(res.status(), url).toBe(200); await expect(page).toHaveTitle(title);
  }
  await page.goto('/#labs'); await expect(page.locator('#labs')).toBeVisible();
  await page.goto('/#feedback'); await expect(page.locator('#feedback')).toBeVisible();
  await page.goto('/games/#/daily'); await expect(page.locator('#app')).toContainText(/challenge/i);
});

test('launching a simulation from a card opens the lab itself', async ({ page }) => {
  test.skip(!hasProducts, 'product sites not checked out');
  await page.goto('/');
  await page.locator('#featured .kv-flagship', { hasText: 'Projectile Motion' }).getByRole('link', { name: 'Projectile Motion' }).click();
  await expect(page).toHaveURL('https://physica.knovay.com/projectile_simulator.html');
  await expect(page.locator('canvas').first()).toBeVisible();
});

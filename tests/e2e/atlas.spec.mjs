import { test, expect, registry, hasProducts } from './fixtures.mjs';

test('subject tiles follow the catalog and the surface viewer works from the keyboard', async ({page, errors}) => {
  await page.goto('/');
  const tiles = page.locator('.at-subject');
  await expect(tiles).toHaveCount(6);
  for (const tile of await tiles.all()) {
    const product = await tile.getAttribute('data-subject');
    const link = new URL(await tile.getAttribute('href'),page.url());
    expect(link.pathname).toBe('/explore/');
    expect(link.searchParams.get('product')).toBe(product);
    expect(Number.parseInt(await tile.locator('small').innerText(),10)).toBe(registry.counts.byProduct[product]);
  }
  const surface = page.locator('#at-surface'), toggle = page.locator('#at-switch');
  const face = page.locator('#at-mesh path').first();
  await expect(face).toHaveCount(0);
  await toggle.press('Enter');
  await expect(page.locator('#at-shape')).toBeFocused();
  await page.locator('#at-shape').selectOption('saddle');
  await expect(page.locator('#at-formula')).toContainText('2xy');
  const start = await face.getAttribute('d');
  await page.locator('#at-phase').fill('120');
  await expect(page.locator('#at-angle')).toHaveText('120°');
  await expect(face).not.toHaveAttribute('d',start);
  await page.locator('#at-phase').press('Escape');
  await expect(surface).toBeHidden();
  await expect(toggle).toBeFocused();
  expect(errors).toEqual([]);
});

test('the shared plot stays in sync with both Physica labs and resumes with private notes', async ({page, errors}) => {
  test.skip(!hasProducts, 'The graph uses launch data from Physica');
  await page.goto('/');
  await page.locator('.at-try').click();
  const a = page.locator('#at-traces .at-trace-0 path');
  const table = page.locator('#flights tbody tr');
  await expect(a).toBeVisible();
  await expect(table).toHaveCount(2);
  for (const row of await table.all()) await expect(row).toContainText('35.3 m');
  const initial = await a.getAttribute('d');
  await page.locator('#at-left-2').fill('10');
  await expect(page.frameLocator('#ks-left iframe').locator('#hNum')).toHaveValue('10');
  await expect(a).toBeVisible();
  await expect(a).not.toHaveAttribute('d',initial);
  await expect(table.first()).not.toContainText('35.3 m');
  await expect(table.last()).toContainText('35.3 m');
  await page.frameLocator('#ks-right iframe').locator('#aNum').fill('53');
  await expect(page.locator('#at-right-1')).toHaveValue('53');
  await page.locator('#note').fill('Private experiment note');
  await page.locator('#save').click();
  await page.goto('/notebook/');
  const drawing = page.locator('.at-record img');
  await expect(drawing).toHaveCount(1);
  await drawing.scrollIntoViewIfNeeded();
  await expect.poll(() => drawing.evaluate(img => img.naturalWidth)).toBeGreaterThan(0);
  await page.goto('/');
  await expect(page.locator('.at-try')).toContainText('Resume lab');
  await page.locator('.at-try').click();
  await expect(a).toBeVisible();
  await expect(page.locator('#at-left-2')).toHaveValue('10');
  await expect(page.locator('#at-right-1')).toHaveValue('53');
  await expect(page.locator('#note')).toHaveValue('Private experiment note');
  expect(page.url()).not.toContain('Private');
  await page.locator('#compare').click();
  await expect(page.locator('.at-pair')).toBeHidden();
  expect(errors).toEqual([]);
});

test('Atlas discovery and study pages fit both sides of the navigation breakpoint', async ({ page },info) => {
  const widths = {desktop:[1100,1440],tablet:[820,1099],mobile:[320,390]}[info.project.name];
  for (const url of ['/', '/explore/', '/learn/', '/notebook/', '/settings/', '/study/?lab=physica/projectile&mode=explore&compare=1']) {
    await page.goto(url);
    if (url.startsWith('/study/')) await expect(page.locator('.at-tuning')).toBeVisible();
    if (url==='/notebook/') {
      const starters = page.locator('.at-start img');
      await expect(starters).toHaveCount(3);
      await starters.first().scrollIntoViewIfNeeded();
      await expect.poll(() => starters.evaluateAll(images => images.every(img => img.naturalWidth>0))).toBe(true);
    }
    for (const width of widths) {
      await page.setViewportSize({width,height:870});
      await page.evaluate(() => document.fonts.ready);
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect.soft(extra, url + ' at ' + width).toBeLessThanOrEqual(1);
    }
  }
});

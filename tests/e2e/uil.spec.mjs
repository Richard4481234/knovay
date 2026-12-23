// UIL Practice (uil.knovay.com, served from the sibling repository): the practice itself keeps working after the
// Milestone 1.6 layout-shift fixes, and the page no longer moves while it loads.
//   • the start page lists every contest from the first paint, remembers the level (high school / grades 2–8)
//   • a contest page opens on the right view for its address (#test-guide, #mock), answers are graded,
//     the totals count them, and a timed mock test starts
//   • layout shift while loading stays at or below 0.1 (the target set for Milestone 1.6)
import { test, expect, hasProducts } from './fixtures.mjs';

test.skip(!hasProducts, 'needs the four lab repositories next to this one');

async function watchShifts(page) {
  await page.addInitScript(() => {
    window.__cls = 0;
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__cls += e.value; })
      .observe({ type: 'layout-shift', buffered: true });
  });
}

test.describe('UIL Practice start page', () => {
  test('every contest card is in place, the level tabs switch, and loading moves nothing', async ({ page }) => {
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await watchShifts(page);
    await page.goto('https://uil.knovay.com/');
    await expect(page.locator('#cards article.contest')).toHaveCount(17);
    await expect(page.locator('#cards a.btn.pri').first()).toHaveAttribute('href', 'number-sense/');
    await expect(page.locator('#offline summary h2')).toHaveText('Practice offline');
    await page.waitForTimeout(1500);
    expect(await page.evaluate(() => window.__cls)).toBeLessThanOrEqual(0.1);
    await page.locator('#tab-ap').click();
    await expect(page.locator('#grades-2-8')).toBeVisible();
    await expect(page.locator('#high-school')).toBeHidden();
    await expect(page.locator('#cards-ap article.contest').first()).toBeVisible();
    expect(errors).toEqual([]);
  });

  test('a remembered grades 2–8 level is shown from the first paint', async ({ page }) => {
    await page.addInitScript(() => { try { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('uil-level', 'ap'); sessionStorage.setItem('seeded', '1'); } } catch (e) {} });
    await watchShifts(page);
    await page.goto('https://uil.knovay.com/');
    await expect(page.locator('#grades-2-8')).toBeVisible();
    await expect(page.locator('#tab-ap')).toHaveAttribute('aria-selected', 'true');
    await page.waitForTimeout(1000);
    expect(await page.evaluate(() => window.__cls)).toBeLessThanOrEqual(0.1);
  });
});

test('UIL post-generation check: every Knovay change is in place and the first-paint cards match what the page draws', async ({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'one run is enough: the check opens its own browser');
  const { execFileSync } = await import('node:child_process');
  const path = await import('node:path');
  const { fileURLToPath } = await import('node:url');
  const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
  let out = '', code = 0;
  try { out = execFileSync(process.execPath, [path.join(root, 'tools/uil/postgen.mjs'), path.join(root, '..', 'uil'), '--check'], { encoding: 'utf8', timeout: 60_000 }); }
  catch (e) { out = (e.stdout || '') + (e.stderr || ''); code = e.status; }
  expect(code, out).toBe(0);
});

test.describe('UIL Practice contest page', () => {
  test('practice by topic: an answer is graded and counted', async ({ page }) => {
    const errors = []; page.on('pageerror', (e) => errors.push(e.message));
    await watchShifts(page);
    await page.goto('https://uil.knovay.com/mathematics/');
    await expect(page.locator('body')).toHaveAttribute('data-v', 'home');
    await page.waitForTimeout(1200);
    expect(await page.evaluate(() => window.__cls)).toBeLessThanOrEqual(0.1);
    await page.locator('.kvp-it[data-a="topic"]').first().click();
    await expect(page.locator('body')).toHaveAttribute('data-v', 'practice');
    await expect(page.locator('#prob .opt')).toHaveCount(5);
    await page.locator('#prob .opt').first().click();
    await expect(page.locator('#fb')).not.toBeEmpty();
    await page.locator('#navPractice').click();
    await expect(page.locator('#sAns')).toHaveText('1');
    expect(errors).toEqual([]);
  });

  test('the address picks the view: #test-guide opens the guide, #mock the mock test', async ({ page }) => {
    await page.goto('https://uil.knovay.com/number-sense/#test-guide');
    await expect(page.locator('#guide')).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-v', 'guide');
    await page.goto('https://uil.knovay.com/number-sense/#mock');
    await expect(page.locator('#mockset')).toBeVisible();
    await expect(page.locator('body')).toHaveAttribute('data-v', 'mockset');
  });

  test('loading moves nothing on representative contest pages', async ({ page }) => {
    for (const path of ['number-sense/', 'calculator-applications/', 'science/', 'aplus-number-sense/', 'aplus-creative-writing/']) {
      await watchShifts(page);
      await page.goto('https://uil.knovay.com/' + path);
      await page.waitForTimeout(1200);
      const cls = await page.evaluate(() => window.__cls);
      expect(cls, path).toBeLessThanOrEqual(0.1);
    }
  });
});

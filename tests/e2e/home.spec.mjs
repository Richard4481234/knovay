// Milestone 1.6 (Proposal C): the shared navy header with its Labs menu, the homepage's one-demo-at-a-time hero, the
// feedback invitation, and responsive layout at the eight widths the design was checked at.
import { test, expect, registry, curation } from './fixtures.mjs';

const WIDTHS = [320, 360, 390, 430, 768, 1024, 1440, 1920];
const PAGES = ['/', '/explore/', '/subjects/', '/subjects/mechanics/', '/about/', '/about/technology/'];

test.describe('header', () => {
  test('the Labs menu opens, lists all six products and both Calculo labs, closes on Escape and returns focus', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'the menu is a dropdown on desktop; on small screens the labs are listed in the open menu');
    await page.goto('/');
    const btn = page.locator('.kv-labsmenu-btn');
    await expect(btn).toHaveAttribute('aria-expanded', 'false');
    await btn.focus(); await page.keyboard.press('Enter');
    await expect(btn).toHaveAttribute('aria-expanded', 'true');
    const list = page.locator('#kv-labs-list');
    await expect(list.getByRole('link')).toHaveCount(8);
    for (const n of ['GeoProof', 'Physica', 'Calculo', 'Calculo 3D', 'Differential Equations', 'UIL Practice', 'Math Games']) await expect(list).toContainText(n);
    await page.keyboard.press('Tab');
    await expect(list.getByRole('link').first()).toBeFocused();
    await page.keyboard.press('Escape');
    await expect(list).toBeHidden();
    await expect(btn).toBeFocused();
  });

  test('tabbing out of the open Labs menu closes it', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'the dropdown exists only on desktop; on small screens the labs are in the open menu');
    await page.goto('/');
    await page.locator('.kv-labsmenu-btn').click();
    await page.locator('#kv-labs-list a').last().focus();
    await page.keyboard.press('Tab');
    await expect(page.locator('#kv-labs-list')).toBeHidden();
  });

  test('on small screens the menu shows every destination, labs and Settings included', async ({ page }, info) => {
    test.skip(info.project.name === 'desktop', 'the menu button only shows on tablet and phone sizes');
    await page.goto('/');
    await page.locator('.kv-menubtn').click();
    const nav = page.locator('#kv-nav');
    for (const n of ['Explore', 'Subjects', 'Guided paths', 'Teachers', 'About', 'GeoProof', 'Physica', 'Calculo', 'Calculo 3D', 'Differential Equations', 'UIL Practice', 'Math Games']) await expect(nav.getByRole('link', { name: new RegExp(n) }).first()).toBeVisible();
    if (page.viewportSize().width <= 520) await expect(nav.getByRole('link', { name: 'Settings' })).toBeVisible();
  });

  test('the same header is on every generated page, with the current section marked', async ({ page }) => {
    for (const [url, label] of [['/explore/', 'Explore'], ['/subjects/', 'Subjects'], ['/about/', 'About'], ['/about/technology/', 'About']]) {
      await page.goto(url);
      await expect(page.locator('header.kv-header--platform')).toHaveCount(1);
      await expect(page.locator(`#kv-nav a[aria-current="page"]`)).toHaveText(label);
    }
  });
});

test.describe('homepage', () => {
  test('the hero shows one demonstration at a time, switched by its tabs', async ({ page }) => {
    await page.goto('/');
    const panels = page.locator('#lab [role="tabpanel"]');
    await expect(panels).toHaveCount(3);
    await expect(page.locator('#lab [role="tabpanel"]:visible')).toHaveCount(1);
    await page.locator('#tab-calc').click();
    await expect(page.locator('#panel-calc')).toBeVisible();
    await expect(page.locator('#panel-geo')).toBeHidden();
    await expect(page.locator('#lab-cap a:visible')).toHaveAttribute('href', 'https://calculo.knovay.com/area_riemann.html');
    await page.locator('#tab-calc').press('ArrowRight');
    await expect(page.locator('#panel-phys')).toBeVisible();
  });

  test('the calls to action go where they say', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('link', { name: 'Explore Simulations' })).toHaveAttribute('href', '/explore/?type=simulation');
    await expect(page.getByRole('link', { name: 'Browse Subjects' })).toHaveAttribute('href', '/subjects/');
  });

  test('every lab panel links to its lab and to real resources', async ({ page }) => {
    await page.goto('/');
    for (const p of ['geoproof', 'physica', 'calculo', 'games', 'uil']) {
      const panel = page.locator(`.kv-labpanel[data-product="${p}"]`);
      await expect(panel.locator('.kv-labpanel-main')).toHaveAttribute('href', registry.products[p].home);
      const ex = panel.locator('.kv-labpanel-ex a');
      expect(await ex.count()).toBeGreaterThanOrEqual(2);
      for (const href of await ex.evaluateAll((as) => as.map((a) => a.href))) expect(registry.items.some((i) => i.url === href), href).toBe(true);
      await expect(ex.first()).toBeVisible();   // nothing hidden behind a carousel, at any width
    }
  });

  test('flagship cards: preview, level, concepts, and a working "Behind the mathematics" link', async ({ page }) => {
    await page.goto('/');
    const cards = page.locator('.kv-flagship');
    await expect(cards).toHaveCount(curation.flagships.length);
    await expect(cards.first()).toContainText('Introductory');
    const behind = page.locator('.kv-behind');
    expect(await behind.count()).toBe(curation.flagships.filter((f) => f.behind).length);
    for (const href of await behind.evaluateAll((as) => as.map((a) => a.getAttribute('href')))) {
      const id = href.split('#')[1];
      await page.goto(href);
      await expect(page.locator(`article#${id}`)).toBeVisible();
      await page.goBack();
    }
  });

  test('the feedback invitation opens into the form by click, by keyboard and from a #feedback link', async ({ page }) => {
    await page.goto('/');
    const box = page.locator('#feedback-box');
    await expect(page.locator('#kvs-form')).toBeHidden();
    await box.locator('summary').focus(); await page.keyboard.press('Enter');
    await expect(page.locator('#kvs-form')).toBeVisible();
    await box.locator('summary').click();
    await expect(page.locator('#kvs-form')).toBeHidden();
    await page.goto('/#feedback');
    await expect(page.locator('#kvs-rate')).toBeVisible();
    await page.goto('/about/');
    await page.locator('footer').getByRole('link', { name: 'Feedback' }).click();
    await expect(page.locator('#kvs-rate')).toBeVisible();
  });
});

test.describe('responsive layout', () => {
  test('no page scrolls sideways at any of the eight checked widths', async ({ page }, info) => {
    test.skip(info.project.name !== 'desktop', 'one project is enough: the widths are set here');
    test.setTimeout(120000);
    const bad = [];
    for (const w of WIDTHS) {
      await page.setViewportSize({ width: w, height: 900 });
      for (const url of PAGES) {
        await page.goto(url);
        const sw = await page.evaluate(() => document.documentElement.scrollWidth);
        if (sw > w) bad.push(`${url} at ${w}px: ${sw}px wide`);
      }
    }
    expect(bad).toEqual([]);
  });

  test('touch targets in the header and lab panels are at least 40 px tall on phones', async ({ page }, info) => {
    test.skip(info.project.name !== 'mobile', 'touch-target sizes are checked at phone size');
    await page.goto('/');
    const small = await page.evaluate(() => [...document.querySelectorAll('.kv-header .kv-iconbtn, .kv-hero-cta .kv-btn, .kv-figure-tabs button, .kv-fbbox summary')]
      .filter((e) => e.offsetParent).map((e) => [e.className || e.tagName, Math.round(e.getBoundingClientRect().height)]).filter(([, h]) => h < 40));
    expect(small).toEqual([]);
  });
});

// The labs themselves (served from the sibling repositories): controls, keyboard use, resilience when Firebase is
// unreachable, Math Games and UIL Practice, 3-D pages, and automated accessibility of a sample of lab pages in
// light and dark themes. Skips when the lab repositories are not checked out next to this one.
import { test, expect, hasProducts } from './fixtures.mjs';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

test.skip(!hasProducts, 'needs the four lab repositories next to this one');
const desktopOnly = ({ isMobile }) => isMobile;

test.describe('lab controls', () => {
  test.skip(desktopOnly, 'desktop is enough for control semantics');

  test('Physica sliders say their unit, and the spoken value follows the slider', async ({ page }) => {
    await page.goto('https://physica.knovay.com/projectile_simulator.html');
    const v0 = page.locator('#v0');
    await expect(v0).toHaveAttribute('aria-label', 'Initial velocity, meters per second');
    await v0.focus();
    await page.keyboard.press('ArrowRight');
    await expect(v0).toHaveAttribute('aria-valuetext', /^\d+(\.\d+)? meters per second$/);
  });

  test('GeoProof diagram is reachable and operable from the keyboard', async ({ page }) => {
    await page.goto('https://geoproof.knovay.com/LawOfCosines-Visual.html');
    const group = page.locator('svg[role="group"]').first();
    await expect(group).toHaveAttribute('aria-label', /arrow keys/);
    await expect(page.locator('svg[aria-hidden="true"] .handle')).toHaveCount(0);
    const before = await page.locator('#cos-detail').textContent();
    await page.locator('#handle-A').focus();
    for (let i = 0; i < 6; i++) await page.keyboard.press('ArrowLeft');
    await expect(page.locator('#cos-detail')).not.toHaveText(before);
  });

  test('ε–δ: the reported largest δ really works (x², c = 1, ε = 0.6)', async ({ page }) => {
    await page.goto('https://calculo.knovay.com/epsilon_delta.html');
    await page.locator('#auto').click();
    await expect(page.locator('#delta')).toHaveValue('0.26');   // exact largest δ is 0.2649; 0.265 would fail
  });

  test('3-D pages use the self-hosted three.js and draw (or explain why not)', async ({ page, blocked }) => {
    await page.goto('https://geoproof.knovay.com/PlatonicSolids-Visual.html');
    await page.waitForTimeout(500);
    expect(blocked.filter((u) => /cdnjs|three/.test(u))).toEqual([]);
    const drawn = await page.locator('canvas').count(), fallback = await page.locator('.gp-fallback').count();
    expect(drawn + fallback).toBeGreaterThan(0);
    expect(await page.evaluate(() => !!window.THREE && window.THREE.REVISION)).toBe('128');
  });
});

test.describe('resilience', () => {
  test.skip(desktopOnly, 'Firebase resilience does not depend on the viewport; runs on desktop');
  test('Physica works when Firebase cannot load: light theme, Labs menu, copy link', async ({ page, blocked }) => {
    await page.goto('https://physica.knovay.com/projectile_simulator.html');
    await page.waitForLoadState('networkidle');
    expect(blocked.some((u) => /gstatic\.com\/firebasejs/.test(u))).toBe(true);   // Firebase was blocked
    await expect(page.locator('.pxa-sw-btn')).toBeVisible();
    await expect(page.locator('.pxa-copy')).toBeVisible();
    const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
    // CI also runs against Physica main when the matching branch is absent.
    if(await page.locator('#aw-data').count()){
      expect(bg).toBe('rgb(251, 252, 254)'); // Atlas paper
      await expect(page.locator('.aw-focus')).toHaveCSS('color','rgb(11, 35, 69)');
      await expect(page.locator('.aw-focus')).toHaveCSS('background-color','rgb(255, 255, 255)');
    }else expect(bg).toBe('rgb(243, 246, 251)'); // --exp-bg before Atlas
  });
});

test.describe('Math Games', () => {
  test('deep links open the game; pegs and cells have names', async ({ page }) => {
    await page.goto('/games/#hanoi');
    const peg = page.locator('.hn-peg').first();
    await expect(peg).toHaveAttribute('aria-label', /^left peg: disks [\d ]+ \(bottom to top\), top disk \d+$/);
    await page.goto('/games/#mines');
    await expect(page.locator('.mn-board')).toHaveAttribute('role', 'group');
    await expect(page.locator('.mn-cell').first()).toHaveAttribute('aria-label', /^Row 1, column 1: /);
  });
  test('the page is visible after load (font gate releases)', async ({ page }) => {
    await page.goto('/games/');
    await expect(page.locator('html')).not.toHaveClass(/kv-fonts-pending/, { timeout: 2000 });
    await expect(page.locator('body')).toBeVisible();
  });
});

test.describe('UIL Practice', () => {
  test('a contest page loads with the Knovay labs menu and report button', async ({ page, errors }, info) => {
    await page.goto('https://uil.knovay.com/number-sense/');
    await expect(page).toHaveTitle(/Number Sense/);
    await expect(page.locator('#uxsw')).toBeAttached();
    if (!info.project.use.isMobile) await expect(page.locator('#kv-report-btn')).toBeVisible();
    expect(errors).toEqual([]);
  });
});

// Automated accessibility of a sample of lab pages, both themes (the full 252-page sweep is in the milestone report).
const SAMPLE = [
  'https://geoproof.knovay.com/LawOfCosines-Visual.html', 'https://geoproof.knovay.com/StarAngleSum-Visual.html',
  'https://geoproof.knovay.com/ArchimedesRatio-Visual.html', 'https://geoproof.knovay.com/paths.html',
  'https://physica.knovay.com/projectile_simulator.html', 'https://physica.knovay.com/orbital_simulator.html',
  'https://calculo.knovay.com/epsilon_delta.html', 'https://calculo.knovay.com/newtons_method.html',
  '/games/#hanoi', '/games/#mines', '/games/#equation', 'https://uil.knovay.com/number-sense/',
];
for (const theme of ['light', 'dark']) {
  test.describe(`lab pages, ${theme} theme`, () => {
    test.skip(desktopOnly, 'desktop matrix');
    test.use({ bypassCSP: true });
    for (const url of SAMPLE) {
      test(`no serious or critical violations: ${url.replace(/^https:\/\//, '')}`, async ({ page, context }) => {
        if (theme === 'dark') await context.addCookies([{ name: 'kv_look', value: 'dark', domain: '.knovay.com', path: '/', secure: true, sameSite: 'Lax' }]);
        await page.goto(url); await page.waitForTimeout(500);
        await page.addScriptTag({ content: AXE });
        const v = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations
          .filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => ({ id: x.id, nodes: x.nodes.map((n) => n.target.join(' ')).slice(0, 4) })));
        expect(v, JSON.stringify(v, null, 1)).toEqual([]);
      });
    }
  });
}

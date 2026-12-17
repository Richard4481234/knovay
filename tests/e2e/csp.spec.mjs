// Content Security Policy on the generated platform pages (Explore, subject and lesson pages): the pages must work with
// it — search, filters, theme, the issue-report dialog sending through Firebase — and the policy must not be
// violated. The homepage carries AdSense and has no policy yet (docs/SECURITY.md explains why).
import { test, expect, ROOT } from './fixtures.mjs';
import fs from 'node:fs';
import path from 'node:path';

const MOCK = path.join(ROOT, 'tests/fixtures/firebase-mock');
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';
const PAGES = ['/explore/', '/subjects/', '/subjects/geometry/', '/subjects/mechanics/', '/learn/', '/learn/pythagorean-theorem/', '/learn/projectile-motion/#experiment', '/learn/riemann-sums/#explore', '/linear-algebra/', '/linear-algebra/matrix-transformations/', '/linear-algebra/vectors-span/', '/linear-algebra/row-reduction/', '/learn/matrices-as-transformations/#explore', '/linear-algebra/fundamental-subspaces/', '/linear-algebra/eigenvalues-eigenvectors/', '/linear-algebra/composition-inverses/', '/linear-algebra/change-of-basis/', '/learn/where-does-the-dimension-go/#explore', '/learn/discover-an-eigenvector/#explore', '/learn/does-order-matter/#explore', '/learn/a-new-coordinate-system/#explore'];

test.describe('Content Security Policy', () => {
  test.skip(({ isMobile }) => isMobile, 'policy behaviour does not depend on the viewport');
  test.beforeEach(async ({ context, page }) => {
    await context.route(SDK + '*', (route) => route.fulfill({ body: fs.readFileSync(path.join(MOCK, path.basename(new URL(route.request().url()).pathname))), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }));
    await page.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(e.violatedDirective + ' ' + e.blockedURI)); });
  });

  for (const url of PAGES) {
    test(`${url} declares the policy and loads without violations`, async ({ page, errors }) => {
      await page.goto(url);
      const csp = await page.locator('meta[http-equiv="Content-Security-Policy"]').getAttribute('content');
      expect(csp).toContain("default-src 'self'");
      expect(csp).toContain("object-src 'none'");
      expect(csp).not.toContain("'unsafe-eval'");
      expect(csp).not.toMatch(/script-src[^;]*'unsafe-inline'/);
      await page.waitForLoadState('networkidle');
      expect(await page.evaluate(() => window.__csp)).toEqual([]);
      expect(errors).toEqual([]);
    });
  }

  test('search, filters, theme switch and an issue report all work under the policy', async ({ page, errors }) => {
    await page.goto('/explore/?q=pendulum');
    await expect(page.locator('[data-kv-status]')).toContainText(/for “pendulum”/);
    await expect(page.locator('[data-kv-results] .kv-card').first()).toContainText(/pendulum/i);
    await page.locator('#kv-q').fill('law of cosines');
    await expect(page.locator('[data-kv-results] .kv-card').first()).toContainText(/cosines/i);
    const toggle = page.locator('[data-kv-theme]').first();
    if (await toggle.isVisible()) await toggle.click();
    await page.locator('footer [data-kv-report]').click();
    await page.locator('#kv-msg').fill('CSP test report');
    await page.locator('.kv-rsend').click();
    await expect(page.locator('#kv-report-h')).toHaveText('Report sent');
    expect(await page.evaluate(() => (window.__fsCalls || []).filter((c) => c.fn === 'addDoc').length)).toBe(1);
    expect(await page.evaluate(() => window.__csp)).toEqual([]);
    expect(errors).toEqual([]);
  });

  test('the policy blocks an injected inline script (it is enforced, not decorative)', async ({ page }) => {
    await page.goto('/explore/');
    const ran = await page.evaluate(() => new Promise((resolve) => {
      window.__injected = false;
      const s = document.createElement('script'); s.textContent = 'window.__injected = true'; document.body.appendChild(s);
      setTimeout(() => resolve(window.__injected), 50);
    }));
    expect(ran).toBe(false);
    expect((await page.evaluate(() => window.__csp)).some((v) => /^script-src/.test(v))).toBe(true);
  });
});

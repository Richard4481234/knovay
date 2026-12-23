// Visual regression: compares key pages with the reference screenshots in tests/e2e/__screenshots__.
// After an intended design change, refresh them with: npm run test:visual:update
import { test, expect, desktopReference } from './fixtures.mjs';
const SHOTS = [['home', '/'], ['explore', '/explore/'], ['subjects', '/subjects/'], ['subject-mechanics', '/subjects/mechanics/']];
for (const [name, url] of SHOTS) {
  test(`looks right: ${name}`, async ({ page }) => {
    await page.goto(url);
    await page.evaluate(() => document.fonts.ready);
    await expect(page).toHaveScreenshot(desktopReference(`${name}.png`), { mask: [page.locator('#daily-date')], fullPage: false });
  });
}
test('looks right: dark homepage', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/'); await page.evaluate(() => document.fonts.ready);
  await expect(page).toHaveScreenshot(desktopReference('home-dark.png'), { fullPage: false });
});

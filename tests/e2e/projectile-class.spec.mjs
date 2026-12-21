import { test, expect } from './fixtures.mjs';

test('AP Physics 1 opens a 30 and 60 degree pair and keeps a launch edited by the student',async({page,errors})=>{
  await page.goto('/courses/ap-physics-1/');
  await page.locator('.ks-unit[href*="physica/projectile&"]').first().click();
  await page.locator('#compare').click();
  await expect(page.frameLocator('#ks-left iframe').locator('#aNum')).toHaveValue('30');
  await expect(page.frameLocator('#ks-right iframe').locator('#aNum')).toHaveValue('60');
  await page.frameLocator('#ks-left iframe').locator('#hNum').fill('10');
  await expect(page.locator('#flights tbody tr').first()).toContainText('48.0 m');
  await page.locator('#save').click();
  await page.goto('/notebook/');
  await page.locator('#ks-app h2 a').first().click();
  await expect(page.frameLocator('#ks-left iframe').locator('#hNum')).toHaveValue('10');
  expect(errors).toEqual([]);
});

test('teacher preset produces five blank rows, a separate key and a downloadable file',async({page,errors})=>{
  await page.goto('/teachers/');
  await page.locator('#load-angles').click();
  await expect(page.locator('#sheet tbody tr')).toHaveCount(5);
  await expect(page.locator('#sheet')).not.toContainText('40.4');
  await expect(page.locator('#key')).toBeHidden();
  await expect(page.locator('#key')).toContainText('40.4');
  await expect(page.locator('#sheet-link')).toHaveAttribute('href',await page.locator('#try-task').getAttribute('href'));
  await page.locator('#task').fill('Compare <b>two trials</b>.');
  await expect(page.locator('#sheet .pc-question b')).toHaveCount(0);
  const got=page.waitForEvent('download');
  await page.locator('#offline').click();
  expect((await got).suggestedFilename()).toBe('Knovay-Projectile-Lab.html');
  expect(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)).toBeLessThanOrEqual(0);
  await page.locator('#speed').fill('25');
  await expect(page.locator('#offline')).toBeHidden();
  await expect(page.locator('#sheet tbody tr')).toHaveCount(2);
  await page.locator('#pick').selectOption('geoproof/pythagorean-theorem');
  await expect(page.locator('#angle-kit')).toBeHidden();
  expect(errors).toEqual([]);
});

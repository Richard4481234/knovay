import { test, expect } from './fixtures.mjs';

// An error can bypass the worker altogether. That must retire the old calculation too.
for (const slug of ['double-integrals-volume', 'iterated-integrals', 'polar-double-integrals',
  'triple-integrals', 'cylindrical-spherical-integrals', 'jacobian-transformations', 'mass-centre-of-mass']) {
  test(slug + ' retires stale answers and recovers after invalid edits', async ({ page, errors }) => {
    await page.goto('/calculo-3d/' + slug + '/?renderer=canvas');
    const result = page.locator('#c3-int, #c3-M, #c3-fint').first();
    const idle = () => expect(page.locator('html')).not.toHaveAttribute('data-c3-busy', '');
    await expect(result).not.toBeEmpty({timeout:15000});
    await idle();
    const answer = await result.textContent();
    const inputs = slug === 'jacobian-transformations' ? ['#c3-x','#c3-f'] :
      ['#c3-f', slug === 'double-integrals-volume' ? '#c3-a' : '.c3-bound'];
    for (const selector of inputs) {
      const field = page.locator(selector).first();
      const old = await field.inputValue();
      await field.fill('sin(');
      await field.blur();
      await expect(result).not.toBeVisible();
      await idle();
      await expect(page.locator('#c3-status')).toContainText('Results are hidden');
      await field.fill(old);
      await field.blur();
      await expect(result).toBeVisible();
      await expect(result).toHaveText(answer,{timeout:15000});
      await idle();
    }
    expect(errors).toEqual([]);
  });
}

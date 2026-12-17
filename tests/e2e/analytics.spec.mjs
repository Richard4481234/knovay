// Privacy-first analytics on Explore: off by default; in debug mode, searches and selections are recorded as
// counts and buckets only (never the words typed), and nothing is sent over the network either way.
import { test, expect } from './fixtures.mjs';

test.describe('analytics foundation', () => {
  test.skip(({ isMobile }) => isMobile, 'behaviour does not depend on the viewport');

  test('off by default: no events kept, no requests', async ({ page, blocked }) => {
    await page.goto('/explore/');
    await page.locator('#kv-q').fill('pendulum');
    await page.waitForTimeout(1600);
    expect(await page.evaluate(() => [window.kvTrack.mode(), window.__kvEvents.length])).toEqual(['off', 0]);
    expect(blocked.filter((u) => !/fonts|gstatic|googlesyndication/.test(u))).toEqual([]);
  });

  // The topic a search is about is reported as an id, never as words: from the subject being filtered on, or from a
  // topic Knovay knows is planned and does not have yet.
  test('debug mode: a topic is reported as its id, and a planned topic as planned', async ({ page }) => {
    await page.goto('/explore/?subject=multivariable-calculus&kv-analytics=debug');
    await page.locator('#kv-q').fill('surface integrals');
    await page.waitForTimeout(1600);
    const filtered = await page.evaluate(() => window.__kvEvents);
    expect(JSON.stringify(filtered)).not.toMatch(/surface integrals/i);
    expect(filtered.find((e) => e.event === 'search_performed').props).toMatchObject({ surface: 'explore', topic: 'multivariable-calculus' });

    await page.goto('/explore/?kv-analytics=debug');
    await page.locator('#kv-q').fill('box plot histogram');   // a planned topic: Knovay has nothing at all for it yet
    await page.waitForTimeout(1600);
    const none = await page.evaluate(() => window.__kvEvents);
    expect(JSON.stringify(none)).not.toMatch(/box|plot|histogram/i);
    expect(none.find((e) => e.event === 'search_no_results').props).toMatchObject({ surface: 'explore', planned: true });
  });

  test('debug mode: search and selection recorded without the query text', async ({ page, blocked }) => {
    await page.goto('/explore/?kv-analytics=debug');
    await page.locator('#kv-q').fill('stokes theorem flux');   // available since Milestone 3D, so no topic is recorded
    await page.waitForTimeout(1600);
    await page.locator('#kv-q').fill('pendulum');
    await page.waitForTimeout(1600);
    await page.evaluate(() => document.addEventListener('click', (e) => e.preventDefault()));   // stay on the page
    await page.locator('[data-kv-results] .kv-card a').first().click();
    const ev = await page.evaluate(() => window.__kvEvents);
    // the words typed never appear (a selected resource's own id may, e.g. physica/pendulum)
    const json = JSON.stringify(ev.map((e) => ({ ...e, props: { ...e.props, resource: undefined } })));
    expect(json).not.toMatch(/stokes|theorem|flux|pendulum/i);
    const searches = ev.filter((e) => e.event === 'search_performed');
    expect(searches).toHaveLength(2);
    expect(searches[0].props).toMatchObject({ surface: 'explore', length: '11-25' });
    expect(searches[1].props).toMatchObject({ surface: 'explore', length: '4-10' });
    expect(searches.every((e) => /^(\d+-\d+|>\d+)$/.test(e.props.results))).toBe(true);
    expect(ev.find((e) => e.event === 'result_selected').props).toMatchObject({ surface: 'explore', rank: '0-1' });
    expect(ev.find((e) => e.event === 'result_selected').props.resource).toMatch(/^[a-z]+\/[a-z0-9-]+$/);
    expect(blocked.filter((u) => !/fonts|gstatic|googlesyndication/.test(u))).toEqual([]);
  });
});

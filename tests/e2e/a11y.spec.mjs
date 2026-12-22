// Automated WCAG 2.2 AA checks (axe-core) on every new page, in light and dark themes.
// Automated checks find only part of the issues; see docs/TESTING.md for the manual keyboard checklist.
import { test, expect } from './fixtures.mjs';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
// axe is injected as an inline script, which the pages' Content Security Policy rightly blocks; the policy itself is
// tested in csp.spec.mjs, so the audit runs with CSP bypassed.
test.use({ bypassCSP: true });
const PAGES = ['/', '/dashboard/', '/explore/', '/explore/?q=electric+field', '/explore/?q=eigenvectors', '/subjects/', '/subjects/geometry/', '/subjects/academic-competitions/', '/about/', '/about/technology/'];

for (const scheme of ['light', 'dark']) {
  test.describe(`${scheme} theme`, () => {
    test.use({ colorScheme: scheme });
    for (const url of PAGES) {
      test(`no serious or critical violations on ${url}`, async ({ page }, info) => {
        test.skip(info.project.name !== 'desktop' && url !== '/' && !url.startsWith('/about/'), 'full matrix on desktop; the homepage and About pages on every size (the About diagram scrolls on phones)');
        await page.goto(url); await page.waitForTimeout(300);
        await page.addScriptTag({ content: AXE });
        const v = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations
          .map((x) => ({ id: x.id, impact: x.impact, nodes: x.nodes.map((n) => n.target.join(' ')).slice(0, 5) })));
        const bad = v.filter((x) => x.impact === 'serious' || x.impact === 'critical');
        expect(bad, JSON.stringify(bad, null, 1)).toEqual([]);
      });
    }
  });
}

test('each lab tab panel passes too', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'the hidden tab panels are checked once, on desktop; the homepage itself is checked at every size');
  await page.goto('/');
  for (const tab of ['#tab-calc', '#tab-phys']) {
    await page.locator(tab).click();
    await page.addScriptTag({ content: AXE });
    const v = await page.evaluate(async () => (await axe.run('#lab', { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag22aa'] } })).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => x.id));
    expect(v, tab).toEqual([]);
  }
});

test('focus is always visible when tabbing through the homepage header', async ({ page }, info) => {
  test.skip(info.project.name !== 'desktop', 'tabbing through the header is a desktop interaction');
  await page.goto('/');
  for (let i = 0; i < 14; i++) {
    await page.keyboard.press('Tab');
    const ok = await page.evaluate(() => { const e = document.activeElement; if (!e || e === document.body) return true; const cs = getComputedStyle(e); const box = e.closest('.kv-search-box'); /* the search field shows focus on its whole box (focus-within) */ return cs.outlineStyle !== 'none' && parseFloat(cs.outlineWidth) >= 2 || cs.boxShadow !== 'none' || !!(box && getComputedStyle(box).boxShadow !== 'none'); });
    expect(ok, `tab stop ${i + 1}`).toBe(true);
  }
});

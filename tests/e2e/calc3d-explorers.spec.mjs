// Milestones 3A, 3B and 3C: the twenty-two Calculo 3D explorers and the activities; the 3B- and 3C-specific
// behaviour is in calc3d-3b.spec.mjs and calc3d-3c.spec.mjs. WebGL in a test browser is software rendering: these tests check behaviour, not speed.
import { test, expect } from './fixtures.mjs';
import fs from 'node:fs';
import { createRequire } from 'node:module';

const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const LAB = JSON.parse(fs.readFileSync(new URL('../../content/calculo-3d/lab.json', import.meta.url), 'utf8'));
const SLUGS = LAB.explorers.map((e) => e.slug);
const ACTIVITIES = ['read-the-mountain', 'ride-the-helix', 'walk-uphill-fastest', 'is-it-a-saddle', 'best-box-on-a-budget', 'turn-the-order-around', 'unwrap-the-disc', 'where-does-the-fluid-go', 'does-the-path-matter', 'the-boundary-tells-the-story'].map((s) => `/learn/${s}/`);
const url = (p, r) => `/calculo-3d/${p}/${r ? `?renderer=${r}` : ''}`;
test.use({ launchOptions: { args: ['--disable-background-networking', '--no-proxy-server', '--enable-unsafe-swiftshader'] } });

async function ready(page) {
  await page.waitForFunction(() => window.kvView3d && window.kvView3d.stats.frames > 0, null, { timeout: 20000 });
  return page.evaluate(() => window.kvView3d.info());
}
const storageKeys = (page) => page.evaluate(() => Object.keys(localStorage).sort());

test('the lab has exactly the explorers A1–A8, B1–B7, C1–C7 and the 3D ones so far, in pathway order', () => {
  expect(SLUGS).toEqual(['coordinates-distance', 'functions-of-two-variables', 'traces-quadrics', 'contour-maps', 'space-curves', 'tangents-arc-length', 'velocity-curvature', 'cylindrical-spherical',
    'partial-derivatives', 'tangent-planes', 'gradient-directional', 'multivariable-chain-rule', 'hessian-critical-points', 'extreme-values', 'lagrange-multipliers',
    'double-integrals-volume', 'iterated-integrals', 'polar-double-integrals', 'triple-integrals', 'cylindrical-spherical-integrals', 'jacobian-transformations', 'mass-centre-of-mass',
    'vector-fields', 'line-integrals', 'conservative-fields', 'greens-theorem', 'parametric-surfaces', 'surface-integrals', 'stokes-theorem', 'divergence-theorem']);
  expect(LAB.pathway.map((p) => p.explorer)).toEqual(SLUGS);
  expect(LAB.pages.visibility).toBe('public');   // release candidate
});

// Some explorers draw flat maps (SVG) and no 3D view: C6, and the two plane pages of Milestone 3D. Each is checked
// once, without a backend, on the map it actually has.
const FLAT = { 'jacobian-transformations': ['#c3-dom', '#c3-img'], 'conservative-fields': ['#c3-map'], 'greens-theorem': ['#c3-map'] };
for (const [slug, maps] of Object.entries(FLAT)) {
  test(`${slug} (flat maps): draws its maps, fills its readouts and descriptions, no errors`, async ({ page, errors, blocked }) => {
    await page.goto(url(slug));
    await expect(page.locator('.c3-readouts dd').first()).not.toBeEmpty({ timeout: 20000 });
    for (const id of maps) expect(await page.locator(`${id} path, ${id} polygon, ${id} polyline, ${id} circle`).count(), id).toBeGreaterThan(0);
    for (const id of maps) await expect(page.locator(`${id.replace('#c3-', '#c3-')}-d`).or(page.locator('#c3-map-d'))).not.toBeEmpty();
    await expect(page.locator('.la-devnote')).toHaveCount(0);
    await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
    expect(errors).toEqual([]); expect(blocked).toEqual([]);
  });
}
for (const backend of ['ogl', 'canvas']) {
  for (const slug of SLUGS.filter((s) => !(s in FLAT))) {
    test(`${slug} (${backend}): draws, fills its readouts and description, no errors`, async ({ page, errors, blocked }, info) => {
      test.skip(info.project.name !== 'desktop' && backend === 'canvas', 'the fallback on desktop only');
      await page.goto(url(slug, backend === 'canvas' ? 'canvas' : null));
      const i = await ready(page);
      test.skip(backend === 'ogl' && i.backend === 'canvas', `WebGL is not available in this browser (${JSON.stringify(i)})`);
      info.annotations.push({ type: 'renderer', description: `${i.backend} / WebGL ${i.webgl} / ${i.renderer}` });
      expect(i.backend).toBe(backend);
      await expect(page.locator('.c3-readouts dd, .c3-coords td').first()).not.toBeEmpty();
      await expect(page.locator('.v3d-desc')).not.toBeEmpty();
      // release candidate: public, so no development label and no noindex
      await expect(page.locator('.la-devnote')).toHaveCount(0);
      await expect(page.locator('meta[name="robots"][content*="noindex"]')).toHaveCount(0);
      // the comparison library is never loaded on an explorer page
      expect(await page.evaluate(() => performance.getEntriesByType('resource').some((r) => /three/.test(r.name)))).toBe(false);
      expect(errors).toEqual([]); expect(blocked).toEqual([]);
    });
  }
}

test('A1: exact distances, keyboard drag of P, and an investigation saved only in the lab\'s store', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('coordinates-distance')); await ready(page);
  await expect(page.locator('#c3-dist')).toHaveText('3');
  await page.getByRole('button', { name: '(1, 1, 1) and (2, 3, 4)' }).click();
  await expect(page.locator('#c3-dist')).toContainText('√14');
  // keyboard: Tab to the handle for P, arrows move it by 0.5
  await page.locator('.v3d-handle[data-handle="P"]').focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.locator('#c3-P input').first()).toHaveValue('1.5');
  // octant VII from typed values: completes, and is kept in kv-learn:lab:calculo-3d, never in kv-learn
  for (const [i, v] of ['-1', '-2', '-3'].entries()) { const f = page.locator('#c3-P input').nth(i); await f.fill(v); await f.dispatchEvent('change'); }
  await expect(page.locator('[data-inv="octant-seven"] .la-inv-status')).toHaveText('Done');
  expect(await storageKeys(page)).toEqual(['kv-learn:lab:calculo-3d']);
  expect(errors).toEqual([]);
});

test('A2: the domain of a typed function, a hole above the origin, and links', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('functions-of-two-variables') + '#f=1%2F(x%5E2%2By%5E2)&p=0,0&w=3&z=5'); await ready(page);
  await expect(page.locator('#c3-value')).toContainText(/not defined|undefined/i);
  await expect(page.locator('#c3-domain')).toContainText('without the origin');
  await page.locator('#c3-f').fill('1/(x^2+y^2+0*x)'); await page.locator('#c3-f').dispatchEvent('change');
  await expect(page.locator('[data-inv="hole-origin"] .la-inv-status')).toHaveText('Done');
  // a typed function's range is labelled as sampled, never claimed as the range
  await expect(page.locator('#c3-range')).toContainText('This is not the range');
  expect(errors).toEqual([]);
});

test('A3: one sign turns one sheet into two, by keyboard, with exact traces', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('traces-quadrics')); await ready(page);
  await expect(page.locator('#c3-ttype')).toHaveText('a circle of radius √3/2');
  await page.getByRole('button', { name: 'One sheet, x = 1' }).click();
  await expect(page.locator('#c3-ttype')).toContainText('two lines');
  await expect(page.locator('[data-inv="two-lines"] .la-inv-status')).toHaveText('Not done yet');   // an example does not count
  const signs = page.locator('.c3-sign');
  await signs.nth(1).focus(); await page.keyboard.press('Enter');
  await expect(page.locator('#c3-name')).toContainText('two sheets');
  await expect(page.locator('[data-inv="one-to-two"] .la-inv-status')).toHaveText('Done');
  expect(errors).toEqual([]);
});

test('A4: the saddle level found from the map by keyboard; a level surface computed in the background, cancellable', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('contour-maps')); await ready(page);
  await expect(page.locator('#c3-crit')).toContainText('saddle');
  await page.locator('#c3-ct').fill('1.4715'); await page.locator('#c3-ct').dispatchEvent('change');
  await expect(page.locator('[data-inv="saddle-level"] .la-inv-status')).toHaveText('Done');
  await page.locator('#c3-map').focus(); await page.keyboard.press('ArrowRight');
  await expect(page.locator('#c3-px')).toHaveValue('0.6');
  // level surfaces: two separate blobs; then a run that is cancelled leaves no stale result behind
  await page.getByRole('tab', { name: 'Level surfaces of f(x, y, z)' }).click();
  await page.getByRole('button', { name: 'Two blobs' }).click();
  await expect(page.locator('#c3-surf')).toContainText('2 pieces found', { timeout: 20000 });
  await page.locator('#c3-n').selectOption('64');
  await page.locator('#c3-cancel').click();
  await expect(page.locator('#c3-status')).toContainText('Cancelled');
  await page.waitForTimeout(1500);
  await expect(page.locator('#c3-status')).toContainText('Cancelled');   // the cancelled job never reports back
  // stale results: several quick changes, and only the last level is shown
  for (const c of ['0.5', '2', '-1']) { await page.locator('#c3-c3t').fill(c); await page.locator('#c3-c3t').dispatchEvent('change'); }
  await expect(page.locator('#c3-surf')).toContainText('no point of the grid crosses this level', { timeout: 20000 });
  expect(errors).toEqual([]);
});

test('A5–A7: reparametrization, the tangent, and a frame that is undefined where κ = 0', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('space-curves')); await ready(page);
  await page.locator('#c3-double').click();
  await expect(page.locator('#c3-b')).toHaveValue('(4pi)/2');
  await expect(page.locator('[data-inv="helix-twice"] .la-inv-status')).toHaveText('Done');
  await page.goto(url('tangents-arc-length')); await ready(page);
  await expect(page.locator('#c3-Lx')).toContainText('√17·π');
  await page.locator('#c3-h').fill('-3'); await page.locator('#c3-h').dispatchEvent('input');
  await expect(page.locator('[data-inv="secant-close"] .la-inv-status')).toHaveText('Done');
  await page.goto(url('velocity-curvature')); await ready(page);
  await expect(page.locator('#c3-k')).toHaveText('16/17');
  await page.getByRole('button', { name: 'A line' }).click();
  await expect(page.locator('#c3-frame')).toContainText('N and B are not defined');
  await page.getByRole('button', { name: 'A cusp: (t², t³, 0)' }).click();
  await expect(page.locator('#c3-frame')).toContainText('r′ = 0');
  expect(errors).toEqual([]);
});

test('A8: tabs by keyboard, undefined angles, and the ice-cream cone', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto(url('cylindrical-spherical')); await ready(page);
  await expect(page.locator('#c3-sph')).toContainText('(2, π/4');
  await page.getByRole('button', { name: '(0, 0, −3): on the z-axis' }).click();
  await expect(page.locator('#c3-cyl')).toContainText('undefined');
  await page.locator('#c3-tab-car').focus(); await page.keyboard.press('ArrowRight');
  await expect(page.locator('#c3-tab-cyl')).toHaveAttribute('aria-selected', 'true');
  await page.locator('#c3-reg-on').check();
  await expect(page.locator('#c3-rdesc')).toContainText('0 ≤ ρ ≤ 1');   // a hemisphere to start from: not the answer
  await expect(page.locator('[data-inv="ice-cream"] .la-inv-status')).toHaveText('Not done yet');
  const b = page.locator('#c3-rb input');
  await b.nth(1).fill('2'); await b.nth(1).dispatchEvent('change');
  await b.nth(5).fill('pi/6'); await b.nth(5).dispatchEvent('change');
  await expect(page.locator('[data-inv="ice-cream"] .la-inv-status')).toHaveText('Done');
  expect(errors).toEqual([]);
});

test('the activities: progress in Calculo 3D\'s own store, tasks only from the learner\'s actions', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'desktop');
  await page.goto('/learn/read-the-mountain/#explore');
  await expect(page.locator('.kl-sim')).toHaveCount(1, { timeout: 15000 });
  const task = page.locator('.kl-task[data-task="t-two"] .kl-task-status');
  await expect(task).toHaveText('Not done yet');   // opening the stage completes nothing
  const c = page.locator('#explore .kl-ctl[data-ctl="c"] input[type="number"]');
  await c.fill('1.8'); await c.dispatchEvent('change');
  await expect(task).not.toHaveText('Not done yet');
  expect(await storageKeys(page)).toEqual(['kv-learn:lessons:calculo-3d']);
  await page.goto('/learn/ride-the-helix/');
  await expect(page.locator('.kl-sim')).toHaveCount(1, { timeout: 15000 });
  expect(errors).toEqual([]);
});

// Visiting many pages in a row on a slow runner occasionally aborts a navigation while the previous page is still
// settling (net::ERR_ABORTED). That is the harness, not the page, so one retry is allowed before the test fails.
const visit = async (page, p) => {
  try {
    await page.goto(p, { waitUntil: 'domcontentloaded' });
  } catch (e) {
    if (!/ERR_ABORTED|frame was detached/.test(String(e && e.message))) throw e;
    await page.waitForTimeout(500);
    await page.goto(p, { waitUntil: 'domcontentloaded' });
  }
};

// On a phone no page scrolls sideways: wide content (display formulas, tables) wraps or scrolls inside its own box.
test('phone width: no Calculo 3D page is wider than the screen', async ({ page }, info) => {
  test.skip(info.project.name !== 'mobile', 'phone');
  test.setTimeout(120000);
  for (const p of [...SLUGS.map((s) => `/calculo-3d/${s}/`), '/calculo-3d/', ...ACTIVITIES]) {
    await visit(page, p); await page.waitForTimeout(600);
    const w = await page.evaluate(() => [document.documentElement.scrollWidth, document.documentElement.clientWidth]);
    expect(w[0], p).toBeLessThanOrEqual(w[1]);
  }
});

// axe is injected as an inline script, which the pages' Content Security Policy rightly blocks (the policy is tested
// in csp.spec.mjs), so these audits run with CSP bypassed, as in a11y.spec.mjs.
test.describe('accessibility scans', () => {
  test.use({ bypassCSP: true });
  for (const p of [...SLUGS.map((s) => `/calculo-3d/${s}/`), '/calculo-3d/', ...ACTIVITIES]) {
  for (const theme of ['light', 'dark']) {
    test(`axe (${theme}): ${p}`, async ({ page }, info) => {
      test.skip(info.project.name === 'tablet', 'desktop and phone');
      await page.emulateMedia({ colorScheme: theme });
      await visit(page, p);
      await page.waitForTimeout(p.includes('/learn/') ? 2500 : 1500);
      await page.addScriptTag({ content: AXE });
      const v = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.filter((x) => x.impact === 'serious' || x.impact === 'critical').map((x) => `${x.id}: ${x.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`));
      expect(v).toEqual([]);
    });
  }
}
});

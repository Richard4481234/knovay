// Linearia, Milestone 2D, in a real browser (grows with each work package).
//   2D.1 • Orthogonality and projections: the drawing agrees with the algebra (p on W, r at a right angle), exact and
//          approximate entries, dependent spanning vectors, {0} and the whole space, the closest point, an oblique
//          projection, investigations that need the learner, links in and out, and refused bad links
//        • Gram–Schmidt and QR: manual and played steps, exact radicals, dependent and zero columns never divided by,
//          rank-deficient A never presented as having a unique full-column-rank QR, the floating-point comparison
//   every new page: no console errors, nothing scrolls sideways at 320–412 px, no serious axe issues (light and dark)
import { test, expect } from './fixtures.mjs';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const LA = 'https://knovay.com/linear-algebra/';
const NEW = ['orthogonality-projections/', 'gram-schmidt-qr/'];

// tips of arrows of a class, in plane units relative to the origin (y up); [] when there is none
const tips = (page, cls) => page.evaluate((cls) => {
  const svg = document.querySelector('#la-plane');
  return [...svg.querySelectorAll(`[data-layer="vectors"] ${cls} polygon`)].map((pg) => { const [x, y] = pg.getAttribute('points').split(' ')[0].split(',').map(Number); return [x - 300, 300 - y]; });
}, cls);
const type = async (page, sel, value) => { await page.fill(sel, String(value)); await page.locator(sel).press('Tab'); };
const slide = (page, sel, value) => page.locator(sel).evaluate((el, v) => { el.value = v; el.dispatchEvent(new Event('input', { bubbles: true })); }, String(value));
// "5.0 × 10−1" → 0.5
const sci = (t) => { const m = t.replace(/−/g, '-').match(/([\d.]+)\s*×\s*10\s*(-?\d+)/); return m ? Number(m[1]) * 10 ** Number(m[2]) : Number(t); };

test.describe('Orthogonality and projections', () => {
  test('in the plane: p lies on the line, r is at a right angle, and the numbers are exact', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'geometry check once');
    await page.goto(LA + 'orthogonality-projections/');
    await expect(page.locator('#la-p')).toContainText('27/10');            // v = (2, 3) onto s₁ = (3, 1)
    await expect(page.locator('#la-dots')).toContainText('exactly 0');
    await expect(page.locator('#la-len')).toContainText('7√10/10');
    await expect(page.locator('#la-pm')).toContainText('P² = P: yes; Pᵀ = P: yes (exactly)');
    const [p] = await tips(page, '.la-p'), [s] = await tips(page, '.la-c1'), [r] = await tips(page, '.la-r');
    expect(Math.abs(p[0] * s[1] - p[1] * s[0]) / (Math.hypot(...p) * Math.hypot(...s))).toBeLessThan(0.01);   // p on the line of s₁
    const rv = [r[0] - p[0], r[1] - p[1]];                                                                      // r runs from p to v
    expect(Math.abs(rv[0] * s[0] + rv[1] * s[1]) / (Math.hypot(...rv) * Math.hypot(...s))).toBeLessThan(0.01);
    // the closest point: at t = 0, w = p and nothing is smaller
    await slide(page, '#la-t', 0);
    await expect(page.locator('#la-closest-out')).toContainText('the smallest possible: w = p');
    await slide(page, '#la-t', -12);
    await expect(page.locator('#la-closest-out')).toContainText('larger than |r|²');
    // {0} and the whole plane
    await page.click('[data-kind="0"]');
    await expect(page.locator('#la-p')).toContainText('nothing to project onto');
    await expect(page.locator('#la-r')).toContainText('(2, 3)');
    await page.click('[data-kind="full"]');
    await expect(page.locator('#la-r')).toContainText('v is in W');
    expect(errors).toEqual([]);
  });
  test('in space: a plane, dependent spanning vectors, approximate entries with a warning', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'orthogonality-projections/');
    await page.click('#la-dim3');
    await expect(page.locator('#la-space')).toBeVisible();
    await expect(page.locator('#la-plane')).toBeHidden();
    await expect(page.locator('#la-w')).toContainText('a plane through 0 (dimension 2)');
    await expect(page.locator('#la-p')).toContainText('7/3');
    await expect(page.locator('#la-space .la-right')).toHaveCount(1);       // the right-angle mark at p
    await page.click('[data-preset="dep"]');
    await expect(page.locator('#la-w')).toContainText('dependent');
    await expect(page.locator('#la-w')).toContainText('dimension 1');
    await expect(page.locator('#la-pm')).toContainText('P² = P: yes');
    await page.click('[data-preset="near"]');
    await expect(page.locator('#la-warning')).toBeVisible();
    await expect(page.locator('#la-warning')).toContainText('nearly dependent');
    await expect(page.locator('#la-p')).toContainText('≈');
    await expect(page.locator('#la-pm')).not.toContainText('(exactly)');
    expect(errors).toEqual([]);
  });
  test('investigations complete only from the learner; an oblique projection is idempotent but not symmetric', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'orthogonality-projections/');
    // a preset that happens to satisfy a task does not complete it
    await page.click('[data-preset="onit"]');
    await expect(page.locator('li[data-inv="inside"] .la-inv-status')).toContainText('Not done');
    await type(page, '#la-v0', '-3'); await type(page, '#la-v1', '-1');      // v on the line of s₁ = (3, 1)
    await expect(page.locator('li[data-inv="inside"] .la-inv-status')).not.toContainText('Not done');
    await type(page, '#la-v0', '-1'); await type(page, '#la-v1', '3');       // v ⟂ s₁
    await expect(page.locator('li[data-inv="perp"] .la-inv-status')).not.toContainText('Not done');
    // oblique: d = (1, 2) is not perpendicular to the line
    await page.locator('#la-obl').check();
    await type(page, '#la-d0', '1'); await type(page, '#la-d1', '2');
    await expect(page.locator('#la-obl-out')).toContainText('P² = P: yes; Pᵀ = P: no');
    await type(page, '#la-d0', '-1'); await type(page, '#la-d1', '3');       // d ⟂ the line: orthogonal again
    await expect(page.locator('#la-obl-out')).toContainText('orthogonal projection again');
    await expect(page.locator('li[data-inv="oblique"] .la-inv-status')).not.toContainText('Not done');
    // two spanning vectors on one line, typed by the learner
    await page.click('#la-dim3');
    await type(page, '#la-s20', '2'); await type(page, '#la-s21', '2'); await type(page, '#la-s22', '0');
    await expect(page.locator('li[data-inv="dependent"] .la-inv-status')).not.toContainText('Not done');
    expect(errors).toEqual([]);
  });
  test('links: out to Gram–Schmidt with the exact spanning vectors, in from a hash, and bad links refused', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'orthogonality-projections/#v=1,2,3&s1=1,1,0&s2=1/2,0,1&kind=2');
    await expect(page.locator('#la-dim3')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#la-s20')).toHaveValue('1/2');
    await page.locator('#la-links a', { hasText: 'Gram–Schmidt' }).click();
    await expect(page).toHaveURL(/gram-schmidt-qr\/#matrix=1,1\/2;1,0;0,1/);
    await expect(page.locator('#la-e-0-1')).toHaveValue('1/2');
    // nothing executable is ever evaluated from a link, and a bad link leaves the default
    await page.goto(LA + 'orthogonality-projections/#v=alert(1),2&s1=1,0');
    await expect(page.locator('#la-v0')).toHaveValue('2');
    await page.goto(LA + 'gram-schmidt-qr/#matrix=1,2;3,constructor');
    await expect(page.locator('#la-e-0-0')).toHaveValue('1');
    expect(errors).toEqual([]);
  });
});

test.describe('Gram–Schmidt and QR', () => {
  test('manual steps end in an exact A = QR with radicals; Previous goes back', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'gram-schmidt-qr/');
    await expect(page.locator('#la-stepno')).toHaveText('Step 0 of 12');
    await expect(page.locator('#la-prev')).toBeDisabled();
    for (let k = 0; k < 3; k++) await page.click('#la-next');
    await expect(page.locator('#la-steps li')).toHaveCount(3);
    await expect(page.locator('#la-steps li').last()).toContainText('q₁ = w₁/|w₁| with |w₁| = √2');
    expect(await page.locator('#la-steps li').last().evaluate((li) => { const c = li.cloneNode(true); c.querySelectorAll('.kv-visually-hidden').forEach((x) => x.remove()); return c.textContent; })).toContain('q₁ = (√2/2, √2/2, 0)');
    await expect(page.locator('#la-space .la-q')).toHaveCount(1);
    await page.click('#la-prev');
    await expect(page.locator('#la-space .la-q')).toHaveCount(0);
    await page.click('#la-end');
    await expect(page.locator('#la-stepno')).toHaveText('Step 12 of 12');
    await expect(page.locator('#la-next')).toBeDisabled();
    await expect(page.locator('#la-qr')).toContainText('rank 3 = n');
    await expect(page.locator('#la-qr')).toContainText('Checked exactly: QᵀQ = I (the wj are exactly orthogonal) and A = QR');
    await expect(page.locator('#la-qr')).toContainText('2√3/3');
    // every radical has a spoken form
    expect(await page.locator('#la-qr .kv-visually-hidden').first().innerText()).toMatch(/square root of/);
    expect(errors).toEqual([]);
  });
  test('Play runs the steps by itself and can be paused', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.clock.install();
    await page.goto(LA + 'gram-schmidt-qr/');
    await page.click('#la-play');
    await expect(page.locator('#la-play')).toHaveText('Pause');
    await page.clock.runFor(3200);
    await expect(page.locator('#la-stepno')).toHaveText(/Step [3-4] of 12/);
    await page.click('#la-play');
    const at = await page.locator('#la-stepno').innerText();
    await page.clock.runFor(5000);
    await expect(page.locator('#la-stepno')).toHaveText(at);
    await page.click('#la-play'); await page.clock.runFor(30000);
    await expect(page.locator('#la-stepno')).toHaveText('Step 12 of 12');
    await expect(page.locator('#la-play')).toHaveText('Play all steps');
    expect(errors).toEqual([]);
  });
  test('dependent and zero columns are skipped, never divided by, and the QR is not called unique', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'gram-schmidt-qr/');
    await page.click('[data-preset="dependent"]'); await page.click('#la-end');
    await expect(page.locator('#la-steps')).toContainText('Nothing is left: w₃ = 0');
    await expect(page.locator('#la-qr')).toContainText('rank 2 < n = 3');
    await expect(page.locator('#la-qr')).toContainText('not a full-column-rank QR factorization');
    await expect(page.locator('#la-qr')).not.toContainText('it is unique');
    await page.click('[data-preset="zero"]'); await page.click('#la-end');
    await expect(page.locator('#la-steps')).toContainText('a₂ is 0');
    await expect(page.locator('#la-qr')).not.toContainText('NaN');
    await expect(page.locator('#la-qr')).not.toContainText('Infinity');
    await page.click('[data-preset="wide"]'); await page.click('#la-end');
    await expect(page.locator('#la-qr')).toContainText('rank 2 < n = 3');
    await page.click('[data-preset="tall"]');
    await expect(page.locator('#la-nodraw')).toBeVisible();
    await expect(page.locator('#la-qr')).toContainText('Q is 4 × 2');
    await page.click('[data-preset="approx"]'); await page.click('#la-end');
    await expect(page.locator('#la-qr')).toContainText('Approximate: largest entry of QᵀQ − I');
    await expect(page.locator('#la-qr')).not.toContainText('Checked exactly');
    expect(errors).toEqual([]);
  });
  test('investigations need the learner; the comparison shows classical Gram–Schmidt losing orthogonality', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'gram-schmidt-qr/');
    await page.selectOption('#la-rows', '2'); await page.selectOption('#la-cols', '2');
    const set = async (i, j, v) => type(page, `#la-e-${i}-${j}`, v);
    await set(0, 0, 3); await set(1, 0, 4); await set(0, 1, 4); await set(1, 1, 3);
    await expect(page.locator('li[data-inv="rational"] .la-inv-status')).not.toContainText('Not done');
    await expect(page.locator('#la-qr')).toContainText('7/5');
    await set(0, 1, 4); await set(1, 1, -3);
    await expect(page.locator('li[data-inv="already"] .la-inv-status')).not.toContainText('Not done');
    await set(0, 1, 6); await set(1, 1, 8);
    await expect(page.locator('li[data-inv="dependent"] .la-inv-status')).not.toContainText('Not done');
    await expect(page.locator('li[data-inv="unstable"] .la-inv-status')).toContainText('Not done');
    await page.selectOption('#la-eps', '1e-8');
    const cgs = await page.locator('.la-stab-table tbody tr').first().locator('td').first().innerText();
    expect(sci(cgs)).toBeGreaterThan(0.01);
    const hh = await page.locator('.la-stab-table tbody tr').nth(2).locator('td').first().innerText();
    expect(sci(hh)).toBeLessThan(1e-14);
    await expect(page.locator('li[data-inv="unstable"] .la-inv-status')).not.toContainText('Not done');
    expect(errors).toEqual([]);
  });
});

test.describe('Milestone 2D pages on every screen', () => {
  test('no sideways scrolling on phones, 320 to 412 px', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'mobile', 'phone layout');
    const urls = [...NEW.map((p) => LA + p), LA + 'gram-schmidt-qr/#matrix=1,2,3,4;5,6,7,8;1,0,1,0;2,1,0,3'];
    for (const width of [412, 360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      for (const u of urls) {
        await page.goto(u); await page.waitForTimeout(250);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${u} at ${width}px`).toBeLessThanOrEqual(0);
      }
    }
    expect(errors).toEqual([]);
  });
});
test.describe('Milestone 2D pages: accessibility checks', () => {
  test.use({ bypassCSP: true });   // axe is injected as an inline script; the CSP itself is tested elsewhere
  for (const scheme of ['light', 'dark']) {
    test(`axe: no serious or critical issues (${scheme})`, async ({ page, context }, ti) => {
      test.skip(ti.project.name === 'tablet', 'desktop and phone cover it');
      if (scheme === 'dark') await context.addCookies([{ name: 'kv_look', value: 'dark', domain: '.knovay.com', path: '/', secure: true, sameSite: 'Lax' }]);
      const urls = [...NEW.map((p) => LA + p), LA + 'orthogonality-projections/#v=1,2,3&s1=1,1,0&s2=1,0,1&kind=2', LA + 'gram-schmidt-qr/#matrix=1,2;2,4;0,1'];
      for (const u of urls) {
        await page.goto(u); await page.waitForTimeout(300);
        await page.addScriptTag({ content: AXE });
        const v = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((x) => ({ id: x.id, impact: x.impact, t: x.nodes.slice(0, 3).map((n) => n.target.join(' ')) })));
        expect(v.filter((x) => ['serious', 'critical'].includes(x.impact)).map((x) => `${u}: ${x.id} ${x.t.join(' | ')}`)).toEqual([]);
      }
    });
  }
});

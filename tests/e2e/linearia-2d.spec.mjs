// Linearia, Milestone 2D, in a real browser (grows with each work package).
//   2D.1 • Orthogonality and projections: the drawing agrees with the algebra (p on W, r at a right angle), exact and
//          approximate entries, dependent spanning vectors, {0} and the whole space, the closest point, an oblique
//          projection, investigations that need the learner, links in and out, and refused bad links
//        • Gram–Schmidt and QR: manual and played steps, exact radicals, dependent and zero columns never divided by,
//          rank-deficient A never presented as having a unique full-column-rank QR, the floating-point comparison
//   2D.2 • Least squares: exact fits, residuals, SSR and RMSE, non-unique fits with the minimum-norm answer, the
//          conditioning comparison, perpendicular distances as a separate quantity, the geometry view, links
//   2D.3 • SVD: exact σ where AᵀA is 2 × 2, exact rank, the ellipse's semi-axes are σᵢuᵢ in the drawing, non-unique
//          directions flagged, Vᵀ/Σ/U steps (animated or stepped), rectangular sizes, links
//        • Low-rank: the picture's SVD in a worker, rank slider, errors from σ agree with A − Aₖ, energy, storage,
//          the learner's own image processed in the browser, matrix mode with Eckart–Young, the zero matrix
//   2D.4 • 3D determinants: three exact methods agree, orientation, plane/line/point collapse drawn as such
//        • the hub: grouped quick-launch, flagships, "continue" from local progress only; the 14-step pathway; §13 links
//   every new page: no console errors, nothing scrolls sideways at 320–412 px, no serious axe issues (light and dark)
import { test, expect } from './fixtures.mjs';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const LA = 'https://knovay.com/linear-algebra/';
const NEW = ['orthogonality-projections/', 'gram-schmidt-qr/', 'least-squares/', 'singular-value-decomposition/', 'low-rank-approximation/', 'determinants-volume/', ''];
const LAB = JSON.parse(fs.readFileSync(new URL('../../content/linear-algebra/lab.json', import.meta.url), 'utf8'));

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

test.describe('Least squares', () => {
  test('fitting data: an exact line, its residuals, keyboard moves and Delete', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'least-squares/');
    await expect(page.locator('#la-eq')).toContainText('y = 4/5 + x');
    await expect(page.locator('#la-ssr')).toContainText('4/5');
    await expect(page.locator('#la-rmse')).toContainText('2/5');
    await expect(page.locator('#la-preds')).toContainText('The residuals add up to 0');
    await expect(page.locator('#la-chart .la-resid')).toHaveCount(5);
    // the third point, moved up with the keyboard, then removed with Delete
    const h3 = page.locator('#la-chart .la-h-pt').nth(2);
    await h3.focus(); await page.keyboard.press('ArrowUp');
    await expect(page.locator('#la-py2')).not.toHaveValue('2');
    await page.keyboard.press('Delete');
    await expect(page.locator('#la-pts tr')).toHaveCount(4);
    // the perpendicular distances are drawn as a separate quantity
    await page.locator('#la-perp').check();
    await expect(page.locator('#la-chart .la-perpd')).toHaveCount(4);
    await expect(page.locator('#la-perp-out')).toContainText('total least squares');
    // the most points the page allows, all exact (found by the 2D benchmark: 9 or more exact points used to fail)
    for (let i = 0; i < 8; i++) await page.click('#la-add');
    await expect(page.locator('#la-pts tr')).toHaveCount(12);
    await expect(page.locator('#la-add')).toBeDisabled();
    await page.click('[data-model="quad"]');
    await expect(page.locator('#la-methodB')).toContainText('Exact fractions');
    expect(errors).toEqual([]);
  });
  test('non-unique fits are named and answered with the minimum-norm solution; a parabola never does worse', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'least-squares/');
    await page.click('[data-preset="curve"]');
    const nums = async () => (await page.locator('#la-compare').innerText()).match(/SSR =\s*([\d/]+)/g).map((t) => t.split('=')[1].trim()).map((t) => { const [a, b] = t.split('/').map(Number); return a / (b || 1); });
    const [line, para] = await nums(); expect(para).toBeLessThanOrEqual(line);
    await page.click('[data-preset="few"]');
    await expect(page.locator('#la-eq')).toContainText('Not unique: only 2 points for 3 coefficients');
    await expect(page.locator('#la-eq')).toContainText('smallest coefficients');
    await expect(page.locator('#la-design')).toContainText('AᵀA is singular, so it is not inverted');
    await page.click('[data-preset="vertical"]');
    await expect(page.locator('#la-eq')).toContainText('every point has the same x');
    await page.click('[data-preset="repeated"]');
    await expect(page.locator('#la-eq')).toContainText('only 2 different x values for 3 coefficients');
    await expect(page.locator('li[data-inv="many"] .la-inv-status')).toContainText('Not done');   // a preset is not the learner
    await type(page, '#la-px3', '1');
    await expect(page.locator('li[data-inv="many"] .la-inv-status')).not.toContainText('Not done');
    expect(errors).toEqual([]);
  });
  test('data far from 0: κ(AᵀA) = κ(A)², and the floating-point normal equations lose accuracy that QR keeps', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'least-squares/');
    await page.click('[data-preset="far"]');
    await expect(page.locator('#la-methodB')).toContainText('κ₂(AᵀA) = κ₂(A)²');
    await expect(page.locator('#la-methodB')).toContainText('the normal equations would be off by a relative');
    await type(page, '#la-py0', '1');
    await expect(page.locator('li[data-inv="squared"] .la-inv-status')).not.toContainText('Not done');
    // approximate coordinates switch to floating point, with QR, and say so
    await type(page, '#la-py0', 'sqrt(2)');
    await expect(page.locator('#la-methodB')).toContainText('Householder QR');
    await expect(page.locator('#la-warning')).toContainText('Approximate coordinates');
    expect(errors).toEqual([]);
  });
  test('the geometry view: x̂, the residual at a right angle, b in the column space, dependent columns, links', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'least-squares/');
    await page.click('#la-to-geom');
    await expect(page.locator('#la-modeA')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('#la-xhat')).toContainText('x̂ = (4/5, 1)');                 // the same fit, as a projection
    await page.click('[data-apreset="plane"]');
    await expect(page.locator('#la-xhat')).toContainText('(5, −3)');
    await expect(page.locator('#la-atr')).toContainText('exactly 0');
    await expect(page.locator('#la-space .la-right')).toHaveCount(1);
    await type(page, '#la-b0', '2'); await type(page, '#la-b1', '3'); await type(page, '#la-b2', '4');   // b = A·(2, 1)
    await expect(page.locator('#la-colsp')).toContainText('b is in C(A)');
    await expect(page.locator('li[data-inv="exact"] .la-inv-status')).not.toContainText('Not done');
    await page.click('[data-apreset="dep"]');
    await expect(page.locator('#la-unique')).toContainText('No: rank 1 < n = 2');
    await expect(page.locator('#la-unique')).toContainText('shortest');
    await page.click('[data-apreset="plane"]');
    await page.locator('#la-links a', { hasText: 'projections explorer' }).click();
    await expect(page).toHaveURL(/orthogonality-projections\/#v=6,0,0&s1=1,1,1&s2=0,1,2/);
    await expect(page.locator('#la-p')).toContainText('(5, 2, −1)');
    // a data link opens the fitting view; a bad one is refused
    await page.goto(LA + 'least-squares/#pts=0,0;1,1;2,4;3,9&model=quad');
    await expect(page.locator('#la-ssr')).toContainText('every point lies on the fit');
    await page.goto('about:blank');
    await page.goto(LA + 'least-squares/#pts=0,0;1,eval(1)');
    await expect(page.locator('#la-eq')).toContainText('y = 4/5 + x');
    expect(errors).toEqual([]);
  });
});

test.describe('The singular value decomposition', () => {
  test('2 × 2: exact σ, the semi-axes drawn as σᵢuᵢ, and the three steps', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'singular-value-decomposition/');
    await expect(page.locator('#la-sig')).toContainText('σ₁ = 3√5');
    await expect(page.locator('#la-sig')).toContainText('σ₂ = √5');
    await expect(page.locator('#la-rank')).toContainText('rank 2 (decided exactly');
    // the drawn semi-axis tips lie on the drawn image ellipse, and the longest has length σ₁ in plane units
    const geo = await page.evaluate(() => {
      const svg = document.querySelector('#la-out2'), R = 8;   // the panel's range for σ₁ ≈ 6.7
      const tips = [...svg.querySelectorAll('[data-layer="vectors"] .la-v polygon')].map((p) => p.getAttribute('points').split(' ')[0].split(',').map(Number));
      return tips.map(([x, y]) => Math.hypot(x - 300, y - 300));
    });
    expect(geo.length).toBe(2);
    expect(geo[0] / geo[1]).toBeGreaterThan(2.9); expect(geo[0] / geo[1]).toBeLessThan(3.1);   // σ₁/σ₂ = 3
    await page.click('#la-viewSteps');
    await expect(page.locator('#la-sno')).toHaveText('Step 0 of 3');
    for (let i = 0; i < 3; i++) await page.click('#la-snext');
    await expect(page.locator('#la-sno')).toHaveText('Step 3 of 3', { timeout: 5000 });
    await expect(page.locator('#la-cap-step')).toContainText('this is A');
    await expect(page.locator('#la-cams')).toBeHidden();
    expect(errors).toEqual([]);
  });
  test('rank, repeated σ, the zero matrix and rectangular sizes are reported honestly', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'singular-value-decomposition/');
    await page.click('[data-preset="rank1"]');
    await expect(page.locator('#la-sig')).toContainText('σ₂ = 0');
    await expect(page.locator('#la-rank')).toContainText('= ∞');
    await page.click('[data-preset="rot"]');
    await expect(page.locator('#la-dirs')).toContainText('not determined');
    await page.click('[data-preset="zero"]');
    await expect(page.locator('#la-rank')).toContainText('rank 0');
    await expect(page.locator('#la-checks')).not.toContainText('NaN');
    await page.click('#la-reduced');
    await expect(page.locator('#la-usv')).toContainText('the reduced SVD has no columns');
    await page.click('#la-full');
    await page.click('[data-preset="wide"]');
    await expect(page.locator('#la-in3')).toBeVisible(); await expect(page.locator('#la-out2')).toBeVisible();
    await expect(page.locator('#la-sig')).toContainText('AAᵀ');
    await page.click('[data-preset="tall"]');
    await expect(page.locator('#la-out3')).toBeVisible();
    await page.click('[data-preset="three"]');
    await expect(page.locator('#la-sig')).toContainText('≈');
    await expect(page.locator('#la-sig')).not.toContainText('Exact');
    // approximate entries are never called exact
    await page.fill('#la-e-0-0', 'sqrt(2)'); await page.locator('#la-e-0-0').press('Tab');
    await expect(page.locator('#la-rank')).toContainText('numerically');
    // a link from the transformations page, and a bad link refused
    await page.goto(LA + 'singular-value-decomposition/#matrix=2,1;1,2');
    await expect(page.locator('#la-sig')).toContainText('σ₁ = 3');
    await page.goto('about:blank');
    await page.goto(LA + 'singular-value-decomposition/#matrix=1,2;3,x');
    await expect(page.locator('#la-sig')).toContainText('3√5');
    expect(errors).toEqual([]);
  });
});

test.describe('Low-rank approximation', () => {
  test('the picture: computed in a worker; errors from σ agree with A − Aₖ; storage; noise', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'low-rank-approximation/');
    await expect(page.locator('#la-status')).toContainText('Computed in', { timeout: 15000 });
    await expect(page.locator('#la-ef')).toContainText('computed directly');
    const nums = await page.locator('#la-ef').innerText();
    const [fromS, direct] = nums.match(/≈\s?([\d.]+)/g).map((t) => Number(t.replace(/[^\d.]/g, '')));
    expect(Math.abs(fromS - direct)).toBeLessThan(1e-3);
    await page.locator('#la-k').fill('96'); await page.locator('#la-k').dispatchEvent('input');
    await expect(page.locator('#la-store')).toContainText('more');
    await expect(page.locator('li[data-inv="costly"] .la-inv-status')).not.toContainText('Not done');
    await page.click('#la-noisy');
    await expect(page.locator('#la-status')).toContainText('Computed in', { timeout: 15000 });
    await page.locator('#la-k').fill('8'); await page.locator('#la-k').dispatchEvent('input');
    await expect(page.locator('#la-ey')).toContainText('closer to the clean picture');
    await expect(page.locator('li[data-inv="noise"] .la-inv-status')).not.toContainText('Not done');
    expect(errors).toEqual([]);
  });
  test('your own image is read in the browser only, and a non-image is refused', async ({ page, errors, blocked }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'low-rank-approximation/');
    await expect(page.locator('#la-status')).toContainText('Computed in', { timeout: 15000 });
    const requests = []; page.on('request', (r) => requests.push(r.url()));
    // a 200 × 100 PNG made in the page, so the test needs no file on disk
    const png = await page.evaluate(async () => { const c = document.createElement('canvas'); c.width = 200; c.height = 100; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, 200, 100); g.fillStyle = '#000'; g.fillRect(20, 20, 60, 60); return c.toDataURL('image/png').split(',')[1]; });
    await page.setInputFiles('#la-file', { name: 'mine.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
    await expect(page.locator('#la-status')).toContainText('Computed in', { timeout: 15000 });
    await expect(page.locator('#la-orig-desc')).toContainText('64 by 128 pixels');
    expect(requests.filter((u) => !u.startsWith('data:') && !u.startsWith('blob:'))).toEqual([]);
    await page.setInputFiles('#la-file', { name: 'notes.txt', mimeType: 'text/plain', buffer: Buffer.from('hello') });
    await expect(page.locator('#la-msgImg')).toContainText('not an image');
    expect(errors).toEqual([]);
  });
  test('image safety: huge, damaged and repeated files, rapid switching, Stop (release review)', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'low-rank-approximation/');
    await expect(page.locator('#la-status')).toContainText('Computed in', { timeout: 15000 });
    const requests = []; page.on('request', (r) => requests.push(r.url()));
    // a PNG header that claims 20000 × 20000 pixels: refused from the header, before any decoding
    const ihdr = (w, h) => { const b = Buffer.alloc(33); Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]).copy(b, 0); b.writeUInt32BE(13, 8); b.write('IHDR', 12, 'latin1'); b.writeUInt32BE(w, 16); b.writeUInt32BE(h, 20); b[24] = 8; b[25] = 2; return b; };
    await page.setInputFiles('#la-file', { name: 'huge.png', mimeType: 'image/png', buffer: ihdr(20000, 20000) });
    await expect(page.locator('#la-msgImg')).toContainText('400 million pixels');
    // a damaged file with a plausible header: the browser cannot decode it, and the page says so
    await page.setInputFiles('#la-file', { name: 'broken.png', mimeType: 'image/png', buffer: Buffer.concat([ihdr(10, 10), Buffer.from('not really an image')]) });
    await expect(page.locator('#la-msgImg')).toContainText('could not read');
    await expect(page.locator('#la-builtin')).toBeEnabled();
    // the same real file twice in a row: both are read (the file input is cleared after each choice)
    const png = await page.evaluate(() => { const c = document.createElement('canvas'); c.width = 60; c.height = 40; const g = c.getContext('2d'); g.fillStyle = '#888'; g.fillRect(0, 0, 60, 40); g.fillStyle = '#000'; g.fillRect(10, 10, 20, 20); return c.toDataURL('image/png').split(',')[1]; });
    for (let i = 0; i < 2; i++) {
      await page.setInputFiles('#la-file', { name: 'same.png', mimeType: 'image/png', buffer: Buffer.from(png, 'base64') });
      await expect(page.locator('#la-orig-desc')).toContainText('40 by 60 pixels', { timeout: 15000 });
      await expect(page.locator('#la-status')).toContainText('Computed in', { timeout: 15000 });
    }
    // rapid switching between pictures and modes ends on the last choice, computed once, with no stale result shown
    await page.click('#la-noisy'); await page.click('#la-builtin'); await page.click('#la-modeMat'); await page.click('#la-modeImg');
    await expect(page.locator('#la-status')).toContainText('Computed in', { timeout: 15000 });
    await expect(page.locator('#la-orig-desc')).toContainText('the built-in picture, 96 by 96 pixels');
    // Stop, then start again
    await page.click('#la-noisy');
    if (await page.locator('#la-stop').isVisible()) { await page.click('#la-stop'); await expect(page.locator('#la-status')).toContainText('Stopped'); }
    await page.click('#la-noisy');
    await expect(page.locator('#la-status')).toContainText('Computed in', { timeout: 15000 });
    expect(requests.filter((u) => !u.startsWith('data:') && !u.startsWith('blob:'))).toEqual([]);   // nothing is sent anywhere
    expect(errors).toEqual([]);
  });
  for (const how of ['no Web Workers', 'a worker that fails']) {
    test(`without a working background thread (${how}) the picture is reduced and the page stays usable`, async ({ page, errors }, ti) => {
      test.skip(ti.project.name !== 'desktop', 'once');
      await page.addInitScript((h) => {
        window.__long = []; try { new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__long.push(e.duration); }).observe({ type: 'longtask', buffered: true }); } catch {}
        if (h === 'no Web Workers') { delete window.Worker; return; }
        window.Worker = class { constructor() { setTimeout(() => this.onerror && this.onerror(new Event('error')), 10); } postMessage() {} terminate() {} };
      }, how);
      await page.goto(LA + 'low-rank-approximation/');
      await expect(page.locator('#la-status')).toContainText('reduced size 64 × 64', { timeout: 15000 });
      await expect(page.locator('#la-orig-desc')).toContainText('64 by 64 pixels');
      await page.locator('#la-k').fill('5'); await page.locator('#la-k').dispatchEvent('input');
      await expect(page.locator('#la-rec-desc')).toContainText('rank 5');
      // the main thread was never blocked for long: the computation runs in slices between which the page can respond
      const longest = await page.evaluate(() => Math.max(0, ...window.__long));
      expect(longest).toBeLessThan(200);
      expect(errors).toEqual([]);
    });
  }
  test('matrix mode: Eckart–Young errors checked directly, exact at the rank, the zero matrix, ties flagged', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'low-rank-approximation/');
    await page.click('#la-modeMat');   // at once: the picture's SVD may still be running, and its result must not overwrite matrix mode
    await expect(page.locator('#la-e2')).toContainText('computed directly');
    await page.waitForTimeout(1500);
    await expect(page.locator('#la-e2')).toContainText('computed directly');
    await expect(page.locator('#la-k')).toHaveAttribute('max', '3');
    await page.locator('#la-k').fill('2'); await page.locator('#la-k').dispatchEvent('input');
    await expect(page.locator('#la-terms')).toContainText('A exactly');
    await page.click('[data-preset="zero"]');
    await expect(page.locator('#la-terms')).toContainText('zero matrix');
    await expect(page.locator('#la-ef')).toContainText('0');
    await page.click('[data-preset="ident"]');
    await page.locator('#la-k').fill('1'); await page.locator('#la-k').dispatchEvent('input');
    await expect(page.locator('#la-terms')).toContainText('not unique');
    // a learner-made rank-one 3 × 3 with no zero entry
    for (const [i, j, v] of [[0, 0, 1], [0, 1, 2], [0, 2, 3], [1, 0, 2], [1, 1, 4], [1, 2, 6], [2, 0, -1], [2, 1, -2], [2, 2, -3]]) { await page.fill(`#la-e-${i}-${j}`, String(v)); }
    await page.locator('#la-e-2-2').press('Tab');
    await expect(page.locator('li[data-inv="exact"] .la-inv-status')).not.toContainText('Not done');
    await page.goto(LA + 'low-rank-approximation/#matrix=1,2;3,4');
    await expect(page.locator('#la-modeMat')).toHaveAttribute('aria-pressed', 'true');
    expect(errors).toEqual([]);
  });
});

test.describe('Determinants and volume in three dimensions', () => {
  test('exact det three ways, orientation, and the collapse to a plane, a line and a point', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'determinants-volume/');
    await expect(page.locator('#la-det')).toContainText('det A = 9');
    await expect(page.locator('#la-elim')).toContainText('All three methods agree exactly');
    await expect(page.locator('#la-space .la-box-face')).toHaveCount(6);
    await page.click('[data-preset="mirror"]');
    await expect(page.locator('#la-orient')).toContainText('left-handed');
    await page.click('[data-preset="plane"]');
    await expect(page.locator('#la-rank')).toContainText('flattened into a plane');
    await expect(page.locator('#la-orient')).toContainText('Undefined');
    await expect(page.locator('#la-space .la-box-flat')).toHaveCount(1);
    await page.click('[data-preset="line"]');
    await expect(page.locator('#la-space .la-box-seg')).toHaveCount(1);
    await page.click('[data-preset="zero"]');
    await expect(page.locator('#la-rank')).toContainText('a single point');
    await page.click('[data-preset="frac"]');
    await expect(page.locator('#la-elim')).toContainText('All three methods agree exactly');
    // the investigations need the learner: start positive, then make det negative with the column sliders
    await page.click('[data-preset="ident"]');
    await page.click('[data-col="2"]');
    await page.locator('#la-cs-2').fill('-1'); await page.locator('#la-cs-2').dispatchEvent('input');
    await expect(page.locator('#la-det')).toContainText('−1');
    await expect(page.locator('li[data-inv="flip"] .la-inv-status')).not.toContainText('Not done');
    // approximate input is refused here: the page is exact
    await page.fill('#la-e-0-0', 'sqrt(2)'); await page.locator('#la-e-0-0').press('Tab');
    await expect(page.locator('#la-msg')).not.toBeEmpty();
    // the 2 × 2 flagship links here with the same map embedded in space
    await page.goto(LA + 'matrix-transformations/#matrix=2,1;1,3');
    await page.locator('#la-links a', { hasText: 'determinants and volume' }).click();
    await expect(page.locator('#la-det')).toContainText('det A = 5');
    expect(errors).toEqual([]);
  });
  test('a rank-2 cube image is a hexagon when the three columns have different directions (release review)', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    // a₁ = (1, 0, 0), a₂ = (0, 1, 0), a₃ = (1, 1, 0): the zonogon with corners (0,0), (1,0), (2,1), (2,2), (1,2), (0,1)
    await page.goto(LA + 'determinants-volume/#matrix=1,0,1;0,1,1;0,0,0');
    await expect(page.locator('#la-rank')).toContainText('rank 2');
    await expect(page.locator('#la-rank')).toContainText('hexagon');
    const pts = await page.locator('#la-space .la-box-flat').getAttribute('points');
    expect(pts.trim().split(/\s+/).length).toBe(6);
    // two parallel columns: a parallelogram
    await page.goto('about:blank'); await page.goto(LA + 'determinants-volume/#matrix=1,0,2;0,1,0;0,0,0');
    await expect(page.locator('#la-rank')).toContainText('parallelogram');
    expect((await page.locator('#la-space .la-box-flat').getAttribute('points')).trim().split(/\s+/).length).toBe(4);
    expect(errors).toEqual([]);
  });
});

test.describe('The Linearia hub and pathway (Milestone 2D)', () => {
  test('grouped quick-launch with the three flagships, the 14-step pathway, and "continue" from this browser only', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA);
    await expect(page.locator('.la-qgroup')).toHaveCount(4);
    await expect(page.locator('.la-qgroup h3')).toHaveText(['Foundations', 'Transformations', 'Orthogonality', 'Numerical applications']);
    await expect(page.locator('.la-quick a[data-slug]')).toHaveCount(LAB.explorers.length);
    await expect(page.locator('.la-quick .la-badge:not(.la-badge-app)')).toHaveText(['Flagship', 'Flagship', 'Flagship']);
    await expect(page.locator('.la-quick .la-badge-app')).toHaveCount(1);   // low-rank approximation, the practical application
    await expect(page.locator('.la-beta-facts li')).toHaveCount(8);
    await expect(page.locator('.la-beta-facts')).toContainText(`${LAB.explorers.length} interactive explorers`);
    await expect(page.locator('.kv-pagehead .la-stage')).toHaveText('Public beta');   // public beta candidate (§19)
    await expect(page.locator('.la-path > li')).toHaveCount(14);
    await expect(page.locator('.la-path > li').nth(3)).toContainText('Determinants and volume');
    await expect(page.locator('.la-path > li').nth(13)).toContainText('Low-rank approximation');
    await expect(page.locator('#la-resume')).toBeHidden();   // no progress yet
    // use an explorer, come back: the hub offers to continue there
    await page.goto(LA + 'least-squares/');
    await page.waitForTimeout(300);
    await page.goto(LA);
    await expect(page.locator('#la-resume')).toBeVisible();
    await expect(page.locator('#la-resume a')).toHaveText('Least squares and data fitting');
    await page.goto(LA + 'determinants-volume/');
    await expect(page.locator('.la-path-nav')).toContainText('Step 4 of 14');
    expect(errors).toEqual([]);
  });
  test('§13 links: subspaces to projections and least squares, transformations to the SVD', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'fundamental-subspaces/#matrix=1,2;2,4;0,1');
    await page.locator('#la-links a', { hasText: 'Project y onto the column space' }).click();
    await expect(page).toHaveURL(/orthogonality-projections\/#v=/);
    await expect(page.locator('#la-dim3')).toHaveAttribute('aria-pressed', 'true');
    await page.goto(LA + 'matrix-transformations/#matrix=3,0;4,5');
    await page.locator('#la-links a', { hasText: 'singular value decomposition' }).click();
    await expect(page.locator('#la-sig')).toContainText('3√5');
    await page.locator('#la-links a', { hasText: 'Low-rank' }).click();
    await expect(page.locator('#la-modeMat')).toHaveAttribute('aria-pressed', 'true');
    expect(errors).toEqual([]);
  });
});

// ---------------------------------------------------------------- the guided activities
const setNum = async (page, key, value) => {
  const box = page.locator(`.kl-stage:not([hidden]) [data-ctl="${key}"] input[type=number]`).first();
  await box.fill(String(value)); await box.press('Enter');
};
const choose = (page, key, value) => page.locator(`.kl-stage:not([hidden]) [data-ctl="${key}"] input[value="${value}"]`).first().check();
const go = async (page, stage) => { await page.locator(`[data-stage-link="${stage}"]`).click(); await expect(page.locator(`#${stage}`)).toBeVisible(); };
const taskDone = (page, id) => expect(page.locator(`[data-task="${id}"]`)).toHaveClass(/is-done/);
const notDone = (page, id) => expect(page.locator(`[data-task="${id}"]`)).not.toHaveClass(/is-done/);
const record = (page, id) => page.locator(`[data-record="${id}"] .kl-record-btn`).click();
const here = (page, stage, n) => page.locator(`#${stage} .kl-sim-slot`).nth(n).locator('.kl-sim-here').click();

test.describe('Linearia guided activities (Milestone 2D)', () => {
  test('How close can you get? Only the exact closest point and the exact best lines complete the tasks; mastery needs right answers', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'walk-throughs on desktop; phones are checked below');
    await page.goto('https://knovay.com/learn/how-close-can-you-get/');
    await go(page, 'explore');
    await setNum(page, 't', 0.75); await notDone(page, 't-near');
    await setNum(page, 't', 1); await taskDone(page, 't-near');
    await here(page, 'explore', 1);
    await setNum(page, 'c1', 2); await taskDone(page, 't-small'); await notDone(page, 't-best');
    await setNum(page, 'c0', 0.5); await taskDone(page, 't-best');
    await go(page, 'experiment');
    await setNum(page, 'c1', 1.5); await setNum(page, 'c0', 1.5); await taskDone(page, 't-sum0'); await record(page, 'r-ssr');
    await setNum(page, 'c1', 1); await setNum(page, 'c0', 1); await record(page, 'r-ssr');
    await notDone(page, 't-outlier');
    await setNum(page, 'c1', 2.5); await setNum(page, 'c0', 0); await taskDone(page, 't-outlier'); await record(page, 'r-ssr');
    await taskDone(page, 't-rec');
    // only the best line has both sums 0 (columns: c0, c1, SSR, Σr, Σx·r)
    for (const r of await page.locator('[data-record="r-ssr"] tbody tr').allInnerTexts()) {
      const n = r.replace(/−/g, '-').match(/-?\d+(\.\d+)?/g).map(Number).slice(-5);
      if (n[3] === 0 && n[4] === 0) expect(n[2]).toBe(7.5);
    }
    await here(page, 'experiment', 1);
    await setNum(page, 'c0', 3); await setNum(page, 'c1', -1); await taskDone(page, 't-exact');
    // mastery: wrong answers fail, right ones pass
    const nums = (t) => (t.replace(/−/g, '-').match(/-?\d+/g) || []).map(Number);
    await go(page, 'mastery');
    await page.locator('.kl-mastery-start').click();
    const forms = page.locator('.kl-mastery-items .kl-question');
    await expect(forms).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      const f = forms.nth(i);
      if (await f.locator('input[type=radio]').count()) await f.locator('input[value="3"]').check(); else await f.locator('input.kl-input').fill('999');
      await f.locator('.kl-check').click();
    }
    await expect(page.locator('.kl-mastery-result')).toContainText('You need 3');
    await page.locator('.kl-mastery-start').click();
    for (let i = 0; i < 4; i++) {
      const f = forms.nth(i), qid = await f.getAttribute('data-qid'), n = nums((await f.locator('.kl-prompt').innerText()).replace(/^\d+\.\s*/, ''));
      const ans = { 'm-t': () => (n[0] + 2 * n[1]) / 5, 'm-d2': () => (n[0] - n[1]) ** 2 / 2, 'm-slope': () => (n[5] - n[1]) / 2, 'm-pred': () => (n[1] + n[3] + n[5]) / 3 + (n[5] - n[1]) }[qid];
      if (ans) await f.locator('input.kl-input').fill(String(ans()));
      else await f.locator(`input[value="${{ 'm-normal': 1, 'm-sum': 0 }[qid]}"]`).check();
      await f.locator('.kl-check').click();
    }
    await expect(page.locator('.kl-mastery-result')).toContainText('Mastery passed');
    expect(errors).toEqual([]);
  });
  test('Undo the tilt: one exact Gram–Schmidt step, normalizing, order, dependence, and rounding in three methods', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'walk-throughs on desktop; phones are checked below');
    await page.goto('https://knovay.com/learn/undo-the-tilt/');
    await go(page, 'explore');
    await setNum(page, 'c', 0.75); await notDone(page, 't-perp');
    await setNum(page, 'c', 1); await taskDone(page, 't-perp');
    await expect(page.locator('#explore .la-right')).toHaveCount(1);
    await here(page, 'explore', 1);
    await setNum(page, 's', 0.25); await notDone(page, 't-unit');
    await setNum(page, 's', 0.2); await taskDone(page, 't-unit');
    await go(page, 'experiment');
    await setNum(page, 'c', 0.5); await taskDone(page, 't-swap');
    await here(page, 'experiment', 1);
    await setNum(page, 'c', 2); await taskDone(page, 't-dep');
    await here(page, 'experiment', 2);
    await notDone(page, 't-cgs');
    await record(page, 'r-err');
    await choose(page, 'eps', 'e6'); await record(page, 'r-err'); await notDone(page, 't-cgs');
    await choose(page, 'eps', 'e8'); await taskDone(page, 't-cgs'); await record(page, 'r-err');
    await taskDone(page, 't-rec');
    // the table: as powers of 10, classical ≥ modified ≥ Householder in every row
    for (const r of await page.locator('[data-record="r-err"] tbody tr').allInnerTexts()) {
      const n = r.replace(/−/g, '-').match(/-?\d+(\.\d+)?/g).map(Number).slice(-4);
      expect(n[1]).toBeGreaterThanOrEqual(n[2]); expect(n[2]).toBeGreaterThanOrEqual(n[3]);
    }
    expect(errors).toEqual([]);
  });
  test('When volume disappears: height, shear, mirror, flat, scale and line, each from the learner', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'walk-throughs on desktop; phones are checked below');
    await page.goto('https://knovay.com/learn/when-volume-disappears/');
    await go(page, 'explore');
    await setNum(page, 'x', 1); await notDone(page, 't-double');
    await setNum(page, 'z', 2); await taskDone(page, 't-double');
    await setNum(page, 'z', 1); await taskDone(page, 't-slide');
    await setNum(page, 'z', -1); await taskDone(page, 't-mirror');
    await go(page, 'experiment');
    for (const [x, y, z] of [[0, 0, 1], [0, 0, 2], [1, 0, 0], [0, 0, 3]]) { await setNum(page, 'x', x); await setNum(page, 'y', y); await setNum(page, 'z', z); await record(page, 'r-vol'); }
    await taskDone(page, 't-rec');
    await setNum(page, 'x', 1); await setNum(page, 'y', 1); await setNum(page, 'z', 2); await taskDone(page, 't-flat');
    await expect(page.locator('#experiment .la-box-flat')).toHaveCount(1);
    await here(page, 'experiment', 1);
    await setNum(page, 's', 2); await notDone(page, 't-scale');
    await setNum(page, 's', -2); await taskDone(page, 't-scale');
    await here(page, 'experiment', 2);
    await setNum(page, 'x', 0); await setNum(page, 'y', 0); await setNum(page, 'z', 0); await notDone(page, 't-line');
    await setNum(page, 'x', -1); await setNum(page, 'y', -1); await taskDone(page, 't-line');
    expect(errors).toEqual([]);
  });
  test('Which directions matter most? Only the exact extreme directions count; eigen-directions are different; pictures rebuild', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'walk-throughs on desktop; phones are checked below');
    await page.goto('https://knovay.com/learn/which-directions-matter-most/');
    await go(page, 'explore');
    await setNum(page, 'theta', 44); await notDone(page, 't-max');
    await setNum(page, 'theta', 45); await taskDone(page, 't-max');
    await setNum(page, 'theta', 135); await taskDone(page, 't-min');
    await go(page, 'experiment');
    await setNum(page, 'theta', 45); await record(page, 'r-dirs'); await notDone(page, 't-eig');
    await setNum(page, 'theta', 90); await taskDone(page, 't-eig'); await record(page, 'r-dirs');
    await setNum(page, 'theta', 135); await record(page, 'r-dirs');
    await taskDone(page, 't-rec');
    await here(page, 'experiment', 1);
    await setNum(page, 'theta', 45); await taskDone(page, 't-sym');
    await here(page, 'experiment', 2);
    await notDone(page, 't-cross');
    await setNum(page, 'k', 3); await notDone(page, 't-cross');
    await setNum(page, 'k', 2); await taskDone(page, 't-cross');
    await here(page, 'experiment', 3);
    await setNum(page, 'k', 2); await taskDone(page, 't-face');
    await go(page, 'observe');
    await expect(page.locator('#observe .la-sv-line')).toHaveCount(2);
    expect(errors).toEqual([]);
  });
});

test.describe('Milestone 2D pages on every screen', () => {
  test('every id is unique, and every aria reference points to one element', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    // found by axe ("needs review: duplicate-id-aria") on 'When volume disappears': the 3D view wrote a second
    // <title> with the id of the page paragraph that names the drawing
    const urls = [...NEW.map((p) => LA + p), ...['how-close-can-you-get', 'undo-the-tilt', 'which-directions-matter-most', 'when-volume-disappears'].map((p) => 'https://knovay.com/learn/' + p + '/')];
    for (const u of urls) {
      await page.goto('about:blank'); await page.goto(u); await page.waitForTimeout(300);
      const bad = await page.evaluate(() => {
        const n = {}; document.querySelectorAll('[id]').forEach((e) => { n[e.id] = (n[e.id] || 0) + 1; });
        const dup = Object.keys(n).filter((k) => n[k] > 1);
        const refs = [...document.querySelectorAll('[aria-labelledby],[aria-describedby],[aria-controls]')].flatMap((e) => ['aria-labelledby', 'aria-describedby', 'aria-controls'].flatMap((a) => (e.getAttribute(a) || '').split(/\s+/).filter(Boolean)));
        return { dup, missing: refs.filter((r) => !n[r]) };
      });
      expect(bad, u).toEqual({ dup: [], missing: [] });
    }
    expect(errors).toEqual([]);
  });
  test('no sideways scrolling on phones, 320 to 412 px', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'mobile', 'phone layout');
    test.setTimeout(120000);
    const urls = [...NEW.map((p) => LA + p), LA + 'gram-schmidt-qr/#matrix=1,2,3,4;5,6,7,8;1,0,1,0;2,1,0,3', ...['how-close-can-you-get/#explore', 'undo-the-tilt/#experiment', 'which-directions-matter-most/#explore', 'which-directions-matter-most/#experiment', 'when-volume-disappears/#experiment'].map((p) => 'https://knovay.com/learn/' + p), LA + 'singular-value-decomposition/#matrix=1,0,1;0,1,1'];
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
      test.setTimeout(150000);   // many pages, each with a full axe run
      if (scheme === 'dark') await context.addCookies([{ name: 'kv_look', value: 'dark', domain: '.knovay.com', path: '/', secure: true, sameSite: 'Lax' }]);
      const urls = [...NEW.map((p) => LA + p), LA + 'orthogonality-projections/#v=1,2,3&s1=1,1,0&s2=1,0,1&kind=2', LA + 'gram-schmidt-qr/#matrix=1,2;2,4;0,1', LA + 'least-squares/#matrix=1,0;1,1;1,2&b=6,0,0', ...['how-close-can-you-get/#explore', 'how-close-can-you-get/#experiment', 'undo-the-tilt/#explore', 'undo-the-tilt/#experiment', 'which-directions-matter-most/#experiment', 'when-volume-disappears/#explore'].map((p) => 'https://knovay.com/learn/' + p), LA + 'singular-value-decomposition/#matrix=1,0;1,1;0,1', LA + 'low-rank-approximation/#matrix=1,2;3,4', LA + 'determinants-volume/#matrix=1,0,1;0,1,1;1,1,2'];
      for (const u of urls) {
        await page.goto(u); await page.waitForTimeout(300);
        await page.addScriptTag({ content: AXE });
        const v = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((x) => ({ id: x.id, impact: x.impact, t: x.nodes.slice(0, 3).map((n) => n.target.join(' ')) })));
        expect(v.filter((x) => ['serious', 'critical'].includes(x.impact)).map((x) => `${u}: ${x.id} ${x.t.join(' | ')}`)).toEqual([]);
      }
    });
  }
});

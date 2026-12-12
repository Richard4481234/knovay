// The linear algebra lab (Milestone 2B) in a real browser.
//   • the drawing agrees with the numbers: arrow tips with the matrix entries, drawn areas with |det A|, the
//     mirrored F with the sign of det A, the combination arrow with a·u + b·v, the current matrix with the engine
//   • exact results are shown exactly, approximate ones with ≈; singular and nearly singular matrices are labelled
//   • learners can do everything from the keyboard; investigations count learner actions, not presets
//   • no console errors, no sideways scrolling on phones, no serious axe issues, light and dark
import { test, expect } from './fixtures.mjs';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const LA = 'https://knovay.com/linear-algebra/';
const LAB = JSON.parse(fs.readFileSync(new URL('../../content/linear-algebra/lab.json', import.meta.url), 'utf8'));
const REG = JSON.parse(fs.readFileSync(new URL('../../data/registry.json', import.meta.url), 'utf8'));
const LESSONS = REG.items.filter((i) => i.type !== 'simulation' && (i.subjects || []).includes('linear-algebra')).length;

// SVG polygon points of an element, converted back to world coordinates for a plane of range R (viewBox 600).
const worldPoints = (pts, R) => pts.trim().split(/\s+/).map((p) => p.split(',').map(Number)).map(([x, y]) => [(x / 600) * 2 * R - R, R - (y / 600) * 2 * R]);
const shoelace = (P) => P.reduce((s, p, i) => s + p[0] * P[(i + 1) % P.length][1] - P[(i + 1) % P.length][0] * p[1], 0) / 2;
async function setMatrix(page, a, b, c, d) { for (const [id, v] of [['#la-a', a], ['#la-b', b], ['#la-c', c], ['#la-d', d]]) await page.fill(id, String(v)); }
async function drawn(page) {
  return page.evaluate(() => {
    const R = window.__la.state.range;
    const tip = (sel) => { const p = document.querySelector(sel); return p ? p.getAttribute('points').split(' ')[0].split(',').map(Number) : null; };
    return { R, c1: tip('[data-layer="vectors"] .la-c1 polygon'), c2: tip('[data-layer="vectors"] .la-c2 polygon'), shape: (document.querySelector('[data-layer="fill"] .la-shape') || {}).getAttribute?.('points') };
  });
}

test.describe('Matrix transformations (flagship)', () => {
  test('the drawing agrees with the entries, the determinant and the orientation', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'geometry check once');
    await page.goto(LA + 'matrix-transformations/');
    await page.selectOption('#la-shape', 'square');
    const cases = [[2, -1, 1, 1], [1, 2, 3, 4], ['1/2', 0, 0, 3], [0, 1, 1, 0], [-1.5, 0.5, 2, '2/3']];
    for (const [a, b, c, d] of cases) {
      await setMatrix(page, a, b, c, d);
      const f = await page.evaluate(() => { const x = window.__la.analyse(); return { det: x.det.toNumber(), detText: x.det.toString(), rank: x.rank, A: x.A.map((r) => r.map((q) => q.toNumber())) }; });
      const g = await drawn(page);
      const w = (p) => [(p[0] / 600) * 2 * g.R - g.R, g.R - (p[1] / 600) * 2 * g.R];
      const t1 = w(g.c1), t2 = w(g.c2);
      expect(Math.abs(t1[0] - f.A[0][0]) + Math.abs(t1[1] - f.A[1][0]), `column 1 tip for ${a},${b},${c},${d}`).toBeLessThan(0.02);
      expect(Math.abs(t2[0] - f.A[0][1]) + Math.abs(t2[1] - f.A[1][1])).toBeLessThan(0.02);
      const area = shoelace(worldPoints(g.shape, g.R));
      expect(Math.abs(area - f.det), `drawn signed area ${area} vs det ${f.det}`).toBeLessThan(0.03);
      await expect(page.locator('#la-det b')).toHaveText(f.detText);   // the exact value, as a fraction when it is one
      await expect(page.locator('#la-orient')).toContainText(f.det > 0 ? 'kept' : 'reversed');
    }
    // exact fractions are shown as fractions, and the inverse is exact
    await setMatrix(page, 2, 1, 1, 1);
    await expect(page.locator('#la-inv .la-matrix')).toHaveAttribute('aria-label', /A inverse/);
    expect(await page.locator('#la-inv .la-matrix td').allTextContents()).toEqual(['1', '−1', '−1', '2']);
    await setMatrix(page, 3, 0, 0, 2);
    await expect(page.locator('#la-inv')).toContainText('1/3');
    expect(errors).toEqual([]);
  });

  test('singular, nearly singular and approximate matrices are described honestly', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'behaviour, not layout');
    await page.goto(LA + 'matrix-transformations/');
    await page.click('[data-preset="singular"]');
    await expect(page.locator('#la-det')).toContainText('= 0');
    await expect(page.locator('#la-rank')).toHaveText(/^1/);
    await expect(page.locator('#la-kernel')).toContainText('(−2, 1)');
    await expect(page.locator('#la-oneone')).toContainText('no: v = (2, 1) and v + (−2, 1) = (0, 2) both land on (4, 8)');
    await expect(page.locator('#la-inv')).toContainText('no');
    await expect(page.locator('.la-image-line')).toHaveCount(1);
    await expect(page.locator('.la-kernel-line')).toHaveCount(1);
    await page.click('[data-preset="zero"]');
    await expect(page.locator('#la-rank')).toHaveText(/^0/);
    await expect(page.locator('#la-kernel')).toHaveText('the whole plane');
    await page.click('[data-preset="near"]');
    await expect(page.locator('#la-warning')).toBeVisible();
    await expect(page.locator('#la-warning')).toContainText('Grid crowding');   // a statement about the picture
    await expect(page.locator('#la-warning')).toContainText('det A = 1/20');
    await expect(page.locator('#la-rank')).toHaveText(/^2/);
    await expect(page.locator('#la-cond')).toContainText('moderately sensitive');
    // perpendicular columns, yet ill-conditioned: the angle test alone would miss it (Milestone 2C)
    await page.click('[data-preset="illcond"]');
    await expect(page.locator('#la-warning')).toContainText('Ill-conditioned (condition number about 1000)');
    await expect(page.locator('#la-warning')).not.toContainText('Grid crowding');
    await expect(page.locator('#la-cond')).toContainText('κ = σmax / σmin ≈ 1000: ill-conditioned');
    await expect(page.locator('#la-sv')).toContainText('σmin ≈ 0.001');
    await expect(page.locator('#la-cond')).toContainText('A nonzero determinant guarantees an inverse exists; it does not say how sensitive');
    // floating-point entries at very different scales: rank from singular values, not from an absolute tolerance
    for (const [id, v] of [['a', '1e12'], ['b', '0'], ['c', '0'], ['d', 'cos(0)']]) { await page.fill(`#la-${id}`, v); await page.press(`#la-${id}`, 'Tab'); }
    await expect(page.locator('#la-mode')).toBeVisible();
    await expect(page.locator('#la-rank')).toHaveText(/^2/);
    await expect(page.locator('#la-cond')).toContainText('severely ill-conditioned');
    for (const [id, v] of [['a', 'cos(30°)'], ['b', 'sin(30°)'], ['c', '2*cos(30°)'], ['d', '2*sin(30°)']]) { await page.fill(`#la-${id}`, v); await page.press(`#la-${id}`, 'Tab'); }
    await expect(page.locator('#la-rank')).toHaveText(/^1/);
    await expect(page.locator('#la-warning')).toContainText('Numerically singular');
    await expect(page.locator('#la-warning')).toContainText('does not prove A is singular');
    // an irrational rotation: approximate, and every result marked ≈, even the determinant 1
    await page.fill('#la-angle', '30'); await page.click('#la-rotate-go');
    await expect(page.locator('#la-mode')).toBeVisible();
    await expect(page.locator('#la-det b')).toHaveText('≈1');
    await expect(page.locator('#la-area')).toContainText('≈1');
    // 90° is exact
    await page.fill('#la-angle', '90'); await page.click('#la-rotate-go');
    await expect(page.locator('#la-mode')).toBeHidden();
    await expect(page.locator('#la-det b')).toHaveText('1');
    // a bad entry is refused with a message and leaves the matrix as it was
    await page.fill('#la-a', '1/0');
    await expect(page.locator('#la-a')).toHaveAttribute('aria-invalid', 'true');
    await expect(page.locator('#la-entry-msg')).toContainText('Division by zero');
    await expect(page.locator('#la-det b')).toHaveText('1');
    expect(errors).toEqual([]);
  });

  test('keyboard: move the column tips with arrow keys; investigations count only the learner', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'behaviour, not layout');
    await page.goto(LA + 'matrix-transformations/');
    await page.click('[data-preset="rot90"]');
    await expect(page.locator('[data-inv="rotate-quarter"] .la-inv-status')).toHaveText('Not done yet');   // a preset does not count
    await page.click('[data-preset="identity"]');
    const h1 = page.locator('.la-h-c1');
    await h1.focus();
    await expect(h1).toHaveAttribute('aria-label', /column 1.*\(1, 0\)/);
    await page.keyboard.press('Shift+ArrowLeft'); await page.keyboard.press('Shift+ArrowUp');     // î -> (0, 1)
    const h2 = page.locator('.la-h-c2'); await h2.focus();
    await page.keyboard.press('Shift+ArrowLeft'); await page.keyboard.press('Shift+ArrowDown');   // ĵ -> (-1, 0)
    expect([await page.inputValue('#la-a'), await page.inputValue('#la-b'), await page.inputValue('#la-c'), await page.inputValue('#la-d')]).toEqual(['0', '-1', '1', '0']);
    await expect(page.locator('[data-inv="rotate-quarter"] .la-inv-status')).toHaveText('Done');
    await expect(page.locator('#la-plane-desc')).toContainText('A sends î to (0, 1) and ĵ to (minus 1, 0)');
    // the investigation is remembered after a reload, in this browser only
    await page.reload();
    await expect(page.locator('[data-inv="rotate-quarter"] .la-inv-status')).toHaveText('Done');
    const stored = await page.evaluate(() => JSON.parse(localStorage.getItem('kv-learn')).labs);
    // on the way, the learner's own moves also passed through a rank-1 matrix and a shear: those count too
    expect(Object.keys(stored['matrix-transformations'].done).sort()).toEqual(['flatten-line', 'keep-area', 'rotate-quarter']);
    expect(errors).toEqual([]);
  });

  test('reduced motion: Play jumps straight to the result', async ({ page }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'behaviour');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto(LA + 'matrix-transformations/');
    await page.click('[data-preset="shear"]');
    await page.click('#la-play');
    expect(await page.inputValue('#la-t')).toBe('100');
    await page.fill('#la-t', '40'); await page.locator('#la-t').dispatchEvent('input');
    await expect(page.locator('#la-t')).toHaveAttribute('aria-valuetext', '40% of the way from x to A·x');
    await expect(page.locator('.la-h-c1')).toBeHidden();   // handles leave while the picture is half-way
  });
});

test.describe('Vectors, span and linear combinations', () => {
  test('the combination arrow is a·u + b·v; dependent vectors span a line; targets are reached exactly', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'behaviour');
    await page.goto(LA + 'vectors-span/');
    await page.fill('#la-w0', '3/2'); await page.fill('#la-w1', '-1/2');
    await expect(page.locator('#la-comb b')).toHaveText('(7/2, 1/2)');   // 3/2·(2, 1) − 1/2·(−1, 2)
    const tip = await page.evaluate(() => { const p = document.querySelector('[data-layer="vectors"] .la-sum polygon').getAttribute('points').split(' ')[0].split(',').map(Number); const R = window.__la.st.range; return [(p[0] / 600) * 2 * R - R, R - (p[1] / 600) * 2 * R]; });
    expect(Math.abs(tip[0] - 3.5) + Math.abs(tip[1] - 0.5)).toBeLessThan(0.02);
    await expect(page.locator('#la-span')).toContainText('the whole plane');
    await expect(page.locator('#la-ind')).toContainText('yes');
    // the target (3, 4) needs a = 2, b = 1
    await page.fill('#la-w0', '2'); await page.fill('#la-w1', '1');
    await expect(page.locator('#la-target-text')).toContainText('On target');
    await expect(page.locator('[data-inv="reach-target"] .la-inv-status')).toHaveText('Done');
    // make v = −2u: dependent, a line, and the target becomes unreachable
    await page.fill('#la-v0', '-4'); await page.fill('#la-v1', '-2');
    await expect(page.locator('#la-ind')).toContainText('v = −2·u');
    await expect(page.locator('#la-span')).toContainText('the line through 0 and (2, 1)');
    await expect(page.locator('#la-dim')).toHaveText('1');
    await expect(page.locator('.la-span-line')).toHaveCount(1);
    await expect(page.locator('[data-inv="collapse-line"] .la-inv-status')).toHaveText('Done');
    await expect(page.locator('[data-inv="unreachable"] .la-inv-status')).toHaveText('Done');   // (3, 4) is off that line
    await page.click('#la-target-solve');
    await expect(page.locator('#la-target-result')).toContainText('No weights work');
    // three vectors in the plane are always dependent
    await page.fill('#la-v0', '-1'); await page.fill('#la-v1', '2');
    await page.locator('#la-third').check();
    await expect(page.locator('#la-ind')).toContainText('dependent');
    await expect(page.locator('#la-basis')).toContainText('w is not needed');
    expect(errors).toEqual([]);
  });

  test('in space: a plane with its equation, a line, all of space; the view turns from the keyboard', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'behaviour');
    await page.goto(LA + 'vectors-span/');
    await page.click('#la-tab-3d');
    await expect(page.locator('#la-space')).toBeVisible();
    await expect(page.locator('#la-plane')).toBeHidden();
    await page.click('[data-s3="flat"]');
    await expect(page.locator('#la-span')).toContainText('the plane through 0');
    await expect(page.locator('#la-span')).toContainText('x − 2y − z = 0');     // (1, 0, 1) × (2, 1, 0) = (−1, 2, 1); both vectors satisfy it
    await expect(page.locator('#la-ind')).toContainText('w = u + v');
    await page.click('[data-s3="space"]');
    await expect(page.locator('#la-span')).toHaveText('all of space, ℝ³');
    await page.click('[data-s3="line"]');
    await expect(page.locator('#la-dim')).toHaveText('1');
    const before = await page.locator('#la-space').innerHTML();
    await page.locator('#la-space').focus(); await page.keyboard.press('ArrowRight');
    expect(await page.locator('#la-space').innerHTML()).not.toEqual(before);
    // typed vectors that span space complete the investigation; the examples did not
    await expect(page.locator('[data-inv="fill-space"] .la-inv-status')).toHaveText('Not done yet');
    await page.locator('#la-third').check();
    for (const [id, v] of [['#la-u0', 1], ['#la-u1', 0], ['#la-u2', 0], ['#la-v0', 0], ['#la-v1', 1], ['#la-v2', 0], ['#la-w0', 1], ['#la-w1', 1], ['#la-w2', 1]]) await page.fill(id, String(v));
    await expect(page.locator('[data-inv="fill-space"] .la-inv-status')).toHaveText('Done');
    expect(errors).toEqual([]);
  });
});

test.describe('Gaussian elimination and RREF', () => {
  test('learner row operations, undo and redo, echelon checks, and a contradiction', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'behaviour');
    await page.goto(LA + 'row-reduction/');
    await page.click('[data-rr-preset="none"]');
    const add = async (i, c, j) => { await page.selectOption('#la-add-i', String(i)); await page.fill('#la-add-c', c); await page.selectOption('#la-add-j', String(j)); await page.click('[data-op="add"] button'); };
    await add(1, '-1', 0);
    await expect(page.locator('#la-history li').first()).toContainText('R₂ → R₂ − R₁');
    await expect(page.locator('#la-history li').first()).toContainText('Undo with R₂ → R₂ + R₁');
    await add(2, '-2', 0); await add(2, '-1', 1);
    await expect(page.locator('#la-badge-ref')).toHaveClass(/is-ok/);
    await expect(page.locator('#la-read')).toContainText('No solution. Row 3 says 0 = 2');
    await expect(page.locator('[data-inv="spot-inconsistent"] .la-inv-status')).toHaveText('Done');
    await expect(page.locator('#la-compare')).toContainText('the current matrix is E·A');
    await page.click('#la-undo');
    await expect(page.locator('#la-badge-ref')).not.toHaveClass(/is-ok/);
    await page.click('#la-redo');
    await expect(page.locator('#la-badge-ref')).toHaveClass(/is-ok/);
    // forbidden operations are refused with a reason
    await page.fill('#la-scale-c', '0'); await page.click('[data-op="scale"] button');
    await expect(page.locator('#la-op-msg')).toContainText('not allowed');
    expect(errors).toEqual([]);
  });

  test('automatic steps reach the engine\'s RREF, and do not count as the learner\'s', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'behaviour');
    await page.goto(LA + 'row-reduction/');
    await page.click('[data-rr-preset="infinite"]');
    await page.click('#la-hint');
    await expect(page.locator('#la-hint-text')).toContainText('Next: R₂ → R₂ − 2·R₁');
    await page.click('#la-finish');
    await expect(page.locator('#la-badge-rref')).toHaveClass(/is-ok/);
    const cells = await page.locator('#la-rr-current tbody td').allTextContents();
    expect(cells.map((t) => t.replace(/ \(.*\)$/, ''))).toEqual(['1', '2', '0', '4', '0', '0', '1', '1', '0', '0', '0', '0']);
    await expect(page.locator('#la-read')).toContainText('x = (4, 0, 1) + s·(−2, 1, 0)');
    await expect(page.locator('#la-read')).toContainText('a line in ℝ³');
    await expect(page.locator('[data-inv="free-variable"] .la-inv-status')).toHaveText('Not done yet');
    await page.click('[data-rr-preset="null"]'); await page.click('#la-finish');
    await expect(page.locator('#la-read')).toContainText('Rank + nullity = 2 + 2 = 4');
    await page.click('[data-rr-preset="inverse"]'); await page.click('#la-finish');
    await expect(page.locator('#la-read')).toContainText('The left block is the identity');
    // an inconsistent system: the textbook RREF of [A | b] ends with the row 0 0 0 | 1, its pivot in the b column
    await page.click('[data-rr-preset="none"]');
    await page.click('#la-finish');
    await expect(page.locator('#la-badge-rref')).toHaveClass(/is-ok/);
    const none = await page.locator('#la-rr-current tbody td').allTextContents();
    expect(none.map((t) => t.replace(/ \(.*\)$/, ''))).toEqual(['1', '0', '−1', '0', '0', '1', '2', '0', '0', '0', '0', '1']);
    await expect(page.locator('#la-rr-current tbody tr').nth(2).locator('td.la-pivot')).toHaveCount(1);
    await expect(page.locator('#la-read')).toContainText('Row 3 says 0 = 1');
    await expect(page.locator('#la-read')).toContainText('a pivot in the right-hand column');
    await expect(page.locator('#la-history')).toContainText('the pivot in the right-hand column');
    // a matrix passed from the span explorer
    await page.goto(LA + 'row-reduction/#matrix=2,-1;1,2');
    await expect(page.locator('#la-rr-grid input')).toHaveCount(4);
    await expect(page.locator('#la-rhs')).toHaveValue('0');
    expect(errors).toEqual([]);
  });
});

test.describe('Lab pages on every screen', () => {
  const PAGES = ['', 'matrix-transformations/', 'vectors-span/', 'row-reduction/'];
  test('no sideways scrolling on phones', async ({ page }, ti) => {
    test.skip(ti.project.name !== 'mobile', 'phone layout');
    for (const width of [412, 390, 360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      for (const p of PAGES) {
        await page.goto(LA + p); await page.waitForTimeout(200);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${p} at ${width}px`).toBeLessThanOrEqual(0);
        // the default examples also fit inside their own boxes (a wide matrix may scroll inside its box; the default must not)
        const inner = await page.evaluate(() => [...document.querySelectorAll('#la-rr-grid, .la-rr-scroll, #la-vecgrid, .la-entries')].map((e) => [e.id || e.className, e.scrollWidth - e.clientWidth]).filter(([, d]) => d > 0));
        expect(inner, `${p} at ${width}px`).toEqual([]);
      }
    }
  });
  for (const scheme of ['light', 'dark']) {
    test(`axe: no serious or critical issues (${scheme})`, async ({ browser }, ti) => {
      test.skip(ti.project.name === 'tablet', 'desktop and phone cover it');
      const ctx = await browser.newContext({ ...(ti.project.use || {}), bypassCSP: true, colorScheme: scheme, ignoreHTTPSErrors: true });
      const { HOSTS } = await import('./fixtures.mjs');
      const path = await import('node:path');
      await ctx.route('**/*', async (route) => {
        const u = new URL(route.request().url()), root = HOSTS[u.hostname]; if (!root) return route.abort();
        let fp = path.join(root, decodeURIComponent(u.pathname)); if (fs.existsSync(fp) && fs.statSync(fp).isDirectory()) fp = path.join(fp, 'index.html');
        if (!fs.existsSync(fp)) return route.fulfill({ status: 404, body: '' });
        const ext = path.extname(fp); return route.fulfill({ status: 200, body: fs.readFileSync(fp), headers: { 'content-type': { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.json': 'application/json' }[ext] || 'application/octet-stream' } });
      });
      const page = await ctx.newPage();
      for (const p of [...PAGES, 'vectors-span/#3d', '../learn/matrices-as-transformations/#experiment']) {
        await page.goto(LA + p.replace('#3d', ''));
        if (p.endsWith('#3d')) await page.click('#la-tab-3d');
        if (p.includes('row-reduction')) { await page.click('[data-rr-preset="infinite"]'); await page.click('#la-finish'); }
        await page.waitForTimeout(250);
        await page.addScriptTag({ content: AXE });
        const v = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((x) => ({ id: x.id, impact: x.impact, t: x.nodes.slice(0, 3).map((n) => n.target.join(' ')) })));
        expect(v.filter((x) => ['serious', 'critical'].includes(x.impact)).map((x) => `${p}: ${x.id} ${x.t.join(' | ')}`)).toEqual([]);
      }
      await ctx.close();
    });
  }
  test('the hub lists the explorers, says the lab is not complete, and the Labs menu names Linearia', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'content');
    await page.goto(LA);
    await expect(page.locator('.la-card')).toHaveCount(LAB.explorers.length);   // pathway checks in linearia-2c.spec.mjs and linearia-2d.spec.mjs
    await expect(page.locator('main')).toContainText(`${(LAB.nameInSentence || LAB.name)[0].toUpperCase()}${(LAB.nameInSentence || LAB.name).slice(1)} is not complete`);
    await expect(page.locator('main')).toContainText('singular value decomposition');
    await page.goto('https://knovay.com/');
    await page.click('.kv-labsmenu-btn');
    await expect(page.locator('#kv-labs-list')).toContainText(LAB.menuName || LAB.name);
    await expect(page.locator('.kv-labpanel[data-product="linear-algebra"]')).toContainText(`${LAB.explorers.length} explorers`);
    expect(errors).toEqual([]);
  });
});

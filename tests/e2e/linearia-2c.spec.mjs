// Linearia, Milestone 2C, in a real browser.
//   • the four new explorers: the drawing agrees with the engine (eigen-directions, products, coordinates, subspaces)
//   • links between explorers carry exact matrices, and bad links are refused, never evaluated
//   • the pathway on the hub, the collapsible readouts, Reset
//   • the four guided activities: tasks complete only from learner actions; a full mastery pass on one
//   • no console errors; nothing scrolls sideways on phones; no serious axe issues (light and dark)
import { test, expect } from './fixtures.mjs';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');
const LA = 'https://knovay.com/linear-algebra/';
const LAB = JSON.parse(fs.readFileSync(new URL('../../content/linear-algebra/lab.json', import.meta.url), 'utf8'));
const REG = JSON.parse(fs.readFileSync(new URL('../../data/registry.json', import.meta.url), 'utf8'));
const LESSONS = REG.items.filter((i) => i.type !== 'simulation' && (i.subjects || []).includes('linear-algebra')).length;
const NEW = ['fundamental-subspaces/', 'eigenvalues-eigenvectors/', 'composition-inverses/', 'change-of-basis/'];

// The tip of the first arrow of a class in a plane, in SVG units relative to the origin (y up).
const tipOf = (page, svg, cls) => page.evaluate(([svg, cls]) => {
  const pg = document.querySelector(`#${svg} [data-layer="vectors"] ${cls} polygon`); if (!pg) return null;
  const [x, y] = pg.getAttribute('points').split(' ')[0].split(',').map(Number);
  return [x - 300, 300 - y];
}, [svg, cls]);

test.describe('Eigenvalues and eigenvectors', () => {
  test('at an eigen-direction A·v is drawn on the line of v; complex cases draw no eigen-line; the zero vector is refused', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'geometry check once');
    await page.goto(LA + 'eigenvalues-eigenvectors/');
    // symmetric default [[2,1],[1,2]]: turn v to 45°
    await page.evaluate(() => window.__la.turnTo(45));
    const v = await tipOf(page, 'la-plane', '.la-v'), av = await tipOf(page, 'la-plane', '.la-sum');
    const cross = (v[0] * av[1] - v[1] * av[0]) / (Math.hypot(...v) * Math.hypot(...av));
    expect(Math.abs(cross)).toBeLessThan(0.02);
    expect(Math.hypot(...av) / Math.hypot(...v)).toBeGreaterThan(2.8);   // drawn about 3 times as long
    await expect(page.locator('#la-vals')).toContainText('3');
    // 90° rotation: complex, no eigen-line, and the page says so
    await page.click('[data-preset="rot90"]');
    await expect(page.locator('#la-vals')).toContainText('i');
    expect(await page.locator('#la-plane [data-layer="lines"] .la-eig-line').count()).toBe(0);
    // the zero vector is refused as an eigenvector candidate
    await page.fill('#la-vx', '0'); await page.fill('#la-vy', '0'); await page.locator('#la-vy').press('Tab');
    await expect(page.locator('#la-v-msg')).toContainText(/zero/i);
    // a defective Jordan block: one eigen-line, not diagonalizable
    await page.click('[data-preset="jordan"]');
    await expect(page.locator('#la-diag')).toContainText(/not/i);
    expect(errors).toEqual([]);
  });
  test('an irrational example stays exact and symbolic; a link loads the matrix; a bad link is refused', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'eigenvalues-eigenvectors/#matrix=2,1;1,1');
    await expect(page.locator('#la-vals')).toContainText('√5');
    await expect(page.locator('#la-a')).toHaveValue('2');
    // 40-character entries (the input limit): the exact square root finishes at once (a 2C fix; this used to freeze)
    await page.goto(LA + 'eigenvalues-eigenvectors/#matrix=99999999999999999991/77777777777777777773,2;3,99999999999999999995/77777777777777777773');
    await expect(page.locator('#la-vals')).toContainText('√', { timeout: 3000 });
    await page.goto(LA + 'eigenvalues-eigenvectors/#matrix=alert(1),2;3,4');
    await expect(page.locator('#la-a')).not.toHaveValue(/alert/);
    expect(errors).toEqual([]);
  });
});

test.describe('The four fundamental subspaces', () => {
  test('rank + nullity = n for every example; the subspaces in each picture are at right angles', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'fundamental-subspaces/');
    for (const p of ['deficient', 'rank1', 'tall', 'wide', 'invertible', 'zero', 'flat2', 'r4']) {
      await page.click(`[data-preset="${p}"]`);
      const f = await page.evaluate(() => { const f = window.__la.facts; const n = (v) => v.map((x) => x.toNumber()); return { m: f.m, n: f.n, rank: f.rank, nullity: f.nullity, left: f.leftNullity, row: f.row.map(n), nul: f.null.map(n), col: f.col.map(n), lnull: f.leftNull.map(n) }; });
      expect(f.rank + f.nullity, p).toBe(f.n);
      expect(f.rank + f.left, p).toBe(f.m);
      const dot = (a, b) => a.reduce((s, x, i) => s + x * b[i], 0);
      for (const r of f.row) for (const x of f.nul) expect(Math.abs(dot(r, x)), `${p}: row ⟂ null`).toBeLessThan(1e-12);
      for (const c of f.col) for (const y of f.lnull) expect(Math.abs(dot(c, y)), `${p}: col ⟂ left null`).toBeLessThan(1e-12);
    }
    // the learner's own dot-product check
    await page.click('[data-preset="deficient"]');
    await expect(page.locator('#la-dot-out')).toBeVisible();
    expect(errors).toEqual([]);
  });
  test('a link from row reduction opens the same matrix', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'row-reduction/#matrix=1,2,3;2,4,6');
    await page.locator('#la-links a').first().click();
    await expect(page).toHaveURL(/fundamental-subspaces\/#matrix=/);
    // 3C.1: the poll can run after the address changes and before the new page's script has defined window.__la;
    // a TypeError there ended the test instead of polling again (seen 3 times in 40 runs under load)
    await expect.poll(() => page.evaluate(() => window.__la && window.__la.facts && window.__la.facts.rank)).toBe(1);
    expect(errors).toEqual([]);
  });
});

test.describe('Composition and inverses', () => {
  test('each panel shows the product it names; the orders differ; determinants multiply; undo restores', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'composition-inverses/');
    const f = await page.evaluate(() => { const f = window.__la.facts; const n = (M) => M.map((r) => r.map((x) => x.toNumber())); return { AB: n(f.AB), BA: n(f.BA), dA: f.dA.toNumber(), dB: f.dB.toNumber(), dAB: f.dAB.toNumber(), dBA: f.dBA.toNumber(), commute: f.commute }; });
    expect(f.commute).toBe(false);
    expect(f.AB).not.toEqual(f.BA);
    expect(f.dAB).toBe(f.dA * f.dB); expect(f.dBA).toBe(f.dAB);
    // the last panel of each row draws î's image at the product's first column
    // î's image in the last panel points along column 1 of A·B, and ĵ's along column 2, with the same length ratio
    const t1 = await tipOf(page, 'la-p-ab2', '.la-c1'), t2 = await tipOf(page, 'la-p-ab2', '.la-c2');
    const c1 = [f.AB[0][0], f.AB[1][0]], c2 = [f.AB[0][1], f.AB[1][1]];
    const sinAng = (p, q) => (p[0] * q[1] - p[1] * q[0]) / (Math.hypot(...p) * Math.hypot(...q));
    expect(Math.abs(sinAng(t1, c1))).toBeLessThan(0.03); expect(t1[0] * c1[0] + t1[1] * c1[1]).toBeGreaterThan(0);
    expect(Math.abs(sinAng(t2, c2))).toBeLessThan(0.03); expect(t2[0] * c2[0] + t2[1] * c2[1]).toBeGreaterThan(0);
    expect(Math.hypot(...t1) / Math.hypot(...t2)).toBeCloseTo(Math.hypot(...c1) / Math.hypot(...c2), 1);
    await page.click('[data-preset="collapse"]');
    await expect(page.locator('#la-undo-text')).toContainText(/cannot|no inverse/i);
    await page.click('[data-preset="inverse"]');
    await page.click('#la-undo-go');
    await expect(page.locator('#la-undo-text')).toContainText(/back|restor|identity/i);
    expect(errors).toEqual([]);
  });
});

test.describe('Change of basis and diagonalization', () => {
  test('coordinates rebuild v; a dependent basis is refused; the eigenbasis makes [A]_B diagonal', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'change-of-basis/#matrix=2,1;1,2&b1=1,1&b2=-1,1&v=3,1');
    const f = await page.evaluate(() => { const f = window.__la.facts; return { c: f.coords.map((x) => x.toNumber()), b1: f.b1.map((x) => x.toNumber()), b2: f.b2.map((x) => x.toNumber()), v: f.v.map((x) => x.toNumber()), diag: f.diagonal }; });
    expect(f.c[0] * f.b1[0] + f.c[1] * f.b2[0]).toBeCloseTo(f.v[0], 12);
    expect(f.c[0] * f.b1[1] + f.c[1] * f.b2[1]).toBeCloseTo(f.v[1], 12);
    expect(f.c).toEqual([2, -1]);
    expect(f.diag).toBeTruthy();
    await expect(page.locator('#la-diag')).toContainText('PDP⁻¹');
    await expect(page.locator('#la-AB')).not.toContainText('not defined');
    // b₂ on the line of b₁: not a basis, no coordinates
    await page.fill('#la-b20', '2'); await page.fill('#la-b21', '2'); await page.locator('#la-b21').press('Tab');
    await expect(page.locator('#la-coords')).toContainText('not a basis');
    await expect(page.locator('#la-AB')).toContainText('not defined');
    expect(errors).toEqual([]);
  });
});

test.describe('Links, the pathway and the interface', () => {
  test('the flagship sends its exact matrix to the other explorers, and reads a link itself', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'once');
    await page.goto(LA + 'matrix-transformations/#matrix=1,2;2,4&v=1,1');
    await expect(page.locator('#la-det')).toContainText('= 0');
    await page.locator('#la-links a', { hasText: 'Eigenvectors' }).click();
    await expect(page).toHaveURL(/eigenvalues-eigenvectors\/#matrix=1,2;2,4/);
    await expect(page.locator('#la-vals')).toContainText('5');
    // fractions stay exact through a link
    await page.goto(LA + 'matrix-transformations/#matrix=1/3,0;0,1/2');
    await expect(page.locator('#la-det')).toContainText('1/6');
    // an approximate matrix is not sent anywhere: the links say why
    await page.click('[data-preset="illcond"]');
    await page.fill('#la-a', 'cos(30°)'); await page.locator('#la-a').press('Tab');
    await expect(page.locator('#la-links')).toContainText(/exact/);
    expect(errors).toEqual([]);
  });
  test('the hub shows the whole pathway and every explorer, and still says Linearia is not complete', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'content');
    await page.goto(LA);
    await expect(page.locator('.la-path > li')).toHaveCount(LAB.pathway.length);
    await expect(page.locator('.la-card')).toHaveCount(LAB.explorers.length);
    await expect(page.locator('main')).toContainText(`${(LAB.nameInSentence || LAB.name)[0].toUpperCase()}${(LAB.nameInSentence || LAB.name).slice(1)} is not complete`);
    await expect(page.locator('.la-path')).toContainText('Change of basis and diagonalization');
    for (const id of ['where-does-the-dimension-go', 'does-order-matter', 'discover-an-eigenvector', 'a-new-coordinate-system']) await expect(page.locator(`.la-path a[href="/learn/${id}/"]`)).toHaveCount(1);
    await page.goto(LA + 'row-reduction/');
    await expect(page.locator('.la-path-nav')).toContainText(`Step ${LAB.pathway.findIndex((s) => s.explorer === 'row-reduction') + 1} of ${LAB.pathway.length}`);
    await page.goto('https://knovay.com/subjects/linear-algebra/');
    await expect(page.locator('main .kv-card')).toHaveCount(LAB.explorers.length + LESSONS);   // every explorer and every Linearia lesson
    expect(errors).toEqual([]);
  });
  test('secondary readouts collapse on phones but stay open on desktop; Reset restores the start', async ({ page, errors }, ti) => {
    test.skip(ti.project.name === 'tablet', 'desktop and phone');
    await page.goto(LA + 'matrix-transformations/');
    const open = await page.locator('#la-more').evaluate((d) => d.open);
    expect(open).toBe(ti.project.name === 'desktop');
    await expect(page.locator('#la-det')).toBeVisible();   // the main readouts are never collapsed
    await page.click('[data-preset="shear"]');
    await page.click('#la-reset');
    await expect(page.locator('#la-det')).toContainText('= 1');
    // Enlarge: the same live drawing fills the screen; Esc brings it back and focus returns to the button
    await page.click('.la-expand');
    await expect(page.locator('.la-figure')).toHaveClass(/la-expanded/);
    const box = await page.locator('#la-plane').boundingBox(), vp = page.viewportSize();
    expect(Math.max(box.width, box.height)).toBeGreaterThan(Math.min(vp.width, vp.height) - 40);
    await page.keyboard.press('Escape');
    await expect(page.locator('.la-figure')).not.toHaveClass(/la-expanded/);
    await expect(page.locator('.la-expand')).toBeFocused();
    expect(errors).toEqual([]);
  });
});

test.describe('The new pages on every screen', () => {
  test('no sideways scrolling on phones, 320 to 412 px', async ({ page }, ti) => {
    test.skip(ti.project.name !== 'mobile', 'phone layout');
    const urls = [...NEW.map((p) => LA + p), LA, ...['where-does-the-dimension-go/#explore', 'does-order-matter/#experiment', 'discover-an-eigenvector/#explore', 'a-new-coordinate-system/#experiment'].map((p) => 'https://knovay.com/learn/' + p)];
    for (const width of [412, 360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      for (const u of urls) {
        await page.goto(u); await page.waitForTimeout(250);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${u} at ${width}px`).toBeLessThanOrEqual(0);
      }
    }
  });
});
test.describe('The new pages: accessibility checks', () => {
  test.use({ bypassCSP: true });   // axe is injected as an inline script; the CSP itself is tested elsewhere
  for (const scheme of ['light', 'dark']) {
    test(`axe: no serious or critical issues on the new pages (${scheme})`, async ({ page, context }, ti) => {
      test.skip(ti.project.name === 'tablet', 'desktop and phone cover it');
      if (scheme === 'dark') await context.addCookies([{ name: 'kv_look', value: 'dark', domain: '.knovay.com', path: '/', secure: true, sameSite: 'Lax' }]);
      const urls = [...NEW.map((p) => LA + p), LA, LA + 'fundamental-subspaces/#matrix=1,2,3;2,4,6;1,1,1', ...['where-does-the-dimension-go/#explore', 'does-order-matter/#experiment', 'discover-an-eigenvector/#experiment', 'a-new-coordinate-system/#explain'].map((p) => 'https://knovay.com/learn/' + p)];
      for (const u of urls) {
        await page.goto(u); await page.waitForTimeout(300);
        await page.addScriptTag({ content: AXE });
        const v = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((x) => ({ id: x.id, impact: x.impact, t: x.nodes.slice(0, 3).map((n) => n.target.join(' ')) })));
        expect(v.filter((x) => ['serious', 'critical'].includes(x.impact)).map((x) => `${u}: ${x.id} ${x.t.join(' | ')}`)).toEqual([]);
      }
    });
  }
});

// ---------------------------------------------------------------- the four guided activities
const setNum = async (page, key, value) => {
  const box = page.locator(`.kl-stage:not([hidden]) [data-ctl="${key}"] input[type=number]`).first();
  await box.fill(String(value)); await box.press('Enter');
};
const choose = (page, key, value) => page.locator(`.kl-stage:not([hidden]) [data-ctl="${key}"] input[value="${value}"]`).first().check();
const go = async (page, stage) => { await page.locator(`[data-stage-link="${stage}"]`).click(); await expect(page.locator(`#${stage}`)).toBeVisible(); };
const taskDone = (page, id) => expect(page.locator(`[data-task="${id}"]`)).toHaveClass(/is-done/);
const record = (page, id) => page.locator(`[data-record="${id}"] .kl-record-btn`).click();
const here = (page, stage, n) => page.locator(`#${stage} .kl-sim-slot`).nth(n).locator('.kl-sim-here').click();

test.describe('Linearia guided activities', () => {
  test('Where does the dimension go? Tasks need the learner, the table counts ranks, and the mastery check passes only on right answers', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'walk-throughs on desktop; phones are checked above');
    await page.goto('https://knovay.com/learn/where-does-the-dimension-go/');
    await go(page, 'explore');
    await expect(page.locator('[data-task="t-plane"]')).not.toHaveClass(/is-done/);
    for (const [k, v] of [['d', 1], ['e', 0], ['f', 2]]) await setNum(page, k, v);   // row 2 = row 1
    await taskDone(page, 't-plane');
    for (const k of ['a', 'b', 'c', 'd', 'e', 'f']) await setNum(page, k, 0);
    await taskDone(page, 't-zero');
    await setNum(page, 'b', 1); await setNum(page, 'f', 1);
    await taskDone(page, 't-back');
    await go(page, 'experiment');
    for (const M of [[1, 0, 0, 0, 1, 0], [1, 2, 3, 2, 4, 6], [0, 0, 0, 0, 0, 0], [1, 1, 1, 0, 1, 2], [3, 0, 0, 0, 0, 0]]) {
      for (const [i, k] of ['a', 'b', 'c', 'd', 'e', 'f'].entries()) await setNum(page, k, M[i]);
      await record(page, 'r-rn');
    }
    await taskDone(page, 't-ranks');
    const rows = await page.locator('[data-record="r-rn"] tbody tr').allInnerTexts();
    for (const r of rows) { const n = r.match(/-?\d+/g).map(Number); expect(n[0] + n[1]).toBe(3); expect(n[2]).toBe(3); }
    // mastery: wrong answers fail it, right answers pass it
    const nums = (t) => (t.match(/\d+/g) || []).map(Number);
    await go(page, 'mastery');
    await page.locator('.kl-mastery-start').click();
    const forms = page.locator('.kl-mastery-items .kl-question');
    await expect(forms).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      const f = forms.nth(i);
      if (await f.locator('input[type=radio]').count()) await f.locator('input[value="3"]').check(); else await f.locator('input.kl-input').fill('99');
      await f.locator('.kl-check').click();
    }
    await expect(page.locator('.kl-mastery-result')).toContainText('You need 3');
    await page.locator('.kl-mastery-start').click();
    for (let i = 0; i < 4; i++) {
      const f = forms.nth(i), qid = await f.getAttribute('data-qid'), n = nums((await f.locator('.kl-prompt').innerText()).replace(/^\d+\.\s*/, ''));
      const ans = { 'm-null': () => n[1] - n[2], 'm-left': () => n[0] - n[2], 'm-rank': () => n[1] - n[2], 'm-row': () => n[2], 'm-dep': () => 1 }[qid];
      if (ans) await f.locator('input.kl-input').fill(String(ans()));
      else await f.locator(`input[value="${{ 'm-wide': 2, 'm-home': 0 }[qid]}"]`).check();
      await f.locator('.kl-check').click();
    }
    await expect(page.locator('.kl-mastery-result')).toContainText('Mastery passed');
    await expect(page.locator('[data-stage-link="mastery"]')).toHaveClass(/is-complete/);
    expect(errors).toEqual([]);
  });
  test('Discover an eigenvector: positive, negative, zero, and none; the drawn line turns green only on an exact hit', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'walk-throughs on desktop; phones are checked above');
    await page.goto('https://knovay.com/learn/discover-an-eigenvector/');
    await go(page, 'explore');
    await setNum(page, 'theta', 44);
    await expect(page.locator('[data-task="t-three"]')).not.toHaveClass(/is-done/);
    expect(await page.locator('#explore .la-vline.is-eig').count()).toBe(0);
    await setNum(page, 'theta', 45); await taskDone(page, 't-three');
    expect(await page.locator('#explore .la-vline.is-eig').count()).toBe(1);
    await setNum(page, 'theta', 135); await taskDone(page, 't-one');
    await go(page, 'experiment');
    await setNum(page, 'theta', 135); await taskDone(page, 't-neg'); await record(page, 'r-eig');
    await here(page, 'experiment', 1);
    await setNum(page, 'theta', 135); await taskDone(page, 't-zero'); await record(page, 'r-eig');
    await setNum(page, 'theta', 45); await record(page, 'r-eig');
    await taskDone(page, 't-rec');
    await here(page, 'experiment', 2);
    await setNum(page, 'theta', 90);
    await expect(page.locator('[data-task="t-rot"]')).not.toHaveClass(/is-done/);
    await setNum(page, 'theta', 180); await taskDone(page, 't-rot');
    expect(await page.locator('#experiment .la-vline.is-eig, #experiment .la-eig-line').count()).toBe(0);
    expect(errors).toEqual([]);
  });
  test('Does order matter? The other order stays hidden until the learner shows it; determinants multiply in the table', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'walk-throughs on desktop; phones are checked above');
    await page.goto('https://knovay.com/learn/does-order-matter/');
    await go(page, 'explore');
    await expect(page.locator('#explore .kl-cp-wait')).toBeVisible();
    await choose(page, 'B', 'stretch'); await taskDone(page, 't-choose');
    await here(page, 'explore', 1);
    await page.locator('#explore [data-ctl="both"] input').check(); await taskDone(page, 't-both');
    await expect(page.locator('#explore .kl-cp-wait')).toBeHidden();
    await go(page, 'experiment');
    await choose(page, 'B', 'scale'); await taskDone(page, 't-commute'); await record(page, 'r-det');
    await choose(page, 'B', 'reflect'); await taskDone(page, 't-differ'); await record(page, 'r-det');
    await choose(page, 'B', 'proj'); await taskDone(page, 't-flat'); await record(page, 'r-det');
    await choose(page, 'A', 'stretch'); await record(page, 'r-det');
    await taskDone(page, 't-rec');
    for (const r of await page.locator('[data-record="r-det"] tbody tr').allInnerTexts()) {
      const n = r.replace(/−/g, '-').match(/-?\d+/g).map(Number).slice(-4);
      expect(n[2]).toBe(n[0] * n[1]); expect(n[3]).toBe(n[2]);
    }
    expect(errors).toEqual([]);
  });
  test('A new coordinate system: v never moves, a dependent basis has no coordinates, and only eigenvectors diagonalize', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'walk-throughs on desktop; phones are checked above');
    await page.goto('https://knovay.com/learn/a-new-coordinate-system/');
    await go(page, 'explore');
    const before = await page.evaluate(() => document.querySelector('#explore [data-layer="vectors"] .la-v polygon').getAttribute('points'));
    await setNum(page, 'p', 2); await setNum(page, 'q', 0); await setNum(page, 'r', 1); await setNum(page, 's', 1);
    await taskDone(page, 't-ones');
    expect(await page.evaluate(() => document.querySelector('#explore [data-layer="vectors"] .la-v polygon').getAttribute('points'))).toBe(before);
    await setNum(page, 'p', 3); await setNum(page, 'q', 1); await taskDone(page, 't-one-zero');
    await setNum(page, 'r', 1.5); await setNum(page, 's', 0.5); await taskDone(page, 't-dep');
    await expect(page.locator('#explore .kl-readouts')).toContainText('not a basis');
    await go(page, 'experiment');
    await setNum(page, 'p', 1); await setNum(page, 'q', 1); await setNum(page, 'r', 2); await setNum(page, 's', 1);
    await expect(page.locator('[data-task="t-diag"]')).not.toHaveClass(/is-done/);
    await setNum(page, 'r', 1); await setNum(page, 's', -1); await taskDone(page, 't-diag');
    await here(page, 'experiment', 1);
    await setNum(page, 'p', 1); await setNum(page, 'q', 0); await setNum(page, 'r', 1); await setNum(page, 's', -1); await taskDone(page, 't-upper');
    await here(page, 'experiment', 2);
    for (const [p, q, r, s] of [[1, 0, 0, 1], [1, 1, 1, -1], [2, 1, -1, 2]]) { await setNum(page, 'p', p); await setNum(page, 'q', q); await setNum(page, 'r', r); await setNum(page, 's', s); await record(page, 'r-shear'); }
    await taskDone(page, 't-shear');
    await expect(page.locator('#experiment .kl-readouts').last()).not.toContainText('yes: b₁ and b₂ are eigenvectors');
    expect(errors).toEqual([]);
  });
});

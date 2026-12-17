// Guided lessons (Milestone 2A): the framework works end to end in a real browser, from the keyboard.
//   • every stage, prediction, experiment task, observation table, practice question and the mastery check
//   • mastery is not given for opening the lesson or clicking through: wrong answers fail it
//   • progress survives a reload (resume), and /learn/ shows it; export, import, erase; damaged storage is handled
//   • no console errors; axe finds no serious or critical issues, light and dark
import { test, expect } from './fixtures.mjs';
import fs from 'node:fs';
import { createRequire } from 'node:module';
const AXE = fs.readFileSync(createRequire(import.meta.url).resolve('axe-core/axe.min.js'), 'utf8');

const setNum = async (page, key, value) => {
  const box = page.locator(`.kl-stage:not([hidden]) [data-ctl="${key}"] input[type=number]`);
  await box.fill(String(value)); await box.press('Enter');
};
const go = async (page, stage) => { await page.locator(`[data-stage-link="${stage}"]`).click(); await expect(page.locator(`#${stage}`)).toBeVisible(); };
const taskDone = (page, id) => expect(page.locator(`[data-task="${id}"]`)).toHaveClass(/is-done/);
const nums = (s) => (s.match(/−?-?\d+(\.\d+)?/g) || []).map((x) => Number(x.replace('−', '-')));

test.describe('Pythagorean theorem lesson', () => {
  test('a complete walk-through: predict, explore, experiment, observe, practise, master', async ({ page, errors }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'one full walk-through is enough; phone layout is checked below');
    await page.goto('https://knovay.com/learn/pythagorean-theorem/');
    await expect(page.locator('html')).toHaveClass(/kl-js/);
    await expect(page.locator('#intro')).toBeVisible();
    await expect(page.locator('#explore')).toBeHidden();

    // predictions are saved and later revealed next to the answer
    await go(page, 'predict');
    await page.fill('#p-p-hyp-in', '14'); await page.locator('[data-predict="p-hyp"] button[type=submit]').click();
    await expect(page.locator('[data-predict="p-hyp"] .kl-feedback')).toContainText('saved');
    await page.locator('[data-predict="p-double"] input[value="0"]').check(); await page.locator('[data-predict="p-double"] button[type=submit]').click();

    // exploration: tasks complete only after the learner changes something
    await go(page, 'explore');
    await expect(page.locator('#explore .kl-sim')).toBeVisible();
    await expect(page.locator('#explore [data-ctl="C"] input[type=range]')).toBeDisabled();   // locked at 90°
    await expect(page.locator('[data-task="t-big"]')).not.toHaveClass(/is-done/);
    await setNum(page, 'a', 7); await setNum(page, 'b', 8);
    await taskDone(page, 't-big');
    // the slider works from the keyboard
    const aRange = page.locator('#explore [data-ctl="a"] input[type=range]');
    await aRange.focus(); await page.keyboard.press('End');
    await setNum(page, 'b', 1.5);
    await taskDone(page, 't-thin');

    // experiment: a Pythagorean triple, four recorded triangles, then the angle opens
    await go(page, 'experiment');
    await setNum(page, 'a', 6); await setNum(page, 'b', 8);
    await taskDone(page, 't-triple');
    for (const [a, b] of [[3, 4], [6, 8], [5, 12], [2, 7]]) { await setNum(page, 'a', a); await setNum(page, 'b', b); await page.locator('[data-record="r-right"] .kl-record-btn').click(); }
    await expect(page.locator('[data-record="r-right"] tbody tr')).toHaveCount(4);
    await expect(page.locator('[data-record="r-right"] tbody tr').nth(2)).toContainText('169.00');
    await taskDone(page, 't-four');
    // the second set-up on this stage moves the same simulation down and unlocks the angle
    await page.locator('#experiment .kl-sim-here:visible').first().click();
    await expect(page.locator('#experiment .kl-sim-slot').nth(1).locator('.kl-sim')).toBeVisible();
    await expect(page.locator('#experiment [data-ctl="C"] input[type=range]')).toBeEnabled();
    await setNum(page, 'C', 115); await taskDone(page, 't-obtuse');
    await setNum(page, 'C', 65); await taskDone(page, 't-acute');

    // observation: predictions are shown beside what happened
    await go(page, 'observe');
    await expect(page.locator('[data-prediction="p-hyp"] .kl-reveal-yours')).toContainText('14');
    await page.locator('#q-q-evidence input[value="0"]').check(); await page.locator('#q-q-evidence .kl-check').click();
    await expect(page.locator('#q-q-evidence .kl-feedback')).toContainText('Not yet');
    await page.locator('#q-q-evidence input[value="1"]').check(); await page.locator('#q-q-evidence .kl-check').click();
    await expect(page.locator('#q-q-evidence .kl-feedback')).toContainText('Correct');

    // practice: misconception feedback, hints, a correct answer typed as an expression
    await go(page, 'practice');
    const prompt = await page.locator('#q-q-hyp .kl-prompt').innerText();
    const [a, b] = nums(prompt);
    await page.fill('#q-q-hyp-in', String(a + b)); await page.locator('#q-q-hyp .kl-check').click();
    await expect(page.locator('#q-q-hyp .kl-feedback')).toContainText('squares');
    await page.locator('#q-q-hyp .kl-hint-btn').click();
    await expect(page.locator('#q-q-hyp-hints li').first()).toBeVisible();
    await page.fill('#q-q-hyp-in', `sqrt(${a}^2+${b}^2)`); await page.locator('#q-q-hyp .kl-check').click();
    await expect(page.locator('#q-q-hyp .kl-feedback')).toContainText('Correct');
    await page.fill('#q-q-leg-in', 'hello'); await page.locator('#q-q-leg .kl-check').click();
    await expect(page.locator('#q-q-leg .kl-feedback')).toContainText('number');
    await page.locator('#q-q-hyp .kl-new-btn').click();
    await expect(page.locator('#q-q-hyp .kl-feedback')).toBeEmpty();

    // mastery: clicking through with wrong answers does not pass
    await go(page, 'mastery');
    await page.locator('.kl-mastery-start').click();
    const forms = page.locator('.kl-mastery-items .kl-question');
    await expect(forms).toHaveCount(4);
    for (let i = 0; i < 4; i++) {
      const f = forms.nth(i);
      if (await f.locator('input[type=radio]').count()) await f.locator('input[value="0"]').check(); else await f.locator('input.kl-input').fill('0');
      await f.locator('.kl-check').click();
    }
    await expect(page.locator('.kl-mastery-result')).toContainText('You need 3');
    expect(await page.evaluate(() => window.__kl.progress.lesson('pythagorean-theorem').mastery.passed)).toBe(false);

    // then answered properly, it passes
    await page.locator('.kl-mastery-start').click();
    for (let i = 0; i < 4; i++) {
      const f = forms.nth(i), qid = await f.getAttribute('data-qid'), t = await f.locator('.kl-prompt').innerText(), n = nums(t.replace(/^\d+\.\s*/, ''));
      const ans = { 'm-hyp': () => Math.hypot(n[0], n[1]), 'm-leg': () => Math.sqrt(n[0] ** 2 - n[1] ** 2), 'm-dist': () => Math.hypot(n[2] - n[0], n[3] - n[1]), 'm-rect': () => Math.hypot(n[0], n[1]) }[qid];
      if (ans) await f.locator('input.kl-input').fill(ans().toFixed(4));
      else await f.locator('input[value="1"]').check();
      await f.locator('.kl-check').click();
    }
    await expect(page.locator('.kl-mastery-result')).toContainText('Mastery passed');
    await expect(page.locator('[data-stage-link="mastery"]')).toHaveClass(/is-complete/);

    // progress survives a reload and is offered as "resume"; the lesson shows as complete
    await page.goto('https://knovay.com/learn/pythagorean-theorem/');
    await expect(page.locator('.kl-resume')).toContainText('Completed');
    await expect(page.locator('[data-task="t-big"]')).toHaveClass(/is-done/);
    await expect(page.locator('[data-record="r-right"] tbody tr')).toHaveCount(4);
    await page.locator('.kl-bookmark').click();
    await expect(page.locator('.kl-bookmark')).toHaveAttribute('aria-pressed', 'true');
    await page.goto('https://knovay.com/learn/');
    await expect(page.locator('[data-lesson="pythagorean-theorem"] .kl-card-status')).toContainText('Completed');
    await expect(page.locator('[data-lesson="pythagorean-theorem"] .kl-card-bookmark')).toBeVisible();
    await expect(page.locator('[data-lesson="riemann-sums"] .kl-card-status')).toHaveText('Not started');
    expect(errors).toEqual([]);
  });
});

test.describe('projectile and Riemann lessons', () => {
  test('projectile: launches, kept paths, the angle table and the height challenge', async ({ page, errors }) => {
    await page.goto('https://knovay.com/learn/projectile-motion/#explore');
    await expect(page.locator('#explore .kl-sim')).toBeVisible();
    await expect(page.locator('#explore [data-readout="R"] td')).toHaveText('19.86 m');   // v = 15, θ = 30°: 15² sin 60° / 9.81
    // The best angle is the thing to discover: its readout stays hidden while "Show the best angle" is off.
    await expect(page.locator('#explore [data-readout="best"]')).toBeHidden();
    for (let i = 0; i < 2; i++) { await page.getByRole('button', { name: 'Launch' }).click(); await page.getByRole('button', { name: 'Keep this path' }).click(); }
    await taskDone(page, 't-launch');
    await go(page, 'experiment');
    await expect(page.locator('#experiment [data-readout="best"]')).toBeHidden();
    for (const t of [15, 30, 45, 60, 75]) { await setNum(page, 'theta', t); await page.locator('[data-record="r-angle"] .kl-record-btn').click(); }
    await taskDone(page, 't-angles');
    const rows = page.locator('[data-record="r-angle"] tbody tr');
    await expect(rows.nth(1)).toContainText('35.31'); await expect(rows.nth(3)).toContainText('35.31');   // 30° and 60° tie
    await expect(rows.nth(2)).toContainText('40.77');                                                   // 45°: v²/g
    // The launch-height challenge: here the learner may switch the best angle on, and it drops below 45°.
    const slots = page.locator('#experiment .kl-sim-slot');
    await slots.last().locator('.kl-sim-here').click();
    await expect(slots.last().locator('.kl-sim')).toBeVisible();
    await expect(page.locator('#experiment [data-readout="best"]')).toBeHidden();
    await page.getByLabel('Show the best angle').check();
    await expect(page.locator('#experiment [data-readout="best"] td')).toHaveText('45.0°');
    await setNum(page, 'h', 20);
    await expect(page.locator('#experiment [data-readout="best"] td')).toHaveText('31.1°');   // tan θ* = v/√(v² + 2gh) with v = 15, g = 9.81, h = 20: θ* = 31.12°
    await taskDone(page, 't-height');
    expect(errors).toEqual([]);
  });

  test('Riemann: exact errors, the comparison table and the shape of the function', async ({ page, errors }) => {
    await page.goto('https://knovay.com/learn/riemann-sums/#explore');
    await expect(page.locator('#explore [data-readout="approx"] td')).toHaveText('1.750000');            // left sum, x², n = 4
    await expect(page.locator('#explore [data-readout="exact"] td')).toContainText('8/3');
    await page.locator('#explore [data-ctl="method"] input[value="trap"]').check();
    await setNum(page, 'n', 16);
    await taskDone(page, 't-trap');
    await page.locator('#explore [data-ctl="method"] input[value="left"]').check();
    await setNum(page, 'n', 400);
    await taskDone(page, 't-compare');
    await expect(page.locator('#explore [data-readout="error"] td')).toHaveText('−0.009992');
    await go(page, 'experiment');
    await expect(page.locator('#experiment [data-ctl="fn"] input[type=radio]').first()).toBeDisabled();   // function locked for experiment 1
    expect(errors).toEqual([]);
  });
});

test.describe('progress storage', () => {
  test('damaged saved progress is set aside with a notice, and the lesson still works', async ({ page, context, errors }) => {
    await context.addInitScript(() => { if (!sessionStorage.getItem('seeded')) { localStorage.setItem('kv-learn', '{"v":1,"lessons":{"x": [broken'); sessionStorage.setItem('seeded', '1'); } });
    await page.goto('https://knovay.com/learn/riemann-sums/');
    await expect(page.locator('.kl-progress-note')).toContainText('could not be read');
    expect(await page.evaluate(() => localStorage.getItem('kv-learn:unreadable'))).toContain('broken');
    await go(page, 'predict');
    await page.locator('[data-predict="p-left"] input[value="0"]').check(); await page.locator('[data-predict="p-left"] button[type=submit]').click();
    expect(JSON.parse(await page.evaluate(() => localStorage.getItem('kv-learn'))).lessons['riemann-sums'].predictions['p-left']).toBe(0);
    expect(errors).toEqual([]);
  });

  test('export, import (merge) and erase on /learn/', async ({ page, errors }) => {
    await page.goto('https://knovay.com/learn/projectile-motion/#predict');
    await page.locator('[data-predict="p-angle"] input[value="1"]').check(); await page.locator('[data-predict="p-angle"] button[type=submit]').click();
    await page.goto('https://knovay.com/learn/');
    await expect(page.locator('[data-lesson="projectile-motion"] .kl-card-status')).toContainText('In progress');
    await expect(page.locator('#kl-summary')).toHaveText('Saved in this browser: 1 lesson started, 0 completed, 0 bookmarks.');
    const [dl] = await Promise.all([page.waitForEvent('download'), page.locator('#kl-export').click()]);
    const file = await dl.path();
    await page.locator('#kl-reset').click(); await page.locator('#kl-reset-yes').click();
    await expect(page.locator('[data-lesson="projectile-motion"] .kl-card-status')).toHaveText('Not started');
    await expect(page.locator('#kl-summary')).toContainText('Nothing is saved');
    await expect(page.locator('#kl-export')).toBeDisabled();
    await page.locator('#kl-import').setInputFiles(file);
    await expect(page.locator('#kl-progress-status')).toContainText('Progress loaded');
    await expect(page.locator('[data-lesson="projectile-motion"] .kl-card-status')).toContainText('In progress');
    await page.locator('#kl-import').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: Buffer.from('{"format":"something-else"}') });
    await expect(page.locator('#kl-progress-status')).toContainText('not a Knovay progress file');
    expect(errors).toEqual([]);
  });
});

test.describe('accessibility', () => {
  test.use({ bypassCSP: true });   // axe is injected as an inline script; the CSP itself is tested elsewhere
  for (const scheme of ['light', 'dark']) {
    test(`lessons and /learn/ have no serious or critical axe issues (${scheme})`, async ({ page, context }, ti) => {
      test.skip(ti.project.name !== 'desktop', 'desktop runs the full list');
      if (scheme === 'dark') await context.addCookies([{ name: 'kv_look', value: 'dark', domain: '.knovay.com', path: '/', secure: true, sameSite: 'Lax' }]);
      for (const url of ['/learn/', '/learn/pythagorean-theorem/#experiment', '/learn/projectile-motion/#experiment', '/learn/riemann-sums/#explain', '/learn/riemann-sums/#practice']) {
        await page.goto('https://knovay.com' + url); await page.waitForTimeout(300);
        await page.addScriptTag({ content: AXE });
        const v = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((x) => ({ id: x.id, impact: x.impact, n: x.nodes.length, t: x.nodes.slice(0, 3).map((n) => n.target.join(' ')) })));
        const bad = v.filter((x) => ['serious', 'critical'].includes(x.impact)).map((x) => `${url}: ${x.id} (${x.n}) ${x.t.join(' | ')}`);
        expect(bad).toEqual([]);
      }
    });
  }
  test('phone: no serious or critical axe issues on the stages with formulas and tables', async ({ page }, ti) => {
    test.skip(ti.project.name !== 'mobile', 'phone layout');
    await page.setViewportSize({ width: 390, height: 844 });
    for (const url of ['/learn/projectile-motion/#explain', '/learn/riemann-sums/#explain', '/learn/projectile-motion/#experiment', '/learn/pythagorean-theorem/#mastery']) {
      await page.goto('https://knovay.com' + url); await page.waitForTimeout(300);
      await page.addScriptTag({ content: AXE });
      const v = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] } })).violations.map((x) => ({ id: x.id, impact: x.impact, t: x.nodes.slice(0, 3).map((n) => n.target.join(' ')) })));
      expect(v.filter((x) => ['serious', 'critical'].includes(x.impact)).map((x) => `${url}: ${x.id} ${x.t.join(' | ')}`)).toEqual([]);
    }
  });
  test('keyboard only: move between stages, use the simulation, answer a question', async ({ page }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'one keyboard walk-through is enough');
    await page.goto('https://knovay.com/learn/pythagorean-theorem/');
    await expect(page.locator('#intro')).toBeVisible();
    // Tab from the top of the page reaches the stage list before the lesson content, and each tab stop is visible.
    const stops = [];
    for (let i = 0; i < 40 && stops.length < 40; i++) {
      await page.keyboard.press('Tab');
      const f = await page.evaluate(() => { const e = document.activeElement; const r = e.getBoundingClientRect(); const cs = getComputedStyle(e);
        return { tag: e.tagName, text: (e.getAttribute('aria-label') || e.textContent || '').trim().slice(0, 40), stage: e.dataset.stageLink || e.dataset.go || '', visible: r.width > 0 && r.height > 0, ring: cs.outlineStyle !== 'none' || cs.boxShadow !== 'none' }; });
      stops.push(f); if (f.stage === 'predict' && f.text.startsWith('Next')) break;
    }
    expect(stops.every((x) => x.visible), JSON.stringify(stops.filter((x) => !x.visible))).toBe(true);
    expect(stops.every((x) => x.ring), JSON.stringify(stops.filter((x) => !x.ring))).toBe(true);
    expect(stops.some((x) => x.stage === 'mastery'), 'the stage list is reachable by Tab').toBe(true);
    // "Next" by keyboard: the new stage's heading receives focus, so screen readers announce it.
    await page.keyboard.press('Enter');
    await expect(page.locator('#predict')).toBeVisible();
    await expect(page.locator('#predict-h')).toBeFocused();
    // Go to the explore stage with the stage list, then operate the slider with arrow keys alone.
    await page.locator('[data-stage-link="explore"]').focus(); await page.keyboard.press('Enter');
    await expect(page.locator('#explore-h')).toBeFocused();
    const a = page.locator('#explore .kl-sim input[type=range]').first();
    await a.focus(); const before = await a.inputValue();
    for (let i = 0; i < 5; i++) await page.keyboard.press('ArrowRight');
    expect(Number(await a.inputValue())).toBeGreaterThan(Number(before));
    await expect(a).toHaveAttribute('aria-valuetext', /./);
    // The live region reports the new values in words (debounced), for listeners who cannot see the figure.
    await expect(page.locator('#explore .kl-sim [aria-live="polite"]')).toContainText(/\d/, { timeout: 3000 });
    // Answer a practice question with the keyboard: type, then Enter submits.
    await page.locator('[data-stage-link="practice"]').focus(); await page.keyboard.press('Enter');
    const input = page.locator('#practice .kl-input').first(); await input.focus(); await page.keyboard.type('abc'); await page.keyboard.press('Enter');
    await expect(page.locator('#practice .kl-feedback').first()).toContainText(/number/i);
  });
  test('reduced motion: a launch lands at once instead of animating', async ({ page }, ti) => {
    test.skip(ti.project.name !== 'desktop', 'behaviour, not layout');
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('https://knovay.com/learn/projectile-motion/#explore');
    const launch = page.locator('#explore .kl-sim button', { hasText: /launch/i }).first();
    await launch.click();
    // Without animation the launch counter and landing readout update within one frame or two.
    const t0 = Date.now();
    await expect.poll(() => page.evaluate(() => window.__kl.sim.get().launches), { timeout: 400, intervals: [20] }).toBe(1);
    expect(Date.now() - t0).toBeLessThan(400);
    expect(await page.evaluate(() => getComputedStyle(document.querySelector('.kl-stepper a')).transitionDuration.split(',').every((d) => parseFloat(d) <= 0.01))).toBe(true);
  });
  test('nothing scrolls sideways on a phone, and the sim fits', async ({ page }, ti) => {
    test.skip(ti.project.name !== 'mobile', 'phone layout');
    for (const width of [412, 390, 360, 320]) {
      await page.setViewportSize({ width, height: 800 });
      for (const url of ['/learn/', '/learn/pythagorean-theorem/#experiment', '/learn/projectile-motion/#experiment', '/learn/riemann-sums/#explore', '/learn/riemann-sums/#experiment']) {
        await page.goto('https://knovay.com' + url); await page.waitForTimeout(300);
        expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${url} at ${width}px`).toBeLessThanOrEqual(0);
      }
    }
  });
});

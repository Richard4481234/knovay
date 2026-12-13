// Knovay 2.3: the homepage's introduction video loads nothing but its poster until played, then plays from
// knovay.com with its English captions; its description in words opens and closes.
import { test, expect } from './fixtures.mjs';

test('the introduction video: only the poster at load; plays from knovay.com with captions', async ({ page, errors }, info) => {
  test.skip(info.project.name !== 'desktop', 'behaviour, checked once');
  const media = []; page.on('request', (r) => { if (r.url().includes('/assets/kv/media/')) media.push(new URL(r.url()).pathname); });
  await page.goto('/');
  const v = page.locator('#intro-video video');
  await expect(v).toHaveAttribute('preload', 'none');
  await page.waitForTimeout(800);
  expect(media.filter((u) => u.endsWith('.mp4'))).toEqual([]);
  await v.scrollIntoViewIfNeeded();
  await expect.poll(() => media.some((u) => u.endsWith('knovay-intro-poster.webp'))).toBe(true);
  const state = await v.evaluate(async (el) => {
    el.muted = true; el.textTracks[0].mode = 'showing'; await el.play();
    await new Promise((r) => setTimeout(r, 1500));
    return { t: el.currentTime, w: el.videoWidth, h: el.videoHeight, d: Math.round(el.duration), cues: el.textTracks[0].cues ? el.textTracks[0].cues.length : 0, cue: el.textTracks[0].cues && el.textTracks[0].cues[0] ? el.textTracks[0].cues[0].text : '' };
  });
  expect(state.t).toBeGreaterThan(0.5);
  expect([state.w, state.h, state.d]).toEqual([1920, 1080, 40]);
  expect(state.cues).toBe(1);
  expect(state.cue).toBe('[Instrumental music; no narration]');
  expect(media.some((u) => u.endsWith('knovay-intro.mp4'))).toBe(true);
  const words = page.locator('.kv-video-words');
  await words.locator('summary').click();
  await expect(words.locator('li')).toHaveCount(7);
  await expect(words).toContainText('Both land at 35.3 m');
  expect(errors).toEqual([]);
});

test('the introduction video fits every screen: 16:9, inside the page width', async ({ page }) => {
  await page.goto('/');
  const box = await page.locator('#intro-video video').boundingBox();
  const vw = await page.evaluate(() => document.documentElement.clientWidth);
  expect(box.width).toBeLessThanOrEqual(vw);
  expect(Math.abs(box.width / box.height - 16 / 9)).toBeLessThan(0.02);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true);
});

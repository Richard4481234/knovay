import { test, expect } from './fixtures.mjs';
import { readFile } from 'node:fs/promises';

const hub='/calculo/differential-equations/', topic='/subjects/differential-equations/';
const course='/courses/differential-equations/', catalog='/explore/?subject=differential-equations';
const activity='/learn/predict-the-future/';
const fits = async page => expect(await page.evaluate(() =>
  document.documentElement.scrollWidth <= innerWidth + 1)).toBe(true);
const ready = page => page.waitForFunction(()=>!!window.__kl);

test('Calculo, main navigation, subject and filtered catalog reach the same hub and explorers', async ({page,errors}) => {
  await page.goto('/');
  await expect(page.locator('[data-lab=calculo-ode] .kv-labpanel-main')).toContainText('8 explorers and 3 guided activities');
  const menu=page.locator('.kv-menubtn');
  await (await menu.isVisible()?menu:page.locator('.kv-labsmenu-btn')).click();
  await page.locator('#kv-labs-list a[href$="'+hub+'"]').click();
  await expect(page).toHaveURL('https://knovay.com'+hub);
  await expect(page.locator('.ode-path progress')).toHaveAttribute('max','11');
  await expect(page.locator('.ode-feature')).toHaveAttribute('href',hub+'direction-fields/');
  await expect(page.locator('.ode-feature img')).toHaveJSProperty('naturalWidth',480);
  await expect(page.locator('.la-quick-grid a')).toHaveCount(8);
  await expect(page.locator('.la-card-fig img')).toHaveCount(8);
  await expect(page.locator('.la-lessons [data-lesson]')).toHaveCount(3);
  await fits(page);
  await page.locator('main a[href="'+topic+'"]').click();
  await expect(page.locator('main .kv-card [href*="'+hub+'"]')).toHaveCount(8);
  await page.locator('main a[href="'+hub+'"]').click();
  await page.locator('main nav a[href="'+catalog+'"]').click();
  await expect(page.locator('[data-kv-results] [data-kv-id^="calculo/"]')).toHaveCount(8);
  await expect(page.locator('[data-kv-results] [data-kv-id^="learn/"]')).toHaveCount(3);
  await fits(page);
  await page.goto('https://calculo.knovay.com/');
  await page.locator('.lh-jump a[href="#t-ode"]').click();
  await expect(page.locator('#t-ode a[href="slope_fields.html"]')).toBeVisible();
  await page.locator('#t-ode a[href$="'+hub+'"]').click();
  await expect(page).toHaveURL('https://knovay.com'+hub);
  expect(errors).toEqual([]);
});

test('search palette opens Laplace and Explore finds numerical methods by RK4',async({page,errors})=>{
  await page.goto('/');
  await page.locator('[data-kv-search-open]').click();
  await page.locator('#kv-pal-q').fill('laplace');
  await page.locator('dialog [role=option]').filter({hasText:'Laplace transforms'}).first().click();
  await expect(page).toHaveURL('https://knovay.com'+hub+'laplace-transforms/');
  await expect(page.locator('.ode')).toHaveAttribute('data-state','completed');
  await page.goto('/explore/?q=RK4');
  await page.locator('[data-kv-id="calculo/numerical-methods"] h2 a').click();
  await expect(page.locator('.ode')).toHaveAttribute('data-ode','e4');
  expect(errors).toEqual([]);
});

test('course opens a working comparison and the activity enforces its prerequisites',async({page,errors})=>{
  await page.goto('/courses/');
  await page.locator('main a[href="'+course+'"]').click();
  await expect(page.locator('#course-activities a')).toHaveCount(3);
  await fits(page);
  await page.locator('main a[href*="lab=calculo/direction-fields"]').click();
  await expect(page.locator('#original')).toHaveAttribute('href','https://knovay.com'+hub+'direction-fields/');
  const frame=side=>page.frameLocator('#ks-'+side+' iframe');
  await expect(frame('left').locator('.ode')).toHaveAttribute('data-state','completed');
  await page.locator('#compare').click();
  await expect(frame('right').locator('.ode')).toHaveAttribute('data-state','completed');
  await expect(frame('left').locator('.kv-header')).toBeHidden();
  const left=frame('left').locator('.ode [name="Ax"]');
  const initial=await left.inputValue();
  const right=frame('right').locator('.ode [name="Ax"]');
  await right.fill('0.42');
  await expect(right).toHaveValue('0.42');
  await expect(left).toHaveValue(initial);
  await page.locator('main a[href="'+activity+'"]').first().click();
  await ready(page);
  await page.locator('[data-stage-link=mastery]').click();
  await expect(page.locator('#mastery .ode-gate')).toBeVisible();
  await expect(page.locator('.kl-mastery-start')).toBeHidden();
  expect(errors).toEqual([]);
});

test('Learn resumes the latest lab activity, exports and restores all three stores',async({page,errors})=>{
  test.setTimeout(110000);
  for (const url of ['/learn/riemann-sums/','/learn/read-the-mountain/',activity]) {
    await page.goto(url); await ready(page);
    await page.locator('.kl-bookmark').click();
    await page.locator('[data-stage-link=predict]').click();
    await expect(page.locator('#predict')).toBeVisible();
  }
  await page.goto('/learn/');
  const summary=page.locator('#kl-summary'), resume=page.locator('#kl-resume a');
  await expect(summary).toContainText('3 lessons started, 0 completed, 3 bookmarks');
  await expect(page.locator('[data-lesson=predict-the-future] .kl-card-status')).toContainText('In progress');
  await expect(page.locator('[data-lesson=read-the-mountain] .kl-card-bookmark')).toBeVisible();
  await expect(resume).toHaveAttribute('href',activity+'#predict');
  const download=page.waitForEvent('download');
  await page.locator('#kl-export').click();
  const buffer=await readFile(await (await download).path());
  const saved=JSON.parse(buffer);
  expect(Object.keys(saved.lessonStores).sort()).toEqual(['calculo-3d','calculo-ode']);
  expect(saved.progress.lessons['riemann-sums']).toBeTruthy();
  await page.locator('#kl-reset').click();
  await page.locator('#kl-reset-yes').click();
  await expect(page.locator('#kl-export')).toBeDisabled();
  await expect(page.locator('#kl-resume')).toBeHidden();
  await page.locator('#kl-import').setInputFiles({name:'progress.json',mimeType:'application/json',buffer});
  await expect(summary).toContainText('3 lessons started, 0 completed, 3 bookmarks');
  await resume.click(); await ready(page);
  await expect(page.locator('#predict')).toBeVisible();
  await expect(page.locator('.kl-bookmark')).toHaveAttribute('aria-pressed','true');
  expect(errors).toEqual([]);
});

test('Learn and the three activities do not depend on unversioned pre-release modules', async ({ page, errors }) => {
  // Simulate a browser with obsolete copies under the old, unversioned URLs.
  await page.route(/\/assets\/kv\/learn\/(?:labstore|schema|runtime)\.js$/, route =>
    route.fulfill({ contentType: 'text/javascript', body: 'throw Error("stale module")' }));
  await page.goto('/learn/');
  await page.locator('#kl-import').setInputFiles({ name: 'invalid.json', mimeType: 'application/json', buffer: Buffer.from('{bad') });
  await expect(page.locator('#kl-progress-status')).not.toBeEmpty();
  for (const id of ['predict-the-future', 'why-smaller-steps-matter', 'will-the-system-recover']) {
    await page.goto('/learn/' + id + '/');
    await expect.poll(() => page.evaluate(() => window.__kl?.lesson?.id)).toBe(id);
  }
  expect(errors).toEqual([]);
});

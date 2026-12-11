// Feedback, issue reports and the survey: success, refusal, network failure, offline, slow and lost
// confirmations, repeated clicks, invalid input, staging test data, and a smoke test with the real SDK.
// The Firestore emulator is not used here (its download host is blocked in some environments); CI runs the
// security-rules tests against the emulator separately (tests/rules).
import { test, expect, ROOT } from './fixtures.mjs';
import fs from 'node:fs';
import path from 'node:path';

const MOCK = path.join(ROOT, 'tests/fixtures/firebase-mock');
// The exact SDK version the site loads from gstatic, installed outside package.json by `npm run test:sdk-setup`
// (its Node-only dependencies carry advisories that do not apply to the browser build, so it is not a devDependency).
const REAL = path.join(ROOT, '.cache/firebase-10.12.2/node_modules/firebase');
const SDK = 'https://www.gstatic.com/firebasejs/10.12.2/';

async function useSdk(context, dir) {
  await context.route(SDK + '*', (route) => {
    const f = path.join(dir, path.basename(new URL(route.request().url()).pathname));
    return fs.existsSync(f) ? route.fulfill({ body: fs.readFileSync(f), contentType: 'application/javascript', headers: { 'access-control-allow-origin': '*' } }) : route.abort();
  });
}
const calls = (page) => page.evaluate(() => (window.__fsCalls || []).filter((c) => c.fn === 'addDoc'));
async function openReport(page, text = 'The Riemann sum label overlaps the graph on my phone.', email = '') {
  await page.locator('footer [data-kv-report]').click();
  await page.locator('#kv-msg').fill(text);
  if (email) await page.locator('#kv-email').fill(email);
}
test.describe('issue report and survey (mock Firestore)', () => {
  test.skip(({ isMobile }) => isMobile, 'logic is viewport-independent; runs on desktop');
  test.beforeEach(async ({ context, page }) => {
    await useSdk(context, MOCK);
    await page.addInitScript(() => { window.__KV_FEEDBACK_TIMEOUTS = { soft: 300, hard: 900 }; });
  });

  test('a report is sent once, with the same fields as before, and confirmed', async ({ page }) => {
    await page.goto('/');
    await openReport(page, 'Typo on the Euler line page', 'student@example.org');
    await page.locator('.kv-rsend').click();
    await expect(page.locator('#kv-report-h')).toHaveText('Report sent');
    const c = await calls(page);
    expect(c).toHaveLength(1);
    expect(c[0].collection).toBe('feedback');
    expect(Object.keys(c[0].data).sort()).toEqual(['createdAt', 'email', 'message', 'page', 'site', 'ua']);
    expect(c[0].data).toMatchObject({ message: 'Typo on the Euler line page', email: 'student@example.org', site: 'Knovay', createdAt: { __serverTimestamp: true } });
    expect(c[0].data.page).toBe('https://knovay.com/');
    await expect(page.locator('#kv-report-card button')).toBeFocused();
  });

  test('the survey sends rating, message and email, then thanks the person', async ({ page }) => {
    await page.goto('/#feedback');
    await page.locator('#kvs-rate [data-v="5"]').click();
    await page.locator('#kvs-msg').fill('The projectile lab helped me with AP Physics.');
    await page.locator('#kvs-submit').click();
    await expect(page.locator('#kvs-thanks')).toBeVisible();
    const c = await calls(page);
    expect(c).toHaveLength(1);
    expect(c[0].collection).toBe('survey');
    expect(Object.keys(c[0].data).sort()).toEqual(['createdAt', 'email', 'message', 'rating', 'ua']);
    expect(c[0].data.rating).toBe(5);
  });

  test('repeated clicks on Send report send only once', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => { window.__fsMock = { mode: 'delay', ms: 400 }; });
    await openReport(page);
    const send = page.locator('.kv-rsend');
    await send.click(); await send.click({ force: true }).catch(() => {}); await send.click({ force: true }).catch(() => {});
    await expect(page.locator('#kv-report-h')).toHaveText('Report sent');
    expect(await calls(page)).toHaveLength(1);
  });

  test('repeated clicks on the survey send only once', async ({ page }) => {
    await page.goto('/#feedback');
    await page.evaluate(() => { window.__fsMock = { mode: 'delay', ms: 400 }; });
    await page.locator('#kvs-rate [data-v="3"]').click();
    for (let i = 0; i < 4; i++) await page.locator('#kvs-submit').click({ force: true }).catch(() => {});
    await expect(page.locator('#kvs-thanks')).toBeVisible();
    expect(await calls(page)).toHaveLength(1);
  });

  test('invalid input is explained and nothing is sent', async ({ page }) => {
    await page.goto('/#feedback');
    await page.locator('#kvs-submit').click();
    await expect(page.locator('#kvs-note')).toHaveText('Choose a rating from 1 to 5 first.');
    await page.locator('#kvs-rate [data-v="2"]').click();
    await page.locator('#kvs-email').fill('not-an-email');
    await page.locator('#kvs-submit').click();
    await expect(page.locator('#kvs-note')).toHaveText('Enter a valid email address, or leave it blank.');
    await expect(page.locator('#kvs-email')).toHaveAttribute('aria-invalid', 'true');
    await openReport(page, 'Broken link on the paths page', 'nope@');
    await page.locator('.kv-rsend').click();
    await expect(page.locator('#kv-report-actions .kv-status')).toHaveText('Enter a valid email address, or leave it blank.');
    expect(await calls(page)).toHaveLength(0);
    await expect(page.locator('#kv-msg')).toHaveAttribute('maxlength', '5000');
  });

  test('a refusal from the server is reported, and the person can try again', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => { window.__fsMock = { mode: 'reject', code: 'permission-denied' }; });
    await openReport(page);
    await page.locator('.kv-rsend').click();
    await expect(page.locator('#kv-report-actions .kv-status')).toHaveText('The server refused this submission. Nothing was saved.');
    await expect(page.locator('.kv-rsend')).toBeEnabled();
    await page.evaluate(() => { window.__fsMock = { mode: 'ok' }; });
    await page.locator('.kv-rsend').click();
    await expect(page.locator('#kv-report-h')).toHaveText('Report sent');
  });

  test('if the sending service cannot load, nothing is sent and the person is told', async ({ page, context }) => {
    await context.unroute(SDK + '*');
    await context.route(SDK + '*', (r) => r.abort());
    await page.goto('/');
    await openReport(page);
    await page.locator('.kv-rsend').click();
    await expect(page.locator('#kv-report-actions .kv-status')).toContainText('could not load');
  });

  test('offline: nothing is attempted and the message says so', async ({ page, context }) => {
    await page.goto('/');
    await context.setOffline(true);
    await openReport(page);
    await page.locator('.kv-rsend').click();
    await expect(page.locator('#kv-report-actions .kv-status')).toHaveText('You appear to be offline, so nothing was sent. Reconnect and send again.');
    expect(await calls(page)).toHaveLength(0);
    await context.setOffline(false);
  });

  test('slow: "still sending", then an honest "not confirmed", and a late success still shows', async ({ page }) => {
    await page.goto('/');
    await page.evaluate(() => { window.__fsMock = { mode: 'delay', ms: 1500 }; });
    await openReport(page);
    await page.locator('.kv-rsend').click();
    await expect(page.locator('#kv-report-actions .kv-status')).toHaveText('Still sending… this is taking longer than usual.');
    await expect(page.locator('#kv-report-actions .kv-status')).toContainText('could not confirm');
    await expect(page.locator('#kv-report-h')).toHaveText('Report sent', { timeout: 3000 }); // the original write landed
    expect(await calls(page)).toHaveLength(1);
  });

  test('staging pages keep submissions as test data and never load Firebase', async ({ page }) => {
    await page.route('https://knovay.com/', async (route) => {
      const html = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8').replace('<html lang="en">', '<html lang="en" data-kv-env="staging">');
      return route.fulfill({ body: html, contentType: 'text/html' });
    });
    const sdkRequests = [];
    page.on('request', (r) => { if (r.url().startsWith(SDK)) sdkRequests.push(r.url()); });
    await page.goto('/');
    await openReport(page, 'Staging check');
    await page.locator('.kv-rsend').click();
    await expect(page.locator('#kv-report-h')).toHaveText('Test report saved (staging)');
    const kept = await page.evaluate(() => JSON.parse(sessionStorage.getItem('kv:test-submissions')));
    expect(kept[0]).toMatchObject({ collection: 'feedback', isTest: true });
    expect(sdkRequests).toEqual([]);
  });
});

test.describe('real Firebase SDK 10.12.2 (no network to Firestore)', () => {
  test.skip(({ isMobile }) => isMobile, 'SDK loading does not depend on the viewport; runs on desktop');
  test.skip(!fs.existsSync(path.join(REAL, 'firebase-firestore.js')), 'run npm run test:sdk-setup first');
  test('the real SDK loads lazily, exposes what kv-feedback.js calls, and an unreachable server ends in "not confirmed"', async ({ page, context }) => {
    await useSdk(context, REAL);
    await page.addInitScript(() => { window.__KV_FEEDBACK_TIMEOUTS = { soft: 400, hard: 2500 }; });
    const sdk = [];
    page.on('request', (r) => { if (r.url().startsWith(SDK)) sdk.push(path.basename(r.url())); });
    await page.goto('/');
    expect(sdk).toEqual([]); // nothing on page view
    const exportsOk = await page.evaluate(async (base) => {
      const a = await import(base + 'firebase-app.js'), f = await import(base + 'firebase-firestore.js');
      return ['initializeApp', 'getApp'].every((k) => typeof a[k] === 'function') && ['getFirestore', 'collection', 'addDoc', 'serverTimestamp'].every((k) => typeof f[k] === 'function');
    }, SDK);
    expect(exportsOk).toBe(true);
    await openReport(page, 'Real SDK smoke test (blocked network)');
    await page.locator('.kv-rsend').click();
    await expect(page.locator('#kv-report-actions .kv-status')).toContainText('could not confirm', { timeout: 8000 });
  });
});

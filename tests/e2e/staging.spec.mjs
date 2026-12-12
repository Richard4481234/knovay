// The staging copy (tools/staging): every page and link stays on the staging hosts, nothing is requested from
// production or from Google (ads, Firebase), every page is marked noindex, and feedback is kept as test data.
// Uses the real tools: builds a staging copy of all five sites and serves it on *.knovay.localhost.
import { test as base, expect } from '@playwright/test';
import os from 'node:os';
import path from 'node:path';
import fs from 'node:fs';
import http from 'node:http';
import { build, localMap } from '../../tools/staging/build.mjs';
import { createServer } from '../../tools/staging/serve.mjs';
import { hasProducts } from './fixtures.mjs';

// One port per parallel worker: each project (desktop, tablet, phone) starts its own staging server, and two workers
// on one fixed port made whichever started second fail (seen locally with four workers; Knovay 2.2 release record).
const PORT = +(process.env.KV_STAGING_PORT || 18471) + Number(process.env.TEST_PARALLEL_INDEX || 0);
const MAP = localMap(PORT);
const O = Object.fromEntries(Object.entries(MAP).map(([k, v]) => [k, v.origin]));
let dir, server;
const SOURCE_SANS = fs.readFileSync(new URL('../../assets/kv/fonts/source-sans-3-var.woff2', import.meta.url));
const SOURCE_SANS_PATH = '/s/kv-test/source-sans-3-var.woff2';
const SOURCE_SANS_CSS = `@font-face{font-family:'Source Sans 3';font-style:normal;font-weight:200 900;font-display:swap;src:url(https://fonts.gstatic.com${SOURCE_SANS_PATH}) format('woff2')}`;

const test = base.extend({
  offsite: async ({ context }, use) => {
    const bad = [];
    await context.route('**/*', (route) => {
      const u = new URL(route.request().url());
      if (u.hostname.endsWith('knovay.localhost') && u.port === String(PORT)) return route.continue();
      if (u.protocol === 'data:' || u.protocol === 'blob:') return route.continue();
      // Web fonts are the same third-party files in staging and production (not a Knovay site, not Firebase, not
      // ads), so they are allowed. There is no network in tests: the lab pages' Google Fonts request for Source Sans 3
      // is answered with the same font that knovay.com serves itself (assets/kv/fonts), so the strip is measured in
      // the font production shows, on any machine.
      if (u.hostname === 'fonts.googleapis.com') {
        if (/family=Source\+Sans\+3/.test(u.search)) return route.fulfill({ status: 200, contentType: 'text/css', body: SOURCE_SANS_CSS });
        return route.abort('blockedbyclient');
      }
      if (u.hostname === 'fonts.gstatic.com') {
        if (u.pathname === SOURCE_SANS_PATH) return route.fulfill({ status: 200, contentType: 'font/woff2', body: SOURCE_SANS });
        return route.abort('blockedbyclient');
      }
      bad.push(u.href); return route.abort('blockedbyclient');
    });
    await use(bad);
  },
});

test.describe('staging copy', () => {
  test.skip(!hasProducts, 'needs the four lab repositories checked out next to this one');
  test.skip(({ isMobile }) => isMobile, 'host and request behaviour does not depend on the viewport');
  test.describe.configure({ mode: 'serial' });
  test.beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'kv-staging-'));
    build({ out: dir, map: MAP });
    server = createServer(dir);
    await new Promise((r) => server.listen(PORT, '127.0.0.1', r));
  });
  test.afterAll(async () => { server && server.close(); fs.rmSync(dir, { recursive: true, force: true }); });

  const PAGES = [
    [O['knovay.com'] + '/', 'Knovay'],
    [O['knovay.com'] + '/explore/?q=heron', 'Explore'],
    [O['knovay.com'] + '/subjects/geometry/', 'Geometry'],
    [O['knovay.com'] + '/games/#hanoi', 'Math Games'],
    [O['knovay.com'] + '/learn/', 'Guided lessons'],
    [O['knovay.com'] + '/learn/projectile-motion/', 'Projectile motion'],
    [O['geoproof.knovay.com'] + '/', 'GeoProof'],
    [O['geoproof.knovay.com'] + '/LawOfCosines-Visual.html', 'Cosines'],
    [O['physica.knovay.com'] + '/', 'Physica'],
    [O['physica.knovay.com'] + '/projectile_simulator.html', 'Projectile'],
    [O['calculo.knovay.com'] + '/', 'Calculo'],
    [O['calculo.knovay.com'] + '/newtons_method.html', 'Newton'],
    [O['uil.knovay.com'] + '/', 'UIL'],
    [O['uil.knovay.com'] + '/number-sense/', 'Number Sense'],
  ];
  for (const [url, title] of PAGES) {
    test(`${url.replace(/^http:\/\//, '').replace(/:\d+/, '')} opens from staging only, noindex, no ads`, async ({ page, offsite }) => {
      const resp = await page.goto(url);
      expect(resp.status()).toBe(200);
      expect(resp.headers()['x-robots-tag']).toBe('noindex, nofollow');
      await expect(page).toHaveTitle(new RegExp(title, 'i'));
      await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex, nofollow');
      await expect(page.locator('html')).toHaveAttribute('data-kv-env', 'staging');
      await expect(page.locator('#kv-staging-badge')).toBeVisible();
      await page.waitForLoadState('networkidle');
      expect(await page.locator('script[src*="googlesyndication"], ins.adsbygoogle').count()).toBe(0);
      expect(offsite, 'requests that left the staging hosts').toEqual([]);
      const hrefs = await page.$$eval('a[href^="http"]', (as) => as.map((a) => a.href));
      const prod = hrefs.filter((h) => /^https?:\/\/([a-z]+\.)?knovay\.com\//.test(h));
      expect(prod, 'links that still point at production').toEqual([]);
    });
  }

  test('a guided lesson runs on the staging copy, and its links stay on staging', async ({ page, offsite }) => {
    const errs = []; page.on('console', (m) => { if (m.type() === 'error') errs.push(m.text()); });
    await page.goto(O['knovay.com'] + '/learn/projectile-motion/#explore');   // this lesson links to another lab
    await expect(page.locator('#explore .kl-sim')).toBeVisible();
    await expect(page.locator('#explore [data-readout="R"] td')).toHaveText('19.86 m');
    expect(await page.locator('.kl-error').count()).toBe(0);
    expect(errs).toEqual([]);
    expect(offsite).toEqual([]);
  });

  test('the shared strip moves between the five staging sites', async ({ page, offsite }) => {
    await page.goto(O['geoproof.knovay.com'] + '/LawOfCosines-Visual.html');
    await page.locator('nav.kv-strip a', { hasText: 'Physica' }).click();
    await expect(page).toHaveURL(O['physica.knovay.com'] + '/');
    await page.locator('nav.kv-strip a', { hasText: 'Calculo' }).click();
    await expect(page).toHaveURL(O['calculo.knovay.com'] + '/');
    await page.locator('nav.kv-strip a.kv-strip-home').click();
    await expect(page).toHaveURL(O['knovay.com'] + '/');
    expect(offsite).toEqual([]);
  });

  // Knovay 2.1 release (owner's option B): on narrow screens (740 px and below) the strip's search link is a
  // magnifying-glass icon named "Search all labs"; desktop is unchanged; the list scrolls sideways when the
  // destinations do not fit. 701 and 717 px are the edges of the band in which the desktop strip used to overflow by
  // 1 to 17 px (the reason the breakpoint is 740, not 700); 741 is just above the breakpoint.
  test('the strip on phones: a search icon with its name, focus ring and touch area; scrolling when needed', async ({ page, offsite }) => {
    test.setTimeout(120_000);   // ten widths, a page load and about 130 key presses each: 30 s was too tight under a full parallel run
    for (const w of [320, 360, 390, 430, 701, 717, 740, 741, 768, 1280]) {
      await page.setViewportSize({ width: w, height: 700 });
      await page.goto(O['calculo.knovay.com'] + '/');
      await page.evaluate(() => document.fonts.ready);
      const a = page.locator('nav.kv-strip a.kv-strip-search');
      await expect(a).toHaveAccessibleName('Search all labs');
      const r = await page.evaluate(() => {
        const ul = document.querySelector('.kv-strip ul'), a = document.querySelector('.kv-strip-search'), rc = a.getBoundingClientRect();
        const shown = [...a.querySelectorAll('span')].filter((s) => getComputedStyle(s).display !== 'none').map((s) => s.className);
        return { over: ul.scrollWidth - ul.clientWidth, overflowX: getComputedStyle(ul).overflowX, page: document.documentElement.scrollWidth - document.documentElement.clientWidth, shown, w: rc.width, h: rc.height, labs: [...document.querySelectorAll('.kv-strip li a')].length, font: document.fonts.check("600 14px 'Source Sans 3'") && [...document.fonts].some((f) => f.family.replace(/["']/g, '') === 'Source Sans 3' && f.status === 'loaded') };
      });
      expect(r.labs, `${w}px`).toBe(7);                   // six labs and search
      expect(r.page, `${w}px: the page itself never scrolls sideways`).toBeLessThanOrEqual(0);
      expect(r.overflowX).toBe('auto');                   // the strip scrolls when it must
      if (w <= 740) {
        expect(r.shown).toEqual(['kv-s']);                // the icon, not the words
        expect(r.w).toBeGreaterThanOrEqual(24); expect(r.h).toBeGreaterThanOrEqual(24);
      } else expect(r.shown).toEqual(['kv-l']);            // desktop: "Search all labs" as before
      // in the strip's own font (served above as in production) everything fits from 390 px
      expect(r.font, `${w}px: the strip is measured in Source Sans 3`).toBe(true);
      if (w >= 390) expect(r.over, `${w}px: everything fits`).toBeLessThanOrEqual(0);
      // keyboard: Tab reaches every link and then the search link; each focused link shows its ring and is scrolled
      // wholly into view, including one that was only partly hidden (browsers scroll a focused element only when it
      // is entirely out of view; the strip's own focus handler does the rest), and Shift+Tab brings the first back
      await page.focus('nav.kv-strip a.kv-strip-home');
      const seen = async () => page.evaluate(() => { const a = document.activeElement, st = getComputedStyle(a), rc = a.getBoundingClientRect(), ul = a.closest('ul').getBoundingClientRect(); return { ring: st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) >= 2, inView: rc.left >= ul.left - 1 && rc.right <= ul.right + 1 }; });
      for (let i = 1; i <= 7; i++) { await page.keyboard.press('Tab'); expect(await seen(), `${w}px, link ${i}`).toEqual({ ring: true, inView: true }); }
      await expect(a).toBeFocused();
      for (let i = 6; i >= 1; i--) { await page.keyboard.press('Shift+Tab'); expect(await seen(), `${w}px, back to link ${i}`).toEqual({ ring: true, inView: true }); }
      await a.click();
      await expect(page).toHaveURL(O['knovay.com'] + '/explore/');
    }
    expect(offsite).toEqual([]);
  });

  test('search opens a staged lab, not production', async ({ page, offsite }) => {
    await page.goto(O['knovay.com'] + '/explore/?q=law%20of%20cosines');
    const first = page.locator('[data-kv-results] .kv-card a').first();
    expect(await first.getAttribute('href')).toMatch(new RegExp('^' + O['geoproof.knovay.com'].replace(/\./g, '\\.')));
    await first.click();
    await expect(page).toHaveURL(/geoproof\.knovay\.localhost/);
    expect(offsite).toEqual([]);
  });

  test('issue reports are kept as test data: home page and GeoProof', async ({ page, offsite }) => {
    await page.goto(O['knovay.com'] + '/');
    await page.locator('footer [data-kv-report]').click();
    await page.locator('#kv-msg').fill('staging test report');
    await page.locator('.kv-rsend').click();
    await expect(page.locator('#kv-report-h')).toHaveText('Test report saved (staging)');
    await page.goto(O['geoproof.knovay.com'] + '/LawOfCosines-Visual.html');
    await page.waitForFunction(() => typeof window.knovayFeedback === 'function');
    await page.evaluate(() => window.knovayFeedback({ message: 'staging test from GeoProof', page: location.href }));
    const kept = await page.evaluate(() => JSON.parse(sessionStorage.getItem('kv:test-submissions') || '[]'));
    expect(kept.some((r) => r.isTest && /feedback/.test(r.path) && r.data.message === 'staging test from GeoProof')).toBe(true);
    expect(offsite).toEqual([]);
  });

  test('robots.txt disallows everything and there is no sitemap', async () => {
    // Node does not resolve *.localhost, so ask the server directly with each Host header.
    const get = (o, p) => new Promise((resolve, reject) => http.get({ host: '127.0.0.1', port: PORT, path: p, headers: { host: new URL(o).host } }, (r) => {
      let body = ''; r.on('data', (c) => (body += c)); r.on('end', () => resolve({ status: r.statusCode, body }));
    }).on('error', reject));
    for (const o of Object.values(O)) {
      expect((await get(o, '/robots.txt')).body).toContain('Disallow: /');
      expect((await get(o, '/sitemap.xml')).status).toBe(404);
    }
  });
});

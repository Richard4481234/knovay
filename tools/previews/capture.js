// Previews for the homepage flagship cards, taken from the simulations themselves (largest canvas/SVG on the page).
const { chromium } = require('playwright');
const PAGES = [
  ['pythagorean-theorem', 'https://geoproof.knovay.com/GeoProof-Visual.html', 600],
  ['projectile', 'https://physica.knovay.com/projectile_simulator.html', 2600, async (p) => { const b = p.locator('button', { hasText: /^Launch/ }).first(); if (await b.count()) await b.click(); }],
  ['area-riemann', 'https://calculo.knovay.com/area_riemann.html', 600],
  ['morley', 'https://geoproof.knovay.com/Morley-Visual.html', 600],
  ['double-pendulum', 'https://physica.knovay.com/double_pendulum_simulator.html', 7000, async (p) => { await p.click('#tTwin'); await p.click('#play'); }],
  ['orbital', 'https://physica.knovay.com/orbital_simulator.html', 5000],
  ['epsilon-delta', 'https://calculo.knovay.com/epsilon_delta.html', 600, async (p) => { await p.click('#auto'); }],
  ['taylor-series', 'https://calculo.knovay.com/taylor_series.html', 600],
];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--host-resolver-rules=MAP knovay.com 127.0.0.1:8484, MAP *.knovay.com 127.0.0.1:8484, MAP fonts.googleapis.com 127.0.0.1:8484, MAP fonts.gstatic.com 127.0.0.1:8484, MAP www.gstatic.com 127.0.0.1:8484', '--ignore-certificate-errors', '--no-proxy-server'] });
  for (const [name, url, wait, act] of PAGES) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 860 }, deviceScaleFactor: 2, ignoreHTTPSErrors: true, colorScheme: 'light' });
    await ctx.route('**/*', (r) => (/knovay\.com|fonts\.g|www\.gstatic/.test(r.request().url()) ? r.continue() : r.abort()));
    const p = await ctx.newPage();
    await p.goto(url, { waitUntil: 'load' });
    await p.waitForTimeout(400);
    await p.addStyleTag({ content: '#info-toggle-btn,.info-toggle{display:none!important}' });
    if (act) await act(p);
    await p.waitForTimeout(wait);
    const box = await p.evaluate(() => {
      let best = null, area = 0;
      for (const el of document.querySelectorAll('canvas, svg')) {
        const r = el.getBoundingClientRect(); if (r.width < 200 || r.height < 120) continue;
        if (el.closest('nav, header, footer, button')) continue;
        if (r.width * r.height > area) { area = r.width * r.height; best = el; }
      }
      best.setAttribute('data-preview', '1');
      for (const c of document.querySelectorAll('body *')) { const cs = getComputedStyle(c); if (cs.position === 'fixed' && !c.contains(best)) c.style.visibility = 'hidden'; }
      // controls drawn over the figure (zoom buttons, "About this theorem") are not part of the picture
      const R = best.getBoundingClientRect();
      for (const c of document.querySelectorAll('button, a, summary, details, [role="button"], .zoom, [class*="zoom"]')) {
        if (best.contains(c)) continue;
        const q = c.getBoundingClientRect();
        if (q.width && q.right > R.left && q.left < R.right && q.bottom > R.top && q.top < R.bottom) c.style.visibility = 'hidden';
      }
      const r = best.getBoundingClientRect();
      return { w: r.width, h: r.height, tag: best.tagName + (best.id ? '#' + best.id : '') };
    });
    await p.locator('[data-preview]').screenshot({ path: `/home/claude/m16/previews/${name}.png` });
    console.log(name, JSON.stringify(box));
    await ctx.close();
  }
  await b.close();
})();

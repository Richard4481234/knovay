// Usage: python3 tools/perf/serve.py tools/perf/sites.json 8443 &   then   node tools/perf/learn-sims.js <out.json>
// Simulation responsiveness inside the lessons on an emulated mid-range phone (390x844, 4x CPU slowdown).
// For each lesson: open the explore stage, then time 30 keyboard steps on the first slider (key press to the
// next painted frame), and for Riemann sums the heaviest case (n = 1000 typed into the box, compare table on).
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const out = [];
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--host-resolver-rules=MAP knovay.com 127.0.0.1:8443', '--no-proxy-server', '--ignore-certificate-errors'] });
  for (const id of ['pythagorean-theorem', 'projectile-motion', 'riemann-sums']) {
    const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true });
    const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    await p.goto(`https://knovay.com/learn/${id}/#explore`, { waitUntil: 'load' });
    await p.waitForFunction(() => window.__kl && document.querySelector('#explore .kl-sim input[type=range]'), null, { timeout: 30000 });
    await p.evaluate(() => { window.__lat = []; addEventListener('keydown', (e) => { const s = e.timeStamp; requestAnimationFrame(() => setTimeout(() => window.__lat.push(performance.now() - s), 0)); }, true); });
    const slider = p.locator('#explore .kl-sim input[type=range]:not(:disabled)').first();
    const label = await slider.evaluate((e) => e.labels[0] ? e.labels[0].textContent.trim() : e.id);
    await slider.focus();
    for (let i = 0; i < 30; i++) { await p.keyboard.press(i < 15 ? 'ArrowRight' : 'ArrowLeft'); await p.waitForTimeout(60); }
    await p.waitForTimeout(300);
    const lat = (await p.evaluate(() => window.__lat)).sort((x, y) => x - y);
    const r = { lesson: id, control: label, steps: lat.length, medianMs: Math.round(lat[lat.length >> 1]), p95Ms: Math.round(lat[Math.floor(lat.length * 0.95)]), maxMs: Math.round(lat[lat.length - 1]) };
    if (id === 'riemann-sums') {
      const t = await p.evaluate(async () => {
        const sim = window.__kl.sim; const t0 = performance.now(); sim.set({ n: 1000, compare: true }, true);
        await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); const dt = performance.now() - t0;
        return { ms: Math.round(dt), n: sim.get().n, paths: document.querySelectorAll('#explore .kl-sim svg path').length, svgNodes: document.querySelectorAll('#explore .kl-sim svg *').length };
      });
      r.n1000 = t;
    }
    if (id === 'projectile-motion') {
      const f = await p.evaluate(async () => {
        const btn = [...document.querySelectorAll('#explore .kl-sim button')].find((x) => /launch/i.test(x.textContent)); btn.click();
        const ts = []; const t0 = performance.now(); await new Promise((res) => { const f = (t) => { ts.push(t); if (t - t0 < 2000) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
        const d = ts.slice(1).map((x, i) => x - ts[i]).sort((a, b) => a - b); return { fps: +(1000 * (ts.length - 1) / (ts[ts.length - 1] - ts[0])).toFixed(1), p95FrameMs: +d[Math.floor(d.length * 0.95)].toFixed(1) };
      });
      r.launchAnimation = f;
    }
    out.push(r); console.log(JSON.stringify(r));
    await ctx.close();
  }
  require('fs').writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  await b.close();
})();

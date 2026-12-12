// Measures the prototypes: node measure.js [out.json]. Serve this folder first (python3 -m http.server 8790).
// PLAYWRIGHT: path to the playwright package (default 'playwright'); CHROME: a Chrome or Chromium binary (optional).
const { chromium } = require(process.env.PLAYWRIGHT || 'playwright');
const fs = require('fs');
(async () => {
  const b = await chromium.launch({ ...(process.env.CHROME ? { executablePath: process.env.CHROME } : {}), args: ['--no-proxy-server'] });
  const rows = [];
  const configs = [];
  for (const n of [20, 40, 80]) configs.push(['surface', n, `scene=surface&n=${n}&surface=wave`]);
  for (const n of [6, 8, 10]) configs.push(['field', n, `scene=field&n=${n}`]);
  // OGL was built for the surface scene only.
  for (const cpu of [1, 4]) for (const r of ['svg', 'canvas', 'webgl', 'hybrid', 'ogl']) for (const [scene, n, qs] of configs) {
    if (r === 'ogl' && scene !== 'surface') continue;
    const ctx = await b.newContext({ viewport: { width: 700, height: 700 }, deviceScaleFactor: cpu === 4 ? 2 : 1 });
    const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p);
    const file = r === 'hybrid' ? 'webgl' : r, extra = r === 'hybrid' ? '&hybrid=1' : '';
    const t0 = Date.now();
    await p.goto(`http://127.0.0.1:8790/${file}.html?${qs}${extra}`); await p.waitForFunction(() => window.ready, null, { timeout: 30000 });
    const loadMs = Date.now() - t0;
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
    const res = await p.evaluate(async () => new Promise((resolve) => {
      const F = 90, js = [], iv = []; let k = 0, last = performance.now();
      function step(now) {
        iv.push(now - last); last = now;
        const a = performance.now(); window.renderAt(-0.6 + (2 * Math.PI * k) / F, -0.55); js.push(performance.now() - a);
        if (++k < F) requestAnimationFrame(step); else requestAnimationFrame((t) => { iv.push(t - last); resolve({ js, iv: iv.slice(2) }); });
      }
      requestAnimationFrame((t) => { last = t; requestAnimationFrame(step); });
    }));
    const q = (a, f) => { const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(f * s.length))].toFixed(1); };
    const mem = await p.evaluate(() => performance.memory ? Math.round(performance.memory.usedJSHeapSize / 1e6) : null);
    const info = await p.evaluate(() => ({ prims: window.info.primitives, dom: window.info.domNodes() }));
    rows.push({ cpu, renderer: r, scene, n, prims: info.prims, dom: info.dom, jsMed: q(res.js, 0.5), jsP95: q(res.js, 0.95), frameMed: q(res.iv, 0.5), frameP95: q(res.iv, 0.95), fps: +(1000 / q(res.iv, 0.5)).toFixed(0), heapMB: mem, loadMs });
    console.log(JSON.stringify(rows[rows.length - 1]));
    await ctx.close();
  }
  fs.writeFileSync(process.argv[2] || 'perf-results.json', JSON.stringify(rows, null, 1));
  await b.close();
})();

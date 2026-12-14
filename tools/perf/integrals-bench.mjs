// Milestone 3C: measures the seven multiple-integral explorers (C1–C7) in this workspace's headless Chrome (software
// WebGL, no GPU). These are NOT device measurements. What matters for 3C is the main thread while integrals are
// computed: they run in a worker (calc3d/integral-worker.js), so a page should stay responsive however long an
// integral takes. For each page, at normal CPU speed and slowed 4×:
//   load: first frame (or, for C6, which has no 3D view, its first readout), LCP, CLS, total blocking time until 3 s later;
//   every example in turn: the time until its results are shown (the worker's computation included), and the long tasks
//   (over 50 ms) on the main thread meanwhile, as total blocking time and the longest task;
//   turning the view: JavaScript time per frame over 60 steps (not C6).
// Usage (with any static server for this checkout, e.g. python3 -m http.server 8766 --bind 127.0.0.1):
//   KV_BASE=http://127.0.0.1:8766 node tools/perf/integrals-bench.mjs out.json [trials] [slugs]
import { chromium } from 'playwright';
import fs from 'node:fs';

const OUT = process.argv[2] || '/tmp/integrals-bench.json', TRIALS = +(process.argv[3] || 2);
const ALL = ['double-integrals-volume', 'iterated-integrals', 'polar-double-integrals', 'triple-integrals', 'cylindrical-spherical-integrals', 'jacobian-transformations', 'mass-centre-of-mass'];
const SLUGS = process.argv[4] ? process.argv[4].split(',') : ALL, BASE = process.env.KV_BASE || 'http://127.0.0.1:8766', CPUS = (process.env.KV_CPUS || '1,4').split(',').map(Number);
const FLAT = new Set(['jacobian-transformations']);   // two flat maps, no 3D view
const OBS = `(() => { const v = window.__vitals = { lcp: 0, cls: 0, tasks: [] };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) v.lcp = Math.max(v.lcp, e.startTime); }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) v.cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) v.tasks.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
})();`;
const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1); };
const b = await chromium.launch({ channel: 'chrome', args: ['--no-proxy-server', '--enable-unsafe-swiftshader'] });
const rows = [];
for (const slug of SLUGS) for (const cpu of CPUS) for (let trial = 0; trial < TRIALS; trial++) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(OBS);
  const t0 = Date.now();
  await p.goto(`${BASE}/calculo-3d/${slug}/`);
  if (FLAT.has(slug)) await p.waitForFunction(() => document.querySelector('#c3-det') && document.querySelector('#c3-det').textContent.trim() !== '', null, { timeout: 60000 });
  else await p.waitForFunction(() => window.kvView3d && window.kvView3d.stats.frames > 0, null, { timeout: 60000 });
  const firstFrame = Date.now() - t0;
  await p.waitForTimeout(3000);
  const load = await p.evaluate(() => { const v = window.__vitals; return { lcp: Math.round(v.lcp), cls: +v.cls.toFixed(4), tbt: Math.round(v.tasks.reduce((s, [, d]) => s + Math.max(0, d - 50), 0)), longest: Math.round(Math.max(0, ...v.tasks.map(([, d]) => d))) }; });
  const worker = await p.evaluate(() => typeof Worker !== 'undefined');
  // every example: click, then wait until no integral is being computed and the status is clear
  const examples = await p.evaluate(async () => {
    const chips = [...document.querySelectorAll('#c3-presets .la-chip')], out = [];
    const idle = () => !document.documentElement.hasAttribute('data-c3-busy');
    for (const c of chips) {
      const v = window.__vitals, before = v.tasks.length, t = performance.now();
      c.click();
      await new Promise((r) => setTimeout(r, 30));
      while (!idle() && performance.now() - t < 90000) await new Promise((r) => setTimeout(r, 10));
      const wall = performance.now() - t, tasks = v.tasks.slice(before).filter(([s]) => s >= t - 1);
      out.push({ name: c.textContent.trim(), wall: Math.round(wall), tbt: Math.round(tasks.reduce((s, [, d]) => s + Math.max(0, d - 50), 0)), longest: Math.round(Math.max(0, ...tasks.map(([, d]) => d))), done: idle() });
      await new Promise((r) => setTimeout(r, 200));
    }
    return out;
  });
  let frameJs = null;
  if (!FLAT.has(slug)) {
    const js = await p.evaluate(async () => { const v = window.kvView3d, js = []; const off = v.on('render', (ms) => js.push(ms)); for (let k = 0; k < 60; k++) { v.setCamera({ yaw: v.camera.yaw + 0.05 }, true); await new Promise((r) => requestAnimationFrame(() => r())); } off(); return js; });
    frameJs = { median: pct(js, 0.5), p95: pct(js, 0.95) };
  }
  await cdp.send('HeapProfiler.collectGarbage'); const heap = (await cdp.send('Runtime.getHeapUsage')).usedSize;
  const transferKB = Math.round(await p.evaluate(() => performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), performance.getEntriesByType('navigation')[0].transferSize || 0)) / 1024);
  rows.push({ slug, cpu, trial, worker, firstFrame, load, examples, frameJs, heapMB: +(heap / 1048576).toFixed(1), transferKB, errors });
  const ex = examples.map((e) => e.wall), et = examples.map((e) => e.longest);
  process.stdout.write(`${slug} cpu${cpu} t${trial}: first ${firstFrame} ms, LCP ${load.lcp}, CLS ${load.cls}, TBT ${load.tbt} (longest ${load.longest}); examples: result in ${pct(ex, 0.5)}/${pct(ex, 1)} ms (median/max), longest task meanwhile ${pct(et, 0.5)}/${pct(et, 1)} ms; frame js ${frameJs ? `${frameJs.median}/${frameJs.p95}` : '–'}; heap ${(heap / 1048576).toFixed(1)} MB; ${transferKB} KB${errors.length ? ' ERRORS ' + errors.join('; ') : ''}\n`);
  await ctx.close();
}
await b.close();
fs.writeFileSync(OUT, JSON.stringify({ ranOn: new Date().toISOString(), note: 'Headless Chrome in a cloud workspace (2 CPU cores), software-rendered WebGL (no GPU), served locally without compression. Not a device measurement.', trials: TRIALS, rows }, null, 1));
console.log('wrote', OUT);

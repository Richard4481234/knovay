// Milestone 3D: measures the eight vector-calculus explorers (D1–D8) in this workspace's headless Chrome (software
// WebGL, no GPU). These are NOT device measurements. What matters for 3D is the same thing as for 3C: the main
// thread while integrals are computed. D5–D8 run theirs in a worker (calc3d/vector-worker.js), so a page should stay
// responsive however long one takes; D1–D4 compute less and do it on the page.
//
// It is the same tool as integrals-bench.mjs, with 3D's pages, its flat pages, its sliders and its input fields.
//
// Modes (KV_MODE):
//   full (default): load (first frame, or for C6 its first readout; LCP, CLS, total blocking time until 3 s later),
//         every example in turn (time until its results are shown, long tasks meanwhile), turning the view (JavaScript
//         per frame over 60 steps; not C6)
//   load: the load figures and turning the view only
//   rapid: after load, three bursts of real (trusted) input with no waiting: the examples clicked one after another,
//         the slice slider stepped 20 times by keyboard (C2, C4), and an integrand typed one character every 30 ms.
//         For each: the longest input event (Event Timing: from the input to the next paint), long tasks, and the
//         time until the page is idle; then whether the page shows the state of the LAST input (the f field and no
//         calculation still running), so that a late answer to an earlier input cannot be shown.
// Other settings: KV_CPUS (e.g. 1,4: CPU slowdown), KV_RENDERER (ogl | canvas: ?renderer=canvas, the Canvas
// fallback), KV_NET (none | slow4g: 150 ms latency, 1.6 Mbit/s down, 750 kbit/s up, Lighthouse's mobile values),
// KV_CACHE (cold: cache disabled | warm: the page loaded once in the same context first, then measured with the
// cache on).
// Usage (with any static server for this checkout, e.g. python3 -m http.server 8766 --bind 127.0.0.1):
//   KV_BASE=http://127.0.0.1:8766 node tools/perf/vector-bench.mjs out.json [trials] [slugs]
import { chromium } from 'playwright';
import fs from 'node:fs';

const OUT = process.argv[2] || '/tmp/vector-bench.json', TRIALS = +(process.argv[3] || 2);
const ALL = ['vector-fields', 'line-integrals', 'conservative-fields', 'greens-theorem', 'parametric-surfaces', 'surface-integrals', 'stokes-theorem', 'divergence-theorem'];
const SLUGS = process.argv[4] ? process.argv[4].split(',') : ALL, BASE = process.env.KV_BASE || 'http://127.0.0.1:8766', CPUS = (process.env.KV_CPUS || '1,4').split(',').map(Number);
const MODE = process.env.KV_MODE || 'full', RENDERER = process.env.KV_RENDERER || 'ogl', NET = process.env.KV_NET || 'none', CACHE = process.env.KV_CACHE || 'cold';
const FLAT = new Set(['conservative-fields', 'greens-theorem']);   // a flat map, no 3D view
const SLIDER = { 'greens-theorem': '#c3-budget', 'parametric-surfaces': '#c3-h' };
// the field each page's "type something" test types into, and what it types
const TYPING = { 'vector-fields': ['#c3-P', 'x*y + 1'], 'line-integrals': ['#c3-P', 'x*y + 1'], 'conservative-fields': ['#c3-P', 'x*y + 1'], 'greens-theorem': ['#c3-P', 'x*y + 1'], 'parametric-surfaces': ['#c3-x', 'u + v'], 'surface-integrals': ['#c3-x', 'sin(u)*cos(v)'], 'stokes-theorem': ['#c3-P', 'x*y + 1'], 'divergence-theorem': ['#c3-P', 'x*y + 1'] };
const OBS = `(() => { const v = window.__vitals = { lcp: 0, cls: 0, tasks: [], events: [] };
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) v.lcp = Math.max(v.lcp, e.startTime); }).observe({ type: 'largest-contentful-paint', buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) v.cls += e.value; }).observe({ type: 'layout-shift', buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) v.tasks.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true }); } catch (e) {}
  try { new PerformanceObserver((l) => { for (const e of l.getEntries()) v.events.push([e.startTime, e.duration, e.name]); }).observe({ type: 'event', durationThreshold: 16, buffered: true }); } catch (e) {}
})();`;
const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(1); };
const url = (slug) => `${BASE}/calculo-3d/${slug}/${RENDERER === 'canvas' ? '?renderer=canvas' : ''}`;
const b = await chromium.launch({ channel: process.env.KV_CHANNEL || undefined, args: ['--no-proxy-server', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const rows = [];
async function settle(p, ms = 90000) {   // until no integral is being computed, after the inputs' 350–400 ms debounce
  return p.evaluate(async (max) => { const t = performance.now(); await new Promise((r) => setTimeout(r, 600)); while (document.documentElement.hasAttribute('data-c3-busy') && performance.now() - t < max) await new Promise((r) => setTimeout(r, 10)); return Math.round(performance.now() - t); }, ms);
}
async function window_(p, fn) {   // run fn, and report the input events and long tasks that started meanwhile
  const t0 = await p.evaluate(() => performance.now());
  await fn();
  const idle = await settle(p);
  return p.evaluate(([t0, idle]) => {
    const v = window.__vitals, tasks = v.tasks.filter(([s]) => s >= t0 - 1), ev = v.events.filter(([s]) => s >= t0 - 1);
    return { wall: Math.round(performance.now() - t0), idleAfter: idle, tbt: Math.round(tasks.reduce((s, [, d]) => s + Math.max(0, d - 50), 0)), longest: Math.round(Math.max(0, ...tasks.map(([, d]) => d))), events: ev.length, maxEvent: Math.round(Math.max(0, ...ev.map(([, d]) => d))), busy: document.documentElement.hasAttribute('data-c3-busy') };
  }, [t0, idle]);
}
for (const slug of SLUGS) for (const cpu of CPUS) for (let trial = 0; trial < TRIALS; trial++) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable');
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  await p.addInitScript(OBS);
  if (CACHE === 'warm') { await p.goto(url(slug)); await p.waitForTimeout(1500); await p.goto('about:blank'); }
  else await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (NET === 'slow4g') await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 });
  if (cpu > 1) await cdp.send('Emulation.setCPUThrottlingRate', { rate: cpu });
  const t0 = Date.now();
  await p.goto(url(slug));
  if (FLAT.has(slug)) await p.waitForFunction(() => { const e = document.querySelector('#c3-left') || document.querySelector('#c3-verdict') || document.querySelector('#c3-map'); return e && (e.textContent.trim() !== '' || e.children.length > 0); }, null, { timeout: 120000 });
  else await p.waitForFunction(() => window.kvView3d && window.kvView3d.stats.frames > 0, null, { timeout: 120000 });
  const firstFrame = Date.now() - t0;
  await p.waitForTimeout(3000);
  const load = await p.evaluate(() => { const v = window.__vitals; return { lcp: Math.round(v.lcp), cls: +v.cls.toFixed(4), tbt: Math.round(v.tasks.reduce((s, [, d]) => s + Math.max(0, d - 50), 0)), longest: Math.round(Math.max(0, ...v.tasks.map(([, d]) => d))) }; });
  const backend = await p.evaluate(() => (window.kvView3d ? window.kvView3d.backend || window.kvView3d.stats.backend || null : null));
  const worker = await p.evaluate(() => typeof Worker !== 'undefined');
  let examples = null, rapid = null;
  if (MODE === 'full') {
    // every example: click, then wait until no integral is being computed and the status is clear
    examples = await p.evaluate(async () => {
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
  }
  if (MODE === 'rapid') {
    rapid = {};
    const n = await p.locator('#c3-presets .la-chip').count();
    rapid.examples = await window_(p, async () => { for (let i = 0; i < n; i++) await p.locator('#c3-presets .la-chip').nth(i).click({ delay: 0 }); });
    rapid.examples.lastShown = await p.evaluate(() => { const c = [...document.querySelectorAll('#c3-presets .la-chip')].pop(); return { pressed: c.getAttribute('aria-pressed') || c.getAttribute('aria-current') || null, status: (document.querySelector('#c3-status') || {}).textContent || '' }; });
    if (SLIDER[slug]) {
      await p.locator(SLIDER[slug]).focus();
      rapid.slider = await window_(p, async () => { for (let k = 0; k < 20; k++) await p.keyboard.press(k < 10 ? 'ArrowRight' : 'ArrowLeft'); });
    }
    const [sel, target] = TYPING[slug] || ['#c3-P', 'x*y + 1'];
    await p.locator(sel).click(); await p.keyboard.press('Control+A');
    rapid.typing = await window_(p, async () => { await p.keyboard.type(target, { delay: 30 }); await p.keyboard.press('Enter'); });
    rapid.typing.fieldShows = await p.locator(sel).inputValue();
    rapid.typing.hashHasIt = await p.evaluate((t) => decodeURIComponent(location.hash).includes(t), target);
  }
  let frameJs = null;
  if (!FLAT.has(slug)) {
    const js = await p.evaluate(async () => { const v = window.kvView3d, js = []; const off = v.on('render', (ms) => js.push(ms)); for (let k = 0; k < 60; k++) { v.setCamera({ yaw: v.camera.yaw + 0.05 }, true); await new Promise((r) => requestAnimationFrame(() => r())); } off(); return js; });
    frameJs = { median: pct(js, 0.5), p95: pct(js, 0.95) };
  }
  await cdp.send('HeapProfiler.collectGarbage'); const heap = (await cdp.send('Runtime.getHeapUsage')).usedSize;
  const transferKB = Math.round(await p.evaluate(() => performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), performance.getEntriesByType('navigation')[0].transferSize || 0)) / 1024);
  rows.push({ slug, cpu, trial, renderer: RENDERER, backend, net: NET, cache: CACHE, worker, firstFrame, load, examples, rapid, frameJs, heapMB: +(heap / 1048576).toFixed(1), transferKB, errors });
  let line = `${slug} cpu${cpu} t${trial} [${RENDERER}${backend ? `→${backend}` : ''}, ${NET}, ${CACHE}]: first ${firstFrame} ms, LCP ${load.lcp}, CLS ${load.cls}, TBT ${load.tbt} (longest ${load.longest})`;
  if (examples) { const ex = examples.map((e) => e.wall), et = examples.map((e) => e.longest); line += `; examples: result in ${pct(ex, 0.5)}/${pct(ex, 1)} ms (median/max), longest task meanwhile ${pct(et, 0.5)}/${pct(et, 1)} ms`; }
  if (rapid) line += `; rapid: examples max event ${rapid.examples.maxEvent} ms, longest task ${rapid.examples.longest}${rapid.slider ? `; slider max event ${rapid.slider.maxEvent}, longest ${rapid.slider.longest}` : ''}; typing max event ${rapid.typing.maxEvent}, longest ${rapid.typing.longest}, shows ${JSON.stringify(rapid.typing.fieldShows)} ${rapid.typing.hashHasIt ? '(in link)' : '(NOT in link)'}`;
  line += `; frame js ${frameJs ? `${frameJs.median}/${frameJs.p95}` : '–'}; heap ${(heap / 1048576).toFixed(1)} MB; ${transferKB} KB${errors.length ? `; ERRORS ${errors.join(' | ')}` : ''}`;
  process.stdout.write(line + '\n');
  await ctx.close();
}
await b.close();
fs.writeFileSync(OUT, JSON.stringify({ ranOn: new Date().toISOString(), note: 'Headless Chrome in a cloud workspace (2 CPU cores), software-rendered WebGL (no GPU), served locally without compression. Not a device measurement.', mode: MODE, renderer: RENDERER, net: NET, cache: CACHE, trials: TRIALS, rows }, null, 1));
console.log('wrote', OUT);

// Milestone 3A: measures the eight Calculo 3D explorers in this workspace's headless Chrome (software WebGL, no GPU).
// These are NOT device measurements: frame intervals here understate real graphics hardware, and main-thread
// JavaScript time per frame is the comparable figure. Usage (with tools/perf/serve.py serving this checkout on 8443):
//   node tools/perf/explorers-bench.mjs out.json [trials]
import { chromium } from 'playwright';
import fs from 'node:fs';

const OUT = process.argv[2] || '/tmp/explorers-bench.json', TRIALS = +(process.argv[3] || 3);
const SLUGS = ['coordinates-distance', 'functions-of-two-variables', 'traces-quadrics', 'contour-maps', 'space-curves', 'tangents-arc-length', 'velocity-curvature', 'cylindrical-spherical'];
const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2); };
// one interaction per explorer that redoes its main computation (a new example or a new level), timed on the page
function interact(slug, i) {
  const $ = (q) => document.querySelector(q), chip = (k) => document.querySelectorAll('#c3-presets .la-chip')[k];
  const set = (q, v, ev) => { const el = $(q); el.value = String(v); el.dispatchEvent(new Event(ev)); };
  switch (slug) {
    case 'coordinates-distance': chip(i % 5).click(); break;
    case 'functions-of-two-variables': chip(i % 10).click(); break;
    case 'traces-quadrics': set('#c3-kt', (i % 9 - 4) / 4, 'change'); break;
    case 'contour-maps': set('#c3-ct', 0.2 + (i % 15) / 10, 'change'); break;
    case 'space-curves': case 'velocity-curvature': { const k = $('#c3-t'); set('#c3-t', +k.min + (+k.max - +k.min) * (i % 20) / 20, 'input'); break; }
    case 'tangents-arc-length': set('#c3-n', 1 + (i % 32) * 2, 'input'); break;
    case 'cylindrical-spherical': chip(i % 7).click(); break;
    default: break;
  }
}

const b = await chromium.launch({ channel: 'chrome', args: ['--host-resolver-rules=MAP knovay.com 127.0.0.1:8443', '--ignore-certificate-errors', '--no-proxy-server', '--enable-unsafe-swiftshader'] });
const rows = [];
for (const slug of SLUGS) for (const backend of ['ogl', 'canvas']) for (const cpu of [1, 4]) for (let trial = 0; trial < TRIALS; trial++) {
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, ignoreHTTPSErrors: true }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  if (cpu === 4) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const errors = []; p.on('pageerror', (e) => errors.push(e.message));
  const t0 = Date.now();
  await p.goto(`https://knovay.com/dev/calculo-3d/${slug}/${backend === 'canvas' ? '?renderer=canvas' : ''}`);
  await p.waitForFunction(() => window.kvView3d && window.kvView3d.stats.frames > 0, null, { timeout: 60000 });
  const firstFrame = Date.now() - t0;
  const nav = await p.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; return { domContentLoaded: n.domContentLoadedEventEnd, load: n.loadEventEnd, transfer: performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), n.transferSize || 0) }; });
  // turning the view: 60 camera steps, each rendered; JS time per frame from the view's own render event
  const rot = await p.evaluate(async () => {
    const v = window.kvView3d, js = [], iv = []; let last = performance.now();
    const off = v.on('render', (ms) => js.push(ms));
    for (let k = 0; k < 60; k++) { v.setCamera({ yaw: v.camera.yaw + 0.05 }, true); await new Promise((r) => requestAnimationFrame(() => r())); const now = performance.now(); iv.push(now - last); last = now; }
    off(); return { js, iv };
  });
  // the page's main computation: 20 interactions, the synchronous time of each (handlers, meshes, readouts)
  await p.evaluate(`window.__interact = ${interact.toString()}`).catch(() => {});
  // sync: the handler's own time; toFrame: from the interaction until the view has drawn the result (it includes the
  // wait for the next animation frame, up to one frame, and any work the handler finishes asynchronously)
  const both = await p.evaluate(async (sl) => {
    const sync = [], toFrame = [];
    for (let i = 0; i < 20; i++) {
      const view = window.kvView3d, f0 = view.stats.frames, t = performance.now();
      window.__interact(sl, i); sync.push(performance.now() - t);
      // drawn: this view drew another frame, or a new view (a changed window) drew its first
      const drawn = () => (window.kvView3d === view ? view.stats.frames > f0 : window.kvView3d.stats.frames > 0);
      const t1 = performance.now(); while (!drawn() && performance.now() - t1 < 3000) await new Promise((r) => setTimeout(r, 1));
      if (!drawn()) { toFrame.push(null); await new Promise((r) => setTimeout(r, 60)); continue; }
      toFrame.push(performance.now() - t); await new Promise((r) => setTimeout(r, 60));
    }
    return { sync, toFrame };
  }, slug).catch((e) => { errors.push(String(e)); return { sync: [], toFrame: [] }; });
  const work = both.sync;
  await p.waitForTimeout(400);
  await cdp.send('HeapProfiler.collectGarbage'); const heap = (await cdp.send('Runtime.getHeapUsage')).usedSize;
  let worker = null;
  if (slug === 'contour-maps' && trial === 0) {
    worker = await p.evaluate(async () => {
      document.querySelector('#c3-tab-3').click(); const out = {};
      for (const n of ['24', '48', '64']) {
        const sel = document.querySelector('#c3-n'); sel.value = n; const t = performance.now(); sel.dispatchEvent(new Event('change'));
        await new Promise((res) => { const tick = () => (document.querySelector('#c3-prog').hidden ? res() : setTimeout(tick, 20)); setTimeout(tick, 50); });
        out[n] = { wall: performance.now() - t, how: document.querySelector('#c3-how').textContent.slice(0, 120) };
      }
      return out;
    });
  }
  let recovery = null;
  if (backend === 'ogl' && cpu === 1 && trial === 0) {
    recovery = await p.evaluate(async () => {
      const c = document.querySelector('.v3d-canvas'), gl = c && (c.getContext('webgl2') || c.getContext('webgl')), ext = gl && gl.getExtension('WEBGL_lose_context');
      if (!ext) return null; const v = window.kvView3d, f0 = v.stats.restores, t = performance.now();
      ext.loseContext(); setTimeout(() => ext.restoreContext(), 100);
      while (v.stats.restores === f0 && performance.now() - t < 5000) await new Promise((r) => setTimeout(r, 10));
      return { ms: performance.now() - t - 100, restored: v.stats.restores > f0, backend: v.backend };
    });
  }
  const info = await p.evaluate(() => window.kvView3d.info());
  rows.push({ slug, backend, cpu, trial, info: { backend: info.backend, webgl: info.webgl, renderer: info.renderer }, firstFrame, nav, frameJs: { median: pct(rot.js, 0.5), p95: pct(rot.js, 0.95) }, frameInterval: { median: pct(rot.iv, 0.5), p95: pct(rot.iv, 0.95) }, interaction: { median: pct(work, 0.5), p95: pct(work, 0.95), max: pct(work, 1) }, toFrame: { median: pct(both.toFrame.filter((x) => x != null), 0.5), p95: pct(both.toFrame.filter((x) => x != null), 0.95), max: pct(both.toFrame.filter((x) => x != null), 1), noFrame: both.toFrame.filter((x) => x == null).length }, heapMB: +(heap / 1048576).toFixed(1), worker, recovery, errors });
  process.stdout.write(`${slug} ${backend} cpu${cpu} t${trial}: first frame ${firstFrame} ms, frame js ${pct(rot.js, 0.5)}/${pct(rot.js, 0.95)} ms, interaction ${pct(work, 0.5)}/${pct(work, 0.95)} ms, to frame ${pct(both.toFrame.filter((x) => x != null), 0.5)}/${pct(both.toFrame.filter((x) => x != null), 0.95)} ms (${both.toFrame.filter((x) => x == null).length} without a new frame), heap ${(heap / 1048576).toFixed(1)} MB${errors.length ? ' ERRORS ' + errors.join('; ') : ''}\n`);
  await ctx.close();
}
// page weight and load on a slow-4G profile (1.6 Mbit/s, 150 ms), cache off, one trial each
const load = [];
for (const slug of SLUGS) {
  const ctx = await b.newContext({ ignoreHTTPSErrors: true }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
  await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
  const t0 = Date.now(); await p.goto(`https://knovay.com/dev/calculo-3d/${slug}/`);
  await p.waitForFunction(() => window.kvView3d && window.kvView3d.stats.frames > 0, null, { timeout: 120000 });
  const firstFrame = Date.now() - t0, bytes = await p.evaluate(() => performance.getEntriesByType('resource').reduce((s, r) => s + (r.transferSize || 0), performance.getEntriesByType('navigation')[0].transferSize || 0));
  load.push({ slug, firstFrame, transferKB: Math.round(bytes / 1024) });
  process.stdout.write(`slow 4G ${slug}: first frame ${firstFrame} ms, ${Math.round(bytes / 1024)} KB\n`);
  await ctx.close();
}
await b.close();
fs.writeFileSync(OUT, JSON.stringify({ ranOn: new Date().toISOString(), note: 'Headless Chrome in a cloud workspace, software-rendered WebGL (no GPU). Not a device measurement.', trials: TRIALS, rows, load }, null, 1));
console.log('wrote', OUT);

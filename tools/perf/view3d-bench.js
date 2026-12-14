// Runs the view3d benchmark (dev/view3d-bench/) with Playwright: OGL and three.js on identical scenes, and the Canvas
// 2D fallback, each in several fresh page loads (trials), at normal speed and with the CPU slowed 4×.
// Usage: python3 tools/perf/serve.py tools/perf/sites.json 8443 &   then   node tools/perf/view3d-bench.js out.json [trials]
// The machine this runs on has no GPU: WebGL is software-rendered, so frame intervals understate what real graphics
// hardware does. Main-thread JavaScript time is the comparable figure. None of this is a real-device measurement.
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const fs = require('fs'), zlib = require('zlib'), path = require('path');
const ROOT = path.resolve(__dirname, '../..');
const OUT = process.argv[2] || '/tmp/view3d-bench.json', TRIALS = +(process.argv[3] || 5);
const gz = (f) => zlib.gzipSync(fs.readFileSync(path.join(ROOT, f)), { level: 9 }).length;
const CORE = ['assets/kv/view3d/view3d.js', 'assets/kv/view3d/camera.js', 'assets/kv/view3d/meshes.js', 'assets/kv/view3d/shaders.js'];
const bundles = {
  ogl: [...CORE, 'assets/kv/view3d/backend-ogl.js', 'assets/kv/vendor/ogl/ogl-1.0.11.min.js'],
  three: [...CORE, 'assets/kv/view3d/backend-three.js', 'assets/kv/vendor/three/three-0.187.0.min.js'],
  canvas: [...CORE, 'assets/kv/view3d/backend-canvas.js'],
};
const sizes = Object.fromEntries(Object.entries(bundles).map(([k, fs_]) => [k, { files: fs_.length, bytes: fs_.reduce((s, f) => s + fs.statSync(path.join(ROOT, f)).size, 0), gzip: fs_.reduce((s, f) => s + gz(f), 0) }]));
const CONFIGS = [];
for (const backend of ['ogl', 'three']) for (const scene of ['intersect', 'field', 'curves', 'labels']) for (const cpu of [1, 4]) CONFIGS.push({ backend, scene, cpu, n: 64 });
for (const [scene, n] of [['intersect', 64], ['intersect', 20], ['field', 64]]) for (const cpu of [1, 4]) CONFIGS.push({ backend: 'canvas', scene, cpu, n });
const pct = (a, p) => { if (!a.length) return null; const s = [...a].sort((x, y) => x - y); return +s[Math.min(s.length - 1, Math.floor(p * s.length))].toFixed(2); };
const stat = (a) => ({ median: pct(a, 0.5), p95: pct(a, 0.95), n: a.length });

(async () => {
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--host-resolver-rules=MAP knovay.com 127.0.0.1:8443', '--ignore-certificate-errors', '--no-proxy-server'] });
  const rows = [];
  for (const cfg of CONFIGS) {
    for (let trial = 0; trial < TRIALS; trial++) {
      const ctx = await b.newContext({ viewport: { width: 760, height: 700 }, deviceScaleFactor: cfg.cpu === 4 ? 2 : 1, ignoreHTTPSErrors: true });
      const p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
      await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
      if (cfg.cpu === 4) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
      await p.goto(`https://knovay.com/dev/view3d-bench/?backend=${cfg.backend}&scene=${cfg.scene}&n=${cfg.n}`);
      await p.waitForFunction(() => window.bench && window.bench.ready, null, { timeout: 60000 });
      const info = await p.evaluate(() => ({ ...window.bench.info(), firstFrame: window.bench.firstFrame }));
      const rot = await p.evaluate(() => window.bench.rotate(90));
      const extra = {};
      if (trial < 3) {
        extra.pick = await p.evaluate(() => window.bench.pick(30));
        extra.camera = await p.evaluate(() => window.bench.camera(60));
        if (cfg.scene === 'labels') extra.drag = await p.evaluate(() => window.bench.drag(30));
        if (cfg.scene === 'intersect' && cfg.backend !== 'canvas') extra.contextLoss = await p.evaluate(() => window.bench.contextLoss());
        if (cfg.scene === 'intersect' && cfg.cpu === 1) {
          await cdp.send('HeapProfiler.collectGarbage'); const h0 = (await cdp.send('Runtime.getHeapUsage')).usedSize;
          extra.lifecycle = await p.evaluate(() => window.bench.lifecycle(10));
          await cdp.send('HeapProfiler.collectGarbage'); extra.heapGrowth = (await cdp.send('Runtime.getHeapUsage')).usedSize - h0;
        }
      }
      await cdp.send('HeapProfiler.collectGarbage'); const heap = (await cdp.send('Runtime.getHeapUsage')).usedSize;
      rows.push({ ...cfg, trial, info, firstFrame: info.firstFrame, js: rot.js, iv: rot.iv, heap, ...extra });
      process.stdout.write(`${cfg.backend} ${cfg.scene} n${cfg.n} cpu${cfg.cpu} trial ${trial}: first frame ${info.firstFrame.toFixed(0)} ms, js median ${pct(rot.js, 0.5)} ms, interval median ${pct(rot.iv, 0.5)} ms\n`);
      await ctx.close();
    }
  }
  // load on a slow-4G profile (1.6 Mbit/s down, 150 ms latency, cache off), 3 trials, normal CPU
  const load = [];
  for (const backend of ['ogl', 'three', 'canvas']) for (let trial = 0; trial < 3; trial++) {
    const ctx = await b.newContext({ ignoreHTTPSErrors: true }), p = await ctx.newPage(), cdp = await ctx.newCDPSession(p);
    await cdp.send('Network.enable'); await cdp.send('Network.setCacheDisabled', { cacheDisabled: true });
    await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 150, downloadThroughput: 1.6e6 / 8, uploadThroughput: 750e3 / 8 });
    const t0 = Date.now(); await p.goto(`https://knovay.com/dev/view3d-bench/?backend=${backend}&scene=intersect&n=48`);
    await p.waitForFunction(() => window.bench && window.bench.ready, null, { timeout: 120000 });
    load.push({ backend, trial, msToFirstFrame: Date.now() - t0 }); await ctx.close();
  }
  const gpu = await (async () => { const c = await b.newContext({ ignoreHTTPSErrors: true }), p = await c.newPage(); await p.goto('https://knovay.com/dev/view3d-bench/?backend=ogl'); await p.waitForFunction(() => window.bench && window.bench.ready); const i = await p.evaluate(() => window.bench.info()); await c.close(); return i.renderer; })();
  // summaries: pooled frames over trials, and the spread of the trials' medians
  const key = (r) => `${r.backend} ${r.scene} n${r.n} cpu${r.cpu}`, groups = {};
  for (const r of rows) (groups[key(r)] = groups[key(r)] || []).push(r);
  const summary = Object.fromEntries(Object.entries(groups).map(([k, rs]) => [k, {
    triangles: rs[0].info.triangles, trials: rs.length,
    jsPerFrame: stat(rs.flatMap((r) => r.js)), frameInterval: stat(rs.flatMap((r) => r.iv)), firstFrame: stat(rs.map((r) => r.firstFrame)),
    trialMedianJs: rs.map((r) => pct(r.js, 0.5)), heapMB: stat(rs.map((r) => r.heap / 1e6)),
    pick: stat(rs.flatMap((r) => r.pick || [])), camera: stat(rs.flatMap((r) => r.camera || [])), drag: stat(rs.flatMap((r) => r.drag || [])),
    contextLossToFrame: stat(rs.map((r) => r.contextLoss).filter((x) => x != null)), lifecycle: stat(rs.flatMap((r) => r.lifecycle || [])), heapGrowthAfter10CyclesMB: stat(rs.map((r) => r.heapGrowth).filter((x) => x != null).map((x) => x / 1e6)),
  }]));
  const loadSummary = Object.fromEntries(['ogl', 'three', 'canvas'].map((k) => [k, stat(load.filter((l) => l.backend === k).map((l) => l.msToFirstFrame))]));
  fs.writeFileSync(OUT, JSON.stringify({ when: new Date().toISOString(), machine: 'cloud workspace, no GPU (software WebGL)', renderer: gpu, trials: TRIALS, sizes, loadSlow4G: loadSummary, summary, rows }, null, 1));
  console.log(JSON.stringify({ renderer: gpu, sizes, loadSlow4G: loadSummary }, null, 1));
  await b.close();
})();

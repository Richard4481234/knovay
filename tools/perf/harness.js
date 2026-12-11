// Knovay lab harness: screenshots, lab performance, axe accessibility, frame-rate sampling.
// Usage: python3 tools/perf/serve.py tools/perf/sites.json 8443 &   then
//        node tools/perf/harness.js <shots|perf|axe|fps> tools/perf/pages.json <outDir>
//   config: { port, pages:[{name,url,sim?:true}], modes... }
// Chrome is pointed at a local HTTPS server (serve.py) via --host-resolver-rules, so production
// URLs (https://knovay.com/..., https://geoproof.knovay.com/...) load the local copies unchanged.
// Every other host (Google Fonts, Firebase, AdSense, CDNs) is blocked so runs are deterministic;
// the reports say so.
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const fs = require('fs'), path = require('path');
const [, , mode, confPath, outDir] = process.argv;
const conf = JSON.parse(fs.readFileSync(confPath, 'utf8'));
fs.mkdirSync(outDir, { recursive: true });
const PORT = conf.port || 8443;
const LOCAL = /^https:\/\/([a-z0-9-]+\.)?knovay\.com\//;

async function launch() {
  return chromium.launch({
    executablePath: '/usr/bin/google-chrome',
    args: [`--host-resolver-rules=MAP knovay.com 127.0.0.1:${PORT}, MAP *.knovay.com 127.0.0.1:${PORT}`, '--no-proxy-server', '--ignore-certificate-errors'],
  });
}
async function newCtx(browser, vp, extra = {}) {
  const ctx = await browser.newContext({ viewport: vp.viewport, deviceScaleFactor: vp.dpr || 1, isMobile: !!vp.mobile, hasTouch: !!vp.mobile,
    ignoreHTTPSErrors: true, reducedMotion: extra.reducedMotion || 'no-preference', colorScheme: extra.colorScheme || 'light' });
  const blocked = [];
  await ctx.route('**/*', (route) => {
    const u = route.request().url();
    if (LOCAL.test(u) || u.startsWith('data:') || u.startsWith('blob:')) return route.continue();
    blocked.push(u.split('?')[0]); return route.abort();
  });
  ctx._blocked = blocked;
  return ctx;
}
const VIEWPORTS = {
  desktop: { viewport: { width: 1440, height: 900 } },
  tablet: { viewport: { width: 820, height: 1180 }, mobile: true },
  mobile: { viewport: { width: 390, height: 844 }, mobile: true },
};
const median = (a) => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)] : null; };

async function shots(browser) {
  const vps = conf.viewports || ['desktop', 'mobile'];
  for (const p of conf.pages) for (const v of vps) {
    for (const scheme of (conf.schemes || ['light'])) {
      const ctx = await newCtx(browser, VIEWPORTS[v], { colorScheme: scheme, reducedMotion: 'reduce' });
      const page = await ctx.newPage();
      try {
        await page.goto(p.url, { waitUntil: 'load', timeout: 30000 });
        await page.waitForTimeout(p.wait || 900);
        if (p.eval) await page.evaluate(p.eval);
        // Scroll through the page so lazy images load, then wait for them to decode.
        await page.evaluate(async () => { const h = document.documentElement.scrollHeight; for (let y = 0; y < h; y += 600) { window.scrollTo(0, y); await new Promise((r) => setTimeout(r, 40)); } window.scrollTo(0, 0); });
        await page.evaluate(() => Promise.all([...document.images].map((i) => i.complete ? 0 : new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 3000); }))));
        await page.waitForTimeout(200);
        const file = path.join(outDir, `${p.name}-${v}${scheme === 'dark' ? '-dark' : ''}.png`);
        await page.screenshot({ path: file, fullPage: p.fullPage !== false, timeout: 30000 });
        console.log('shot', file);
      } catch (e) { console.log('shot FAIL', p.name, v, e.message.split('\n')[0]); }
      await ctx.close();
    }
  }
}

async function perfOnce(browser, p, profile) {
  const ctx = await newCtx(browser, VIEWPORTS[profile.vp]);
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  if (profile.net) await cdp.send('Network.emulateNetworkConditions', { offline: false, ...profile.net });
  if (profile.cpu) await cdp.send('Emulation.setCPUThrottlingRate', { rate: profile.cpu });
  let bytes = 0, reqs = 0; const byType = {};
  const types = {};
  cdp.on('Network.responseReceived', (e) => { types[e.requestId] = e.type; });
  cdp.on('Network.loadingFinished', (e) => { bytes += e.encodedDataLength; reqs++; const t = types[e.requestId] || 'Other'; byType[t] = (byType[t] || 0) + e.encodedDataLength; });
  await page.addInitScript(() => {
    window.__m = { lcp: 0, cls: 0, longtasks: [], fcp: 0 };
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.lcp = e.startTime; }).observe({ type: 'largest-contentful-paint', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (!e.hadRecentInput) window.__m.cls += e.value; }).observe({ type: 'layout-shift', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) window.__m.longtasks.push([e.startTime, e.duration]); }).observe({ type: 'longtask', buffered: true });
    new PerformanceObserver((l) => { for (const e of l.getEntries()) if (e.name === 'first-contentful-paint') window.__m.fcp = e.startTime; }).observe({ type: 'paint', buffered: true });
  });
  const t0 = Date.now();
  await page.goto(p.url, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(3000);
  const m = await page.evaluate(() => {
    const n = performance.getEntriesByType('navigation')[0];
    const fcp = window.__m.fcp;
    const tbt = window.__m.longtasks.filter(([s]) => s >= fcp).reduce((a, [, d]) => a + Math.max(0, d - 50), 0);
    return { fcp: Math.round(fcp), lcp: Math.round(window.__m.lcp), cls: +window.__m.cls.toFixed(4), tbt: Math.round(tbt),
      dcl: Math.round(n.domContentLoadedEventEnd), load: Math.round(n.loadEventEnd), domNodes: document.getElementsByTagName('*').length };
  });
  // Interaction latency: time from a pointer click on a representative control to the next painted frame.
  let inp = null;
  if (p.interact) {
    try {
      const el = await page.$(p.interact);
      if (el) {
        const box = await el.boundingBox();
        if (box) {
          await page.evaluate(() => { window.__lat = []; ['pointerdown', 'keydown', 'input', 'click'].forEach((t) => addEventListener(t, (e) => { const s = e.timeStamp; requestAnimationFrame(() => setTimeout(() => window.__lat.push(performance.now() - s), 0)); }, { capture: true, once: false })); });
          for (let i = 0; i < 3; i++) { await page.mouse.click(box.x + box.width * (0.3 + 0.2 * i), box.y + box.height / 2); await page.waitForTimeout(250); }
          inp = Math.round(Math.max(...(await page.evaluate(() => window.__lat))));
        }
      }
    } catch (e) { inp = null; }
  }
  await ctx.close();
  return { ...m, bytes, reqs, byType, inp, blocked: [...new Set(ctx._blocked)] };
}

async function perf(browser) {
  const profiles = {
    'desktop': { vp: 'desktop' },
    'mobile-slow4g-cpu4x': { vp: 'mobile', cpu: 4, net: { latency: 150, downloadThroughput: 1.6 * 1024 * 1024 / 8, uploadThroughput: 750 * 1024 / 8 } },
  };
  const runs = conf.runs || 3; const results = [];
  for (const p of conf.pages) for (const [pname, prof] of Object.entries(profiles)) {
    const rs = [];
    for (let i = 0; i < runs; i++) { try { rs.push(await perfOnce(browser, p, prof)); } catch (e) { console.log('perf FAIL', p.name, pname, e.message.split('\n')[0]); } }
    if (!rs.length) continue;
    const agg = { page: p.name, url: p.url, profile: pname, runs: rs.length };
    for (const k of ['fcp', 'lcp', 'cls', 'tbt', 'dcl', 'load', 'bytes', 'reqs', 'domNodes', 'inp']) agg[k] = median(rs.map((r) => r[k]).filter((x) => x !== null && x !== undefined));
    agg.byType = rs[0].byType; agg.blockedThirdParty = rs[0].blocked;
    results.push(agg); console.log(JSON.stringify({ page: agg.page, profile: pname, lcp: agg.lcp, cls: agg.cls, tbt: agg.tbt, kb: Math.round(agg.bytes / 1024), reqs: agg.reqs, inp: agg.inp }));
  }
  fs.writeFileSync(path.join(outDir, 'perf.json'), JSON.stringify(results, null, 1));
}

async function axe(browser) {
  const src = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
  const out = [];
  for (const p of conf.pages) for (const scheme of (conf.schemes || ['light'])) {
    const ctx = await newCtx(browser, VIEWPORTS.desktop, { colorScheme: scheme, reducedMotion: 'reduce' });
    const page = await ctx.newPage();
    try {
      await page.goto(p.url, { waitUntil: 'load', timeout: 30000 }); await page.waitForTimeout(800);
      await page.addScriptTag({ content: src });
      const r = await page.evaluate(async () => {
        const res = await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations'] });
        return res.violations.map((v) => ({ id: v.id, impact: v.impact, help: v.help, nodes: v.nodes.length, sample: v.nodes.slice(0, 3).map((n) => n.target.join(' ')) }));
      });
      out.push({ page: p.name, url: p.url, scheme, violations: r });
      console.log('axe', p.name, scheme, r.map((v) => `${v.id}(${v.impact}) x${v.nodes}`).join(', ') || 'no violations');
    } catch (e) { console.log('axe FAIL', p.name, e.message.split('\n')[0]); }
    await ctx.close();
  }
  fs.writeFileSync(path.join(outDir, 'axe.json'), JSON.stringify(out, null, 1));
}

async function fps(browser) {
  const out = [];
  for (const p of conf.pages.filter((x) => x.sim)) {
    const ctx = await newCtx(browser, VIEWPORTS.desktop);
    const page = await ctx.newPage();
    try {
      await page.goto(p.url, { waitUntil: 'load', timeout: 30000 }); await page.waitForTimeout(800);
      if (p.start) { const b = await page.$(p.start); if (b) await b.click(); }
      const r = await page.evaluate(() => new Promise((res) => { const ts = []; const t0 = performance.now(); function f(t) { ts.push(t); if (t - t0 < 3000) requestAnimationFrame(f); else { const d = ts.slice(1).map((x, i) => x - ts[i]); d.sort((a, b) => a - b); res({ frames: ts.length, fps: +(1000 * (ts.length - 1) / (ts[ts.length - 1] - ts[0])).toFixed(1), p95FrameMs: +d[Math.floor(d.length * 0.95)].toFixed(1) }); } } requestAnimationFrame(f); }));
      out.push({ page: p.name, url: p.url, ...r }); console.log('fps', p.name, JSON.stringify(r));
    } catch (e) { console.log('fps FAIL', p.name, e.message.split('\n')[0]); }
    await ctx.close();
  }
  fs.writeFileSync(path.join(outDir, 'fps.json'), JSON.stringify(out, null, 1));
}

(async () => {
  const browser = await launch();
  try {
    if (mode === 'shots') await shots(browser);
    else if (mode === 'perf') await perf(browser);
    else if (mode === 'axe') await axe(browser);
    else if (mode === 'fps') await fps(browser);
    else throw new Error('unknown mode ' + mode);
  } finally { await browser.close(); }
})();

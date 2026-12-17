// Usage: python3 tools/perf/serve.py tools/perf/sites.json 8443 &   then   node tools/perf/la-sims.js <out.json>
// Responsiveness of the Linear Algebra Lab explorers on an emulated mid-range phone (390x844, CPU slowed 4x).
// "Latency" is input event to the next painted frame (requestAnimationFrame, then a task), the same measure as
// tools/perf/learn-sims.js. Every case uses the page's own controls, not internal shortcuts, except where noted.
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const out = [];
const stats = (a) => { a = a.slice().sort((x, y) => x - y); return { n: a.length, medianMs: Math.round(a[a.length >> 1]), p95Ms: Math.round(a[Math.floor(a.length * 0.95)]), maxMs: Math.round(a[a.length - 1]) }; };
const LISTEN = () => {
  window.__lat = []; if (window.__listening) return; window.__listening = true;   // one listener per page
  const rec = (e) => { const s = e.timeStamp; requestAnimationFrame(() => setTimeout(() => window.__lat.push(performance.now() - s), 0)); };
  addEventListener('keydown', rec, true); addEventListener('pointermove', (e) => { if (e.buttons) rec(e); }, true);
};
async function phone(b) {
  const ctx = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, ignoreHTTPSErrors: true });
  const p = await ctx.newPage(); const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  return { ctx, p };
}
async function keys(p, n, a = 'ArrowRight', c = 'ArrowLeft') { for (let i = 0; i < n; i++) { await p.keyboard.press(i < n / 2 ? a : c); await p.waitForTimeout(60); } await p.waitForTimeout(300); }
async function drag(p, sel, dx, dy, steps = 30) {
  const box = await p.locator(sel).first().boundingBox(); const x = box.x + box.width / 2, y = box.y + box.height / 2;
  await p.mouse.move(x, y); await p.mouse.down();
  for (let i = 1; i <= steps; i++) { await p.mouse.move(x + (dx * i) / steps, y + (dy * i) / steps); await p.waitForTimeout(30); }
  await p.mouse.up(); await p.waitForTimeout(300);
}
async function frames(p, ms) {
  return p.evaluate(async (ms) => {
    const ts = []; const t0 = performance.now();
    await new Promise((res) => { const f = (t) => { ts.push(t); if (t - t0 < ms) requestAnimationFrame(f); else res(); }; requestAnimationFrame(f); });
    const d = ts.slice(1).map((x, i) => x - ts[i]).sort((a, b) => a - b);
    return { fps: +(1000 * (ts.length - 1) / (ts[ts.length - 1] - ts[0])).toFixed(1), p95FrameMs: +d[Math.floor(d.length * 0.95)].toFixed(1) };
  }, ms);
}
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--host-resolver-rules=MAP knovay.com 127.0.0.1:8443', '--no-proxy-server', '--ignore-certificate-errors'] });

  { // 1. Matrix transformations
    const { ctx, p } = await phone(b);
    await p.goto('https://knovay.com/linear-algebra/matrix-transformations/', { waitUntil: 'load' });
    await p.waitForFunction(() => window.__la && document.querySelector('.la-handle'));
    await p.evaluate(LISTEN);
    await p.locator('.la-handle').first().focus(); await keys(p, 30);
    const keyLat = stats(await p.evaluate(() => window.__lat.splice(0)));
    await p.locator('.la-handle').first().scrollIntoViewIfNeeded(); await drag(p, '.la-handle', -60, 40);
    const dragLat = stats(await p.evaluate(() => window.__lat.splice(0)));
    // a preset with the slide animation (motion allowed): frame rate while it plays
    await p.locator('[data-preset=shear]').click(); const anim = await frames(p, 1200);
    // the heaviest drawing: zoomed all the way out (range 12) with a near-singular matrix, so the thinned grid is on
    await p.locator('[data-preset=near]').click(); await p.waitForTimeout(1500);
    while (await p.locator('#la-zoom-out').isEnabled()) { await p.locator('#la-zoom-out').click(); await p.waitForTimeout(200); }   // to the widest range
    await p.evaluate(LISTEN); await p.locator('.la-handle').first().focus(); await keys(p, 20);
    const heavy = stats(await p.evaluate(() => window.__lat.splice(0)));
    const nodes = await p.evaluate(() => document.querySelectorAll('#la-plane *').length);
    const r = { explorer: 'matrix-transformations', arrowKeysOnColumnHandle: keyLat, touchDragOfHandle: dragLat, presetAnimation: anim, zoomedOutNearSingular: { ...heavy, svgNodes: nodes } };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  { // 2. Vectors and span: 2D weight drag, then the 3D view rotated with the arrow keys and by dragging
    const { ctx, p } = await phone(b);
    await p.goto('https://knovay.com/linear-algebra/vectors-span/', { waitUntil: 'load' });
    await p.waitForFunction(() => window.__la && document.querySelector('.la-handle'));
    await p.evaluate(LISTEN); await p.locator('.la-handle').first().focus(); await keys(p, 30);
    const k2 = stats(await p.evaluate(() => window.__lat.splice(0)));
    await p.locator('#la-tab-3d').click(); await p.waitForTimeout(500);
    await p.evaluate(LISTEN); await p.locator('#la-space').focus(); await keys(p, 30);
    const k3 = stats(await p.evaluate(() => window.__lat.splice(0)));
    await p.locator('#la-space').scrollIntoViewIfNeeded(); await drag(p, '#la-space', 80, 30);
    const d3 = stats(await p.evaluate(() => window.__lat.splice(0)));
    const r = { explorer: 'vectors-span', arrowKeysOnVector2D: k2, arrowKeyRotation3D: k3, dragRotation3D: d3 };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  { // 3. Row reduction: the largest matrix the page accepts (6 x 7) with awkward fractions, reduced by the learner's
    //    own operations through the forms (timed click to painted frame), then "Finish automatically".
    const { ctx, p } = await phone(b);
    const M = [[3, -7, 2, 5, -1, 4, 9], [1 / 1, 4, -6, 2, 8, -3, 1], [7, 2, 5, -4, 3, 6, -2], [-2, 9, 1, 6, -5, 2, 4], [5, -3, 8, 1, 2, -7, 6], [4, 6, -3, 9, 7, 1, -5]];
    const hash = '#matrix=' + M.map((r) => r.map((x, j) => (j % 2 ? `${x}/${j + 2}` : `${x}`)).join(',')).join(';') + '&rhs=1';
    await p.goto('https://knovay.com/linear-algebra/row-reduction/' + hash, { waitUntil: 'load' });
    await p.waitForFunction(() => window.__la && window.__la.st);
    const shape = await p.evaluate(() => [window.__la.st.orig.length, window.__la.st.orig[0].length]);
    // learner steps: "Suggest a next step", then "Do the suggested step", timed from the click to the painted frame
    const lat = [];
    for (let i = 0; i < 12; i++) {
      await p.locator('#la-hint').click(); await p.waitForTimeout(80);
      if (!(await p.locator('#la-step').isVisible())) break;
      const ms = await p.evaluate(async () => { const t0 = performance.now(); document.getElementById('la-step').click(); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); return performance.now() - t0; });
      lat.push(ms);
    }
    const fin = await p.evaluate(async () => { const t0 = performance.now(); document.getElementById('la-finish').click(); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); return Math.round(performance.now() - t0); });
    const after = await p.evaluate(() => ({ steps: window.__la.st.history.length, longestEntry: Math.max(...[...document.querySelectorAll('#la-rr-current td')].map((td) => td.textContent.length)) }));
    const undo = await p.evaluate(async () => { const t0 = performance.now(); document.getElementById('la-undo').click(); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); return Math.round(performance.now() - t0); });
    const r = { explorer: 'row-reduction', matrix: `${shape[0]} x ${shape[1]}, fractional entries`, suggestedStepClickToFrame: stats(lat), finishAutomaticallyMs: fin, undoMs: undo, after };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  { // 4. The guided lesson's sim (the explore stage): arrow keys on the first slider
    const { ctx, p } = await phone(b);
    await p.goto('https://knovay.com/learn/matrices-as-transformations/#explore', { waitUntil: 'load' });
    await p.waitForFunction(() => window.__kl && document.querySelector('#explore .kl-sim input[type=range]'), null, { timeout: 30000 });
    await p.evaluate(LISTEN);
    await p.locator('#explore .kl-sim input[type=range]:not(:disabled)').first().focus(); await keys(p, 30);
    const r = { explorer: 'lesson matrices-as-transformations (sim matrix2)', arrowKeysOnSlider: stats(await p.evaluate(() => window.__lat.splice(0))) };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  require('fs').writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  await b.close();
})();

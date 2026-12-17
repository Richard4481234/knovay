// Usage: python3 tools/perf/serve.py tools/perf/sites.json 8443 &   then   node tools/perf/la2d-sims.js <out.json>
// Responsiveness of the six Milestone 2D explorers and the four guided activities, with the same profile as
// tools/perf/la-sims.js (Milestone 2B) and la2c-sims.js: an emulated mid-range phone, 390 × 844, CPU slowed 4×. "Latency" is from
// the input event to the next painted frame. Every case uses the page's own controls.
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const out = [];
const stats = (a) => { a = a.slice().sort((x, y) => x - y); return a.length ? { n: a.length, medianMs: Math.round(a[a.length >> 1]), p95Ms: Math.round(a[Math.floor(a.length * 0.95)]), maxMs: Math.round(a[a.length - 1]) } : { n: 0 }; };
const LISTEN = () => {
  window.__lat = []; if (window.__listening) return; window.__listening = true;
  const rec = (e) => { const s = e.timeStamp; requestAnimationFrame(() => setTimeout(() => window.__lat.push(performance.now() - s), 0)); };
  addEventListener('keydown', rec, true); addEventListener('pointermove', (e) => { if (e.buttons) rec(e); }, true); addEventListener('input', rec, true);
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
const clickToFrame = (p, sel) => p.evaluate(async (sel) => { const t0 = performance.now(); document.querySelector(sel).click(); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); return Math.round(performance.now() - t0); }, sel);
const lat = (p) => p.evaluate(() => window.__lat.splice(0));

(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: ['--host-resolver-rules=MAP knovay.com 127.0.0.1:8443', '--no-proxy-server', '--ignore-certificate-errors'] });
  const typing = async (p, sel, vals) => { await p.evaluate(LISTEN); const cell = p.locator(sel).first(); await cell.focus(); for (const v of vals) { await cell.fill(v); await p.waitForTimeout(120); } return stats(await lat(p)); };
  { // 1. Projections: v's handle by keys and dragging, the 3D view turned, presets, typing
    const { ctx, p } = await phone(b);
    await p.goto('https://knovay.com/linear-algebra/orthogonality-projections/', { waitUntil: 'load' });
    await p.waitForFunction(() => window.__la && window.__la.facts);
    await p.evaluate(LISTEN); await p.locator('.la-h-v').focus(); await keys(p, 30); const kv = stats(await lat(p));
    await p.locator('.la-h-v').scrollIntoViewIfNeeded(); await drag(p, '.la-h-v', -40, 30); const dv = stats(await lat(p));
    const to3 = await clickToFrame(p, '#la-dim3');
    await p.evaluate(LISTEN); await p.locator('#la-space').focus(); await keys(p, 30); const k3 = stats(await lat(p));
    const pre = {}; for (const k of ['dep', 'near', 'line']) pre[k] = await clickToFrame(p, `[data-preset="${k}"]`);
    const r = { explorer: 'orthogonality-projections', arrowKeysOnV: kv, touchDragOfV: dv, switchTo3DClickToFrame: to3, arrowKeyRotation3D: k3, presetClickToFrame: pre, typingAnEntry: await typing(p, '#la-v0', ['2', '1/2', '-3', '7', '1']) };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  { // 2. Gram–Schmidt: stepping, the end, presets (4 × 2 and dependent), the stability table
    const { ctx, p } = await phone(b);
    await p.goto('https://knovay.com/linear-algebra/gram-schmidt-qr/', { waitUntil: 'load' });
    await p.waitForFunction(() => window.__la && window.__la.g);
    const steps = []; for (let i = 0; i < 6; i++) steps.push(await clickToFrame(p, '#la-next'));
    const end = await clickToFrame(p, '#la-end');
    const pre = {}; for (const k of ['tall', 'dependent', 'approx']) pre[k] = await clickToFrame(p, `[data-preset="${k}"]`);
    const eps = await p.evaluate(async () => { const s = document.querySelector('#la-eps'); const t0 = performance.now(); s.value = '1e-10'; s.dispatchEvent(new Event('change')); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))); return Math.round(performance.now() - t0); });
    const r = { explorer: 'gram-schmidt-qr', nextStepClickToFrame: stats(steps), showResultClickToFrame: end, presetClickToFrame: pre, stabilityTableChangeToFrame: eps, typingAnEntry: await typing(p, '#la-grid input', ['2', '1/3', '-1', '5', '0']) };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  { // 3. Least squares: a data point by keys and dragging, 12 points, the geometry view
    const { ctx, p } = await phone(b);
    await p.goto('https://knovay.com/linear-algebra/least-squares/', { waitUntil: 'load' });
    await p.waitForFunction(() => window.__la && window.__la.fitB);
    await p.evaluate(LISTEN); await p.locator('.la-h-pt').nth(2).focus(); await keys(p, 30, 'ArrowUp', 'ArrowDown'); const kp = stats(await lat(p));
    await p.locator('.la-h-pt').nth(2).scrollIntoViewIfNeeded(); await drag(p, '.la-h-pt >> nth=2', 0, -40); const dp = stats(await lat(p));
    const adds = []; for (let i = 0; i < 7; i++) adds.push(await clickToFrame(p, '#la-add'));
    const quad = await clickToFrame(p, '[data-model="quad"]');
    const geom = await clickToFrame(p, '#la-modeA');
    const r = { explorer: 'least-squares', arrowKeysOnAPoint: kp, touchDragOfAPoint: dp, addPointClickToFrame: stats(adds), twelvePointsParabolaClickToFrame: quad, geometryViewClickToFrame: geom };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  { // 4. SVD: presets of every size, the staged animation, typing
    const { ctx, p } = await phone(b);
    await p.goto('https://knovay.com/linear-algebra/singular-value-decomposition/', { waitUntil: 'load' });
    await p.waitForFunction(() => window.__la && window.__la.f);
    const pre = {}; for (const k of ['wide', 'tall', 'three', 'near', 'tilt']) pre[k] = await clickToFrame(p, `[data-preset="${k}"]`);
    await p.locator('#la-viewSteps').click(); await p.locator('#la-snext').click(); const anim = await frames(p, 900);
    const r = { explorer: 'singular-value-decomposition', presetClickToFrame: pre, stepAnimation: anim, typingAnEntry: await typing(p, '#la-grid input', ['2', '1/2', '-3', '0', '1']) };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  { // 5. Low-rank: the picture's SVD in the worker (load to result), the rank slider, the noisy picture, matrix mode
    const { ctx, p } = await phone(b);
    const t0 = Date.now();
    await p.goto('https://knovay.com/linear-algebra/low-rank-approximation/', { waitUntil: 'load' });
    await p.waitForFunction(() => /Computed in/.test(document.querySelector('#la-status').textContent), null, { timeout: 60000 }); const first = Date.now() - t0;
    const reported = await p.evaluate(() => document.querySelector('#la-status').textContent);
    await p.evaluate(LISTEN); await p.locator('#la-k').focus(); await keys(p, 30); const slider = stats(await lat(p));
    // the main thread stays responsive while the worker computes the noisy picture's SVD
    await p.evaluate(() => { window.__gaps = []; let last = performance.now(); window.__stopGaps = false; const f = (t) => { window.__gaps.push(t - last); last = t; if (!window.__stopGaps) requestAnimationFrame(f); }; requestAnimationFrame(f); });
    const t1 = Date.now(); await p.locator('#la-noisy').click();
    await p.waitForFunction(() => /Computed in/.test(document.querySelector('#la-status').textContent), null, { timeout: 60000 }); const noisy = Date.now() - t1;
    const gaps = await p.evaluate(() => { window.__stopGaps = true; const g = window.__gaps.slice(2).sort((a, b) => a - b); return { frames: g.length, p95FrameMs: Math.round(g[Math.floor(g.length * 0.95)] || 0), maxFrameMs: Math.round(g[g.length - 1] || 0) }; });
    const mat = await clickToFrame(p, '#la-modeMat');
    const r = { explorer: 'low-rank-approximation', builtInPictureLoadToResultMs: first, statusLine: reported, rankSliderKeys: slider, noisyPictureToResultMs: noisy, framesWhileWorkerComputes: gaps, matrixModeClickToFrame: mat };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  { // 6. 3D determinants: the column sliders, presets (flat, line), turning the view
    const { ctx, p } = await phone(b);
    await p.goto('https://knovay.com/linear-algebra/determinants-volume/', { waitUntil: 'load' });
    await p.waitForFunction(() => window.__la && window.__la.f);
    await p.evaluate(LISTEN); await p.locator('#la-cs-2').focus(); await keys(p, 20); const ks = stats(await lat(p));
    await p.evaluate(LISTEN); await p.locator('#la-space').focus(); await keys(p, 30); const k3 = stats(await lat(p));
    await p.locator('#la-space').scrollIntoViewIfNeeded(); await drag(p, '#la-space', 80, 30); const d3 = stats(await lat(p));
    const pre = {}; for (const k of ['plane', 'line', 'frac', 'mirror']) pre[k] = await clickToFrame(p, `[data-preset="${k}"]`);
    const r = { explorer: 'determinants-volume', columnSliderKeys: ks, arrowKeyRotation3D: k3, dragRotation3D: d3, presetClickToFrame: pre, typingAnEntry: await typing(p, '#la-grid input', ['2', '1/2', '-3', '0', '1']) };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  // 7–10. The guided activities' simulations
  for (const [id, stage, sel] of [
    ['how-close-can-you-get', 'explore', '#explore [data-ctl="t"] input[type=range]'],
    ['undo-the-tilt', 'explore', '#explore [data-ctl="c"] input[type=range]'],
    ['which-directions-matter-most', 'explore', '#explore [data-ctl="theta"] input[type=range]'],
    ['when-volume-disappears', 'explore', '#explore [data-ctl="z"] input[type=range]'],
  ]) {
    const { ctx, p } = await phone(b);
    await p.goto(`https://knovay.com/learn/${id}/#${stage}`, { waitUntil: 'load' });
    await p.waitForFunction(() => window.__kl && document.querySelector('.kl-sim'), null, { timeout: 30000 });
    await p.waitForTimeout(400);
    await p.evaluate(LISTEN); await p.locator(sel).first().focus(); await keys(p, 30);
    const r = { activity: id, input: 'arrow keys on the main slider', latency: stats(await lat(p)) };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  require('fs').writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  await b.close();
})();

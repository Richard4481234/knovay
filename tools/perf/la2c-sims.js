// Usage: python3 tools/perf/serve.py tools/perf/sites.json 8443 &   then   node tools/perf/la2c-sims.js <out.json>
// Responsiveness of the four Milestone 2C explorers and the four guided activities, with the same profile as
// tools/perf/la-sims.js (Milestone 2B): an emulated mid-range phone, 390 × 844, CPU slowed 4×. "Latency" is from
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
  { // 1. Fundamental subspaces: the largest matrix (4 × 5) by link, the 3D domain turned with keys and by dragging, a preset switch
    const { ctx, p } = await phone(b);
    await p.goto('https://knovay.com/linear-algebra/fundamental-subspaces/', { waitUntil: 'load' });
    await p.waitForFunction(() => window.__la && window.__la.facts);
    const presets = {}; for (const k of ['tall', 'r4', 'wide', 'deficient']) presets[k] = await clickToFrame(p, `[data-preset="${k}"]`);
    await p.evaluate(LISTEN); await p.locator('#la-dom3').focus(); await keys(p, 30);
    const k3 = stats(await lat(p));
    await p.locator('#la-dom3').scrollIntoViewIfNeeded(); await drag(p, '#la-dom3', 80, 30); const d3 = stats(await lat(p));
    await p.evaluate(LISTEN); const cell = p.locator('#la-grid input').first(); await cell.focus();
    for (const v of ['2', '3', '-1', '7/2', '0', '1']) { await cell.fill(v); await p.waitForTimeout(120); }
    const typing = stats(await lat(p));
    const r = { explorer: 'fundamental-subspaces', presetClickToFrame: presets, arrowKeyRotation3D: k3, dragRotation3D: d3, typingAnEntry: typing };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  { // 2. Eigenvalues: v's handle by keys and by dragging, the sweep animation, an irrational and a large-number example
    const { ctx, p } = await phone(b);
    await p.goto('https://knovay.com/linear-algebra/eigenvalues-eigenvectors/', { waitUntil: 'load' });
    await p.waitForFunction(() => window.__la && document.querySelector('.la-h-v'));
    await p.evaluate(LISTEN); await p.locator('.la-h-v').focus(); await keys(p, 30); const kv = stats(await lat(p));
    await p.locator('.la-h-v').scrollIntoViewIfNeeded(); await drag(p, '.la-h-v', -50, 40); const dv = stats(await lat(p));
    await p.locator('#la-mode-circle').click(); await p.waitForTimeout(300);
    await p.evaluate(LISTEN); await p.locator('#la-theta').focus(); await keys(p, 30); const kt = stats(await lat(p));
    await p.locator('#la-sweep').click(); const sweep = await frames(p, 1500);
    const golden = await clickToFrame(p, '[data-preset="golden"]');
    const t0 = Date.now(); await p.goto('https://knovay.com/linear-algebra/eigenvalues-eigenvectors/#matrix=99999999999999999991/77777777777777777773,2;3,99999999999999999995/77777777777777777773', { waitUntil: 'load' });
    await p.waitForFunction(() => /√/.test(document.querySelector('#la-vals').textContent)); const big = Date.now() - t0;
    const r = { explorer: 'eigenvalues-eigenvectors', arrowKeysOnV: kv, touchDragOfV: dv, angleSliderKeys: kt, sweepAnimation: sweep, irrationalPresetClickToFrame: golden, largeEntriesLoadToResultMs: big };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  { // 3. Composition: staged Play (motion allowed), a preset switch, typing an entry
    const { ctx, p } = await phone(b);
    await p.goto('https://knovay.com/linear-algebra/composition-inverses/', { waitUntil: 'load' });
    await p.waitForFunction(() => window.__la && window.__la.facts);
    await p.locator('#la-play').scrollIntoViewIfNeeded(); await p.locator('#la-play').click(); const play = await frames(p, 2000);
    const pre = {}; for (const k of ['rotations', 'collapse', 'inverse']) pre[k] = await clickToFrame(p, `[data-preset="${k}"]`);
    await p.evaluate(LISTEN); const cell = p.locator('#la-A input').first(); await cell.focus();
    for (const v of ['2', '1/2', '-3', '0', '1']) { await cell.fill(v); await p.waitForTimeout(120); }
    const r = { explorer: 'composition-inverses', playAnimation: play, presetClickToFrame: pre, typingAnEntry: stats(await lat(p)) };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  { // 4. Change of basis: b₁'s handle by keys and dragging, the grid morph, the eigenbasis button
    const { ctx, p } = await phone(b);
    await p.goto('https://knovay.com/linear-algebra/change-of-basis/', { waitUntil: 'load' });
    await p.waitForFunction(() => window.__la && document.querySelector('.la-h-c1'));
    await p.evaluate(LISTEN); await p.locator('.la-h-c1').focus(); await keys(p, 30); const kb = stats(await lat(p));
    await p.locator('.la-h-c1').scrollIntoViewIfNeeded(); await drag(p, '.la-h-c1', 40, -30); const db = stats(await lat(p));
    await p.locator('#la-g-b').click(); const morph = await frames(p, 1200);
    await p.locator('[data-preset="sym"]').click(); await p.waitForTimeout(300);
    const eb = await clickToFrame(p, '#la-eigbasis');
    const r = { explorer: 'change-of-basis', arrowKeysOnB1: kb, touchDragOfB1: db, gridMorph: morph, eigenbasisClickToFrame: eb };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  // 5–8. The guided activities' simulations
  for (const [id, stage, sel, how] of [
    ['where-does-the-dimension-go', 'explore', '#explore .kl-sim svg[tabindex="0"]', 'keys'],
    ['discover-an-eigenvector', 'explore', '#explore [data-ctl="theta"] input[type=range]', 'keys'],
    ['does-order-matter', 'experiment', '#experiment [data-ctl="B"] input', 'radio'],
    ['a-new-coordinate-system', 'experiment', '#experiment [data-ctl="p"] input[type=range]', 'keys'],
  ]) {
    const { ctx, p } = await phone(b);
    await p.goto(`https://knovay.com/learn/${id}/#${stage}`, { waitUntil: 'load' });
    await p.waitForFunction(() => window.__kl && document.querySelector('.kl-sim'), null, { timeout: 30000 });
    await p.waitForTimeout(400);
    await p.evaluate(LISTEN);
    if (how === 'keys') { await p.locator(sel).first().focus(); await keys(p, 30); }
    else { const n = await p.locator(sel).count(); for (let i = 0; i < 12; i++) { await p.locator(sel).nth(i % n).check(); await p.waitForTimeout(120); } }
    const r = { activity: id, input: how === 'keys' ? 'arrow keys' : 'choosing a map', latency: stats(await lat(p)) };
    out.push(r); console.log(JSON.stringify(r)); await ctx.close();
  }
  require('fs').writeFileSync(process.argv[2], JSON.stringify(out, null, 1));
  await b.close();
})();

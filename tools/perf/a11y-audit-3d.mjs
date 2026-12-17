// Milestone 3D: an automated accessibility review of the eight vector-calculus explorers (D1–D8), beyond the axe
// runs of tests/e2e/calc3d-explorers.spec.mjs. The same tool as a11y-audit-3c.mjs, with 3D's pages and fields. AUTOMATED ONLY: no screen reader, no real device. What it records:
//   focus   Tab through the page from the top: the order of the focused controls, and any focused control without a
//           visible focus indicator (outline or box shadow) or outside the page
//   reflow  the page at 320 and 640 CSS pixels wide (the width of a 1280-pixel window at 400% and 200% zoom): anything
//           wider than the window (WCAG 1.4.10)
//   motion  with "reduce motion" on: any CSS animation or transition running after an example is chosen
//   forced  with forced colours (Windows high contrast) emulated: a screenshot of the top of the page and its drawing
//   live    what the page offers to a screen reader while it works: every change of a live region (aria-live, role
//           status or alert), in order, for an example chosen, a typo in an input, and (D6) a calculation cancelled
//   touch   in a phone-sized window with touch: controls smaller than 24 × 24 CSS pixels (WCAG 2.5.8, without its
//           spacing exception) and smaller than 44 × 44 (the enhanced size)
// Usage (with a static server for this checkout): KV_BASE=http://127.0.0.1:8768 node tools/perf/a11y-audit-3c.mjs out.json shots-dir
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const OUT = process.argv[2] || '/tmp/a11y-3d.json', SHOTS = process.argv[3] || '/tmp/a11y-3d-shots', BASE = process.env.KV_BASE || 'http://127.0.0.1:8768';
const PAGES = ['vector-fields', 'line-integrals', 'conservative-fields', 'greens-theorem', 'parametric-surfaces', 'surface-integrals', 'stokes-theorem', 'divergence-theorem'];
// the input each page's "a typo" test types into
const TYPO = { 'vector-fields': '#c3-P', 'line-integrals': '#c3-P', 'conservative-fields': '#c3-P', 'greens-theorem': '#c3-P', 'parametric-surfaces': '#c3-x', 'surface-integrals': '#c3-x', 'stokes-theorem': '#c3-P', 'divergence-theorem': '#c3-P' };
const ID = { 'vector-fields': 'D1', 'line-integrals': 'D2', 'conservative-fields': 'D3', 'greens-theorem': 'D4', 'parametric-surfaces': 'D5', 'surface-integrals': 'D6', 'stokes-theorem': 'D7', 'divergence-theorem': 'D8' };
fs.mkdirSync(SHOTS, { recursive: true });
const b = await chromium.launch({ channel: process.env.KV_CHANNEL || undefined, args: ['--no-proxy-server', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const ready = async (p, slug) => {
  if (slug === 'conservative-fields' || slug === 'greens-theorem') await p.waitForFunction(() => { const e = document.querySelector('#c3-map'); return e && e.children.length > 0; }, null, { timeout: 30000 });
  else await p.waitForFunction(() => window.kvView3d && window.kvView3d.stats.frames > 0, null, { timeout: 30000 });
  await p.waitForTimeout(800);
  await p.waitForFunction(() => !document.documentElement.hasAttribute('data-c3-busy'), null, { timeout: 60000 });
};
// records every change of a live region, with its politeness
const LIVE = `(() => { const log = window.__live = [];
  const kind = (el) => { const a = el.closest('[aria-live],[role=status],[role=alert],[role=log]'); if (!a) return null; return a.getAttribute('aria-live') || (a.getAttribute('role') === 'alert' ? 'assertive' : 'polite'); };
  new MutationObserver((ms) => { const seen = new Set(); for (const m of ms) { const n = m.target.nodeType === 1 ? m.target : m.target.parentElement; if (!n) continue; const r = n.closest('[aria-live],[role=status],[role=alert],[role=log]'); if (!r || seen.has(r) || r.getAttribute('aria-live') === 'off') continue; seen.add(r); const t = r.textContent.replace(/\\s+/g, ' ').trim(); if (t) log.push({ t: Math.round(performance.now()), id: r.id || r.tagName.toLowerCase(), how: kind(r), text: t.slice(0, 240) }); } })
    .observe(document, { subtree: true, childList: true, characterData: true });
})();`;
const out = { ranOn: new Date().toISOString(), base: BASE, note: 'Automated checks in headless Chrome. No screen reader or real device was used.', pages: [] };
for (const slug of PAGES) {
  const rec = { page: ID[slug], slug };
  // ---- focus order and indicators, desktop
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }), p = await ctx.newPage();
    await p.goto(`${BASE}/calculo-3d/${slug}/`); await ready(p, slug);
    await p.evaluate(() => { document.activeElement && document.activeElement.blur(); window.scrollTo(0, 0); });
    const seq = [];
    for (let k = 0; k < 140; k++) {
      await p.keyboard.press('Tab');
      const f = await p.evaluate(() => {
        const e = document.activeElement; if (!e || e === document.body) return null;
        const cs = getComputedStyle(e), r = e.getBoundingClientRect();
        const label = (e.getAttribute('aria-label') || e.labels?.[0]?.textContent || e.textContent || e.value || e.id || '').replace(/\s+/g, ' ').trim().slice(0, 50);
        const shows = (st) => (st.outlineStyle !== 'none' && parseFloat(st.outlineWidth) > 0) || (st.boxShadow && st.boxShadow !== 'none');
        // the indicator may be on the control or on its container (a card shows focus-within around its link)
        let indicator = shows(cs), up = e.parentElement;
        for (let k = 0; k < 4 && !indicator && up; k++, up = up.parentElement) indicator = up.matches(':focus-within') && shows(getComputedStyle(up));
        return { tag: e.tagName.toLowerCase(), id: e.id || null, role: e.getAttribute('role'), label, indicator, x: Math.round(r.left + scrollX), y: Math.round(r.top + scrollY), w: Math.round(r.width), h: Math.round(r.height), main: !!e.closest('main') };
      });
      if (!f) break;
      const key = `${f.tag}#${f.id}|${f.label}|${f.x},${f.y}`;
      if (seq.length && seq[0].key === key) break;   // wrapped around
      seq.push({ ...f, key });
    }
    rec.focus = { count: seq.length, withoutIndicator: seq.filter((f) => !f.indicator).map((f) => `${f.tag}${f.id ? `#${f.id}` : ''} “${f.label}”`), offPage: seq.filter((f) => f.w === 0 || f.h === 0).map((f) => `${f.tag}${f.id ? `#${f.id}` : ''}`), order: seq.filter((f) => f.main).map((f) => `${f.tag}${f.id ? `#${f.id}` : ''}${f.role ? `[${f.role}]` : ''} “${f.label}”`) };
    // ---- live regions: an example chosen, a typo in f, and (C1) a cancelled calculation
    await p.goto('about:blank'); await p.addInitScript(LIVE); await p.goto(`${BASE}/calculo-3d/${slug}/`); await ready(p, slug);
    await p.evaluate(() => { window.__live.length = 0; });
    const chip = p.locator('#c3-presets .la-chip').nth(1);
    await chip.focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(600); await ready(p, slug);
    const afterExample = await p.evaluate(() => window.__live.splice(0));
    const fField = p.locator(TYPO[slug] || '#c3-P');
    let afterTypo = [], afterCancel = null;
    if (await fField.count()) {
      const keep = await fField.inputValue();
      await fField.fill('x +'); await fField.dispatchEvent('change'); await p.waitForTimeout(700);
      afterTypo = await p.evaluate(() => window.__live.splice(0));
      await fField.fill(keep); await fField.dispatchEvent('change'); await p.waitForTimeout(500); await ready(p, slug);
      await p.evaluate(() => { window.__live.length = 0; });
    }
    if (slug === 'surface-integrals') {
      // slowed down 8×, so that the calculation is still running when Cancel is pressed
      const cdp = await ctx.newCDPSession(p); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 8 });
      await fField.fill('sin(40*u)*cos(40*v)'); await fField.dispatchEvent('change');
      await p.waitForFunction(() => document.documentElement.hasAttribute('data-c3-busy'), null, { timeout: 10000 });
      await p.waitForFunction(() => /Still calculating/.test((document.querySelector('#c3-live') || {}).textContent || ''), null, { timeout: 15000 }).catch(() => {});
      await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
      await p.locator('#c3-cancel').focus(); await p.keyboard.press('Enter'); await p.waitForTimeout(800);
      afterCancel = { log: await p.evaluate(() => window.__live.splice(0)), focusAfter: await p.evaluate(() => { const e = document.activeElement; return e ? `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''}${e.hidden ? ' (hidden)' : ''}` : null; }) };
    }
    rec.live = { afterExample, afterTypo, afterCancel };
    // ---- reduced motion
    await p.emulateMedia({ reducedMotion: 'reduce' });
    await p.locator('#c3-presets .la-chip').nth(0).click(); await p.waitForTimeout(400);
    rec.motion = { reduce: true, runningAnimations: await p.evaluate(() => document.getAnimations().filter((a) => a.playState === 'running').map((a) => `${a.constructor.name} on ${a.effect && a.effect.target ? a.effect.target.tagName.toLowerCase() + (a.effect.target.id ? `#${a.effect.target.id}` : '') : '?'}`)) };
    await ctx.close();
  }
  // ---- reflow at 320 and 640 CSS px
  rec.reflow = {};
  for (const w of [320, 640]) {
    const ctx = await b.newContext({ viewport: { width: w, height: 800 } }), p = await ctx.newPage();
    await p.goto(`${BASE}/calculo-3d/${slug}/`); await ready(p, slug);
    rec.reflow[w] = await p.evaluate(() => {
      const de = document.documentElement, W = de.clientWidth, wide = [];
      if (de.scrollWidth > W + 1) for (const el of document.body.querySelectorAll('*')) { const r = el.getBoundingClientRect(); if (r.right > W + 1 && r.width > 0 && getComputedStyle(el).position !== 'fixed' && !el.closest('.c3-table-wrap, .kv-scroll, [data-scroll]')) { wide.push(`${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''}${el.className && typeof el.className === 'string' ? `.${el.className.split(' ')[0]}` : ''}`); if (wide.length > 6) break; } }
      return { fits: de.scrollWidth <= W + 1, scrollWidth: de.scrollWidth, window: W, wide };
    });
    if (w === 320) await p.screenshot({ path: path.join(SHOTS, `${ID[slug]}-320px.png`), fullPage: false });
    await ctx.close();
  }
  // ---- forced colours
  {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, forcedColors: 'active' }), p = await ctx.newPage();
    await p.goto(`${BASE}/calculo-3d/${slug}/`); await ready(p, slug);
    const el = p.locator((slug === 'conservative-fields' || slug === 'greens-theorem') ? '#c3-map' : '#c3-view').first();
    await el.scrollIntoViewIfNeeded();
    await p.screenshot({ path: path.join(SHOTS, `${ID[slug]}-forced-colours.png`) });
    rec.forced = { screenshot: `${ID[slug]}-forced-colours.png` };
    await ctx.close();
  }
  // ---- touch targets on a phone
  {
    const ctx = await b.newContext({ ...devices['Pixel 7'] }), p = await ctx.newPage();
    await p.goto(`${BASE}/calculo-3d/${slug}/`); await ready(p, slug);
    rec.touch = await p.evaluate(() => {
      const small = [], tiny = [];
      for (const e of document.querySelectorAll('main a[href], main button, main input, main select, main textarea, main [tabindex]:not([tabindex="-1"]), main summary')) {
        const r = e.getBoundingClientRect(); if (!r.width || !r.height || getComputedStyle(e).visibility === 'hidden') continue;
        const name = `${e.tagName.toLowerCase()}${e.id ? `#${e.id}` : ''} “${(e.getAttribute('aria-label') || e.textContent || e.value || '').replace(/\s+/g, ' ').trim().slice(0, 30)}” ${Math.round(r.width)}×${Math.round(r.height)}`;
        // an inline link inside running text is exempt from the size rule (WCAG 2.5.8 "inline")
        const inline = e.tagName === 'A' && getComputedStyle(e).display === 'inline' && e.closest('p, li, dd, figcaption');
        if (inline) continue;
        // a control inside a <label> is activated by the whole label: its size is reported too
        const lab = e.closest('label'), lr = lab ? lab.getBoundingClientRect() : null, withLabel = lr ? ` (its label ${Math.round(lr.width)}×${Math.round(lr.height)})` : '';
        if (r.width < 24 || r.height < 24) tiny.push(name + withLabel); else if (r.width < 44 || r.height < 44) small.push(name);
      }
      return { under24: tiny, under44: small.length, examplesUnder44: small.slice(0, 6) };
    });
    await ctx.close();
  }
  out.pages.push(rec);
  process.stdout.write(`${rec.page}: focus ${rec.focus.count} stops, ${rec.focus.withoutIndicator.length} without indicator; reflow 320 ${rec.reflow[320].fits ? 'fits' : `TOO WIDE (${rec.reflow[320].scrollWidth}: ${rec.reflow[320].wide.join(', ')})`}, 640 ${rec.reflow[640].fits ? 'fits' : 'TOO WIDE'}; animations ${rec.motion.runningAnimations.length}; live after example ${rec.live.afterExample.length}, typo ${rec.live.afterTypo.length}${rec.live.afterCancel ? `, cancel ${rec.live.afterCancel.log.length}` : ''}; touch <24: ${rec.touch.under24.length}, <44: ${rec.touch.under44}\n`);
}
await b.close();
fs.writeFileSync(OUT, JSON.stringify(out, null, 1));
console.log('wrote', OUT);

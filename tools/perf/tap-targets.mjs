// Tap targets: label sizes, the 18 px controls and whether every edge of a label activates its own control, at 320,
// 390 and desktop widths. Run from a built site root: node tools/perf/tap-targets.mjs

import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
import { chromium } from 'playwright';
const ROOT = process.cwd();
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.mp4': 'video/mp4' };
const srv = http.createServer((q, s) => { let p = decodeURIComponent(q.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html'; const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { s.writeHead(404); s.end(); return; } s.writeHead(200, { 'content-type': types[path.extname(f)] || 'application/octet-stream' }); s.end(fs.readFileSync(f)); }).listen(8141, '127.0.0.1');
const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
for (const [w, h, tag] of [[320, 720, '320'], [390, 844, '390'], [1280, 900, 'desktop']]) {
  const pg = await b.newPage({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
  await pg.goto('http://127.0.0.1:8141/calculo-3d/double-integrals-volume/');
  await pg.waitForSelector('.c3-tap .c3-radio');
  const m = await pg.evaluate(() => {
    const r = (el) => { const b = el.getBoundingClientRect(); return { w: Math.round(b.width), h: Math.round(b.height) }; };
    const inp = (el) => r(el.querySelector('input'));
    const overflow = document.documentElement.scrollWidth > document.documentElement.clientWidth;
    return {
      radios: [...document.querySelectorAll('.c3-tap .c3-radio')].map((e) => ({ label: r(e), input: inp(e) })),
      checks: [...document.querySelectorAll('.c3-tap.c3-check label')].map((e) => ({ label: r(e), input: inp(e) })),
      sideScroll: overflow,
    };
  });
  // clicking the far edge of a label must toggle its own control
  const hits = [];
  for (const sel of ['.c3-tap .c3-radio:nth-of-type(1)', '.c3-tap .c3-radio:nth-of-type(3)', '.c3-tap.c3-check label:nth-of-type(1)', '.c3-tap.c3-check label:nth-of-type(2)']) {
    const radio = sel.includes('c3-radio'), el = pg.locator(sel), input = pg.locator(`${sel} input`);
    await el.scrollIntoViewIfNeeded();
    const box = await el.boundingBox();
    for (const [dx, dy, where] of [[4, box.height / 2, 'left edge'], [box.width - 4, box.height / 2, 'right edge'], [box.width / 2, 2, 'top edge'], [box.width / 2, box.height - 2, 'bottom edge']]) {
      // a radio stays checked once checked, so put the choice elsewhere first and see whether this click brings it back
      if (radio) { await pg.locator('.c3-tap .c3-radio:nth-of-type(2) input').check(); await pg.waitForTimeout(30); }
      const before = await input.isChecked();
      await pg.mouse.click(box.x + dx, box.y + dy); await pg.waitForTimeout(50);
      const after = await input.isChecked();
      hits.push({ at: sel.replace(/\.c3-tap ?/, '') + ' ' + where, before, after, worked: radio ? after === true : after !== before });
    }
  }
  await pg.locator('.c3-tap').first().scrollIntoViewIfNeeded();
  await pg.screenshot({ path: `/home/claude/work/3d/shots/d4-${tag}.png`, clip: await pg.locator('fieldset.c3-fs').boundingBox().then((bb) => ({ x: bb.x, y: bb.y, width: Math.min(bb.width, w), height: Math.min(bb.height + 70, h - bb.y) })) });
  console.log(tag, JSON.stringify({ ...m, hits }));
  await pg.close();
}
await b.close(); srv.close();

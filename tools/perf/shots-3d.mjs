// Milestone 3D: a screenshot of every vector-calculus explorer and activity, on a desktop window and on a phone,
// in light and dark. Developer only: the pictures are not committed; they are for the milestone's report.
// Usage (with a static server for this checkout): KV_BASE=http://127.0.0.1:8766 node tools/perf/shots-3d.mjs out-dir
import { chromium, devices } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';

const OUT = process.argv[2] || '/tmp/shots-3d', BASE = process.env.KV_BASE || 'http://127.0.0.1:8766';
const PAGES = [
  ['D1', '/calculo-3d/vector-fields/'], ['D2', '/calculo-3d/line-integrals/'], ['D3', '/calculo-3d/conservative-fields/'],
  ['D4', '/calculo-3d/greens-theorem/'], ['D5', '/calculo-3d/parametric-surfaces/'], ['D6', '/calculo-3d/surface-integrals/'],
  ['D7', '/calculo-3d/stokes-theorem/'], ['D8', '/calculo-3d/divergence-theorem/'],
  ['A1', '/learn/where-does-the-fluid-go/'], ['A2', '/learn/does-the-path-matter/'], ['A3', '/learn/the-boundary-tells-the-story/'],
  ['HUB', '/calculo-3d/'],
];
fs.mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ args: ['--no-proxy-server', '--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const settled = async (p) => {
  await p.waitForTimeout(600);
  await p.waitForFunction(() => !document.documentElement.hasAttribute('data-c3-busy'), null, { timeout: 60000 }).catch(() => {});
  await p.waitForTimeout(1200);
};
for (const [id, href] of PAGES) {
  for (const theme of ['light', 'dark']) {
    for (const [what, opts] of [['desktop', { viewport: { width: 1280, height: 900 } }], ['phone', { ...devices['Pixel 7'] }]]) {
      const ctx = await b.newContext({ ...opts, colorScheme: theme });
      const p = await ctx.newPage();
      await p.goto(BASE + href);
      if (href.startsWith('/learn/')) await p.waitForSelector('.kl-sim, .kl-stage', { timeout: 30000 }).catch(() => {});
      else await p.waitForFunction(() => window.kvView3d || document.querySelector('#c3-map') || document.querySelector('.la-quick'), null, { timeout: 30000 }).catch(() => {});
      await settled(p);
      const file = path.join(OUT, `${id}-${what}-${theme}.png`);
      await p.screenshot({ path: file });
      await ctx.close();
      process.stdout.write(`${path.basename(file)} ${(fs.statSync(file).size / 1024).toFixed(0)} KB\n`);
    }
  }
}
await b.close();

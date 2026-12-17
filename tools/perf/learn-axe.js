// Usage: python3 tools/perf/serve.py tools/perf/sites.json 8443 &   then   node tools/perf/learn-axe.js <pages.json> <out.json>
// axe-core (WCAG 2.0/2.1/2.2 A and AA rules) on lesson pages, light and dark, desktop and phone widths, every
// impact level. The pages' Content Security Policy is bypassed only so axe itself can be injected.
let chromium; try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }
const fs = require('fs');
const AXE = fs.readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const conf = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
(async () => {
  const b = await chromium.launch({ executablePath: '/usr/bin/google-chrome', args: [`--host-resolver-rules=MAP knovay.com 127.0.0.1:${conf.port || 8443}, MAP *.knovay.com 127.0.0.1:${conf.port || 8443}`, '--no-proxy-server', '--ignore-certificate-errors'] });
  const out = [];
  for (const [vpName, vp, mobile] of [['desktop', { width: 1440, height: 900 }, false], ['mobile', { width: 390, height: 844 }, true]]) {
    for (const scheme of ['light', 'dark']) {
      for (const p of conf.pages) {
        const ctx = await b.newContext({ viewport: vp, isMobile: mobile, hasTouch: mobile, ignoreHTTPSErrors: true, bypassCSP: true, colorScheme: scheme });
        const page = await ctx.newPage();
        await page.goto(p.url, { waitUntil: 'load' }); await page.waitForTimeout(700);
        await page.addScriptTag({ content: AXE });
        const v = await page.evaluate(async () => (await axe.run(document, { runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] }, resultTypes: ['violations', 'incomplete'] })));
        const viol = v.violations.map((x) => ({ id: x.id, impact: x.impact, nodes: x.nodes.length, sample: x.nodes.slice(0, 2).map((n) => n.target.join(' ')) }));
        const incomplete = v.incomplete.map((x) => ({ id: x.id, nodes: x.nodes.length }));
        out.push({ page: p.name, viewport: vpName, scheme, violations: viol, needsReview: incomplete });
        console.log(vpName, scheme, p.name, viol.length ? viol.map((x) => `${x.id}(${x.impact}) x${x.nodes}`).join(', ') : 'no violations', incomplete.length ? `| needs review: ${incomplete.map((x) => `${x.id} x${x.nodes}`).join(', ')}` : '');
        await ctx.close();
      }
    }
  }
  fs.writeFileSync(process.argv[3], JSON.stringify(out, null, 1));
  await b.close();
})();

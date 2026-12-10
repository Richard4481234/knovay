// Knovay content extractor.
//
// Reads the five Knovay sites from local checkouts (siblings of this repo by default), loads each
// product hub in headless Chrome exactly as published, and records every resource the hubs list:
// title, hub description, hub section, search words, the hub's own card illustration (saved as a
// standalone SVG thumbnail), plus each page's own <title>, meta description and canonical URL.
//
// Nothing here is typed in by hand: editorial data (subjects, levels, featured picks, synonyms)
// lives in data/curation.json and is merged by tools/build.mjs.
//
// Usage: node tools/extract.mjs [--repos ..] [--chrome /usr/bin/google-chrome]
// Output: data/extracted.json, assets/kv/thumbs/<product>/<slug>.svg
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const REPOS = path.resolve(arg('--repos', path.join(ROOT, '..')));
const CHROME = arg('--chrome', process.env.CHROME_PATH || '/usr/bin/google-chrome');

let chromium;
try { ({ chromium } = require('playwright')); } catch { ({ chromium } = require('/opt/npm-tools/node_modules/playwright')); }

const HOSTS = {
  'knovay.com': ROOT,
  'geoproof.knovay.com': path.join(REPOS, 'geoproof'),
  'physica.knovay.com': path.join(REPOS, 'physica'),
  'calculo.knovay.com': path.join(REPOS, 'calculo'),
  'uil.knovay.com': path.join(REPOS, 'uil'),
};
for (const [h, d] of Object.entries(HOSTS)) if (!fs.existsSync(path.join(d, 'index.html'))) throw new Error(`Missing checkout for ${h}: ${d}`);

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css', '.json': 'application/json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.ico': 'image/x-icon', '.woff2': 'font/woff2' };
function localFile(url) {
  const u = new URL(url); const root = HOSTS[u.hostname]; if (!root) return null;
  let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
  const fp = path.normalize(path.join(root, p)); if (!fp.startsWith(root)) return null;
  return fs.existsSync(fp) && fs.statSync(fp).isFile() ? fp : null;
}
const sha = (dir) => { try { return execSync('git rev-parse HEAD', { cwd: dir }).toString().trim(); } catch { return null; } };

// Slug from a page's file name: "TriangleAngleSum-Visual.html" -> "triangle-angle-sum".
const FILE_SLUG_OVERRIDES = { 'GeoProof-Visual.html': 'pythagorean-theorem' };
export function slugFromFile(file) {
  if (FILE_SLUG_OVERRIDES[file]) return FILE_SLUG_OVERRIDES[file];
  return file.replace(/-Visual\.html$|_simulator\.html$|\.html$/, '')
    .replace(/([a-z0-9])([A-Z])/g, '$1-$2').replace(/([A-Z]+)([A-Z][a-z])/g, '$1-$2')
    .replace(/[_\s]+/g, '-').toLowerCase();
}

// Runs inside the page: serialise an inline SVG with its computed presentation, so it renders
// identically as a standalone file with no page CSS.
const SERIALISE_SVG = `(svg) => {
  const PROPS = ['fill','fill-opacity','stroke','stroke-width','stroke-opacity','stroke-dasharray','stroke-linecap','stroke-linejoin','opacity','font-size','font-weight','font-style','text-anchor','dominant-baseline','display'];
  const DEFAULTS = {'fill':'rgb(0, 0, 0)','fill-opacity':'1','stroke':'none','stroke-width':'1px','stroke-opacity':'1','stroke-dasharray':'none','stroke-linecap':'butt','stroke-linejoin':'miter','opacity':'1','font-style':'normal','text-anchor':'start','dominant-baseline':'auto','display':'inline'};
  const clone = svg.cloneNode(true);
  const src = [svg, ...svg.querySelectorAll('*')], dst = [clone, ...clone.querySelectorAll('*')];
  src.forEach((el, i) => {
    const d = dst[i], cs = getComputedStyle(el);
    if (el !== svg) for (const p of PROPS) {
      if (p.startsWith('font') && el.tagName !== 'text' && el.tagName !== 'tspan') continue;
      if ((p === 'text-anchor' || p === 'dominant-baseline') && el.tagName !== 'text') continue;
      const v = cs.getPropertyValue(p); if (!v || DEFAULTS[p] === v) continue;
      if (p === 'display' && v !== 'none') continue;
      d.setAttribute(p, v.replace(/px$/, ''));
    }
    d.removeAttribute('class'); d.removeAttribute('style');
  });
  clone.removeAttribute('aria-hidden'); clone.removeAttribute('focusable');
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  clone.setAttribute('font-family', 'Source Sans 3, Source Sans Pro, Segoe UI, Roboto, Helvetica, Arial, sans-serif');
  clone.querySelectorAll('[display="none"]').forEach((n) => n.remove());
  return clone.outerHTML.replace(/\\s{2,}/g, ' ');
}`;

async function main() {
  const browser = await chromium.launch({ executablePath: fs.existsSync(CHROME) ? CHROME : undefined, args: ['--no-proxy-server', '--disable-background-networking'] });
  const ctx = await browser.newContext({ viewport: { width: 1280, height: 900 }, colorScheme: 'light', reducedMotion: 'reduce' });
  await ctx.route('**/*', async (route) => {
    const fp = localFile(route.request().url());
    if (!fp) return route.abort();
    return route.fulfill({ status: 200, body: fs.readFileSync(fp), headers: { 'content-type': MIME[path.extname(fp)] || 'application/octet-stream' } });
  });
  const page = await ctx.newPage();
  const items = [];

  // ---- Hubs with lh-card grids: GeoProof, Physica, Calculo ----
  const hubs = [
    { product: 'geoproof', host: 'geoproof.knovay.com', type: 'simulation' },
    { product: 'physica', host: 'physica.knovay.com', type: 'simulation' },
    { product: 'calculo', host: 'calculo.knovay.com', type: 'simulation' },
  ];
  for (const hub of hubs) {
    await page.goto(`https://${hub.host}/`, { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const cards = await page.evaluate(`(() => { const ser = ${SERIALISE_SVG};
      const out = []; const seen = new Set();
      const heads = [...document.querySelectorAll('h2[id^="h-"]')];
      document.querySelectorAll('a.lh-card').forEach((a) => {
        const href = a.getAttribute('href'); if (!href || seen.has(href)) return; seen.add(href);
        let section = null, sectionId = null;
        for (const h of heads) if (h.compareDocumentPosition(a) & Node.DOCUMENT_POSITION_FOLLOWING) { section = h.textContent.trim(); sectionId = h.id; }
        const svg = a.querySelector('svg.lh-ill, svg');
        const art = svg ? svg.parentElement : null;
        out.push({ href, title: a.querySelector('h3').textContent.trim(), blurb: (a.querySelector('p') || {}).textContent?.trim() || '',
          words: a.getAttribute('data-s') || '', section, sectionId, svg: svg ? ser(svg) : null,
          tint: svg ? getComputedStyle(svg).backgroundColor : null });
      });
      return out; })()`);
    for (const c of cards) items.push({ product: hub.product, type: hub.type, file: c.href, url: `https://${hub.host}/${c.href}`, ...c });
    console.log(hub.product, cards.length, 'cards');
  }

  // ---- Math Games: the shelf is rendered by the app; read the registered games and their shelf art ----
  await page.goto('https://knovay.com/games/', { waitUntil: 'load' });
  await page.waitForTimeout(400);
  const games = await page.evaluate(`(() => { const ser = ${SERIALISE_SVG};
    const meta = {}; (window.KG && KG.games || []).forEach((g) => { meta[g.id] = { title: g.title, blurb: g.blurb || '', rules: g.rules || '' }; });
    const out = []; let section = null;
    document.querySelectorAll('#app h2, #app a[href^="#/"]').forEach((el) => {
      if (el.tagName === 'H2') { section = el.textContent.trim(); return; }
      const id = el.getAttribute('href').replace(/^#\\//, '');
      if (!meta[id]) return;
      const svg = el.querySelector('svg');
      out.push({ id, section, ...meta[id], svg: svg ? ser(svg) : null });
    });
    return out; })()`);
  for (const g of games) items.push({ product: 'games', type: 'game', file: `#/${g.id}`, url: `https://knovay.com/games/#/${g.id}`, href: `#/${g.id}`, title: g.title, blurb: g.blurb, rules: g.rules, words: '', section: g.section, sectionId: null, svg: g.svg, slug: g.id });
  console.log('games', games.length);

  // ---- UIL Practice: contests from the site's own offline manifest ----
  const uilRoot = HOSTS['uil.knovay.com'];
  const manifest = JSON.parse(fs.readFileSync(path.join(uilRoot, 'offline.json'), 'utf8'));
  for (const c of manifest.contests) {
    const slug = c.path.replace(/\/$/, '');
    items.push({ product: 'uil', type: 'practice', file: c.path, url: `https://uil.knovay.com/${c.path}`, href: c.path, title: c.name, blurb: '', words: '',
      section: slug.startsWith('aplus-') ? 'Grades 2–8 (UIL A+)' : 'High school', sectionId: null, svg: null, slug, uilKey: c.k });
  }
  console.log('uil', manifest.contests.length);

  // ---- Extra pages that the hubs do not list as cards but that are real resources ----
  const extras = [
    { product: 'geoproof', type: 'quiz', file: 'quiz.html' },
    { product: 'geoproof', type: 'pathway-index', file: 'paths.html' },
    { product: 'calculo', type: 'quiz', file: 'quiz.html' },
    { product: 'physica', type: 'overview', file: 'heat_transfer_modes.html', section: 'Thermal Physics' },
    { product: 'uil', type: 'tool', file: 'search/' },
    { product: 'uil', type: 'tool', file: 'coach/' },
    { product: 'games', type: 'challenge', file: '#/daily', url: 'https://knovay.com/games/#/daily', title: 'Daily challenge', blurb: 'Eight quick puzzles, the same for everyone today.' },
  ];
  const hostOf = { geoproof: 'geoproof.knovay.com', physica: 'physica.knovay.com', calculo: 'calculo.knovay.com', uil: 'uil.knovay.com' };
  for (const e of extras) items.push({ href: e.file, words: '', blurb: '', section: null, sectionId: null, svg: null, ...e, url: e.url || `https://${hostOf[e.product]}/${e.file}` });

  // ---- GeoProof guided paths (the existing learning pathways) ----
  await page.goto('https://geoproof.knovay.com/paths.html', { waitUntil: 'load' });
  const paths = await page.evaluate(() => {
    const out = [];
    document.querySelectorAll('a').forEach((a) => {
      if (!/Start path/.test(a.textContent)) return;
      let box = a; for (let i = 0; i < 6 && box && !box.querySelector('h2, h3'); i++) box = box.parentElement;
      if (!box) return;
      const h = box.querySelector('h2, h3');
      const steps = [...box.querySelectorAll('li')].map((li) => li.textContent.trim()).filter(Boolean);
      const ps = [...box.querySelectorAll('p')].map((p) => p.textContent.trim()).filter(Boolean);
      const tag = [...box.querySelectorAll('span, small, em')].map((s) => s.textContent.trim()).find((t) => t && t.length < 20 && t !== h.textContent.trim());
      out.push({ title: h.textContent.trim(), tag: tag || '', blurb: ps[0] || '', steps, start: a.getAttribute('href') });
    });
    return out;
  });
  console.log('paths', paths.length);

  // ---- Page-level facts for every item with a real page ----
  for (const it of items) {
    if (it.product === 'games') { it.page = null; continue; }
    const fp = localFile(it.url);
    if (!fp) { it.page = { missing: true }; continue; }
    const html = fs.readFileSync(fp, 'utf8');
    it.page = await page.evaluate((h) => {
      const d = new DOMParser().parseFromString(h, 'text/html');
      const m = (sel) => (d.querySelector(sel) || {}).content || '';
      return { title: (d.querySelector('title') || {}).textContent || '', description: m('meta[name="description"]'),
        canonical: (d.querySelector('link[rel="canonical"]') || {}).href || '', ogImage: m('meta[property="og:image"]'),
        h1: ((d.querySelector('h1') || {}).textContent || '').trim().replace(/\s+/g, ' ') };
    }, html);
  }
  await browser.close();

  // ---- Thumbnails ----
  const thumbDir = path.join(ROOT, 'assets', 'kv', 'thumbs');
  // Clear previously extracted thumbnails, keeping hand-made fallbacks (files starting with "_").
  if (fs.existsSync(thumbDir)) for (const d of fs.readdirSync(thumbDir)) for (const f of fs.readdirSync(path.join(thumbDir, d))) if (!f.startsWith('_')) fs.rmSync(path.join(thumbDir, d, f));
  const hex = (svg) => svg.replace(/rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)/g, (m, r, g, b, a) => {
    const h = '#' + [r, g, b].map((v) => (+v).toString(16).padStart(2, '0')).join('');
    return a === undefined ? h : (+a === 0 ? 'none' : h + Math.round(+a * 255).toString(16).padStart(2, '0'));
  });
  for (const it of items) {
    it.slug = it.slug || slugFromFile(it.file.replace(/\/$/, '').replace(/^#\//, ''));
    if (!it.svg) continue;
    const dir = path.join(thumbDir, it.product); fs.mkdirSync(dir, { recursive: true });
    const rel = `assets/kv/thumbs/${it.product}/${it.slug}.svg`;
    fs.writeFileSync(path.join(ROOT, rel), hex(it.svg) + '\n');
    it.thumbnail = '/' + rel; delete it.svg;
  }
  const out = {
    generatedAt: new Date().toISOString(),
    sources: Object.fromEntries(Object.entries(HOSTS).map(([h, d]) => [h, sha(d)])),
    items, paths,
  };
  fs.mkdirSync(path.join(ROOT, 'data'), { recursive: true });
  fs.writeFileSync(path.join(ROOT, 'data', 'extracted.json'), JSON.stringify(out, null, 1) + '\n');
  console.log('items', items.length, '-> data/extracted.json');
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main().catch((e) => { console.error(e); process.exit(1); });

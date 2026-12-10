// Static checks on every page this repo serves: metadata, headings, links, structured data, no hard-coded counts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SIB = path.join(ROOT, '..');
const reg = JSON.parse(fs.readFileSync(path.join(ROOT, 'data/registry.json'), 'utf8'));
const NEW_PAGES = ['index.html', 'explore/index.html', 'subjects/index.html', ...reg.subjects.filter((s) => s.status === 'available').map((s) => `subjects/${s.slug}/index.html`)];
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const attr = (html, re) => (html.match(re) || [])[1];

test('every new page has one h1, a unique title and description, a canonical URL and Open Graph tags', () => {
  const titles = new Set(), descs = new Set();
  for (const p of NEW_PAGES) {
    const h = read(p);
    assert.equal((h.match(/<h1[\s>]/g) || []).length, 1, `${p}: h1 count`);
    const title = attr(h, /<title>([^<]+)<\/title>/), desc = attr(h, /<meta name="description" content="([^"]+)"/);
    assert.ok(title && title.length <= 70, `${p}: title "${title}" (${title && title.length} chars)`);
    assert.ok(desc && desc.length >= 70 && desc.length <= 300, `${p}: description length ${desc && desc.length}`);
    assert.ok(!titles.has(title), `${p}: duplicate title`); titles.add(title);
    assert.ok(!descs.has(desc), `${p}: duplicate description`); descs.add(desc);
    const canon = attr(h, /<link rel="canonical" href="([^"]+)"/);
    assert.equal(canon, 'https://knovay.com/' + p.replace(/index\.html$/, ''), `${p}: canonical`);
    assert.ok(/<meta property="og:image" content="https:\/\//.test(h), `${p}: og:image`);
    assert.ok(/<html lang="en">/.test(h), `${p}: lang`);
  }
});
test('structured data parses as JSON', () => {
  for (const p of NEW_PAGES) for (const m of read(p).matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)) assert.doesNotThrow(() => JSON.parse(m[1]), p);
});
test('no placeholder links, and every internal link resolves', () => {
  const sites = { 'knovay.com': ROOT, 'geoproof.knovay.com': path.join(SIB, 'geoproof'), 'physica.knovay.com': path.join(SIB, 'physica'), 'calculo.knovay.com': path.join(SIB, 'calculo'), 'uil.knovay.com': path.join(SIB, 'uil') };
  const broken = [];
  for (const p of NEW_PAGES) {
    const h = read(p), base = 'https://knovay.com/' + p.replace(/index\.html$/, '');
    for (const m of h.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      const href = m[1];
      if (href === '#' || href === '' || href.startsWith('javascript:')) { broken.push(`${p}: placeholder ${href}`); continue; }
      if (/^(mailto|data):/.test(href)) continue;
      const u = new URL(href.replace(/&amp;/g, '&'), base);
      const root = sites[u.hostname]; if (!root || !fs.existsSync(root)) continue;
      if (u.hash && u.pathname === new URL(base).pathname) { if (!h.includes(`id="${u.hash.slice(1)}"`)) broken.push(`${p}: missing anchor ${u.hash}`); continue; }
      let fp = decodeURIComponent(u.pathname); if (fp.endsWith('/')) fp += 'index.html';
      if (!fs.existsSync(path.join(root, fp))) broken.push(`${p}: ${href}`);
    }
  }
  assert.deepEqual(broken, []);
});
test('anchors that old links point to still exist on the homepage', () => {
  const h = read('index.html');
  for (const id of ['labs', 'feedback']) assert.ok(h.includes(`id="${id}"`), `#${id}`);
});
test('content counts on pages come from the registry, not hand-typed numbers', () => {
  const h = read('index.html');
  assert.ok(h.includes(`>${reg.counts.byProduct.geoproof} explorers<`), 'GeoProof count in the catalogue table');
  assert.ok(h.includes(`Explore all <!--kv:hero-count-->${reg.counts.total}<!--/kv:hero-count--> resources`));
  // Numbers outside generated regions would be hand-typed; strip regions and look for stale counts.
  const outside = h.replace(/<!--kv:([\w-]+)-->[\s\S]*?<!--\/kv:\1-->/g, '');
  for (const n of [77, 67, 23, 37, 36, 240, 18940, 317]) assert.ok(!new RegExp(`\\b${n}\\b(?! ?(?:px|%|m/s|°))`).test(outside.replace(/<svg[\s\S]*?<\/svg>/g, '').replace(/<style[\s\S]*?<\/style>/g, '').replace(/<script[\s\S]*?<\/script>/g, '')), `hard-coded ${n} outside generated regions`);
});
test('sitemap lists every public page and only real files', () => {
  const sm = read('sitemap.xml'), locs = [...sm.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
  for (const p of NEW_PAGES) assert.ok(locs.includes('https://knovay.com/' + p.replace(/index\.html$/, '')), p);
  for (const l of locs) { let f = new URL(l).pathname; if (f.endsWith('/')) f += 'index.html'; assert.ok(fs.existsSync(path.join(ROOT, f)), l); }
  assert.ok(locs.includes('https://knovay.com/games/') && locs.includes('https://knovay.com/privacy.html'), 'kept existing URLs');
});
test('robots.txt still allows crawling and points at the sitemap', () => {
  const r = read('robots.txt'); assert.match(r, /Allow: \//); assert.match(r, /Sitemap: https:\/\/knovay\.com\/sitemap\.xml/);
});
test('no secrets beyond the public Firebase web config', () => {
  const files = ['index.html', ...fs.readdirSync(path.join(ROOT, 'assets/kv')).filter((f) => f.endsWith('.js')).map((f) => 'assets/kv/' + f)];
  for (const f of files) {
    const s = read(f);
    assert.ok(!/(sk_live|sk-ant-|BEGIN PRIVATE KEY|AKIA[0-9A-Z]{16}|ghp_[A-Za-z0-9]{20,})/.test(s), `${f}: looks like a secret`);
    assert.ok(!/\beval\s*\(|new Function\s*\(/.test(s), `${f}: eval/new Function`);
  }
});

// Static checks on every page this repo serves: metadata, headings, links, structured data, no hard-coded counts.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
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
  for (const id of ['labs', 'feedback', 'paths', 'teachers', 'featured', 'subjects', 'lab']) assert.ok(h.includes(`id="${id}"`), `#${id}`);
});
test('Proposal C homepage: sections in the agreed order, every flagship has a preview taken from the simulation', () => {
  const h = read('index.html');
  const order = ['class="kv-hero', 'id="labs"', 'id="featured"', 'id="subjects"', 'id="paths"', 'id="teachers"', 'id="about-knovay"', 'id="feedback"', 'class="kv-footer"'];
  const at = order.map((k) => h.indexOf(k));
  assert.ok(at.every((x) => x > 0), 'all sections present');
  assert.deepEqual([...at].sort((a, b) => a - b), at, 'sections in order');
  const cur = JSON.parse(read('data/curation.json'));
  for (const f of cur.flagships) {
    assert.ok(fs.existsSync(path.join(ROOT, `assets/kv/previews/${f.preview}.webp`)), f.preview);
    assert.ok(reg.items.some((i) => i.id === f.id), f.id);
  }
  assert.equal((h.match(/class="kv-flagship"/g) || []).length, cur.flagships.length);
  assert.equal((h.match(/class="kv-labpanel"/g) || []).length, 6, 'six lab panels, the linear algebra lab included');
  assert.ok(!/class="kv-table"/.test(h), 'the count table is gone from the homepage');
  assert.ok(!/class="kv-tile kv-tile--planned"/.test(h), 'planned subjects are not shown as tiles');
  // release candidate: Multivariable calculus is available (Calculo 3D), so it is a tile, not "coming next"
  assert.ok(!/Coming next:<\/b> Multivariable calculus/.test(h));
  assert.match(h, /href="\/subjects\/multivariable-calculus\/"/);
  assert.match(h, /data-product="calculo"[^]*?<span class="kv-labpanel-count">23 labs<\/span>/, 'Calculo\'s panel counts what is at calculo.knovay.com');
});
test('ads follow the site switch (site.ads in data/curation.json)', () => {
  const cur = JSON.parse(read('data/curation.json'));
  if (cur.site.ads) {   // ads restored: the homepage carries the loader and the unit, and no CSP (AdSense needs too many hosts)
    assert.match(read('index.html'), /pagead2\.googlesyndication\.com/); assert.match(read('index.html'), /class="adsbygoogle"/);
    assert.ok(!/http-equiv="Content-Security-Policy"/.test(read('index.html')));
    return;
  }
  for (const f of ['index.html', 'privacy.html', 'explore/index.html', 'subjects/index.html', 'about/index.html', 'about/technology/index.html']) assert.ok(!/googlesyndication|adsbygoogle/.test(read(f)), f);
  assert.match(read('index.html'), /http-equiv="Content-Security-Policy"/, 'the ad-free homepage has a CSP');
});
test('the advertising decision stays reversible: the restore patch for the privacy page still applies', (t) => {
  if (JSON.parse(read('data/curation.json')).site.ads) return t.skip('ads are on: the patch has been applied');
  let ok = true;
  try { execFileSync('git', ['apply', '--check', 'docs/m1.6/restore-ads-privacy.patch'], { cwd: ROOT, stdio: 'pipe' }); }
  catch (e) { if (e.code === 'ENOENT') return t.skip('git is not installed'); ok = false; }
  assert.ok(ok, 'docs/m1.6/restore-ads-privacy.patch no longer applies to privacy.html: regenerate it (docs/DEPLOYMENT.md)');
});
test('/about/ stays unindexed and out of the sitemap until the owner approves it; it names no one', () => {
  const cur = JSON.parse(read('data/curation.json'));
  const a = read('about/index.html');
  if (!cur.site.aboutPublished) { assert.match(a, /name="robots" content="noindex"/); assert.ok(!read('sitemap.xml').includes('https://knovay.com/about/<'), 'not in sitemap'); }
  // Until the founder approves wording, the 'Who makes Knovay' section must stay the neutral one (no name, school, age or place).
  const made = read('content/about.html').match(/<h2 id="made-h">Who makes Knovay<\/h2>\s*<p>([^<]*)<\/p>/);
  assert.ok(made, 'the "Who makes Knovay" section exists');
  if (!cur.site.aboutPublished) assert.equal(made[1], 'Knovay is an independent project.', 'founder wording only after approval');
  // The owner email is recognised by hash on the inbox, settings and GeoProof responses pages; no address is published.
  for (const f of ['inbox/inbox.js', 'settings/account.js']) assert.ok(!/@gmail\.com/i.test(read(f)), f + ' publishes no owner email');
});
test('content counts on pages come from the registry, not hand-typed numbers', () => {
  const h = read('index.html');
  assert.ok(h.includes(`>${reg.counts.byProduct.geoproof} explorers<`), 'GeoProof count on its lab panel');
  assert.ok(h.includes(`<li><b>${reg.counts.byTypeGroup.simulation}</b> simulations</li>`), 'simulation count in the hero');
  assert.ok(h.includes(`${reg.counts.total.toLocaleString('en-US')} activities include`), 'core count under the labs heading');
  assert.ok(h.includes(`Explore lists ${reg.items.length} resources`), 'complete catalog count');
  assert.ok(h.includes(`With ${reg.items.length - reg.counts.total} lessons and supporting pages`));
  // the heading names as many labs as there are products, generated (Knovay 2.2: "Six labs, one platform")
  const words = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];
  assert.ok(h.includes(`<!--kv:labs-heading-->${words[Object.keys(reg.counts.byProduct).length]} labs, one platform<!--/kv:labs-heading-->`), 'the labs heading is generated from the products');
  // the Explore page names every lab, from the product list
  for (const p of Object.values(reg.products)) assert.ok(read('explore/index.html').includes(p.name), `Explore names ${p.name}`);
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

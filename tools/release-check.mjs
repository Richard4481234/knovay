// Release checks for a local Knovay candidate. Read only.
//
//   node tools/release-check.mjs [base-ref]        base-ref defaults to origin/main (what production serves)
//
// It compares the working tree with the production branch and checks what a release must not break:
//   1. deep links: every page production serves still exists (same path, so bookmarks and shared links work);
//   2. sitemap: every production URL is still listed, every listed URL has a page, every page of the
//      registry is listed;
//   3. canonical URLs: every listed page names itself as canonical;
//   4. outside hosts: pages load scripts, styles and fonts from no host that production pages do not already use;
//   5. registry and search: every public explorer and guided activity is in the registry that search reads;
//   6. navigation: the shared lab strip and the site's Labs menu name the same products in order, with public sublabs in the full menu;
//   7. local data: browser storage keys only grow (nothing production stores is renamed or dropped).
// Exit status is non-zero on any problem. Mathematical, accessibility and performance checks are separate
// (npm test, npm run verify:linearia, the Playwright suite, tools/perf).
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const BASE = process.argv[2] || 'origin/main';
const git = (...a) => execFileSync('git', a, { cwd: ROOT, encoding: 'utf8', maxBuffer: 64 << 20 });
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SITE = 'https://knovay.com/';
const problems = [];
const bad = (msg) => problems.push(msg);
const note = (msg) => console.log(msg);

// 1. deep links
const baseFiles = git('ls-tree', '-r', '--name-only', BASE).split('\n').filter(Boolean);
// Treat dev/ as private only if Pages excludes it in both versions.
const devOff = /^\s+- dev\s*$/m.test(read('_config.yml')) && /^\s+- dev\s*$/m.test(git('show', `${BASE}:_config.yml`));
const basePages = baseFiles.filter((f) => (!devOff || !f.startsWith('dev/')) && f.endsWith('.html') && !f.startsWith('tests/') && !f.startsWith('docs/') && !f.startsWith('tools/') && !f.startsWith('shared/') && !f.startsWith('content/'));
let kept = 0;
for (const f of basePages) { if (fs.existsSync(path.join(ROOT, f))) kept++; else bad(`deep link: production page ${f} is missing`); }
note(`1. deep links: ${kept} of ${basePages.length} production pages still exist at the same path`);

// 2. sitemap
const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const baseLocs = locs(git('show', `${BASE}:sitemap.xml`)), nowLocs = locs(read('sitemap.xml'));
for (const u of baseLocs) if (!nowLocs.includes(u)) bad(`sitemap: production URL ${u} is no longer listed`);
const fileFor = (u) => { const p = u.slice(SITE.length); return p === '' ? 'index.html' : p.endsWith('/') ? `${p}index.html` : p; };
for (const u of nowLocs) {
  if (!u.startsWith(SITE)) { bad(`sitemap: ${u} is not on ${SITE}`); continue; }
  if (!fs.existsSync(path.join(ROOT, fileFor(u)))) bad(`sitemap: ${u} has no page (${fileFor(u)})`);
}
const reg = JSON.parse(read('data/registry.json'));
const own = reg.items.filter((i) => i.url && i.url.startsWith(SITE) && !i.url.includes('#') && !i.url.includes('?'));
const ownPages = own.filter(i => ['simulation','lesson'].includes(i.type));
for (const i of ownPages) if (!nowLocs.includes(i.url)) bad(`sitemap: ${i.url} (${i.id}) is not listed`);
note(`2. sitemap: ${nowLocs.length} URLs (production ${baseLocs.length}), all production URLs kept, ${ownPages.length} explorer and activity pages checked`);

// 3. canonical URLs
let canon = 0;
for (const u of nowLocs) {
  const f = fileFor(u); if (!fs.existsSync(path.join(ROOT, f))) continue;
  const m = read(f).match(/<link rel="canonical" href="([^"]+)">/);
  if (!m) bad(`canonical: ${f} has none`); else if (m[1] !== u) bad(`canonical: ${f} says ${m[1]}, listed as ${u}`); else canon++;
}
note(`3. canonical URLs: ${canon} of ${nowLocs.length} listed pages name themselves`);

// 4. outside hosts that pages load from (links to other sites are fine; loading code or styles from them is not)
const loadHosts = (html) => new Set([...html.matchAll(/<(?:script|link|img|iframe)\b[^>]*?\b(?:src|href)="(https?:\/\/[^/"]+)/g)]
  .filter((m) => !/rel="(?:canonical|alternate)"/.test(m[0]) && !/<link[^>]*rel="(?:preconnect|dns-prefetch)"/.test(m[0]))
  .map((m) => m[1]));
const baseHosts = new Set(), nowHosts = new Map();
// Read each original blob by its byte count. One Git process also works on
// Windows checkouts where launching Git separately per file is expensive.
function readBase(files) {
  const bytes = execFileSync('git', ['cat-file', '--batch'], {
    cwd: ROOT, input: files.map(f=>BASE+':'+f+'\n').join(''), maxBuffer: 128 << 20
  });
  const result = new Map();
  let offset = 0;
  for (const f of files) {
    const end = bytes.indexOf(10, offset);
    const header = bytes.toString('ascii', offset, end).match(/^[0-9a-f]+ blob (\d+)$/);
    if (!header) throw Error('Missing baseline file '+f);
    const next = end+1+Number(header[1]);
    if (bytes[next] !== 10) throw Error('Invalid baseline stream at '+f);
    result.set(f, bytes.toString('utf8', end+1, next));
    offset = next+1;
  }
  return result;
}
for (const html of readBase(basePages).values()) for (const h of loadHosts(html)) baseHosts.add(h);
const nowPages = nowLocs.map(fileFor).filter((f) => fs.existsSync(path.join(ROOT, f)));
for (const f of nowPages) for (const h of loadHosts(read(f))) { if (!nowHosts.has(h)) nowHosts.set(h, f); }
for (const [h, f] of nowHosts) if (!baseHosts.has(h)) bad(`outside host: ${f} loads from ${h}, which no production page does`);
note(`4. outside hosts loaded by pages: ${[...nowHosts.keys()].join(', ') || 'none'} (production: ${[...baseHosts].join(', ') || 'none'})`);

// 5. registry and search
const labs = fs.readdirSync(path.join(ROOT, 'content'))
  .filter(dir => fs.existsSync(path.join(ROOT, 'content', dir, 'lab.json')))
  .map(dir => JSON.parse(read(`content/${dir}/lab.json`)))
  .filter(lab => lab.pages?.visibility !== 'development');
const lessons = fs.readdirSync(path.join(ROOT, 'content/lessons')).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(read(`content/lessons/${f}`)));
for (const lab of labs) {
  const home = SITE + lab.path.slice(1);
  if (!nowLocs.includes(home)) bad(`sitemap: missing ${home}`);
  for (const e of lab.explorers) {
    const id = `${lab.product}/${e.slug}`;
    if (!reg.items.some(i => i.id === id && i.url === home + e.slug + '/' && i.subjects.includes(lab.pages.subject)))
      bad(`registry: missing or misrouted explorer ${id}`);
  }
}
for (const l of lessons) if (!reg.items.some((i) => i.id === `learn/${l.id}`)) bad(`registry: activity ${l.id} missing`);
const explore = read('explore/index.html');
for (const lab of labs) if (!explore.includes(lab.pages.subject)) bad(`search: missing ${lab.pages.subject}`);
note(`5. registry: ${labs.reduce((total,l) => total + l.explorers.length, 0)} explorers and ${lessons.length} guided activities listed (search reads this registry)`);

// 6. The compact strip lists products. The full menu also lists each product’s public labs.
const strip = read('shared/kv-strip/strip.html');
const stripLabs = [...strip.matchAll(/<li><a href="([^"]+)"/g)].map((m) => m[1]).filter((u) => !u.endsWith('/explore/'));
// the menu as built into the pages (the build takes the lab's name from content/linear-algebra/lab.json, so the
// built header, not the build script's source, is what visitors see)
const menuOf = (html) => [...((html.match(/<ul class="kv-labs-list"[^>]*>(.*?)<\/ul>/s) || ['', ''])[1]).matchAll(/<li><a href="([^"]+)"/g)].map((m) => m[1]);
const menu = menuOf(read('index.html'));
for (const f of [...labs.map(l => l.path.slice(1)+'index.html'), 'explore/index.html', 'about/index.html', 'learn/index.html', 'courses/index.html']) if (menuOf(read(f)).join(' ') !== menu.join(' ')) bad(`navigation: the Labs menu on ${f} differs from the homepage's`);
if (new Set(stripLabs).size !== 6 || stripLabs.length !== 6) bad('navigation: expected six distinct products in the shared strip');
const expected = stripLabs.flatMap(url => [url, ...labs
  .filter(l => l.pages.panel && reg.products[l.product].home === url)
  .map(l => SITE + l.path.slice(1)).sort()]);
if (expected.join(' ') !== menu.join(' ')) bad(`navigation: expected ${expected.join(' ')}, got ${menu.join(' ')}`);
note(`6. navigation: ${stripLabs.length} shared products in order, ${menu.length - stripLabs.length} public sublabs`);

// 7. browser storage keys
const keys = (src) => new Set([...src.matchAll(/(?:localStorage|sessionStorage)\.(?:getItem|setItem|removeItem)\(\s*['"]([^'"]+)['"]/g)].map((m) => m[1]).concat([...src.matchAll(/(?:const|let)\s+[A-Z_]*KEY[A-Z_]*\s*=\s*['"]([^'"]+)['"]/g)].map((m) => m[1])));
const jsBase = baseFiles.filter((f) => f.startsWith('assets/') && f.endsWith('.js'));
const kBase = new Set(); for (const js of readBase(jsBase).values()) for (const k of keys(js)) kBase.add(k);
const jsNow = git('ls-files', 'assets').split('\n').filter((f) => f.endsWith('.js'));
const kNow = new Set(); for (const f of jsNow) for (const k of keys(read(f))) kNow.add(k);
for (const k of kBase) if (!kNow.has(k)) bad(`storage: production key ${k} is no longer read or written`);
note(`7. browser storage keys: production ${[...kBase].join(', ') || 'none'}; now ${[...kNow].join(', ') || 'none'}`);

if (problems.length) { console.error(`\n${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join('\n')}`); process.exit(1); }
console.log('\nrelease checks: 0 problems');

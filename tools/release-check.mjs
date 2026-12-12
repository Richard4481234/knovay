// Release-candidate checks for the Knovay 2.1 public beta (Milestone 2D, §19). Read-only: it changes nothing.
//
//   node tools/release-check.mjs [base-ref]        base-ref defaults to origin/main (what production serves)
//
// It compares the working tree with the production branch and checks what a release must not break:
//   1. deep links: every page production serves still exists (same path, so bookmarks and shared links work);
//   2. sitemap: every production URL is still listed, every listed URL has a page, every page of the
//      registry is listed;
//   3. canonical URLs: every listed page names itself as canonical;
//   4. outside hosts: pages load scripts, styles and fonts from no host that production pages do not already use;
//   5. registry and search: every Linearia explorer and guided activity is in the registry that search reads;
//   6. navigation: the shared lab strip and the site's Labs menu name the same labs in the same order;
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
const basePages = baseFiles.filter((f) => f.endsWith('.html') && !f.startsWith('tests/') && !f.startsWith('docs/') && !f.startsWith('tools/') && !f.startsWith('shared/') && !f.startsWith('content/'));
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
const ownPages = own.filter((i) => /^(linear-algebra|learn)\//.test(i.url.slice(SITE.length)));
for (const i of ownPages) if (!nowLocs.includes(i.url)) bad(`sitemap: ${i.url} (${i.id}) is not listed`);
note(`2. sitemap: ${nowLocs.length} URLs (production ${baseLocs.length}), all production URLs kept, ${ownPages.length} Linearia and activity pages checked`);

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
for (const f of basePages) for (const h of loadHosts(git('show', `${BASE}:${f}`))) baseHosts.add(h);
const nowPages = nowLocs.map(fileFor).filter((f) => fs.existsSync(path.join(ROOT, f)));
for (const f of nowPages) for (const h of loadHosts(read(f))) { if (!nowHosts.has(h)) nowHosts.set(h, f); }
for (const [h, f] of nowHosts) if (!baseHosts.has(h)) bad(`outside host: ${f} loads from ${h}, which no production page does`);
note(`4. outside hosts loaded by pages: ${[...nowHosts.keys()].join(', ') || 'none'} (production: ${[...baseHosts].join(', ') || 'none'})`);

// 5. registry and search
const lab = JSON.parse(read('content/linear-algebra/lab.json'));
const lessons = fs.readdirSync(path.join(ROOT, 'content/lessons')).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(read(`content/lessons/${f}`)));
for (const e of lab.explorers) if (!reg.items.some((i) => i.id === `linear-algebra/${e.slug}`)) bad(`registry: explorer ${e.slug} missing`);
for (const l of lessons) if (!reg.items.some((i) => i.id === `learn/${l.id}`)) bad(`registry: activity ${l.id} missing`);
const explore = read('explore/index.html');
if (!/linear-algebra/.test(explore)) bad('search: the Explore page does not mention Linear algebra');
note(`5. registry: ${lab.explorers.length} explorers and ${lessons.length} guided activities listed (search reads this registry)`);

// 6. navigation: strip order equals the site menu order
const strip = read('shared/kv-strip/strip.html');
const stripLabs = [...strip.matchAll(/<li><a href="([^"]+)"/g)].map((m) => m[1]).filter((u) => !u.endsWith('/explore/'));
// the menu as built into the pages (the build takes the lab's name from content/linear-algebra/lab.json, so the
// built header, not the build script's source, is what visitors see)
const menuOf = (html) => [...((html.match(/<ul class="kv-labs-list"[^>]*>(.*?)<\/ul>/s) || ['', ''])[1]).matchAll(/<li><a href="([^"]+)"/g)].map((m) => m[1]);
const menu = menuOf(read('index.html'));
for (const f of ['linear-algebra/index.html', 'explore/index.html', 'about/index.html']) if (menuOf(read(f)).join(' ') !== menu.join(' ')) bad(`navigation: the Labs menu on ${f} differs from the homepage's`);
if (menu.length < 6) bad(`navigation: the Labs menu lists ${menu.length} labs`);
if (stripLabs.join(' ') !== menu.join(' ')) bad(`navigation: strip ${stripLabs.join(' ')} differs from the Labs menu ${menu.join(' ')}`);
note(`6. navigation: the strip and the Labs menu both list ${menu.length} labs in the same order`);

// 7. browser storage keys
const keys = (src) => new Set([...src.matchAll(/(?:localStorage|sessionStorage)\.(?:getItem|setItem|removeItem)\(\s*['"]([^'"]+)['"]/g)].map((m) => m[1]).concat([...src.matchAll(/(?:const|let)\s+[A-Z_]*KEY[A-Z_]*\s*=\s*['"]([^'"]+)['"]/g)].map((m) => m[1])));
const jsBase = baseFiles.filter((f) => f.startsWith('assets/') && f.endsWith('.js'));
const kBase = new Set(); for (const f of jsBase) for (const k of keys(git('show', `${BASE}:${f}`))) kBase.add(k);
const jsNow = git('ls-files', 'assets').split('\n').filter((f) => f.endsWith('.js'));
const kNow = new Set(); for (const f of jsNow) for (const k of keys(read(f))) kNow.add(k);
for (const k of kBase) if (!kNow.has(k)) bad(`storage: production key ${k} is no longer read or written`);
note(`7. browser storage keys: production ${[...kBase].join(', ') || 'none'}; now ${[...kNow].join(', ') || 'none'}`);

if (problems.length) { console.error(`\n${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join('\n')}`); process.exit(1); }
console.log('\nrelease checks: 0 problems');

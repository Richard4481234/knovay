// Shared "Knovay labs" strip: one source of truth, copied into every lab page at build time.
//
// The strip (a <nav> in the body) and its head block (embed detection, font link, <style>) are static
// HTML inside each GeoProof, Physica and Calculo page, so the navigation works without JavaScript,
// without loading anything from another subdomain, and without layout shift. This tool keeps those
// 185 copies identical to the canonical files in shared/kv-strip/ and catches any copy that drifts.
//
//   shared/kv-strip/strip.html             the <nav>; the page's own lab gets aria-current="page"
//   shared/kv-strip/variants/<name>.css     the head block; three layouts exist (overlay: GeoProof's
//                                          absolutely positioned strip; standard; compact: field pages)
//
// Regions in each page are delimited by markers that already existed, plus end markers this tool adds:
//   <!--kv-strip-head:VARIANT--> … <!--/kv-strip-head-->     and     <!--kv-strip--> … <!--/kv-strip-->
//
// Usage (lab repositories checked out next to this one):
//   node tools/shared-nav.mjs check   [--repos ..]   report drift; exit 1 if any page differs
//   node tools/shared-nav.mjs sync    [--repos ..]   rewrite every page from the canonical files
//   node tools/shared-nav.mjs vendor  [--repos ..]   copy the canonical files + a standalone checker into each lab
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SHARED = path.join(ROOT, 'shared', 'kv-strip');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const REPOS = path.resolve(arg('--repos', path.join(ROOT, '..')));
export const LABS = { geoproof: 'https://geoproof.knovay.com/', physica: 'https://physica.knovay.com/', calculo: 'https://calculo.knovay.com/' };

export function loadCanonical(dir = SHARED) {
  const html = fs.readFileSync(path.join(dir, 'strip.html'), 'utf8').trim();
  const variants = {};
  for (const f of fs.readdirSync(path.join(dir, 'variants')).filter((f) => f.endsWith('.css'))) variants[f.replace(/\.css$/, '')] = fs.readFileSync(path.join(dir, 'variants', f), 'utf8').trim();
  const version = crypto.createHash('sha256').update(html + JSON.stringify(variants)).digest('hex').slice(0, 12);
  return { html, variants, version };
}

// The nav for one lab: mark that lab's link as the current page.
export function navFor(canon, lab) {
  const href = LABS[lab];
  return href ? canon.html.replace(`<a href="${href}">`, `<a href="${href}" aria-current="page">`) : canon.html;
}

// Locate the two regions in a page, with or without end markers (pages written before this tool have none).
export function regions(s) {
  const out = {};
  const hm = s.match(/<!--kv-strip-head(?::([a-z-]+))?-->/);
  if (hm) {
    const a = hm.index + hm[0].length;
    const endMarker = s.indexOf('<!--/kv-strip-head-->', a);
    const b = endMarker >= 0 ? endMarker : s.indexOf('</style>', a) + '</style>'.length;
    out.head = { start: hm.index, contentStart: a, contentEnd: b, end: endMarker >= 0 ? endMarker + '<!--/kv-strip-head-->'.length : b, variant: hm[1] || null, content: s.slice(a, b) };
  }
  const nm = s.indexOf('<!--kv-strip-->');
  if (nm >= 0) {
    const a = nm + '<!--kv-strip-->'.length;
    const endMarker = s.indexOf('<!--/kv-strip-->', a);
    const b = endMarker >= 0 ? endMarker : s.indexOf('</nav>', a) + '</nav>'.length;
    out.nav = { start: nm, contentStart: a, contentEnd: b, end: endMarker >= 0 ? endMarker + '<!--/kv-strip-->'.length : b, content: s.slice(a, b) };
  }
  return out;
}

export function checkPage(s, lab, canon) {
  const problems = [];
  if (!s.includes('kv-strip')) return { problems, hasStrip: false };
  const r = regions(s);
  if (!r.head) problems.push('missing <!--kv-strip-head--> region');
  if (!r.nav) problems.push('missing <!--kv-strip--> region');
  if (r.head) {
    const v = r.head.variant || Object.keys(canon.variants).find((k) => canon.variants[k] === r.head.content.trim());
    if (!v) problems.push('strip styles match no canonical variant (drifted copy)');
    else if (canon.variants[v] !== r.head.content.trim()) problems.push(`strip styles differ from canonical variant "${v}"`);
    if (!r.head.variant) problems.push('head marker lacks its variant name (run sync)');
  }
  if (r.nav && r.nav.content.trim() !== navFor(canon, lab)) problems.push('strip markup differs from canonical');
  if (r.nav && !s.includes('<!--/kv-strip-->')) problems.push('nav region lacks its end marker (run sync)');
  if ((s.match(/<nav class="kv-strip"/g) || []).length > 1) problems.push('more than one strip');
  return { problems, hasStrip: true };
}

export function syncPage(s, lab, canon) {
  const r = regions(s);
  if (!r.head || !r.nav) return null;
  const variant = r.head.variant || Object.keys(canon.variants).find((k) => canon.variants[k] === r.head.content.trim());
  if (!variant) throw new Error('cannot tell which strip layout this page uses; set <!--kv-strip-head:VARIANT--> by hand');
  const head = `<!--kv-strip-head:${variant}-->${canon.variants[variant]}<!--/kv-strip-head-->`;
  const nav = `<!--kv-strip-->${navFor(canon, lab)}<!--/kv-strip-->`;
  // Replace the later region first so earlier offsets stay valid.
  const parts = [[r.head, head], [r.nav, nav]].sort((x, y) => y[0].start - x[0].start);
  let out = s;
  for (const [reg, text] of parts) out = out.slice(0, reg.start) + text + out.slice(reg.end);
  return out === s ? null : out;
}

// Every product's own lab switcher (a JavaScript menu each site draws in its header) must offer the same
// destinations as the strip. They are separate code in five repositories, so they are checked here.
export const SWITCHERS = { geoproof: 'site-chrome.js', physica: 'physica-app.js', calculo: 'calculo-switcher.js', uil: 'knovay/uil-labs.js', knovay: 'games/lab/games-labs.js' };
export const DESTINATIONS = ['https://knovay.com/', 'https://geoproof.knovay.com/', 'https://physica.knovay.com/', 'https://calculo.knovay.com/', 'https://knovay.com/linear-algebra/', 'https://uil.knovay.com/', 'https://knovay.com/games/'];
export function checkSwitcher(src) { return DESTINATIONS.filter((u) => !src.includes(`'${u}'`) && !src.includes(`"${u}"`) && !src.includes(`href="${u}"`) && !src.includes(`href='${u}'`)); }
export function checkCanonical(canon) { return DESTINATIONS.filter((u) => !canon.html.includes(`href="${u}"`)); }

function labPages(lab) {
  const dir = path.join(REPOS, lab);
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir).filter((f) => f.endsWith('.html')).map((f) => path.join(dir, f));
}

// Standalone checker copied into each lab repository (no dependencies; reads the vendored canonical copy).
const CHECKER = `// Generated by knovay/tools/shared-nav.mjs vendor. Do not edit; change knovay/shared/kv-strip instead.
// Verifies that every page's "Knovay labs" strip matches the vendored canonical copy in shared/kv-strip.json.
const fs = require('fs'), path = require('path');
const root = path.resolve(__dirname, '..');
const canon = JSON.parse(fs.readFileSync(path.join(root, 'shared', 'kv-strip.json'), 'utf8'));
let bad = 0, pages = 0;
for (const f of fs.readdirSync(root).filter((f) => f.endsWith('.html'))) {
  const s = fs.readFileSync(path.join(root, f), 'utf8');
  if (!s.includes('kv-strip')) continue;
  pages++;
  const hm = s.match(/<!--kv-strip-head:([a-z-]+)-->([\\s\\S]*?)<!--\\/kv-strip-head-->/);
  const nm = s.match(/<!--kv-strip-->([\\s\\S]*?)<!--\\/kv-strip-->/);
  const errs = [];
  if (!hm) errs.push('strip head region missing or unmarked');
  else if (canon.variants[hm[1]] !== hm[2].trim()) errs.push('strip styles differ from shared/kv-strip.json (' + hm[1] + ')');
  if (!nm) errs.push('strip region missing or unmarked');
  else if (nm[1].trim() !== canon.nav) errs.push('strip markup differs from shared/kv-strip.json');
  if (errs.length) { bad++; console.error(f + ': ' + errs.join('; ')); }
}
console.log(pages + ' pages checked, ' + bad + ' with a drifted strip (canonical version ' + canon.version + ')');
process.exit(bad ? 1 : 0);
`;

function main() {
  const cmd = process.argv[2];
  const canon = loadCanonical();
  let pages = 0, bad = 0, changed = 0;
  for (const lab of Object.keys(LABS)) {
    for (const fp of labPages(lab)) {
      const s = fs.readFileSync(fp, 'utf8');
      if (cmd === 'check') {
        const { problems, hasStrip } = checkPage(s, lab, canon);
        if (!hasStrip) continue;
        pages++;
        if (problems.length) { bad++; console.error(`${lab}/${path.basename(fp)}: ${problems.join('; ')}`); }
      } else if (cmd === 'sync') {
        if (!s.includes('kv-strip')) continue;
        pages++;
        const out = syncPage(s, lab, canon);
        if (out) { fs.writeFileSync(fp, out); changed++; }
      }
    }
    if (cmd === 'vendor') {
      const dir = path.join(REPOS, lab);
      if (!fs.existsSync(dir)) continue;
      fs.mkdirSync(path.join(dir, 'shared'), { recursive: true });
      fs.mkdirSync(path.join(dir, 'tools'), { recursive: true });
      fs.writeFileSync(path.join(dir, 'shared', 'kv-strip.json'), JSON.stringify({ version: canon.version, source: 'knovay/shared/kv-strip', nav: navFor(canon, lab), variants: canon.variants }, null, 1) + '\n');
      fs.writeFileSync(path.join(dir, 'tools', 'check-kv-strip.js'), CHECKER);
      changed++;
    }
  }
  if (cmd === 'check') {
    const missingCanon = checkCanonical(canon);
    if (missingCanon.length) { bad++; console.error(`shared/kv-strip/strip.html lacks: ${missingCanon.join(', ')}`); }
    let switchers = 0;
    for (const [repo, file] of Object.entries(SWITCHERS)) {
      const fp = repo === 'knovay' ? path.join(ROOT, file) : path.join(REPOS, repo, file);
      if (!fs.existsSync(fp)) continue;
      switchers++;
      const missing = checkSwitcher(fs.readFileSync(fp, 'utf8'));
      if (missing.length) { bad++; console.error(`${repo}/${file}: lab switcher lacks ${missing.join(', ')}`); }
    }
    console.log(`${pages} lab pages and ${switchers} lab switchers checked, ${bad} problem(s) (canonical ${canon.version})`);
    process.exit(bad ? 1 : 0);
  }
  else if (cmd === 'sync') console.log(`${pages} lab pages, ${changed} rewritten (canonical ${canon.version})`);
  else if (cmd === 'vendor') console.log(`vendored canonical ${canon.version} into ${changed} lab repositories`);
  else { console.error('usage: node tools/shared-nav.mjs check|sync|vendor [--repos ..]'); process.exit(2); }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();

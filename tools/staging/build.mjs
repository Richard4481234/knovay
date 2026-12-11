// Build a staging copy of all five Knovay sites from the local checkouts (this repository and the four lab
// repositories next to it), with every cross-site link pointed at the staging hosts instead of production.
//
//   node tools/staging/build.mjs [--out DIR] [--port 8080]                      local: http://knovay.localhost:8080 …
//   node tools/staging/build.mjs --map hosts.json [--out DIR]                  remote: any five hostnames (see docs/STAGING.md)
//   node tools/staging/build.mjs --lan 192.168.1.23 [--out DIR]               phone on the same Wi-Fi: http://IP:8080 … :8084
//
// What the staging copy changes, and nothing else:
//   • https://knovay.com and https://<lab>.knovay.com URLs (and the theme cookie's domain) → the staging hosts
//   • every page gets <meta name="robots" content="noindex, nofollow">, data-kv-env="staging" and a small
//     "Staging copy" badge; robots.txt disallows everything; sitemaps are removed
//   • AdSense is removed (ads on a test copy would be invalid traffic on the real AdSense account)
//   • Firebase imports point to a local stand-in (tools/staging/firebase-stub): nothing is ever read from or
//     written to the production Firebase projects; submissions are kept in the browser as test data
// Production files are never modified: the copy is written to --out (default .cache/staging, git-ignored).
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SIB = path.join(ROOT, '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
export const SITES = { 'knovay.com': ROOT, 'geoproof.knovay.com': path.join(SIB, 'geoproof'), 'physica.knovay.com': path.join(SIB, 'physica'), 'calculo.knovay.com': path.join(SIB, 'calculo'), 'uil.knovay.com': path.join(SIB, 'uil') };
const SKIP = new Set(['.git', '.github', 'node_modules', '.cache', 'tests', 'tools', 'docs', 'test-results', 'playwright-report', 'firebase', 'shared', 'content', '__screenshots__']);
const TEXT = /\.(?:html?|m?js|css|json|xml|txt|webmanifest|svg)$/i;

export function localMap(port = 8080) {
  const m = {};
  for (const h of Object.keys(SITES)) m[h] = { origin: `http://${h.replace(/knovay\.com$/, 'knovay.localhost')}:${port}`, cookieDomain: 'knovay.localhost' };
  return m;
}

// For a phone on the same Wi-Fi: each site on its own port of this computer's network address (phones cannot
// resolve *.localhost). No cookie domain: a cookie cannot be shared by domain on an IP address, so the theme choice
// is remembered per site there.
export function lanMap(ip, port = 8080) {
  const m = {};
  Object.keys(SITES).forEach((h, i) => { m[h] = { origin: `http://${ip}:${port + i}` }; });
  return m;
}

// Rewrite one text file's contents for staging. Exported for tests.
export function rewrite(text, map, { html = false, file = '' } = {}) {
  let s = text;
  // longest hosts first so "geoproof.knovay.com" is not caught by "knovay.com"
  for (const host of Object.keys(map).sort((a, b) => b.length - a.length)) {
    const to = map[host].origin;
    const esc = host.replace(/\./g, '\\.');
    s = s.replace(new RegExp(`https?://(?:www\\.)?${esc}(?![\\w.-])`, 'g'), to);
    s = s.replace(new RegExp(`https?:\\\\/\\\\/${esc.replace(/\\\./g, '\\\\?\\.')}(?![\\w.-])`, 'g'), to.replace(/\//g, '\\/'));   // JSON-escaped
  }
  const cd = map['knovay.com'].cookieDomain;
  if (cd) {
    s = s.replace(/Domain=knovay\.com/g, `Domain=${cd}`);
    s = s.replace(/(===?\s*)(['"])knovay\.com\2/g, `$1$2${cd}$2`);
    s = s.replace(/\\\.knovay\\\.com\$/g, `\\.${cd.replace(/\./g, '\\.')}$`);
  }
  // Firebase SDK → local stand-in (any version)
  s = s.replace(/https:\/\/www\.gstatic\.com\/firebasejs\/(?:[0-9.]+\/)?/g, `${map['knovay.com'].origin}/__staging/firebase/`);
  // a plain-http local copy cannot upgrade its own requests to https
  if (map['knovay.com'].origin.startsWith('http:')) s = s.replace(/;\s*upgrade-insecure-requests/g, '');
  if (html) {
    // AdSense: loader script, ad slots and their push() calls
    s = s.replace(/<script[^>]*pagead2\.googlesyndication\.com[^>]*><\/script>\s*/g, '');
    s = s.replace(/<ins class="adsbygoogle"[\s\S]*?<\/ins>\s*/g, '');
    s = s.replace(/<script>\s*\(adsbygoogle\s*=\s*window\.adsbygoogle\s*\|\|\s*\[\]\)\.push\(\{\}\);\s*<\/script>\s*/g, '');
    s = s.replace(/<meta name="google-adsense-account"[^>]*>\s*/g, '');
    // never indexable; marked as staging for scripts (kv-feedback keeps submissions local) and for people
    s = s.replace(/<meta name="robots"[^>]*>\s*/gi, '');
    s = s.replace(/<head([^>]*)>/i, '<head$1>\n<meta name="robots" content="noindex, nofollow">');
    s = s.replace(/<html(?![^>]*data-kv-env)([^>]*)>/i, '<html$1 data-kv-env="staging">');
    if (/<\/body>/i.test(s)) s = s.replace(/<\/body>(?![\s\S]*<\/body>)/i, `${BADGE}</body>`);
  }
  if (/robots\.txt$/.test(file)) s = 'User-agent: *\nDisallow: /\n';
  return s;
}
const BADGE = '<div id="kv-staging-badge" role="note" style="position:fixed;left:8px;bottom:8px;z-index:2147483646;background:#7a1f1f;color:#fff;font:600 12px/1.2 system-ui,sans-serif;padding:5px 8px;border-radius:4px;pointer-events:none;opacity:.92">Staging copy · test data only</div>';

// Like GitHub Pages: unless the site has .nojekyll, Jekyll leaves out names starting with "_" (so staging does too).
function copySite(src, dst, map, jekyll = !fs.existsSync(path.join(src, '.nojekyll'))) {
  let files = 0;
  for (const e of fs.readdirSync(src, { withFileTypes: true })) {
    if (SKIP.has(e.name) || (e.name.startsWith('.') && e.name !== '.well-known')) continue;
    if (jekyll && e.name.startsWith('_')) continue;
    const a = path.join(src, e.name), b = path.join(dst, e.name);
    if (e.isDirectory()) { fs.mkdirSync(b, { recursive: true }); files += copySite(a, b, map, jekyll); continue; }
    if (/^sitemap.*\.xml$/.test(e.name) || e.name === 'CNAME' || e.name === 'ads.txt') continue;
    if (TEXT.test(e.name)) fs.writeFileSync(b, rewrite(fs.readFileSync(a, 'utf8'), map, { html: /\.html?$/i.test(e.name), file: e.name }));
    else fs.copyFileSync(a, b);
    files++;
  }
  return files;
}

export function build({ out = path.join(ROOT, '.cache/staging'), map = localMap(+arg('--port', 8080)) } = {}) {
  fs.rmSync(out, { recursive: true, force: true });
  const summary = {};
  for (const [host, src] of Object.entries(SITES)) {
    if (!fs.existsSync(src)) { summary[host] = 'missing checkout'; continue; }
    const dst = path.join(out, host);
    fs.mkdirSync(dst, { recursive: true });
    summary[host] = copySite(src, dst, map) + ' files → ' + map[host].origin;
  }
  const stub = path.join(out, 'knovay.com', '__staging', 'firebase');
  fs.mkdirSync(stub, { recursive: true });
  for (const f of fs.readdirSync(path.join(ROOT, 'tools/staging/firebase-stub'))) fs.copyFileSync(path.join(ROOT, 'tools/staging/firebase-stub', f), path.join(stub, f));
  fs.writeFileSync(path.join(out, 'hosts.json'), JSON.stringify(map, null, 1));
  return summary;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const mapFile = arg('--map');
  const lan = arg('--lan');
  const map = mapFile ? JSON.parse(fs.readFileSync(mapFile, 'utf8')) : lan ? lanMap(lan, +arg('--port', 8080)) : localMap(+arg('--port', 8080));
  for (const h of Object.keys(SITES)) if (!map[h]) { console.error(`--map lacks ${h}`); process.exit(2); }
  const out = path.resolve(arg('--out', path.join(ROOT, '.cache/staging')));
  const summary = build({ out, map });
  for (const [h, s] of Object.entries(summary)) console.log(`${h.padEnd(22)} ${s}`);
  console.log(`staging copy written to ${out}`);
}

// Builds the Calculo 3D device check (dev/device-test/) and a copy of the eight pages of its testing route into one
// folder that can be published as a claude.ai page, so a tester can open it on a phone without a computer.
// Developer only: the output is not committed, and nothing here changes the site.
//
//   node tools/perf/device-check-artifact.mjs <built site with /calculo-3d/ published> <output folder>
//   KIT=3c node tools/perf/device-check-artifact.mjs …   (3C.1: the seven multiple-integral pages, dev/device-test/3c/)
//   KIT=3d node tools/perf/device-check-artifact.mjs …   (3D: the eight vector-calculus pages and three activities)
//   KIT=4a0 node tools/perf/device-check-artifact.mjs …  (4A.0: the testing dashboard, both routes, 18 pages)
//
// The copy holds each route page with every file it loads (styles, fonts, pictures, modules, workers), with the
// site's root-relative addresses made relative, the version queries dropped, and the feedback script left out (it
// writes to the feedback database, which a copy must not do). Links to the other route pages stay inside the copy;
// every other site link goes to https://knovay.com. Left out as well: the three.js backend (only for ?renderer=three,
// which the route does not use) and the site's font files (binary files; the pages fall back to the system fonts
// that kv.css already sizes to match). The device check is told where the pages are through
// window.KV_DEVICE_CHECK_COPY (see device-check.js). It prints the list of files, which must stay under 256.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execSync } from 'node:child_process';

const ROOT = path.resolve(process.argv[2] || '.'), OUT = path.resolve(process.argv[3] || '/tmp/device-check-artifact');
// the device check comes from this checkout; the pages from the built site
const KIT = ['3b', '3c', '3d', '4a0'].includes(process.env.KIT) ? process.env.KIT : '3b';
const HERE = path.dirname(fileURLToPath(import.meta.url));
const DC = path.resolve(HERE, KIT === '3b' ? '../../dev/device-test' : `../../dev/device-test/${KIT}`);
const SCRIPT = KIT === '3b' ? 'device-check.js' : KIT === '4a0' ? 'dashboard.js' : `device-check-${KIT}.js`;
const COUNT = { '3b': 8, '3c': 7, '3d': 11, '4a0': 18 }[KIT];
const WORD = { '3b': 'eight', '3c': 'seven', '3d': 'eleven', '4a0': 'eighteen' }[KIT];
// 4A.0 keeps its route in the shared engine module rather than in the page's own script.
const LIB = path.resolve(HERE, '../../dev/device-test/lib');
const dcJs = KIT === '4a0' ? fs.readFileSync(path.join(LIB, 'engine.js'), 'utf8') : fs.readFileSync(path.join(DC, SCRIPT), 'utf8');
// the route, read from the device check itself
const PAGES = [...dcJs.matchAll(/slug: '([a-z0-9-]+)', title: '[^']*', kind: '(explorer|activity)'/g)].map((m) => `${m[2] === 'activity' ? 'learn' : 'calculo-3d'}/${m[1]}`);
if (PAGES.length !== COUNT) throw new Error(`expected the ${COUNT} route pages in ${SCRIPT}, found ${PAGES.length}`);
for (const p of PAGES) if (!fs.existsSync(path.join(ROOT, p, 'index.html'))) throw new Error(`${p}/index.html is not in ${ROOT}: build the release candidate (Calculo 3D public) first`);
// activities load their simulation by name; only these three are needed
const SIMS = PAGES.filter((p) => p.startsWith('learn/')).map((p) => fs.readFileSync(path.join(ROOT, p, 'index.html'), 'utf8').match(/"sim":"([a-z0-9-]+)"/)[1]);
const DROP = /<script[^>]*src="\/assets\/kv\/kv-feedback\.js[^"]*"[^>]*><\/script>\s*|<link rel="preload" href="\/assets\/kv\/fonts\/[^"]*"[^>]*>\s*/g;
const SKIP = [/^assets\/kv\/view3d\/backend-three\.js$/, /^assets\/kv\/fonts\//];

const files = new Map(); // path in the copy -> contents
const todo = [];
const rel = (from, to) => { const r = path.posix.relative(path.posix.dirname(from), to); return r || path.posix.basename(to); };
const isFile = (p) => fs.existsSync(path.join(ROOT, p)) && fs.statSync(path.join(ROOT, p)).isFile();
function need(p, why) {
  p = path.posix.normalize(p);
  if (SKIP.some((re) => re.test(p))) return;
  if (files.has(p) || todo.includes(p)) return;
  if (!isFile(p)) throw new Error(`${p} (needed by ${why}) is not a file in ${ROOT}`);
  todo.push(p);
}
const split = (u) => { const m = u.match(/^([^?#]*)(\?[^#]*)?(#.*)?$/); return { p: m[1], hash: m[3] || '' }; };

function html(page) {
  const me = `${page}/index.html`;
  let s = fs.readFileSync(path.join(ROOT, me), 'utf8').replace(DROP, '');
  s = s.replace(/<([a-z]+)\b([^>]*)>/gi, (tag, name, attrs) => tag.replace(/\b(src|href)="([^"]*)"/g, (a, k, u) => {
    const { p, hash } = split(u);
    const site = u.startsWith('/') && !u.startsWith('//') ? p : u.startsWith('https://knovay.com/') ? p.slice('https://knovay.com'.length) : null;
    if (site == null) return a;
    const target = site.replace(/^\//, ''), dir = target.replace(/\/$/, '');
    if (name.toLowerCase() !== 'a' && isFile(target)) { need(target, me); return `${k}="${rel(me, target)}"`; }
    if (PAGES.includes(dir)) return `${k}="${rel(me, `${dir}/index.html`)}${hash}"`;
    return `${k}="https://knovay.com${site}${hash}"`;
  }));
  if (/="\/[^/]/.test(s.replace(/<script type="application\/ld\+json">[\s\S]*?<\/script>/g, ''))) console.warn(`note: ${me} still has a root-relative address`);
  files.set(me, s);
}
function css(p) {
  const s = fs.readFileSync(path.join(ROOT, p), 'utf8').replace(/@font-face\s*\{[^}]*url\(\s*["']?fonts\/[^}]*\}\s*/g, '');
  for (const m of s.matchAll(/url\(\s*["']?([^"')]+)["']?\s*\)|@import\s+["']([^"']+)["']/g)) {
    const u = m[1] || m[2]; if (/^(data:|https?:|#)/.test(u)) continue;
    if (u.startsWith('/')) throw new Error(`${p}: root-relative ${u}`);
    need(path.posix.join(path.posix.dirname(p), split(u).p), p);
  }
  files.set(p, s);
}
function js(p) {
  const s = fs.readFileSync(path.join(ROOT, p), 'utf8');
  const specs = [
    ...[...s.matchAll(/\bfrom\s*['"]([^'"]+)['"]/g)].map((m) => [m[1], 'static']),
    ...[...s.matchAll(/\bimport\s*['"]([^'"]+)['"]/g)].map((m) => [m[1], 'static']),
    ...[...s.matchAll(/\bimport\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => [m[1], 'dynamic']),
    ...[...s.matchAll(/new URL\(\s*['"]([^'"]+)['"]\s*,\s*import\.meta\.url/g)].map((m) => [m[1], 'url']),
  ];
  for (const [u, how] of specs) {
    if (!u.startsWith('.')) { if (u.startsWith('/')) throw new Error(`${p}: root-relative import ${u}`); continue; }
    const t = path.posix.join(path.posix.dirname(p), u);
    // the lesson runtime names every simulation; the copy needs only the activities' own
    if (how === 'dynamic' && /\/learn\/sims\/[^/]+\.js$/.test(t) && !SIMS.includes(path.posix.basename(t, '.js'))) continue;
    need(t, p);
  }
  if (/`\.\/sims\/\$\{/.test(s)) for (const sim of SIMS) need(path.posix.join(path.posix.dirname(p), `sims/${sim}.js`), p);
  files.set(p, s);
}

for (const p of PAGES) html(p);
while (todo.length) {
  const p = todo.shift();
  if (p.endsWith('.css')) css(p); else if (p.endsWith('.js') || p.endsWith('.mjs')) js(p); else files.set(p, fs.readFileSync(path.join(ROOT, p)));
}

// the device check itself, at the top of the copy
let commit = 'unknown';
try { commit = execSync('git rev-parse --short HEAD', { cwd: ROOT }).toString().trim(); } catch (e) { /* not a checkout */ }
let page = fs.readFileSync(path.join(DC, 'index.html'), 'utf8');
const swap = (a, b) => { if (!page.includes(a)) throw new Error(`device-test/index.html no longer contains: ${a.slice(0, 60)}`); page = page.replace(a, b); };
if (KIT === '4a0') {
  swap('<title>Knovay testing dashboard — everything outstanding from 3C and 3D</title>',
    '<title>Knovay testing dashboard</title>\n<meta name="claude:search" content="One page for the testing still outstanding on Knovay\u2019s Calculo 3D lab: it measures eighteen multiple-integral and vector-calculus pages on a real phone, tablet or computer, asks the thirty-eight questions only a person can answer, carries the mathematical review worksheet and a screen-reader checklist, and exports the results as text or JSON.">');
  swap('<script type="module" src="./dashboard.js"></script>',
    `<script>window.KV_DEVICE_CHECK_COPY = { lab: 'calculo-3d/', learn: 'learn/', config: '${process.env.KV_LABEL || '4A.0 hardening'} ${commit}, local test copy' };</script>
<script type="module" src="./dashboard.js"></script>`);
  swap('<p><b>Nothing here is sent anywhere.</b>', `<p><b>This is a test copy.</b> It holds the eighteen pages of both testing routes as they are
in the build it was made from (commit <code>${commit}</code>). Because these pages run in a test copy, times
and behaviour can differ a little from the real site; the site\u2019s own fonts and its feedback button are left out,
so the pages use this device\u2019s fonts instead.</p>
<p><b>Nothing here is sent anywhere.</b>`);
} else if (KIT === '3d') swap('<title>Calculo 3D device check: vector calculus (3D)</title>', '<title>Calculo 3D device test: vector calculus (3D)</title>\n<meta name="claude:search" content="A checklist page for trying the eight vector-calculus explorers and three guided activities of the Calculo 3D release candidate on a real phone, tablet or computer.">');
else if (KIT === '3c') swap('<title>Calculo 3D device check: multiple integrals (3C.1)</title>', '<title>Calculo 3D device test: multiple integrals (3C.1)</title>\n<meta name="claude:search" content="A checklist page for trying the seven multiple-integral pages of the Calculo 3D release candidate on a real phone, tablet or computer.">');
else swap('<title>Calculo 3D device check</title>', `<title>Calculo 3D device test</title>
<meta name="claude:search" content="A checklist page for trying the Calculo 3D public beta on a real phone, tablet or computer. It describes the device, opens eight multivariable-calculus pages in a frame and times how they draw and respond, then asks the tester to try each page by hand and gives a summary to copy or save. Also called a device test or compatibility check.">`);
// the 3B/3C/3D kits share one page shape; 4A.0's dashboard has its own, handled above
if (KIT !== '4a0') {
  swap('<p class="muted">Nothing on this page is sent anywhere by itself.', `<p class="warn"><b>This is a copy running inside claude.ai.</b> It holds the ${WORD} pages of the testing route as
  they are in the build it was made from (commit <code>${commit}</code>). Because the pages run inside this claude.ai
  page, times and behaviour can differ a little from the real site. The site's
  own fonts and its feedback button are left out of this copy: the pages use this device's fonts instead.</p>
  <p class="muted">Nothing on this page is sent anywhere by itself.`);
  swap('Open each page with its link (it opens in a new tab), try what it says, come back to this tab and answer.',
    'Open each page with its button (it opens under its item, on this page), try what it says, close it, and answer.');
  swap((KIT === '3b' ? /<p class="muted">The older library comparison[^\n]*\n/ : /<p class="muted">The 3B\.1 check[^\n]*\n/).exec(page)[0], '');
  swap(`<script type="module" src="${SCRIPT}"></script>`, `<script>window.KV_DEVICE_CHECK_COPY = { lab: 'calculo-3d/', learn: 'learn/', config: '${process.env.KV_LABEL || { '3b': 'public beta, release candidate', '3c': '3C.1 release candidate', '3d': 'Milestone 3D release candidate' }[KIT]} ${commit}, a copy on claude.ai' };</script>
  <script type="module" src="${SCRIPT}"></script>`);
}

files.set('index.html', page);
if (KIT === '4a0') {
  // the dashboard, its shared engine and the worksheet data. The copy is flat, so the page's own import of
  // ../lib/ becomes ./lib/; runner.js's import of ./engine.js is already right inside that folder.
  files.set(SCRIPT, fs.readFileSync(path.join(DC, SCRIPT), 'utf8').replace(/(['"])\.\.\/lib\//g, '$1./lib/'));
  for (const f of ['engine.js', 'runner.js']) files.set(`lib/${f}`, fs.readFileSync(path.join(LIB, f), 'utf8'));
  files.set('worksheet.json', fs.readFileSync(path.join(DC, 'worksheet.json'), 'utf8'));
} else files.set(SCRIPT, dcJs);

fs.rmSync(OUT, { recursive: true, force: true });
let bytes = 0;
for (const [p, c] of files) { const f = path.join(OUT, p); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, c); bytes += Buffer.byteLength(c); }
const list = [...files.keys()].sort();
fs.writeFileSync(path.join(OUT, '..', `${path.basename(OUT)}.files.json`), JSON.stringify(list.map((p) => ({ as: p, path: path.join(OUT, p) })), null, 1));
console.log(`${list.length} files, ${(bytes / 1024).toFixed(0)} KB, from ${ROOT} at ${commit}, into ${OUT}`);
if (list.length > 256) console.warn('more than 256 files: publish in two calls');

#!/usr/bin/env node
// UIL Practice: re-apply Knovay's changes to the pages that build_web.py generates.
//
// UIL Practice's pages are written by build_web.py, which is not in any Knovay repository. Knovay 2.0 changed some of
// those generated pages directly (Milestone 1.6: the layout-shift fixes marked "kv-cls", and the "About Knovay" link in
// the start page's footer). Regenerating the site with an unchanged build_web.py would silently remove them. Run this
// script after every regeneration; it puts them back, and changes nothing when they are already there.
//
//   node tools/uil/postgen.mjs [path/to/uil]           apply (default ../uil, next to this repository)
//   node tools/uil/postgen.mjs [path/to/uil] --check   report only; exit 1 if anything is missing or out of date
//   add --static to skip the one step that needs a browser (the start page's first-paint cards are then only checked
//   for presence, not compared with what the page draws)
//
// The first-paint copy of the start page's cards is taken from the page itself: the page is opened in headless Chrome
// with empty storage (a new visitor) and the markup its own render() draws is copied into the HTML. It therefore
// follows whatever build_web.py generates. Needs `npm ci` here and Chrome (`npx playwright install chrome`, or set
// CHROME_PATH). Procedure and background: docs/m1.6/uil-cls.md, "Regenerating UIL Practice".

import { readFileSync, writeFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, resolve, dirname, extname } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const args = process.argv.slice(2);
const CHECK = args.includes('--check'), STATIC = args.includes('--static');
const UIL = resolve(args.find((a) => !a.startsWith('--')) || join(here, '..', '..', '..', 'uil'));
if (!existsSync(join(UIL, 'index.html')) || !existsSync(join(UIL, 'knovay'))) { console.error(`postgen: ${UIL} does not look like the uil repository`); process.exit(2); }

/* ---------------------------------------------------------------- the changes, exactly as in the M1.6 pages */
const STYLE = '/*kv-cls (Knovay 2.0 M1.6): the contest bar is a flex row from the first paint, so the icons and account button added later by script do not push the page down; main keeps a screen\'s height so the footer does not jump when the practice view is drawn*/nav.contests{display:flex;align-items:stretch}nav.contests .wrap{flex:1;min-width:0}main.band{min-height:calc(100vh - 44px)}';
// Hashes that open each contest page's guide view, as that page's route() decides. A page that build_web.py adds
// later gets ["#test-guide"] and a warning to check its router.
// The 36 contest pages of M1.6 (pages that set window.UIL_PAGE).
const KNOWN = 'accounting aplus-art aplus-calculator-applications aplus-chess-puzzle aplus-creative-writing aplus-dictionary-skills aplus-editorial-writing aplus-impromptu-speaking aplus-listening aplus-maps-graphs-charts aplus-mathematics aplus-modern-oratory aplus-music-memory aplus-number-sense aplus-oral-reading aplus-ready-writing aplus-science aplus-social-studies aplus-spelling aplus-storytelling calculator-applications computer-science-programming computer-science copy-editing current-issues-events editorial-writing feature-writing headline-writing literary-criticism mathematics news-writing number-sense ready-writing science social-studies spelling-vocabulary'.split(' ');
const GUIDE = {
  'aplus-music-memory': ['#test-guide', '#list'],
  'aplus-number-sense': ['#test-guide', '#shortcuts'],
  'number-sense': ['#test-guide', '#shortcuts'],
  'social-studies': ['#test-guide', '#terms-2026-27'],
};
const viewScript = (g) => `<script>/*kv-cls view*/(function(h){var g=${JSON.stringify(g)},v=g.indexOf(h)>=0?"guide":(h===""||h==="#")?"home":"";if(v)document.body.dataset.v=v})(location.hash)</script>`;
const CARDS_NOTE = '<!--kv-cls: a first-paint copy of the cards that the script below draws for a new visitor; the script redraws them with your progress-->';
const LEVEL = '<script>/*kv-cls level*/(function(){var h=location.hash,lv=h==="#grades-2-8"?"ap":h==="#high-school"?"hs":null;try{lv=lv||localStorage.getItem("uil-level")}catch(e){}if(lv!=="ap")return;var t=document.getElementById("tab-ap");if(!t||t.hidden)return;document.getElementById("high-school").hidden=true;document.getElementById("grades-2-8").hidden=false;document.getElementById("tab-hs").setAttribute("aria-selected","false");t.setAttribute("aria-selected","true")})()</script>';
const OFFLINE_EMPTY = '<section class="offline" id="offline" aria-labelledby="offH"></section>';
const OFFLINE_BOX = '<section class="offline" id="offline" aria-labelledby="offH"><details class="off-box"><summary><h2 id="offH">Practice offline</h2><span class="off-sum">Save contests to use with no connection</span></summary><p class="off-note">Loading…</p></details></section>';
const ABOUT_LINK = '<a href="https://knovay.com/about/">About Knovay</a>, ';
const LABS_RULE = '    /* the contest bar is a flex row before the gear and search icons go in (uil-sync.js sets the same rule, but later) */\n    + "nav.contests{display:flex;align-items:stretch}nav.contests .wrap{flex:1;min-width:0}"\n';
const LABS_AT = '    /* nothing floats over a timed mock test */\n';
const OFF_OLD = `    if (!list) { root.innerHTML = '<h2 id="offH">Practice offline</h2><p class="off-note">Loading…</p>'; return; }\n`;
const OFF_NEW = `    /* while offline.json loads: the same closed box as the finished one (and as the page's own placeholder), so nothing below it moves */\n    if (!list) { root.innerHTML = '<details class="off-box"><summary><h2 id="offH">Practice offline</h2><span class="off-sum">Save contests to use with no connection</span></summary><p class="off-note">Loading…</p></details>'; return; }\n`;

/* ---------------------------------------------------------------- pages */
const pages = ['index.html', ...readdirSync(UIL).filter((d) => !d.startsWith('.') && statSync(join(UIL, d)).isDirectory() && existsSync(join(UIL, d, 'index.html'))).map((d) => `${d}/index.html`)]
  .filter((f) => readFileSync(join(UIL, f), 'utf8').includes('<nav class="contests"'));
const isContest = (s) => /\bUIL_PAGE\s*=/.test(s);

const report = [], warnings = [];
let changed = 0;
const note = (file, what, state) => report.push({ file, what, state });
function save(file, before, after) { if (after !== before) { changed++; if (!CHECK) writeFileSync(join(UIL, file), after); } }

for (const f of pages) {
  const before = readFileSync(join(UIL, f), 'utf8');
  let s = before;
  // 1. contest bar flex + main height: appended to the inline style that closes the <head>
  if (s.includes(STYLE)) note(f, 'style', 'ok');
  else {
    const head = s.indexOf('</head>'), at = s.lastIndexOf('</style>', head);
    if (head < 0 || at < 0) { note(f, 'style', 'CANNOT PLACE (no inline <style> in <head>)'); }
    else { s = s.slice(0, at) + STYLE + s.slice(at); note(f, 'style', 'added'); }
  }
  // 2. starting view on contest pages, right after <body>
  if (isContest(s)) {
    const key = f.split('/')[0];
    if (!KNOWN.includes(key)) warnings.push(`${f}: a contest page that was not there in M1.6; check that its router opens the guide only for #test-guide (else add it to GUIDE in this script)`);
    const g = GUIDE[key] || ['#test-guide'];
    const rest = s.replace(/<script>\/\*kv-cls view\*\/[^<]*<\/script>/, '');
    for (const h of g) if (!rest.includes(`'${h}'`) && !rest.includes(`"${h}"`)) warnings.push(`${f}: ${h} opens the guide in the view script but the page's own script no longer mentions it; check GUIDE`);
    const want = viewScript(g), have = s.match(/<script>\/\*kv-cls view\*\/[^<]*<\/script>\n?/);
    if (have && have[0].trim() === want) note(f, 'view', 'ok');
    else {
      if (have) s = s.replace(have[0], '');
      const b = s.match(/<body[^>]*>\n?/);
      if (!b) note(f, 'view', 'CANNOT PLACE (no <body>)');
      else { const i = b.index + b[0].length; s = s.slice(0, i) + (b[0].endsWith('\n') ? '' : '\n') + want + '\n' + s.slice(i); note(f, 'view', have ? 'updated' : 'added'); }
    }
  }
  save(f, before, s);
}

/* ---------------------------------------------------------------- the start page */
{
  const f = 'index.html', before = readFileSync(join(UIL, f), 'utf8');
  let s = before;
  if (s.includes(LEVEL)) note(f, 'level', 'ok');
  else if (s.includes(OFFLINE_EMPTY) || s.includes(OFFLINE_BOX)) { const at = s.indexOf('<section class="offline" id="offline"'); s = s.slice(0, at) + LEVEL + '\n    ' + s.slice(at); note(f, 'level', 'added'); }
  else note(f, 'level', 'CANNOT PLACE (offline section not found)');
  if (s.includes(OFFLINE_BOX)) note(f, 'offline placeholder', 'ok');
  else if (s.includes(OFFLINE_EMPTY)) { s = s.replace(OFFLINE_EMPTY, OFFLINE_BOX); note(f, 'offline placeholder', 'added'); }
  else note(f, 'offline placeholder', 'CANNOT PLACE (offline section changed)');
  if (s.includes(ABOUT_LINK)) note(f, 'footer About link', 'ok');
  else {
    const at = s.indexOf('<a href="https://knovay.com/privacy.html">Privacy</a>', s.indexOf('Part of the Knovay learning labs'));
    if (at < 0) note(f, 'footer About link', 'CANNOT PLACE (footer changed)');
    else { s = s.slice(0, at) + ABOUT_LINK + s.slice(at); note(f, 'footer About link', 'added'); }
  }
  // first-paint cards
  const grid = (id) => { const m = s.match(new RegExp(`<div class="grid" id="${id}">([\\s\\S]*?)</div>\\n(?=\\s*</section>)`)); return m; };
  const drawn = STATIC ? null : await drawCards(f, s);
  for (const id of ['cards', 'cards-ap']) {
    const m = grid(id);
    if (!m) { note(f, `#${id} first paint`, 'CANNOT PLACE (grid not found)'); continue; }
    const cur = m[1];
    if (STATIC) { note(f, `#${id} first paint`, cur.startsWith(CARDS_NOTE) && /<article class="contest"/.test(cur) ? 'ok (present; not compared)' : 'MISSING (run without --static to add it)'); continue; }
    const want = CARDS_NOTE + drawn[id];
    if (cur === want) note(f, `#${id} first paint`, 'ok');
    else { s = s.replace(m[0], `<div class="grid" id="${id}">${want}</div>\n`); note(f, `#${id} first paint`, cur ? 'updated' : 'added'); }
  }
  save(f, before, s);
}

/* ---------------------------------------------------------------- the two shared scripts */
for (const [f, ok, fix] of [
  ['knovay/uil-labs.js', (s) => s.includes(LABS_RULE), (s) => s.includes(LABS_AT) ? s.replace(LABS_AT, LABS_AT + LABS_RULE) : null],
  ['knovay/uil-offline.js', (s) => s.includes(OFF_NEW), (s) => s.includes(OFF_OLD) ? s.replace(OFF_OLD, OFF_NEW) : null],
]) {
  const before = readFileSync(join(UIL, f), 'utf8');
  if (ok(before)) { note(f, 'kv-cls', 'ok'); continue; }
  const after = fix(before);
  if (after == null) note(f, 'kv-cls', 'CANNOT PLACE (file changed)'); else { note(f, 'kv-cls', 'added'); save(f, before, after); }
}
// Earlier Knovay 2.0 changes in the shared scripts. They are not generated pages, but if build_web.py also writes
// these files it would undo them; this only reports it (restore them with git, see the docs).
for (const [f, marker, what] of [
  ['knovay/uil-labs.js', 'name:"Search all labs"', 'labs strip: "Search all labs" (M1)'],
  ['knovay/uil-labs.js', 'You appear to be offline, so nothing was sent.', 'report widget: offline message (M1.5)'],
  ['knovay/uil-firebase.js', 'String(payload.message || "").slice(0, 5000)', 'report fields clamped to the rules\' limits (M1.5)'],
]) note(f, what, readFileSync(join(UIL, f), 'utf8').includes(marker) ? 'ok' : 'MISSING (restore from git; not re-applied by this script)');

/* ---------------------------------------------------------------- report */
const bad = report.filter((r) => !r.state.startsWith('ok'));
const byState = report.reduce((a, r) => ((a[r.state.split(' ')[0]] = (a[r.state.split(' ')[0]] || 0) + 1), a), {});
console.log(`UIL post-generation (${CHECK ? 'check' : 'apply'}), ${pages.length} pages in ${UIL}: ${JSON.stringify(byState)}`);
for (const r of bad) console.log(`  ${r.file}: ${r.what}: ${r.state}`);
for (const w of warnings) console.log(`  warning: ${w}`);
if (CHECK) process.exit(bad.length ? 1 : 0);
if (bad.some((r) => /CANNOT|MISSING/.test(r.state))) { console.log('Some changes could not be placed automatically: see docs/m1.6/uil-cls.md.'); process.exit(1); }
console.log(changed ? `${changed} file(s) written. Run the checks: node tools/uil/postgen.mjs --check, then npm test and npx playwright test tests/e2e/uil.spec.mjs` : 'Nothing to change.');

/* ---------------------------------------------------------------- browser: what the start page draws for a new visitor */
async function drawCards(file, html) {
  let chromium;
  try { ({ chromium } = await import('@playwright/test')); } catch (e) { console.error('postgen: Playwright is not installed here (run npm ci), or use --static'); process.exit(2); }
  const launch = process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : { channel: 'chrome' };
  const browser = await chromium.launch({ ...launch, args: ['--no-proxy-server'] });
  try {
    const ctx = await browser.newContext({ serviceWorkers: 'block' });
    const TYPES = { '.html': 'text/html', '.js': 'text/javascript', '.json': 'application/json', '.css': 'text/css', '.svg': 'image/svg+xml', '.png': 'image/png', '.webmanifest': 'application/manifest+json' };
    await ctx.route('**/*', (route) => {
      const u = new URL(route.request().url());
      if (u.hostname !== 'uil.knovay.com') return route.fulfill({ status: 204, body: '' });   // nothing leaves the machine
      let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
      if (p === '/' + file) return route.fulfill({ contentType: 'text/html', body: html });
      const fp = join(UIL, p);
      if (!fp.startsWith(UIL) || !existsSync(fp)) return route.fulfill({ status: 404, body: '' });
      return route.fulfill({ contentType: TYPES[extname(fp)] || 'application/octet-stream', body: readFileSync(fp) });
    });
    const page = await ctx.newPage();
    await page.goto('https://uil.knovay.com/', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('#cards article.contest'));
    return await page.evaluate(() => ({ cards: document.getElementById('cards').innerHTML, 'cards-ap': document.getElementById('cards-ap').innerHTML }));
  } finally { await browser.close(); }
}

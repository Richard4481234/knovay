// One-step, idempotent patch that adds "Search all labs" (https://knovay.com/explore/) to the shared
// navigation of every Knovay product, so the new global search is one click away everywhere:
//   - GeoProof, Physica, Calculo: the static "Knovay labs" strip at the top of every page
//   - UIL Practice and Math Games: the floating "Labs" switcher (uil-labs.js, games-labs.js)
// It changes nothing else. Run again and it reports 0 changes.
// Usage: node tools/patch-product-nav.mjs [--repos ..] [--dry-run]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const REPOS = path.resolve(arg('--repos', path.join(ROOT, '..')));
const DRY = process.argv.includes('--dry-run');
const URL = 'https://knovay.com/explore/';

export const STRIP_ITEM = `<li><a href="${URL}"><span class="kv-l">Search all labs</span><span class="kv-s">Search</span></a></li>`;
export const SWITCHER_ITEM = `    { href:"${URL}", name:"Search all labs", ic:"<svg viewBox='0 0 64 64' width='24' height='24' aria-hidden='true' style='display:block'><rect width='64' height='64' rx='14' fill='#12305A'/><circle cx='28' cy='28' r='12' fill='none' stroke='#fff' stroke-width='5'/><path d='M37 37 L48 48' stroke='#F2B632' stroke-width='6' stroke-linecap='round'/></svg>", col:"#12305a", tint:"transparent" },`;

// Insert the strip item as the last <li> of the first <nav class="kv-strip"> … </ul>, and give the
// Knovay home link an accessible name (on phones its text is hidden, leaving an unnamed link).
const HOME = '<a class="kv-strip-home" href="https://knovay.com/">';
const HOME_NAMED = '<a class="kv-strip-home" href="https://knovay.com/" aria-label="Knovay home">';
export function patchStrip(html) {
  const start = html.indexOf('<nav class="kv-strip"');
  if (start < 0) return null;
  let out = html;
  if (!out.includes(`href="${URL}"><span class="kv-l">Search all labs`)) {
    const end = out.indexOf('</ul>', start);
    if (end < 0 || end > out.indexOf('</nav>', start)) return null;
    out = out.slice(0, end) + STRIP_ITEM + out.slice(end);
  }
  const h = out.indexOf(HOME, start);
  if (h >= 0 && h < out.indexOf('</nav>', start)) out = out.slice(0, h) + HOME_NAMED + out.slice(h + HOME.length);
  return out === html ? null : out;
}
// Insert the switcher entry right after the Math Games entry in a LINKS array.
export function patchSwitcher(js) {
  if (js.includes(`href:"${URL}"`)) return null;
  const re = /^(\s*\{ href:"https:\/\/knovay\.com\/games\/",[^\n]*\},?)\n(\s*\];)/m;
  if (!re.test(js)) return null;
  return js.replace(re, (m, games, close) => `${games.endsWith(',') ? games : games + ','}\n${SWITCHER_ITEM.replace(/,$/, '')}\n${close}`);
}

function main() {
  let changed = 0, files = 0;
  const write = (fp, s) => { changed++; if (!DRY) fs.writeFileSync(fp, s); };
  for (const repo of ['geoproof', 'physica', 'calculo']) {
    const dir = path.join(REPOS, repo);
    if (!fs.existsSync(dir)) { console.warn(`skip ${repo}: not found at ${dir}`); continue; }
    for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.html'))) {
      const fp = path.join(dir, f), s = fs.readFileSync(fp, 'utf8'); files++;
      const out = patchStrip(s); if (out) write(fp, out);
    }
  }
  for (const rel of ['uil/knovay/uil-labs.js', path.join(path.basename(ROOT), 'games/lab/games-labs.js')]) {
    const fp = path.join(REPOS, rel); if (!fs.existsSync(fp)) { console.warn(`skip ${rel}`); continue; }
    files++; const out = patchSwitcher(fs.readFileSync(fp, 'utf8')); if (out) write(fp, out);
  }
  console.log(`${DRY ? 'would change' : 'changed'} ${changed} of ${files} files`);
}
if (process.argv[1] === fileURLToPath(import.meta.url)) main();

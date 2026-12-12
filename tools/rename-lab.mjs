// Release option (brief §3): publish the linear algebra lab under another public name, for example the descriptive
// "Knovay Linear Algebra Lab" if the trademark review of "Linearia" is not finished. Every URL stays the same
// (/linear-algebra/ and each explorer); only words change. Nothing is registered anywhere.
//
//   node tools/rename-lab.mjs --name "Knovay Linear Algebra Lab" --menu "Linear Algebra Lab" --short "Lin. Algebra" \
//        --sentence "the Knovay Linear Algebra Lab" [--from Linearia] [--repos ..] [--dry-run]
//   then: node tools/build.mjs && npm run nav:sync && npm test && npx playwright test
//
// --name      the product name (hub title, page eyebrows, page titles)
// --menu      the label in menus: the Labs menu, footer, homepage panel, the lab strip and the five lab switchers
// --short     the strip's label on phones (the strip has little room; leave it out to use --menu)
// --sentence  the name inside a sentence ("the Knovay Linear Algebra Lab is in public beta"); default: --name
// --repos     the folder holding the geoproof, physica, calculo and uil checkouts (default: next to knovay)
// What changes: content/linear-algebra/lab.json, data/curation.json, shared/kv-strip/strip.html,
// games/lab/games-labs.js and the four labs' switchers. Lesson and explorer texts do not name the lab.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const arg = (k, d) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : d; };
const NAME = arg('--name'), MENU = arg('--menu', NAME), SHORT = arg('--short', null), FROM = arg('--from', 'Linearia');
const SENT = arg('--sentence', NAME), REPOS = path.resolve(arg('--repos', path.join(ROOT, '..'))), DRY = process.argv.includes('--dry-run');
if (!NAME) { console.error('usage: node tools/rename-lab.mjs --name "<public name>" [--menu "<menu label>"] [--short "<phone label>"] [--sentence "<in a sentence>"]'); process.exit(2); }
const cap = (s) => s[0].toUpperCase() + s.slice(1);
const changed = [];
function edit(file, fn) {
  if (!fs.existsSync(file)) { console.log(`skip (not found): ${path.relative(REPOS, file)}`); return; }
  const before = fs.readFileSync(file, 'utf8'), after = fn(before);
  if (after === before) { console.log(`unchanged: ${path.relative(REPOS, file)}`); return; }
  if (!DRY) fs.writeFileSync(file, after);
  changed.push(path.relative(REPOS, file));
}
// sentence forms: "Linearia is …" at the start of a sentence, "… Linearia …" inside one
const inText = (t) => t.replace(new RegExp(`(^|[.:!?]\\s+)${FROM}\\b`, 'g'), (m, p) => p + cap(SENT)).replace(new RegExp(`\\b${FROM}\\b`, 'g'), SENT);

edit(path.join(ROOT, 'content/linear-algebra/lab.json'), (s) => {
  const j = JSON.parse(s);
  j.name = NAME; j.menuName = MENU; j.nameInSentence = SENT;
  for (const k of ['note', 'status', 'intro', 'tagline']) if (typeof j[k] === 'string') j[k] = inText(j[k]);
  return JSON.stringify(j, null, 2) + '\n';
});
edit(path.join(ROOT, 'data/curation.json'), (s) => {
  s = s.replace(new RegExp(`("linear-algebra": \\{ "name": )"${FROM}"`), `$1${JSON.stringify(MENU)}`);
  return s.replace(new RegExp(`${FROM}, Knovay's linear algebra laboratory,`, 'g'), cap(SENT)).replace(new RegExp(`\\b${FROM}\\b`, 'g'), SENT);
});
const stripLabel = SHORT && SHORT !== MENU ? `<span class="kv-l">${MENU}</span><span class="kv-s">${SHORT}</span>` : MENU;
edit(path.join(ROOT, 'shared/kv-strip/strip.html'), (s) => s.replace(`href="https://knovay.com/linear-algebra/">${FROM}</a>`, `href="https://knovay.com/linear-algebra/">${stripLabel}</a>`));
const switcher = (s) => s.replace(`name:"${FROM}"`, `name:${JSON.stringify(MENU)}`).replace(`'${FROM}', '<svg`, `${JSON.stringify(MENU).replace(/^"|"$/g, "'")}, '<svg`).replace(`</span> ${FROM}</a>`, `</span> ${MENU}</a>`);
edit(path.join(ROOT, 'games/lab/games-labs.js'), switcher);
for (const [repo, file] of [['geoproof', 'site-chrome.js'], ['physica', 'physica-app.js'], ['calculo', 'calculo-switcher.js'], ['uil', 'knovay/uil-labs.js']]) edit(path.join(REPOS, repo, file), switcher);
console.log(`${DRY ? 'would change' : 'changed'} ${changed.length} file(s):\n  ${changed.join('\n  ')}`);
console.log('next: node tools/build.mjs && npm run nav:sync && npm run nav:check && npm test && npx playwright test');

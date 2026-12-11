// The "Search all labs" link added to every product's shared navigation.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { patchStrip, patchSwitcher, STRIP_ITEM } from '../../tools/patch-product-nav.mjs';

const SIB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const strip = '<nav class="kv-strip" aria-label="Knovay labs"><div class="kv-strip-in"><a class="kv-strip-home" href="https://knovay.com/">K</a><ul><li><a href="https://knovay.com/games/">Math Games</a></li></ul></div></nav><main><ul><li>x</li></ul></main>';

test('strip patch adds one item at the end of the strip list only, and is idempotent', () => {
  const once = patchStrip(strip);
  assert.ok(once.includes(STRIP_ITEM + '</ul></div></nav>'));
  assert.ok(once.endsWith('<main><ul><li>x</li></ul></main>'));
  assert.ok(once.includes('class="kv-strip-home" href="https://knovay.com/" aria-label="Knovay home"'), 'home link named');
  assert.equal(patchStrip(once), null);
  assert.equal(patchStrip('<main>no strip</main>'), null);
});
test('switcher patch adds the entry after Math Games and keeps the array valid', () => {
  const js = 'var LINKS = [\n    { href:"https://knovay.com/",  name:"Knovay home" },\n    { href:"https://knovay.com/games/",    name:"Math Games", col:"#a63d3d", tint:"transparent" }\n  ];';
  const out = patchSwitcher(js);
  const LINKS = new Function(out + '; return LINKS;')();
  assert.deepEqual(LINKS.map((l) => l.name), ['Knovay home', 'Math Games', 'Search all labs']);
  assert.equal(patchSwitcher(out), null);
});
test('every product page with the labs strip carries exactly one Search all labs link', { skip: !fs.existsSync(path.join(SIB, 'geoproof')) && 'product repos not checked out' }, () => {
  let pages = 0;
  for (const repo of ['geoproof', 'physica', 'calculo']) for (const f of fs.readdirSync(path.join(SIB, repo)).filter((f) => f.endsWith('.html'))) {
    const s = fs.readFileSync(path.join(SIB, repo, f), 'utf8');
    if (!s.includes('<nav class="kv-strip"')) continue;
    pages++;
    assert.equal(s.split('https://knovay.com/explore/').length - 1, 1, `${repo}/${f}`);
    assert.ok(s.includes('aria-label="Knovay home"'), `${repo}/${f}: home link has no accessible name`);
  }
  assert.ok(pages >= 180, `only ${pages} pages had a strip`);
});

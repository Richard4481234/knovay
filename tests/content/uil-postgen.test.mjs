// UIL Practice's generated pages carry Knovay changes that build_web.py does not make (Milestone 1.6 "kv-cls"
// layout-shift fixes and the footer About link). If the site is regenerated and tools/uil/postgen.mjs is not run
// afterwards, they disappear silently; this fails instead. The browser half of the check (the start page's first-paint
// cards equal what the page draws) is in tests/e2e/uil.spec.mjs. Procedure: docs/m1.6/uil-cls.md.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const UIL = path.join(ROOT, '..', 'uil');
const present = fs.existsSync(path.join(UIL, 'index.html'));

test('UIL Practice still has every post-generation change (run tools/uil/postgen.mjs after regenerating)', { skip: !present && 'the uil repository is not next to this one' }, () => {
  let out = '', code = 0;
  try { out = execFileSync(process.execPath, [path.join(ROOT, 'tools/uil/postgen.mjs'), UIL, '--check', '--static'], { encoding: 'utf8' }); }
  catch (e) { out = (e.stdout || '') + (e.stderr || ''); code = e.status; }
  assert.equal(code, 0, 'missing or out-of-date changes:\n' + out);
});

test('the post-generation script is idempotent and changes nothing on the current pages', { skip: !present && 'the uil repository is not next to this one' }, () => {
  // a static apply on a copy of the start page and one contest page must leave both byte-identical
  const tmp = fs.mkdtempSync(path.join(fs.realpathSync(path.join(ROOT, '..')), '.postgen-'));
  try {
    for (const f of ['index.html', 'number-sense/index.html', 'knovay/uil-labs.js', 'knovay/uil-offline.js', 'knovay/uil-firebase.js']) {
      fs.mkdirSync(path.dirname(path.join(tmp, f)), { recursive: true }); fs.copyFileSync(path.join(UIL, f), path.join(tmp, f));
    }
    const before = ['index.html', 'number-sense/index.html'].map((f) => fs.readFileSync(path.join(tmp, f), 'utf8'));
    execFileSync(process.execPath, [path.join(ROOT, 'tools/uil/postgen.mjs'), tmp, '--static'], { encoding: 'utf8' });
    const after = ['index.html', 'number-sense/index.html'].map((f) => fs.readFileSync(path.join(tmp, f), 'utf8'));
    assert.deepEqual(after, before);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
});

// GitHub Pages builds these sites with Jekyll unless a repository has .nojekyll. Jekyll silently leaves out any
// file or folder whose name starts with "_" or "." (and anything in _config.yml's exclude list), so a page that
// links to such a file works locally and breaks in production. This happened once (thumbs/*/_mark.svg, M1.6).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const repos = ['knovay', 'geoproof', 'physica', 'calculo', 'uil'].map((r) => [r, r === 'knovay' ? ROOT : path.join(ROOT, '..', r)]).filter(([, d]) => fs.existsSync(path.join(d, '.git')));

function tracked(dir) {
  try { return execFileSync('git', ['ls-files'], { cwd: dir, encoding: 'utf8', maxBuffer: 64 << 20 }).split('\n').filter(Boolean); }
  catch (e) { return null; }
}
function excluded(dir) {
  const f = path.join(dir, '_config.yml');
  if (!fs.existsSync(f)) return [];
  return [...fs.readFileSync(f, 'utf8').matchAll(/^\s*-\s*([^\s#]+)/gm)].map((m) => m[1]);
}

test('no published file is one that GitHub Pages (Jekyll) would leave out', (t) => {
  for (const [name, dir] of repos) {
    const files = tracked(dir);
    if (!files) return t.skip('git is not available');
    if (fs.existsSync(path.join(dir, '.nojekyll'))) continue;
    const ex = excluded(dir);
    const bad = files.filter((f) => {
      const segs = f.split('/');
      if (ex.includes(segs[0]) || ['.github', '.gitignore', '_config.yml'].includes(segs[0])) return false;
      return segs.some((s) => s.startsWith('_') || s.startsWith('.'));
    });
    assert.deepEqual(bad, [], `${name}: these would not be published by GitHub Pages: rename them, or add .nojekyll`);
  }
});

// Milestone 3A.0: the multi-lab build keeps Linearia's pages byte-identical, and the developer-only Calculo 3D lab
// stays out of everything public.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

const ROOT = new URL('../../', import.meta.url).pathname;
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, p))).digest('hex');

test('Linearia’s pages are byte-identical to Knovay 2.2 (lesson pages: apart from the runtime’s version token)', () => {
  const { files, runtimeTokenNormalised } = JSON.parse(read('tests/fixtures/linearia-2.2-hashes.json'));
  assert.ok(Object.keys(files).length >= 25);
  const norm = (f) => crypto.createHash('sha256').update(read(f).replace(/\/assets\/kv\/learn\/runtime\.js\?v=[0-9a-f]+/g, '/assets/kv/learn/runtime.js?v=RUNTIME')).digest('hex');
  for (const [f, h] of Object.entries(files)) {
    if (runtimeTokenNormalised.files[f]) assert.equal(norm(f), runtimeTokenNormalised.files[f], f);
    else assert.equal(sha(f), h, f);
  }
});

test('Calculo 3D and its reference pages are development-only: dev/, noindex, nowhere public', () => {
  assert.match(read('_config.yml'), /^\s+- dev$/m, 'dev/ is excluded from the deployed site');
  const reg = read('data/registry.json'), sitemap = read('sitemap.xml'), home = read('index.html');
  for (const [dir, label] of [['calculo-3d', /Private preview, not published/], ['calculo-3d-reference', /Developer reference, not published/]]) {
    const lab = JSON.parse(read(`content/${dir}/lab.json`));
    assert.equal(lab.pages.visibility, 'development'); assert.equal(lab.product, 'calculo');
    for (const p of ['', ...lab.explorers.map((e) => `${e.slug}/`)]) {
      const page = read(`dev/${dir}/${p}index.html`);
      assert.match(page, /<meta name="robots" content="noindex/, p);
      assert.match(page, label, p);
    }
    for (const e of lab.explorers) assert.ok(!reg.includes(`${dir}/${e.slug}`) && !reg.includes('dev/calculo-3d'), e.slug);
  }
  // the activities: under dev/learn/, noindex, not in the lesson index
  for (const f of fs.readdirSync(path.join(ROOT, 'content/lessons')).filter((f) => f.endsWith('.json'))) {
    const l = JSON.parse(read(`content/lessons/${f}`)); if (!l.lab) continue;
    const page = read(`dev/learn/${l.id}/index.html`);
    assert.match(page, /<meta name="robots" content="noindex/, l.id); assert.match(page, /Private preview, not published/, l.id);
    assert.ok(!fs.existsSync(path.join(ROOT, `learn/${l.id}/index.html`)), `${l.id} must not be built as a public lesson`);
    assert.ok(!read('learn/index.html').includes(l.id) && !reg.includes(`learn/${l.id}`) && !sitemap.includes(l.id), l.id);
  }
  assert.ok(!sitemap.includes('calculo-3d') && !sitemap.includes('/dev/'));
  // no public page links to the developer lab
  const publicHtml = [];
  const walk = (d) => { for (const f of fs.readdirSync(path.join(ROOT, d))) { const p = path.join(d, f); if (['node_modules', 'dev', 'tests', 'docs', 'tools', '.git', 'content', 'test-results', 'playwright-report'].includes(f)) continue; const st = fs.statSync(path.join(ROOT, p)); if (st.isDirectory()) walk(p); else if (f.endsWith('.html')) publicHtml.push(p); } };
  walk('.');
  assert.ok(publicHtml.length > 50);
  for (const p of publicHtml) assert.ok(!/\/dev\/calculo-3d|calculo-3d\//.test(read(p)), p);
  assert.ok(!home.includes('Calculo 3D'));
});

test('the vendored WebGL libraries match their recorded hashes and carry their licences', () => {
  const readme = read('assets/kv/vendor/README.md');
  for (const f of ['ogl/ogl-1.0.11.min.js', 'three/three-0.187.0.min.js']) {
    const m = readme.match(new RegExp(`${f.replace(/[.]/g, '\\.')}\\s*\\|\\s*\`([0-9a-f]{64})\``));
    assert.ok(m, `README lists ${f}`); assert.equal(sha(`assets/kv/vendor/${f}`), m[1], f);
    assert.ok(fs.existsSync(path.join(ROOT, 'assets/kv/vendor', path.dirname(f), 'LICENSE')));
  }
  // nothing in the 3D view, the engine or the reference lab loads code or data from another site
  for (const dir of ['assets/kv/view3d', 'assets/kv/calc', 'assets/kv/calc3d']) for (const f of fs.readdirSync(path.join(ROOT, dir)).filter((f) => f.endsWith('.js'))) {
    const src = read(`${dir}/${f}`);
    assert.ok(!/(import\s*\(?\s*|from\s*)['"]https?:/.test(src), `${f} imports from the web`);
    assert.ok(!/\b(fetch|XMLHttpRequest|WebSocket|sendBeacon)\b/.test(src), `${f} uses the network`);
  }
});

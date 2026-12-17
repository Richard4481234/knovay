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
  // release candidate: the shared listings (home, explore, registry, sitemap, the subject's related subjects) change
  // because Calculo 3D and Multivariable calculus are added; Linearia's own pages do not
  const SHARED = new Set(['index.html', 'explore/index.html', 'data/registry.json', 'sitemap.xml', 'subjects/linear-algebra/index.html']);
  // 3C.1 (approved by the owner): one paragraph is added to the determinants page, the backlink to Calculo 3D's
  // Jacobian explorer. With exactly that paragraph removed, the page must still be byte-identical to Knovay 2.2.
  const BACKLINK = '  <p><b>Beyond linear maps.</b> Near a point, a differentiable map is approximated by its Jacobian matrix. The absolute value of its determinant gives the local area-scaling factor, while its sign describes whether orientation is preserved or reversed. Explore <a href="/calculo-3d/jacobian-transformations/">the Jacobian and changes of variables</a> in Calculo 3D.</p>\n';
  const withoutBacklink = (f) => { const t = read(f); assert.equal(t.split(BACKLINK).length, 2, `${f}: the backlink appears exactly once`); return crypto.createHash('sha256').update(t.replace(BACKLINK, '')).digest('hex'); };
  for (const [f, h] of Object.entries(files)) {
    if (SHARED.has(f)) continue;
    if (f === 'linear-algebra/determinants-volume/index.html') assert.equal(withoutBacklink(f), h, f);
    else if (runtimeTokenNormalised.files[f]) assert.equal(norm(f), runtimeTokenNormalised.files[f], f);
    else assert.equal(sha(f), h, f);
  }
});

// Release candidate for the 3A + 3B public beta (branch knovay-3/3b-public-beta-rc): Calculo 3D is public; its 3A.0
// reference pages stay development-only.
test('release candidate: Calculo 3D is public, its activities are public lessons, the reference pages stay in dev/', () => {
  assert.match(read('_config.yml'), /^\s+- dev$/m, 'dev/ is excluded from the deployed site');
  const reg = JSON.parse(read('data/registry.json')), sitemap = read('sitemap.xml'), home = read('index.html');
  const lab = JSON.parse(read('content/calculo-3d/lab.json'));
  assert.equal(lab.pages.visibility, 'public'); assert.equal(lab.product, 'calculo'); assert.equal(lab.stage, 'Public beta');
  assert.ok(!lab.pages.devLabel && !lab.pages.devNote);
  for (const p of ['', ...lab.explorers.map((e) => `${e.slug}/`)]) {
    const page = read(`calculo-3d/${p}index.html`);
    assert.ok(!/<meta name="robots" content="noindex/.test(page), p); assert.ok(!/la-devnote/.test(page), p);
    assert.ok(sitemap.includes(`https://knovay.com/calculo-3d/${p}`), `sitemap: ${p}`);
  }
  for (const e of lab.explorers) {
    const it = reg.items.find((i) => i.id === `calculo/${e.slug}`);
    assert.ok(it && it.url === `https://knovay.com/calculo-3d/${e.slug}/` && it.subjects.includes('multivariable-calculus') && !it.subjects.includes('calculus'), e.slug);
  }
  assert.equal(reg.subjects.find((s) => s.slug === 'multivariable-calculus').status, 'available');
  // the activities are public lessons, in the lesson index, the registry and the sitemap
  for (const f of fs.readdirSync(path.join(ROOT, 'content/lessons')).filter((f) => f.endsWith('.json'))) {
    const l = JSON.parse(read(`content/lessons/${f}`)); if (l.subject !== 'multivariable-calculus') continue;
    const page = read(`learn/${l.id}/index.html`);
    assert.ok(!/<meta name="robots" content="noindex/.test(page), l.id);
    assert.ok(read('learn/index.html').includes(l.id) && reg.items.some((i) => i.id === `learn/${l.id}`) && sitemap.includes(`/learn/${l.id}/`), l.id);
    assert.ok(!fs.existsSync(path.join(ROOT, `dev/learn/${l.id}`)), `${l.id}: no stale development copy`);
  }
  assert.ok(!fs.existsSync(path.join(ROOT, 'dev/calculo-3d')), 'no stale development copy of the lab');
  // the 3A.0 reference pages: still dev/, noindex, nowhere public
  const ref = JSON.parse(read('content/calculo-3d-reference/lab.json'));
  assert.equal(ref.pages.visibility, 'development');
  for (const p of ['', ...ref.explorers.map((e) => `${e.slug}/`)]) assert.match(read(`dev/calculo-3d-reference/${p}index.html`), /<meta name="robots" content="noindex/, p);
  assert.ok(!sitemap.includes('/dev/') && !JSON.stringify(reg).includes('calculo-3d-reference'));
  assert.ok(home.includes('/subjects/multivariable-calculus/'));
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

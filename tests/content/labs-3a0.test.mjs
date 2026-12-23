// Milestone 3A.0: the multi-lab build keeps Linearia's pages byte-identical, and the developer-only Calculo 3D lab
// stays out of everything public.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import crypto from 'node:crypto';
import path from 'node:path';

import { fileURLToPath } from 'node:url';
import { labHead } from '../../tools/atlas-labs.mjs';
import { languageHead } from '../../tools/languages.mjs';

const ROOT = fileURLToPath(new URL('../../', import.meta.url));
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const sha = (p) => crypto.createHash('sha256').update(fs.readFileSync(path.join(ROOT, p))).digest('hex');

test('Linearia retains the 2.2 content with verified shared asset tokens and the approved backlink', () => {
  const { files, runtimeTokenNormalised } = JSON.parse(read('tests/fixtures/linearia-2.2-hashes.json'));
  assert.ok(Object.keys(files).length >= 25);
  // Validate the current search asset against its bytes before substituting
  // the original 2.2 token. Any other edit, including a stale URL, still fails.
  const searchPath = 'assets/kv/kv-search.js';
  const current = `/${searchPath}?v=${sha(searchPath).slice(0, 10)}`;
  const original = `/${searchPath}?v=f486b335b9`;
  // These pages also share the explorer controls stylesheet. Check its actual digest before
  // comparing the unchanged Linearia content with the original 2.2 snapshots.
  const controlsPath = 'assets/kv/la/la.css';
  const controls = `/${controlsPath}?v=${sha(controlsPath).slice(0, 10)}`;
  const page = (f) => {
    let text = read(f);
    assert.equal(text.split(languageHead()).length,2,f+' verified language assets');
    text=text.replace(languageHead(),'');
    // Validate the new guide and asset references before comparing the original lab.
    if (f.startsWith('linear-algebra/') && f!=='linear-algebra/index.html') {
      const d = JSON.parse(read('study/index.html').match(/id="ks-data">([^<]+)<\/script>/)[1]);
      const item = d.find(i=>new URL(i.url).pathname==='/' + f.replace(/index\.html$/,''));
      if (item) {
        const guide = labHead(item);
        assert.equal(text.split(guide).length,2,f+' Atlas guide and controls');
        text=text.replace(guide,'');
      }
    }
    // Atlas also changes the platform stylesheet and primary navigation.
    // Verify both before comparing the original Linearia page hashes below.
    const style = 'assets/kv/atlas.css';
    const sheet = `<link rel="stylesheet" href="/${style}?v=${sha(style).slice(0,10)}">\n`;
    assert.equal(text.split(sheet).length, 2, f+' Atlas CSS digest');
    const subject = '<a href="/subjects/"'+(f.startsWith('learn/')?'':' aria-current="page"')+'>Subjects</a>';
    const lessons = '<a href="/learn/"'+(f.startsWith('learn/')?' aria-current="page"':'')+'>Learn</a>';
    const study = '<a href="/courses/">Courses</a>';
    const nav = '<a href="/">Home</a><a href="/explore/">Explore</a>'+lessons+'<a href="/dashboard/">Dashboard</a><a href="/notebook/">My notebook</a>'+subject+study;
    assert.equal(text.split(nav).length, 2, f+' Atlas navigation');
    text = text.replace(sheet,'').replace(nav,'<a href="/explore/">Explore</a>'+subject+study+lessons);
    // Verify the new shared controls exactly, then reverse only these additions before
    // checking the original content hashes. The historic fixtures are unchanged.
    for (const [asset,old] of [['kv.css','ac54bfb40f'],['kv-ui.js','8d193cea1c'],['kv-feedback.js','7c35caf0e8']]) {
      const name='assets/kv/'+asset;
      const token=`/${name}?v=${sha(name).slice(0,10)}`;
      assert.equal(text.split(token).length,2, token);
      text=text.replace(token,`/${name}?v=${old}`);
    }
    // The 2.6 Labs menu adds only these two entries. Preserve the original
    // hashes and verify each complete link, caption and SVG before comparison.
    for (const dir of ['calculo-3d', 'calculo-ode']) {
      const lab = JSON.parse(read(`content/${dir}/lab.json`));
      const item = `<li><a href="https://knovay.com${lab.path}">${read(lab.pages.panel.icon).trim()}<span><b>${lab.name}</b><small>${lab.pages.panel.kind}</small></span></a></li>`;
      assert.equal(text.split(item).length, 2, f+' '+dir+' menu link');
      text = text.replace(item, '');
    }
    const learn = f.startsWith('learn/');
    const add = learn ? ' aria-current="page"' : '';
    const newNav = '<a href="/courses/">Courses</a><a href="/learn/"'+add+'>Learn</a><a href="/teachers/">Teachers</a>';
    assert.ok(text.includes(newNav),f+' study navigation');
    text=text.replace(newNav,'<a href="/#paths">Guided paths</a><a href="/#teachers">Teachers</a>')
      .replace('<a class="kv-mobile-paths" href="/#paths">Guided paths</a>','')
      .replace('<a href="/teachers/">For teachers</a></li><li><a href="/learn/">Guided lessons</a></li><li><a href="/notebook/">My notebook</a>','<a href="/#teachers">For teachers</a>');
    if (learn) text=text.replace('<a href="/subjects/">Subjects</a>', '<a href="/subjects/" aria-current="page">Subjects</a>');
    if (f.startsWith('linear-algebra/') && f.split('/').length===3) {
      const open=`<a class="ks-open" href="/study/?lab=linear-algebra/${f.split('/')[1]}&amp;mode=learn">Study &amp; compare ↗</a>`;
      assert.ok(text.includes(open),f);
      text=text.replace(open,'');
    }
    const items=JSON.parse(read('data/registry.json')).items;
    for (const it of items.filter(i=>i.type==='simulation')) {
      const title=it.title.replaceAll('&','&amp;').replaceAll("'",'&#39;').replaceAll('"','&quot;');
      text=text.replaceAll(`<a class="ks-study-link" href="/study/?lab=${it.id}&amp;mode=learn" aria-label="Study ${title}">Study ↗</a>`,'');
    }
    assert.equal(text.split(current).length, 2, `${f}: expected the current search script exactly once`);
    assert.equal(text.split(controls).length, 2, `${f} must use the current explorer controls once`);
    return text.replace(current, original).replace(controls, `/${controlsPath}?v=90a49b2adc`);
  };
  const norm = (f) => crypto.createHash('sha256').update(page(f).replace(/\/assets\/kv\/learn\/runtime\.js\?v=[0-9a-f]+/g, '/assets/kv/learn/runtime.js?v=RUNTIME')).digest('hex');
  // release candidate: the shared listings (home, explore, registry, sitemap, the subject's related subjects) change
  // because Calculo 3D and Multivariable calculus are added; Linearia's own pages do not
  const SHARED = new Set(['index.html', 'explore/index.html', 'data/registry.json', 'sitemap.xml', 'subjects/linear-algebra/index.html']);
  // 3C.1 (approved by the owner): one paragraph is added to the determinants page, the backlink to Calculo 3D's
  // Jacobian explorer. With exactly that paragraph removed, the page must still be byte-identical to Knovay 2.2.
  const BACKLINK = '  <p><b>Beyond linear maps.</b> Near a point, a differentiable map is approximated by its Jacobian matrix. The absolute value of its determinant gives the local area-scaling factor, while its sign describes whether orientation is preserved or reversed. Explore <a href="/calculo-3d/jacobian-transformations/">the Jacobian and changes of variables</a> in Calculo 3D.</p>\n';
  const withoutBacklink = (f) => { const t = page(f); assert.equal(t.split(BACKLINK).length, 2, `${f}: the backlink appears exactly once`); return crypto.createHash('sha256').update(t.replace(BACKLINK, '')).digest('hex'); };
  for (const [f, h] of Object.entries(files)) {
    if (SHARED.has(f)) continue;
    if (f === 'linear-algebra/determinants-volume/index.html') assert.equal(withoutBacklink(f), h, f);
    else if (runtimeTokenNormalised.files[f]) assert.equal(norm(f), runtimeTokenNormalised.files[f], f);
    else assert.equal(crypto.createHash('sha256').update(page(f)).digest('hex'), h, f);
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

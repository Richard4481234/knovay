// The linear algebra lab as content: the lab file, its registry entries, pages, navigation, sitemap and search
// vocabulary, and the honest "not complete" status.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const J = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const lab = J('content/linear-algebra/lab.json'), reg = J('data/registry.json'), cur = J('data/curation.json');

test('every explorer is in the registry, under the available linear algebra subject, counted like other simulations', () => {
  const items = reg.items.filter((i) => i.product === 'linear-algebra');
  assert.deepEqual(items.map((i) => i.id), lab.explorers.map((e) => `linear-algebra/${e.slug}`));
  for (const it of items) {
    assert.equal(it.type, 'simulation'); assert.deepEqual(it.subjects, ['linear-algebra']); assert.ok(it.level);
    assert.equal(it.url, `https://knovay.com/linear-algebra/${it.id.split('/')[1]}/`);
    assert.ok(fs.existsSync(path.join(ROOT, it.thumbnail)));
    assert.equal(it.source.repo, 'knovay');
  }
  assert.ok(lab.explorers.length >= 9, 'Milestone 2D adds explorers; none are removed');
  assert.equal(reg.counts.byProduct['linear-algebra'], lab.explorers.length);
  assert.equal(reg.counts.bySubject['linear-algebra'], lab.explorers.length);
  for (const s of ['vectors-span', 'matrix-transformations', 'row-reduction', 'fundamental-subspaces', 'eigenvalues-eigenvectors', 'composition-inverses', 'change-of-basis']) assert.ok(lab.explorers.some((e) => e.slug === s), `${s} is still there`);
  assert.equal(reg.subjects.find((s) => s.slug === 'linear-algebra').status, 'available');
  assert.equal(reg.products['linear-algebra'].name, lab.menuName || lab.name, 'the name agrees between the lab and the product entry');
  // the working name, or the descriptive release option (tools/rename-lab.mjs); a different name is a deliberate change
  assert.ok(['Linearia', 'Knovay Linear Algebra Lab'].includes(lab.name), lab.name);
});
test('the lab says plainly that it is not complete', () => {
  assert.match(lab.status, /not complete/);
  assert.ok(lab.planned.length >= 1);
  const hub = read('linear-algebra/index.html');
  assert.match(hub, /not complete/);
  for (const p of lab.planned) assert.ok(hub.includes(p.replace(/&/g, '&amp;')), p);
  assert.match(reg.subjects.find((s) => s.slug === 'linear-algebra').intro, /not complete/);
  const planned = reg.planned.find((p) => p.subject === 'linear-algebra');
  const has = (slug) => lab.explorers.some((e) => e.slug === slug);
  const PLANNED = { 'least-squares': ['least squares', 'normal equations'], 'singular-value-decomposition': ['singular value decomposition', 'svd'], 'low-rank-approximation': ['low rank approximation'], 'determinants-volume': ['three dimensional determinant', '3x3 determinant'] };
  for (const [slug, terms] of Object.entries(PLANNED)) for (const t of terms) assert.equal(!!(planned && planned.terms.includes(t)), !has(slug), `${t}: announced as planned exactly while its explorer is missing`);
  for (const t of ['matrix', 'determinant', 'rref', 'row reduction', 'linear independence', 'null space', 'eigenvector', 'eigenvalue', 'change of basis', 'diagonalization', 'gram schmidt', 'orthogonal projection', 'orthonormal basis', 'qr decomposition', 'qr factorization']) assert.ok(!planned || !planned.terms.includes(t), `${t} is covered now`);
});
test('pages: hub and explorers have canonical URLs, structured data, the lab script as a module, and no inline scripts', () => {
  for (const e of lab.explorers) {
    const h = read(`linear-algebra/${e.slug}/index.html`);
    assert.match(h, new RegExp(`<link rel="canonical" href="https://knovay.com/linear-algebra/${e.slug}/">`));
    assert.match(h, /"@type":"LearningResource"/);
    assert.ok(h.includes(`<script type="module" src="/${e.script}?v=`), e.slug);
    assert.match(h, /la\.css\?v=/);
    assert.doesNotMatch(h.replace(/<script type="application\/(ld\+)?json"[\s\S]*?<\/script>/g, ''), /<script>(?!\/\*kv-dark\*\/)/, 'no inline scripts besides the theme snippet');
    assert.match(h, /Content-Security-Policy/);
    assert.ok(h.includes('href="/linear-algebra/"'), 'links back to the hub');
  }
});
test('navigation, homepage, sitemap and the lesson link the lab', () => {
  for (const f of ['index.html', 'explore/index.html', 'subjects/geometry/index.html', 'linear-algebra/index.html', 'learn/index.html']) {
    const h = read(f);
    assert.ok(h.includes('<a href="https://knovay.com/linear-algebra/">'), `${f}: the Labs menu or footer links the lab`);
  }
  assert.match(read('index.html'), /class="kv-labpanel" data-product="linear-algebra"/);
  const sm = read('sitemap.xml');
  for (const u of ['/linear-algebra/', ...lab.explorers.map((e) => `/linear-algebra/${e.slug}/`), '/learn/matrices-as-transformations/']) assert.ok(sm.includes(`<loc>https://knovay.com${u}</loc>`), u);
  const lesson = J('content/lessons/matrices-as-transformations.json');
  assert.ok(lesson.related.includes('linear-algebra/matrix-transformations'));
  assert.match(read('linear-algebra/matrix-transformations/index.html'), /Guided lesson: <a href="\/learn\/matrices-as-transformations\/">/);
  assert.ok(reg.items.some((i) => i.id === 'learn/matrices-as-transformations' && i.type === 'lesson' && i.subjects[0] === 'linear-algebra'));
});
test('the shared lab strip lists Linearia once, after Calculo, in the same order as the site menu (public beta candidate)', () => {
  // Milestone 2D prepares the cross-repository change: the strip on 185 lab pages and the five lab switchers. The lab
  // repositories carry it on branches of the same name; it must go live only after these pages do.
  const strip = read('shared/kv-strip/strip.html');
  assert.equal((strip.match(/href="https:\/\/knovay\.com\/linear-algebra\/"/g) || []).length, 1);
  const label = (lab.menuName || lab.name).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  assert.match(strip, new RegExp(`calculo\\.knovay\\.com/">Calculo</a></li><li><a href="https://knovay\\.com/linear-algebra/">(${label}|<span class="kv-l">${label}</span><span class="kv-s">[^<]+</span>)</a></li><li><a href="https://uil\\.knovay\\.com`));
});

// Content-registry validation: IDs, metadata, references, counts, and agreement with the product sites.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildRegistry, assembleRegistry, fillRegions, esc } from '../../tools/build.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const J = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const ext = J('data/extracted.json'), cur = J('data/curation.json'), reg = J('data/registry.json');
const COUNTABLE = ['simulation', 'game', 'practice'];

test('registry builds with no validation errors and is up to date', () => {
  const { registry, errors } = assembleRegistry(ext, cur);   // extracted items + the linear algebra lab + guided lessons
  assert.deepEqual(errors, []);
  assert.deepEqual(registry.items, reg.items, 'data/registry.json is stale: run npm run build');
  assert.deepEqual(registry.counts, reg.counts);
});
test('IDs are unique and every resource has the required metadata', () => {
  const ids = reg.items.map((i) => i.id);
  assert.equal(new Set(ids).size, ids.length);
  for (const it of reg.items) {
    for (const k of ['id', 'title', 'url', 'product', 'productName', 'type', 'typeGroup', 'description', 'thumbnail', 'status']) assert.ok(it[k], `${it.id} missing ${k}`);
    assert.match(it.url, /^https:\/\/([a-z]+\.)?knovay\.com\//);
    assert.ok(fs.existsSync(path.join(ROOT, it.thumbnail)), `${it.id} thumbnail`);
    if (COUNTABLE.includes(it.type)) assert.ok(it.subjects.length > 0, `${it.id} has no subject`);
  }
});
test('validation catches the problems it is meant to catch', () => {
  const bad = structuredClone(ext);
  bad.items.push({ ...bad.items[0] });                                   // duplicate ID
  bad.items[1] = { ...bad.items[1], url: 'https://example.com/x.html' }; // off-site URL
  bad.items[2] = { ...bad.items[2], blurb: '', page: { ...bad.items[2].page, description: '' } }; // missing description
  const c2 = structuredClone(cur); c2.featured.push('geoproof/does-not-exist');   // invalid reference
  c2.subjects.find((s) => s.slug === 'multivariable-calculus').status = 'available';       // "available" subject with no content
  const { errors } = buildRegistry(bad, c2);
  for (const want of ['duplicate id', 'not on knovay.com', 'missing description', 'unknown id geoproof/does-not-exist', 'multivariable-calculus is marked available but has no content', 'linear-algebra is marked available but has no content']) {
    assert.ok(errors.some((e) => e.includes(want)), `expected an error about: ${want}\n${errors.join('\n')}`);
  }
});
test('planned subjects have no content and available ones do', () => {
  for (const s of reg.subjects) {
    const n = reg.counts.bySubject[s.slug] || 0;
    if (s.status === 'planned') assert.equal(n, 0, s.slug); else assert.ok(n > 0, s.slug);
  }
});
test('counts: totals add up', () => {
  const c = reg.counts;
  assert.equal(Object.values(c.byProduct).reduce((a, b) => a + b, 0), c.total);
  assert.equal(c.total, reg.items.filter((i) => COUNTABLE.includes(i.type)).length);
});

// Cross-check against the product sites when their checkouts sit next to this repo.
const SIB = path.join(ROOT, '..');
const has = (r) => fs.existsSync(path.join(SIB, r, 'index.html'));
test('counts match the files in each product repository', { skip: !['geoproof', 'physica', 'calculo', 'uil'].every(has) && 'product repos not checked out alongside' }, () => {
  const ls = (r) => fs.readdirSync(path.join(SIB, r));
  const isRedirect = (r, f) => /http-equiv="refresh"/i.test(fs.readFileSync(path.join(SIB, r, f), 'utf8'));
  const geo = ls('geoproof').filter((f) => f.endsWith('-Visual.html') && !isRedirect('geoproof', f));
  assert.equal(reg.counts.byProduct.geoproof, geo.length, 'GeoProof explorers');
  const phys = ls('physica').filter((f) => f.endsWith('.html') && /_simulator\.html$|^newton_|^kepler_laws/.test(f));
  assert.equal(reg.counts.byProduct.physica, phys.length, 'Physica experiments');
  const calc = ls('calculo').filter((f) => f.endsWith('.html') && !['index.html', 'login.html', 'quiz.html', 'knovay-bridge.html'].includes(f));
  // Calculo 3D's explorers are product calculo too, but live in this repository (knovay.com/calculo-3d/)
  const fromRepo = reg.items.filter((i) => i.product === 'calculo' && i.source.repo === 'calculo' && ['simulation', 'game', 'practice'].includes(i.type)).length;
  assert.equal(fromRepo, calc.length, 'Calculo labs');
  const uil = JSON.parse(fs.readFileSync(path.join(SIB, 'uil', 'offline.json'), 'utf8')).contests.length;
  assert.equal(reg.counts.byProduct.uil, uil, 'UIL contests');
});
test('every registered page exists in its repository', { skip: !['geoproof', 'physica', 'calculo', 'uil'].every(has) && 'product repos not checked out alongside' }, () => {
  for (const it of reg.items) {
    if (it.product === 'games') continue;
    const u = new URL(it.url), repo = u.hostname === 'knovay.com' ? 'knovay' : u.hostname.split('.')[0];
    let p = decodeURIComponent(u.pathname); if (p.endsWith('/')) p += 'index.html';
    const base = repo === 'knovay' ? ROOT : path.join(SIB, repo);
    assert.ok(fs.existsSync(path.join(base, p)), `${it.id}: ${it.url}`);
  }
});
test('every Math Games entry is a game the app registers', () => {
  const games = ext.items.filter((i) => i.product === 'games' && i.type === 'game');
  assert.equal(reg.counts.byProduct.games, games.length);
  const src = fs.readFileSync(path.join(ROOT, 'games/index.html'), 'utf8');
  for (const g of games) assert.ok(src.includes(`'${g.slug}'`) || src.includes(`"${g.slug}"`), `games/${g.slug} not found in games/index.html`);
});
test('guided path steps all name real GeoProof explorers', () => {
  const titles = new Set(reg.items.filter((i) => i.product === 'geoproof').map((i) => i.title));
  for (const p of reg.paths) for (const s of p.steps) assert.ok(titles.has(s), `${p.title}: ${s}`);
});
test('homepage regions: filling is idempotent and reports missing markers', () => {
  const html = '<a><!--kv:x-->old<!--/kv:x--></a>';
  const once = fillRegions(html, { x: 'new' }).html;
  assert.equal(once, '<a><!--kv:x-->new<!--/kv:x--></a>');
  assert.equal(fillRegions(once, { x: 'new' }).html, once);
  assert.deepEqual(fillRegions(html, { y: '1' }).missing, ['y']);
  assert.equal(esc('<a href="x">&\'</a>'), '&lt;a href=&quot;x&quot;&gt;&amp;&#39;&lt;/a&gt;');
});

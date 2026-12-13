// Knovay 2.2 maintenance: the homepage's links to Linearia (its three flagships, its pathway and its guided
// activities) come from the data, and the counts the lab home pages write by hand (GeoProof's "35 explorers",
// Calculo's "5 labs" over each group) are checked against their own cards and the registry, so they cannot drift.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const SIB = path.resolve(ROOT, '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const reg = JSON.parse(read('data/registry.json'));
const cur = JSON.parse(read('data/curation.json'));
const lab = JSON.parse(read('content/linear-algebra/lab.json'));
const lessons = fs.readdirSync(path.join(ROOT, 'content/lessons')).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(read(`content/lessons/${f}`)));

test('the Linearia panel on the homepage links to exactly its flagship explorers', () => {
  const flags = lab.explorers.filter((e) => e.flagship).map((e) => `${lab.product}/${e.slug}`);
  assert.deepEqual(cur.labExamples[lab.product], flags, 'labExamples matches the flagships in lab.json');
  const panel = read('index.html').match(/<li class="kv-labpanel" data-product="linear-algebra">[\s\S]*?<\/ul><\/li>/)[0];
  for (const e of lab.explorers.filter((x) => x.flagship)) assert.ok(panel.includes(`href="https://knovay.com${lab.path}${e.slug}/"`), e.slug);
});

test('the three Linearia flagships are among the homepage flagships, each with a preview taken from the explorer', () => {
  for (const e of lab.explorers.filter((x) => x.flagship)) {
    const f = cur.flagships.find((x) => x.id === `${lab.product}/${e.slug}`);
    assert.ok(f, e.slug);
    assert.ok(fs.existsSync(path.join(ROOT, `assets/kv/previews/${f.preview}.webp`)), f.preview);
  }
  // no "Behind the mathematics" link without a case study on the technology page
  const tech = read('content/technology.html');
  for (const f of cur.flagships.filter((x) => x.behind)) assert.ok(tech.includes(`id="${f.behind}"`), f.behind);
});

test('the homepage links to Linearia\'s pathway and guided activities, with counts from the data', () => {
  const h = read('index.html'), routes = h.match(/<!--kv:la-routes-->([\s\S]*?)<!--\/kv:la-routes-->/)[1];
  const acts = lessons.filter((l) => l.subject === 'linear-algebra').length;
  assert.ok(routes.includes(`href="${lab.path}#la-path-h">${lab.pathway.length}-step pathway</a>`), 'pathway link and its length');
  assert.ok(routes.includes(`href="${lab.path}#la-lessons-h">${acts} guided activities</a>`), 'activities link and their number');
  const hub = read('linear-algebra/index.html');
  assert.ok(hub.includes('id="la-path-h"') && hub.includes('id="la-lessons-h"'), 'both anchors exist on the hub');
  assert.match(routes, /not a complete course/);
});

const LABS = [['geoproof', 'explorers?'], ['calculo', 'labs?']].filter(([r]) => fs.existsSync(path.join(SIB, r, 'index.html')));
test('the group counts written on the GeoProof and Calculo home pages match their cards and the registry', { skip: LABS.length < 2 && 'lab repositories not checked out next to knovay' }, () => {
  for (const [repo, noun] of LABS) {
    const s = fs.readFileSync(path.join(SIB, repo, 'index.html'), 'utf8');
    const at = [...s.matchAll(new RegExp(`<span class="lh-count">(\\d+) ${noun}</span>`, 'g'))].map((m) => [m.index, +m[1]]);
    assert.ok(at.length > 0, `${repo}: group counts found`);
    let total = 0;
    at.forEach(([i, n], k) => {
      const chunk = s.slice(i, k + 1 < at.length ? at[k + 1][0] : s.length);
      const cards = new Set([...chunk.matchAll(/<a[^>]+class="[^"]*(?:lh-card|card)[^"]*"[^>]*href="([^"#]+\.html)"|<a[^>]+href="([^"#]+\.html)"[^>]*class="[^"]*(?:lh-card|card)/g)].map((m) => m[1] || m[2]));
      assert.equal(cards.size, n, `${repo}: group ${k + 1} says ${n} but lists ${cards.size}`);
      total += n;
    });
    // items from that repository (Calculo 3D, also product calculo, lives in knovay itself)
    const fromRepo = reg.items.filter((i) => i.product === repo && i.source.repo === repo && ['simulation', 'game', 'practice'].includes(i.type)).length;
    assert.equal(total, fromRepo, `${repo}: the groups add up to the registry's count`);
  }
});

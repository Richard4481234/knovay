// Knovay 2.3: the homepage's monthly-active-users badge shows the owner's figure from data/curation.json
// (site.monthlyUsers), never a number Knovay measures, and always with the note that says how it was counted.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const home = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
const u = (JSON.parse(fs.readFileSync(path.join(ROOT, 'data/curation.json'), 'utf8')).site || {}).monthlyUsers;
const badge = (home.match(/<!--kv:hero-badge-->([\s\S]*?)<!--\/kv:hero-badge-->/) || [])[1];
const note = (home.match(/<!--kv:hero-users-->([\s\S]*?)<!--\/kv:hero-users-->/) || [])[1];

test('the badge and its note come from data/curation.json, together', () => {
  assert.ok(badge != null && note != null, 'both regions are in index.html');
  if (!u) { assert.equal(badge, ''); assert.equal(note, ''); return; }
  assert.ok(Number.isInteger(u.atLeast) && u.atLeast > 0);
  assert.ok(typeof u.note === 'string' && /counted/i.test(u.note) && /\b20\d\d\b/.test(u.note), 'the note says how and when it was counted');
  assert.ok(badge.includes(`<b>${u.atLeast.toLocaleString('en-US')}+</b> monthly active users`));
  assert.equal(note, `<p class="kv-hero-note">${u.note}</p>`);
});

test('the badge sits above the headline; the note under the numbers; the icon is hidden from screen readers', () => {
  if (!u) return;
  const i = home.indexOf('<!--kv:hero-badge-->');
  assert.ok(i > home.indexOf('class="kv-hero-copy"') && i < home.indexOf('<h1 id="hero-h">'));
  assert.ok(home.indexOf('<!--kv:hero-users-->') > home.indexOf('<ul class="kv-hero-stats"'));
  assert.match(badge, /<svg aria-hidden="true" focusable="false"/);
  assert.doesNotMatch(home.match(/<ul class="kv-hero-stats"[\s\S]*?<\/ul>/)[0], /users/, 'the numbers row keeps only what is on Knovay');
});

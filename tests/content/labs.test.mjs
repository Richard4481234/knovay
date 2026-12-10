// Static checks over every lab page (needs the lab repositories next to this one; skips otherwise):
// every slider and number input has an accessible name, sliders carry a spoken unit when they show one, and
// no page loads three.js (or any script) from a CDN without integrity.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SIB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../../..');
const labs = ['geoproof', 'physica', 'calculo'].filter((l) => fs.existsSync(path.join(SIB, l, 'index.html')));
const pages = labs.flatMap((l) => fs.readdirSync(path.join(SIB, l)).filter((f) => f.endsWith('.html')).map((f) => [l, f, fs.readFileSync(path.join(SIB, l, f), 'utf8')]));
const skip = labs.length < 3 && 'lab repositories not checked out next to knovay';

test('every slider and number input on lab pages has an accessible name', { skip }, () => {
  const missing = [];
  for (const [lab, f, s] of pages) {
    for (const m of s.matchAll(/<input\b[^>]*type="(range|number)"[^>]*>/g)) {
      const tag = m[0], id = (tag.match(/\bid="([^"]+)"/) || [])[1];
      const before = s.slice(0, m.index), wrapped = before.lastIndexOf('<label') > before.lastIndexOf('</label>');   // <label>text <input></label>
      const named = /\baria-label="[^"]+"/.test(tag) || /\baria-labelledby="[^"]+"/.test(tag) || (id && new RegExp(`<label[^>]*for="${id}"`).test(s)) || wrapped;
      if (!named) missing.push(`${lab}/${f}: ${tag.slice(0, 80)}`);
    }
  }
  assert.deepEqual(missing, []);
});

test('slider units are spoken words, not symbols', { skip }, () => {
  const bad = [];
  for (const [lab, f, s] of pages) for (const m of s.matchAll(/data-unit="([^"]*)"/g)) if (/[^\p{L}\s'-]/u.test(m[1])) bad.push(`${lab}/${f}: ${m[1]}`);
  assert.deepEqual(bad, []);
});

test('no lab page loads a script from a CDN', { skip }, () => {
  const ext = [];
  for (const [lab, f, s] of pages) for (const m of s.matchAll(/<script[^>]+src="(https?:\/\/[^"]+)"/g)) {
    if (/pagead2\.googlesyndication\.com/.test(m[1])) continue;   // AdSense (hub pages only): cannot be self-hosted
    ext.push(`${lab}/${f}: ${m[1]}`);
  }
  assert.deepEqual(ext, []);
});

test('the vendored three.js is the recorded r128 build', { skip }, async () => {
  const p = path.join(SIB, 'geoproof/vendor/three-r128/three.min.js');
  const { createHash } = await import('node:crypto');
  assert.equal(createHash('sha256').update(fs.readFileSync(p)).digest('hex'), '9274bbcec8d96168626c732b5d31c775aa8cfb7eaa0599bec0c175908a2c1ce2');
  assert.ok(fs.existsSync(path.join(SIB, 'geoproof/vendor/three-r128/LICENSE')));
});

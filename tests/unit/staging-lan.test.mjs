// The phone-on-Wi-Fi staging map: each site on its own port of the computer's address, no cookie domain.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { lanMap, rewrite, SITES } from '../../tools/staging/build.mjs';

test('a --lan build gives each of the five sites its own port and rewrites cross-site links to them', () => {
  const m = lanMap('192.168.1.23');
  assert.deepEqual(Object.keys(m), Object.keys(SITES));
  assert.deepEqual(Object.values(m).map((v) => v.origin), [8080, 8081, 8082, 8083, 8084].map((p) => `http://192.168.1.23:${p}`));
  assert.ok(Object.values(m).every((v) => !v.cookieDomain));
  const out = rewrite('<a href="https://geoproof.knovay.com/LawOfCosines-Visual.html">x</a> <a href="https://knovay.com/explore/">y</a>', m, { html: false });
  assert.match(out, /http:\/\/192\.168\.1\.23:8081\/LawOfCosines-Visual\.html/);
  assert.match(out, /http:\/\/192\.168\.1\.23:8080\/explore\//);
});

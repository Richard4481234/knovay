// The linear algebra lab's reading and printing of numbers: exact input stays exact, approximate results are
// always marked "≈", fractions read as "−3/4" for screen readers and copying.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Q } from '../../assets/kv/la/rational.js';
import { readEntry, numText, numSpeech, numHTML, approxText, allExact, matrixHTML } from '../../assets/kv/la/ui.js';

test('typed entries: rational input is exact; functions are approximate only where allowed', () => {
  for (const [t, v] of [['3', '3'], ['-3/4', '−3/4'], ['0.125', '1/8'], ['(1/3 + 1/6)*2', '1'], ['2^-2', '1/4'], ['1.5e2', '150']]) {
    const r = readEntry(t); assert.ok(r.ok && r.exact, t); assert.equal(String(r.value), v, t);
  }
  const s = readEntry('sqrt(2)/2', { allowApprox: true });
  assert.ok(s.ok && !s.exact && Math.abs(s.value - Math.SQRT1_2) < 1e-15);
  const c = readEntry('cos(30°)', { allowApprox: true });
  assert.ok(c.ok && !c.exact && Math.abs(c.value - Math.sqrt(3) / 2) < 1e-15, 'degrees are understood');
  assert.match(readEntry('sqrt(2)').error, /Exact values only/);
  for (const t of ['', 'abc', '1/0', 'alert(1)', 'constructor', '1e400', '9'.repeat(60)]) assert.ok(!readEntry(t, { allowApprox: true }).ok, t);
  assert.ok(allExact([[Q.ONE, Q.of(2)], [Q.ZERO, Q.of(1, 3)]]));
  assert.ok(!allExact([[Q.ONE, 0.5]]));
});

test('printing: exact values exactly, approximate values always with ≈ (even when they look whole)', () => {
  assert.equal(numText(Q.of(-3, 4)), '−3/4');
  assert.equal(numText(Q.of(3, 8), { decimals: true }), '0.375');
  assert.equal(numText(Q.of(1, 3), { decimals: true }), '1/3', 'no terminating decimal, so the fraction');
  assert.equal(approxText(Math.cos(Math.PI / 6) ** 2 + Math.sin(Math.PI / 6) ** 2), '≈1');
  assert.equal(approxText(0.8660254), '≈0.866');
  assert.equal(approxText(-0.5000000001), '≈−0.5');
  // scale-aware (Milestone 2C): a tiny or huge value is printed as what it is, never rounded to "≈0"
  assert.equal(approxText(1e-17), '≈1 × 10⁻¹⁷');
  assert.equal(approxText(1e-8), '≈1 × 10⁻⁸');
  assert.equal(approxText(-2.5e-12), '≈−2.5 × 10⁻¹²');
  assert.equal(approxText(1.234e12), '≈1.23 × 10¹²');
  assert.equal(approxText(0), '≈0');
  assert.equal(approxText(Infinity), '≈∞');
  assert.equal(numSpeech(-2.5e-12), 'about minus 2.5 times 10 to the power minus 12');
  assert.equal(numSpeech(Q.of(-3, 4)), 'minus 3 over 4');
  assert.equal(numSpeech(0.8660254), 'about 0.866');
  const html = numHTML(Q.of(-3, 4));
  assert.match(html, /<span class="la-vh">−3\/4<\/span>/, 'one readable text for screen readers and copying');
  assert.match(html, /aria-hidden="true"/);
  assert.doesNotMatch(html.replace(/<span class="la-vh">[^<]*<\/span>/, ''), />[0-9]/, 'the stacked digits are not text');
  assert.match(matrixHTML([[Q.ONE, Q.of(1, 2)]], { label: 'A' }), /aria-label="A, 1 by 2"/);
});

// Regression tests for the quadrature corrections (brief part 1, sections 6 and 7). Reference values are worked out
// by hand: ∫ exp(−(x − a)²/s) over an interval containing the whole peak is √(πs); ∫₀¹ e^(10x) dx = (e¹⁰ − 1)/10.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../assets/kv/calc/sym.js';
import { quad, integrate, integratePower } from '../../assets/kv/calc/quad.js';
import { describe as describeResult } from '../../assets/kv/calc/result.js';
import { curve, length } from '../../assets/kv/calc/curves.js';

const T = (src) => S.fromText(src, ['t']);
const peak = (x) => Math.exp(-((x - 0.12345) ** 2) / 1e-8), PEAK = Math.sqrt(Math.PI * 1e-8);   // 1.7724538509055159e-4

test('§6: the narrow peak is missed by plain sampling, and the result says what it could have missed', () => {
  const r = quad(peak, 0, 1);
  assert.equal(r.kind, 'approx'); assert.ok(Math.abs(r.value) < 1e-12, 'missed: 15 samples, none near the peak');
  assert.equal(r.error.kind, 'estimate'); assert.equal(r.evaluations, 15);
  assert.ok(r.gap > 0.1, 'its samples are about 0.1 apart');
  const text = describeResult(r);
  assert.match(text, /not shown to be exactly 0/); assert.match(text, /could be missed/);
  // a breakpoint in the wrong place does not help: finite sampling promises nothing about features it never sees
  assert.ok(quad(peak, 0, 1, { points: [0.5] }).value < 1e-50);
});

test('§6: supported ways to resolve it — a breakpoint at the feature, enough initial pieces, or a typed expression', () => {
  for (const r of [quad(peak, 0, 1, { points: [0.12345] }), quad(peak, 0, 1, { points: [0.1234] }), quad(peak, 0, 1, { initial: 1000 })]) {
    assert.equal(r.kind, 'approx'); assert.ok(Math.abs(r.value - PEAK) <= Math.max(r.error.value, 1e-18), `${r.value} ± ${r.error.value}`);
  }
  const typed = integrate(T('exp(-(t - 0.12345)^2/10^(-8))'), 0, 1);
  assert.equal(typed.kind, 'approx'); assert.ok(Math.abs(typed.value - PEAK) <= typed.error.value, `${typed.value} ± ${typed.error.value}`);
  assert.ok(typed.refinedForFeatures > 0, 'found by interval enclosures, not by luck');
  assert.ok(typed.enclosure[0] <= PEAK && PEAK <= typed.enclosure[1], `the enclosure ${typed.enclosure} contains the integral`);
  assert.ok(typed.evaluations < 2000);
});

test('§6: estimates and bounds are told apart; improper integrals are never computed as ordinary ones', () => {
  const s = integrate(T('sin(t)'), 0, Math.PI);
  assert.equal(s.error.kind, 'estimate'); assert.ok(Math.abs(s.value - 2) <= s.error.value);
  assert.ok(s.enclosure[0] <= 2 && 2 <= s.enclosure[1], 'the enclosure is a bound, the error an estimate');
  assert.equal(integrate(T('ln(t)'), 0, 1).kind, 'unresolved', 'ln is undefined at 0: improper, not computed as ordinary');
  assert.equal(integrate(T('1/t'), 0, 1).kind, 'divergent', 'a power of t alone goes to the exact power integral');
  assert.equal(integrate(T('t^(-1/2)'), 0, 1).text, '2');
  assert.equal(integrate(T('1/(t - 0.5)'), 0, 1).kind, 'unresolved');
  const root = integrate(T('sqrt(t)'), 0, 1);
  assert.ok(Math.abs(root.value - 2 / 3) <= root.error.value, '√t is defined at 0: an ordinary integral');
  const zeroish = integrate(T('sin(t)'), -Math.PI, Math.PI);
  assert.match(describeResult(zeroish), /not shown to be exactly 0/, 'a zero estimate is not advertised as a certified zero');
});

test('§7: reversed bounds give the opposite sign, for every kind of integrand', () => {
  const want = (Math.exp(10) - 1) / 10;   // 2202.546579480672
  const up = quad((x) => Math.exp(10 * x), 0, 1), down = quad((x) => Math.exp(10 * x), 1, 0);
  assert.equal(up.kind, 'approx'); assert.equal(down.kind, 'approx', 'previously unresolved');
  assert.ok(Math.abs(up.value - want) <= up.error.value && Math.abs(down.value + want) <= down.error.value);
  assert.equal(down.value, -up.value); assert.equal(down.error.value, up.error.value); assert.ok(down.error.value >= 0);
  assert.ok(up.pieces > 1, 'a case that needed subdivision');
  const neg = quad((x) => -Math.exp(10 * x), 1, 0); assert.ok(Math.abs(neg.value - want) <= neg.error.value, 'negative integrand, reversed: positive');
  const t1 = integrate(T('e^(10t)'), 1, 0); assert.ok(Math.abs(t1.value + want) <= t1.error.value && t1.enclosure[1] < 0, 'the enclosure is reversed too');
  assert.equal(quad(Math.sin, 2, 2).kind, 'exact'); assert.equal(quad(Math.sin, 2, 2).value, 0);
  assert.equal(quad((x) => 1 / x, 0, 0).kind, 'undefined', '∫₀⁰ of 1/x: the only point is outside the domain');
});

test('§7: exact power integrals are oriented too', () => {
  assert.equal(integratePower(2, 3, 0).text, '−9');
  assert.equal(integratePower(2, 0, 3).text, '9');
  assert.equal(integratePower('-1/2', 1, 0).text, '−2');
  assert.equal(integratePower(-1, 1, 0).kind, 'divergent');
  assert.equal(integratePower(-1, 2, 1).text, '−ln(2)');
  assert.equal(integratePower(2, 2, 2).text, '0');
  assert.equal(integratePower(-1, 0, 0).kind, 'undefined');
  assert.equal(integratePower('-1/2', 0, -1).kind, 'undefined', 'not real for negative x, either way round');
});

test('§7: a length is not oriented', () => {
  const H = curve(['cos(t)', 'sin(t)', 't/4']), a = length(H, 0, 4 * Math.PI), b = length(H, 4 * Math.PI, 0);
  assert.ok(Math.abs(a.value - Math.sqrt(17) * Math.PI) <= a.error.value);
  assert.equal(b.value, a.value); assert.ok(b.value > 0);
  assert.equal(length(H, 1, 1).value, 0);
  assert.equal(length(curve(['t', 'sqrt(t)', '0']), 0, 1).kind, 'unresolved', 'speed unbounded at 0: improper, not computed as ordinary');
});

test('§6: enclosures look for gross misses only; small features remain a stated limit', () => {
  const small = integrate(T('1 + 0.01*exp(-(t - 0.12345)^2/10^(-8))'), 0, 1);   // a peak 1% of the background: missed
  assert.ok(Math.abs(small.value - 1) < 1e-12 && small.gap > 1e-4, 'missed, and its sample gap is reported');
  const big = integrate(T('1 + exp(-(t - 0.12345)^2/10^(-8))'), 0, 1);
  assert.ok(Math.abs(big.value - (1 + PEAK)) <= big.error.value, 'a peak as tall as its background is found');
  // repeated subexpressions make enclosures loose; that must not stall ordinary integrals
  const tre = length(curve(['(2 + cos(3t))*cos(2t)', '(2 + cos(3t))*sin(2t)', 'sin(3t)']), 0, 2 * Math.PI);
  assert.equal(tre.kind, 'approx'); assert.ok(tre.evaluations < 2000);
  const at = integrate(T('atan(t)/t'), 0.001, 1); assert.equal(at.kind, 'approx');
});

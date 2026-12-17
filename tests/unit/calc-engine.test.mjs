// The Calculo 3D engine (assets/kv/calc/, Milestone 3A.0): expression trees, the symbolic engine, domains, exact
// values and the kinds of result. Derivatives are checked against difference quotients computed separately in
// floating point (sharing no code with the symbolic engine), and every exact value against its known form. The
// independent checks with SymPy and mpmath are in tools/verify/calc3a0_check.py.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseTree, compile, readNumber, ExprError } from '../../assets/kv/learn/expr.js';
import * as S from '../../assets/kv/calc/sym.js';
import { valueAt, coordinate } from '../../assets/kv/calc/evaluate.js';
import { describe, sig } from '../../assets/kv/calc/result.js';

const show = (n) => (n.k === 'num' ? n.s : n.k === 'const' ? n.name : n.k === 'var' ? n.name : n.k === 'neg' ? `(-${show(n.a)})` : n.k === 'call' ? `${n.f}(${n.args.map(show).join(',')})` : `(${show(n.a)}${n.op}${show(n.b)})`);
const P = (src, vars = ['x', 'y']) => S.fromText(src, vars);
const pretty = (src, vars) => S.pretty(P(src, vars).expr);

test('expression trees: implicit products split into variables before powers bind', () => {
  const t = (s, v) => show(parseTree(s, { variables: v }));
  assert.equal(t('2xy^2', ['x', 'y']), '((2*x)*(y^2))');
  assert.equal(t('x^2y', ['x', 'y']), '((x^2)*y)');
  assert.equal(t('-x^2', ['x']), '(-(x^2))');
  assert.equal(t('sin(θ)ρ', ['rho', 'theta']), '(sin(theta)*rho)');
  assert.equal(t('2pi x', ['x']), '((2*pi)*x)');
  assert.throws(() => parseTree('q + x', { variables: ['x', 'y'] }), /Unknown name "q"; the variables here are x and y/);
  assert.throws(() => parseTree('xsin(y)', { variables: ['x', 'y'] }), /Unknown function "xsin"/);
  assert.ok(Object.isFrozen(parseTree('x+1', { variables: ['x'] })));
});

test('expression trees: limits and hostile input are refused, never evaluated', () => {
  const bad = ['x'.repeat(201), '('.repeat(30) + 'x' + ')'.repeat(30), 'x' + '+x'.repeat(70), 'constructor(x)', '__proto__', 'x.y', 'x;y', '"x"', 'alert(1)', 'x[0]', '`x`', 'x=>x', '\u0000x'];
  for (const s of bad) assert.throws(() => parseTree(s, { variables: ['x', 'y'] }), (e) => e instanceof ExprError, s.slice(0, 20));
});

test('compile() and readNumber() are unchanged for lessons (behavioural regression)', () => {
  assert.equal(compile('sqrt(a^2 + b^2)').evaluate({ a: 3, b: 4 }), 5);
  assert.equal(readNumber('2pi/3').value, 2 * Math.PI / 3);
  assert.equal(readNumber('1,000').value, 1000);
  assert.equal(readNumber('sind(30)').value, Math.sin(Math.PI / 6));
  assert.match(readNumber('x').error, /Use numbers only/);
  assert.throws(() => compile('θ + 1'), ExprError);   // lessons keep refusing Greek letters, as in Knovay 2.2
});

test('simplification keeps the domain of what was typed', () => {
  const cases = [
    ['x^2/x', 'x', ['x ≠ 0 (division)']],
    ['x*y/y', 'x', ['y ≠ 0 (division)']],
    ['(x^2-1)/(x-1)', '(x² − 1)/(x − 1)', ['x − 1 ≠ 0 (division)']],
    ['sqrt(x)^2', 'x', ['x ≥ 0 (square root)']],
    ['e^(ln(x))', 'x', ['x > 0 (logarithm)']],
    ['ln(e^x)', 'x', []],
    ['x - x', '0', []],
    ['0*(1/x)', '0', ['x ≠ 0 (division)']],
    ['sqrt(x^2+y^2)', '√(x² + y²)', []],
    ['1/(x^2+y^2)', '1/(x² + y²)', ['x² + y² ≠ 0 (division)']],
    ['x^y', 'x^y', ['x > 0 (power with a variable exponent)']],
    ['tan(x)', 'tan(x)', ['cos(x) ≠ 0 (tangent)']],
    ['asin(y)', 'arcsin(y)', ['−1 ≤ y ≤ 1 (inverse sine)']],
  ];
  for (const [src, want, conds] of cases) {
    const F = P(src);
    assert.equal(S.pretty(F.expr), want, src);
    assert.deepEqual(F.conditions.map(S.describeCondition), conds, src);
  }
  // (x²)^(1/2) is |x|, not x: the simplifier must not turn it into x
  assert.notEqual(pretty('(x^2)^(1/2)'), 'x');
  assert.equal(valueAt(P('(x^2)^(1/2)'), { x: -3, y: 0 }).text, '3');
});

test('exact constants: radicals, multiples of π/6 and π/4, cube roots of negatives', () => {
  const v = (s) => valueAt(P(s), { x: 0, y: 0 }).text;
  assert.equal(v('sqrt(8)'), '2√2'); assert.equal(v('sqrt(1/2)'), '√2/2'); assert.equal(v('sqrt(9/4)'), '3/2');
  assert.equal(v('cbrt(-8)'), '−2'); assert.equal(v('5^(3/2)'), '5√5');
  assert.equal(v('sin(pi/6) + cos(pi/4)'), '√2/2 + 1/2'); assert.equal(v('cos(2pi/3)'), '−1/2'); assert.equal(v('tan(pi/3)'), '√3');
  assert.equal(v('sin(x)^2 + cos(x)^2'), '1');
  assert.equal(v('0.1 + 0.2'), '3/10');   // exact decimals: no 0.30000000000000004
});

// Derivatives against centred difference quotients (h = 1e-6) at random points where everything is defined.
test('symbolic derivatives agree with difference quotients', () => {
  let seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  const fns = ['x^3 y - 2x y^2 + 7', 'sin(x y)', 'e^(x^2 - y)', 'ln(x^2 + y^2 + 1)', 'sqrt(x^2 + y^2 + 1)', 'atan(y/x)', 'x^y', 'cos(x)/(2 + sin(y))', 'tan(x/3) y', 'asin(x/4) + acos(y/4)', 'abs(x - 1) y', 'cbrt(x + 3)', 'log(x + 5)', 'hypot(x, y)', 'sind(30x)'];
  for (const src of fns) {
    const F = P(src), f = S.compileFloat(F);
    for (const v of ['x', 'y']) {
      const D = S.derivative(F, v), d = S.compileFloat(D);
      for (let k = 0; k < 20; k++) {
        const p = [0.2 + 1.6 * rnd(), 0.3 + 1.5 * rnd()], e = v === 'x' ? [1e-6, 0] : [0, 1e-6];
        const fq = (f([p[0] + e[0], p[1] + e[1]]) - f([p[0] - e[0], p[1] - e[1]])) / 2e-6, fd = d(p);
        if (!Number.isFinite(fq) || !Number.isFinite(fd)) continue;
        assert.ok(Math.abs(fq - fd) <= 1e-5 * Math.max(1, Math.abs(fd)), `${src} d/d${v} at ${p}: ${fd} vs ${fq}`);
      }
    }
  }
});

test('derivative formulas and where they hold', () => {
  const d = (src, v, vars) => { const D = S.derivative(P(src, vars), v); return [S.pretty(D.expr), D.conditions.map(S.describeCondition)]; };
  assert.deepEqual(d('sqrt(x)', 'x'), ['1/(2√x)', ['x > 0 (square root, division)']]);
  assert.deepEqual(d('atan(y/x)', 'x'), ['−y/(x² + y²)', ['x ≠ 0 (division)', 'x² + y² ≠ 0 (division)']]);
  assert.deepEqual(d('abs(x)', 'x'), ['x/|x|', ['x ≠ 0 (division)']]);
  assert.deepEqual(d('asin(x)', 'x'), ['1/√(1 − x²)', ['−1 ≤ x ≤ 1 (inverse sine)', '1 − x² > 0 (even root, division)']]);
  assert.deepEqual(d('x^y', 'y'), ['ln(x) x^y', ['x > 0 (power with a variable exponent)']]);
  // |x|^(3/2) is differentiable at 0, but the formula d/dx gives does not apply there: the page says "the formula".
  const D = S.derivative(P('abs(x)^(3/2)'), 'x');
  assert.equal(valueAt(D, { x: 0, y: 0 }).kind, 'undefined');
  assert.match(valueAt(D, { x: 0, y: 0 }).reason, /formula does not apply/);
  // |x|³ simplifies to 3x|x|, defined at 0, where it gives the correct f′(0) = 0
  const D3 = S.derivative(P('abs(x)^3'), 'x');
  assert.equal(S.pretty(D3.expr), '3x|x|'); assert.equal(valueAt(D3, { x: 0, y: 0 }).text, '0'); assert.equal(valueAt(D3, { x: -2, y: 0 }).text, '−12');
  // on the edge of the domain the value is one-sided, and says so
  const E = valueAt(S.derivative(P('sqrt(x)^2'), 'x'), { x: 0, y: 0 });
  assert.equal(E.text, '1'); assert.equal(E.oneSided, true); assert.match(describe(E), /one-sided/);
});

test('kinds of result: exact, approx, undefined, indeterminate, unresolved', () => {
  const at = (src, x) => valueAt(P(src, ['x']), { x });
  assert.equal(at('x^2 + 1', '1/2').text, '5/4');
  assert.equal(at('x^2 + 1', '0.1').text, '101/100');
  assert.equal(at('x^2 + 1', 0.1).kind, 'approx');
  assert.equal(at('sin(x)', 1).text, 'sin(1)');
  assert.equal(at('1/x', 0).kind, 'undefined');
  assert.equal(at('ln(x)', 0).reason, 'the logarithm of 0 is not defined');
  assert.equal(at('ln(x)', -1).reason, 'the logarithm of a negative number is not a real number');
  assert.equal(at('sqrt(x)', -2).kind, 'undefined');
  assert.equal(at('asin(x)', 2).kind, 'undefined');
  assert.equal(at('tan(x)', 'pi/2').kind, 'undefined');
  const ind = at('(x^2 - 1)/(x - 1)', 1); assert.equal(ind.kind, 'indeterminate'); assert.equal(ind.form, '0/0');
  assert.equal(at('x/x', 0).form, '0/0'); assert.equal(at('x^0', 0).form, '0^0');
  // a denominator that is identically 0 makes the expression undefined everywhere: refused when it is read
  for (const s of ['1/(sin(x)^2 + cos(x)^2 - 1)', '1/(e^x - e^x)', 'ln(0*x)']) assert.throws(() => P(s, ['x']), /not defined anywhere/, s);
  // a denominator that may or may not be 0, which floating point cannot decide: unresolved, not a number
  assert.equal(at('1/(sin(x)^2 + cos(x)^2 - 1 + x - x + 1e-30)', 1).kind, 'exact');
  assert.equal(at('e^x', 1000).kind, 'unresolved');
  assert.equal(at('1/(x - 1e-20)', 0).kind, 'exact');                    // exact arithmetic sees 1e−20 ≠ 0
  assert.equal(valueAt(P('1/(x - 0.1)', ['x']), { x: 0.1 }).kind, 'unresolved');   // the float 0.1 is not exactly 1/10
  assert.equal(valueAt(P('1/(x - 0.1)', ['x']), { x: '0.1' }).kind, 'undefined');   // the decimal 0.1 is
});

test('floating-point extremes and invalid points never give a misleading number', () => {
  const F = P('x*y', ['x', 'y']);
  for (const [p, kind] of [[{ x: 1e308, y: 10 }, 'unresolved'], [{ x: 5e-324, y: 5e-324 }, 'approx'], [{ x: NaN, y: 1 }, 'undefined'], [{ x: Infinity, y: 1 }, 'undefined'], [{ x: 'abc', y: 1 }, 'undefined'], [{ x: 1 }, 'undefined']]) {
    const r = valueAt(F, p);
    assert.equal(r.kind, kind, JSON.stringify(p));
    if (r.kind === 'approx') assert.ok(Number.isFinite(r.value));
  }
  assert.equal(coordinate('1/0').error !== undefined, true);
});

test('describe() never shows an approximation as exact, nor a failure as a number', () => {
  assert.match(describe({ kind: 'approx', value: 1 / 3, method: 'm', error: { kind: 'estimate', value: 1e-12 } }), /^≈ 0\.333333 \(m, estimated error 1 × 10\^−12\)$/);
  assert.match(describe({ kind: 'approx', value: 2, method: 'm', error: { kind: 'bound', value: 1e-6, assumes: 'f continuous' } }), /error at most .* \(f continuous\)/);
  assert.match(describe({ kind: 'undefined', reason: 'r' }), /^not defined here/);
  assert.match(describe({ kind: 'exact', value: 1, text: 'x'.repeat(90) }), /^≈ 1 \(the exact value is known but too long to show\)$/);
  assert.equal(sig(-0.000123456789), '−0.000123457');
});

test('unsupported functions and oversized expressions are refused with a message', () => {
  for (const s of ['floor(x)', 'min(x, y)', 'sign(x)', 'atan2(y, x)']) assert.throws(() => P(s), (e) => e instanceof S.SymError, s);
  // repeated differentiation that grows past the size limit is refused, not computed for minutes
  assert.throws(() => { let D = P('sin(x y) e^(x^2) ln(x^2 + y^2 + 1)'); for (let i = 0; i < 30; i++) D = S.derivative(D, i % 2 ? 'y' : 'x'); }, (e) => e instanceof S.SymError && /too (long|large)/.test(e.message));
});

test('spoken forms for screen readers', () => {
  assert.equal(S.spoken(P('sqrt(x^2+y^2)').expr), 'the square root of x squared plus y squared');
  assert.equal(S.spoken(P('x^2 y').expr), 'x squared y');
  assert.equal(S.spoken(P('1/(x+1)').expr), '1 over x plus 1');
});

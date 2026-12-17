// Derivative existence kept apart from the derivative formula (brief part 1, section 8). Expected answers are worked
// by hand from the definition (the limit of the difference quotient); the independent check repeats them with SymPy.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../../assets/kv/calc/sym.js';
import { valueAt } from '../../assets/kv/calc/evaluate.js';
import { derivativeAt, describeDerivativeAt } from '../../assets/kv/calc/diffat.js';

const at = (src, x0, v = 'x', y0 = 0) => derivativeAt(S.fromText(src, ['x', 'y']), v, { x: x0, y: y0 });

test('the three cases of the brief: √(x⁴), |x| and |x|^(3/2) at 0', () => {
  const a = at('sqrt(x^4)', 0);   // √(x⁴) = x²: differentiable at 0, derivative 0, though the formula 2x³/√(x⁴) needs x ≠ 0
  assert.equal(a.existence, 'exists'); assert.equal(a.kind, 'exact'); assert.equal(a.value, 0); assert.equal(a.how, 'identity'); assert.equal(a.formulaApplies, false);
  const b = at('abs(x)', 0);      // one-sided derivatives +1 and −1
  assert.equal(b.existence, 'nonexistent'); assert.match(b.reason, /one-sided derivatives/);
  const c = at('abs(x)^(3/2)', 0); // |h|^(3/2)/h → 0
  assert.equal(c.existence, 'exists'); assert.equal(c.value, 0); assert.equal(c.how, 'rule');
  assert.equal(valueAt(S.derivative(S.fromText('abs(x)^(3/2)', ['x']), 'x'), { x: 0 }).kind, 'undefined', 'the formula itself still does not apply there');
});

test('five different answers, never "does not exist" from a formula that fails', () => {
  assert.equal(at('1/x', 0).existence, 'function-undefined');
  assert.equal(at('ln(x)', 0).existence, 'function-undefined');
  const edge = at('x^(3/2)', 0); assert.equal(edge.existence, 'one-sided'); assert.equal(edge.value, 0);
  const root = at('sqrt(x)', 0); assert.equal(root.existence, 'nonexistent'); assert.match(root.reason, /without bound/);
  assert.equal(at('cbrt(x)', 0).existence, 'nonexistent', 'a vertical tangent');
  // (x + 1)|x| has no derivative at 0 (one-sided derivatives ±1), but no rule here decides it: not decided, never "no"
  const open = at('(x+1)*abs(x)', 0);
  assert.equal(open.existence, 'unresolved'); assert.equal(open.kind, 'unresolved'); assert.match(describeDerivativeAt(open), /^not decided/);
  // x|x| was "not decided" until 3B (correction C): a product vanishing to total order 2 > 1 now has derivative 0
  const xabs = at('x*abs(x)', 0);
  assert.equal(xabs.existence, 'exists'); assert.equal(xabs.value, 0); assert.equal(xabs.how, 'rule'); assert.match(xabs.note, /total order 2/);
});

test('identities keep the domain; rules use u′ at a zero of u', () => {
  assert.equal(at('cbrt(x^3)', 0).value, 1);
  assert.equal(at('abs(x^2)', 0).value, 0);
  assert.equal(at('sqrt(x^6)', 0).value, 0, '√(x⁶) = |x|³');
  assert.equal(at('sqrt(x^2)', 0).existence, 'nonexistent', '√(x²) = |x|');
  assert.equal(at('abs(x - 1)', 1).existence, 'nonexistent');
  assert.equal(at('abs(x^2 - 1)', 1).existence, 'nonexistent');
  assert.equal(at('abs(sin(x))', 0).existence, 'nonexistent');
  assert.equal(at('3*abs(x)', 0).existence, 'nonexistent');
  assert.equal(at('abs(x)^(5/2)', 0).value, 0);
  assert.equal(at('abs(x)^(1/2)', 0).existence, 'nonexistent');
  // the identity is used with f's original domain: √(x⁴)/x is still undefined at 0
  assert.equal(at('sqrt(x^4)/x', 0).existence, 'function-undefined');
});

test('partial derivatives: the other variables are held fixed', () => {
  assert.equal(at('abs(x - y)', 1, 'x', 1).existence, 'nonexistent');
  assert.equal(at('sqrt(x^2 + y^2)', 0, 'x', 1).value, 0);
  // 3B: holding y = 0 gives √(x²) = |x|, which has no derivative at 0 (before 3B this was "not decided")
  const cone = at('sqrt(x^2 + y^2)', 0, 'x', 0); assert.equal(cone.existence, 'nonexistent'); assert.match(cone.reason, /y = 0 held/);
  assert.equal(at('sqrt(abs(x*y))', 0, 'x', 0).value, 0, 'f is 0 along the x-axis');
  assert.equal(at('(x^2 + y^2)^(1/3)', 0, 'x', 0).existence, 'unresolved', 'still not decided by these rules: never a guess');
  assert.equal(at('x^2*y', 1, 'y', 2).value, 1);
});

test('sums term by term: one term without a derivative makes the sum have none; two such terms are not decided', () => {
  assert.equal(at('abs(x) + y', '0', 'x', '1/2').existence, 'nonexistent');
  // a floating-point coordinate (0.5 as a float) makes the evaluation approximate, so u = 0 exactly is not established
  // and the rule does not apply: not decided, rather than a claim on approximate evidence
  assert.equal(at('abs(x) + y', 0, 'x', 0.5).existence, 'unresolved');
  assert.equal(at('abs(x) + x^2 + 3', 0).existence, 'nonexistent');
  const s = at('abs(x)^(3/2) + sin(x)', 0); assert.equal(s.existence, 'exists'); assert.equal(s.value, 1);
  assert.equal(at('abs(x) - abs(x - 0)', 0).existence !== 'nonexistent', true, 'never "does not exist" when two terms might cancel');
  assert.equal(at('abs(x) + abs(x - 1)', 0).existence, 'nonexistent', 'the second term has a derivative at 0');
  assert.equal(at('abs(x) + abs(2*x)', 0).existence, 'unresolved', 'two terms without derivatives: not decided by this rule');
});

test('the domain along the line of differentiation: two-sided on an edge, and isolated points', () => {
  // √y + x at (0, 0): on the edge of the domain y ≥ 0, but moving in x keeps y = 0, inside the domain on both sides
  const a = at('sqrt(y) + x', '0', 'x', '0');
  assert.equal(a.existence, 'exists'); assert.equal(a.value, 1); assert.equal(a.oneSided, false); assert.match(describeDerivativeAt(a), /two-sided/);
  assert.equal(at('sqrt(x) + y', '0', 'y', '0').existence, 'exists');
  // x + 0·√(−x²): the domain is the single point x = 0, so there is no difference quotient to take a limit of, although
  // the formula 1 applies there
  const b = at('x + 0*sqrt(-x^2)', '0');
  assert.equal(b.existence, 'nonexistent'); assert.match(b.reason, /isolated/);
  assert.equal(at('x + sqrt(-(x - 1)^2 - y^2)', '1', 'x', '0').existence, 'nonexistent', 'isolated along x in 2D');
  // one side only: still one-sided; moving in y off the edge of y ≥ 0
  assert.equal(at('x^(3/2)', '0').existence, 'one-sided');
  assert.equal(at('y + 0*x', '1', 'y', '0').existence, 'exists');
  assert.equal(at('sqrt(y) + x', '0', 'y', '0').existence, 'nonexistent', 'one-sided and unbounded: (√h)/h grows without bound');
  assert.equal(at('y*sqrt(y)', '0', 'y', '0').existence, 'one-sided');
});

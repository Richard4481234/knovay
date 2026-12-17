// Reference page: symbolic derivatives with their domains, and every kind of result (Milestone 3A.0, developer only).
import * as S from '../calc/sym.js';
import { valueAt } from '../calc/evaluate.js';
import { describe as describeResult } from '../calc/result.js';
import { quad, integrate, integratePower } from '../calc/quad.js';
import { curve, length } from '../calc/curves.js';
import { derivativeAt, describeDerivativeAt } from '../calc/diffat.js';
import { $, expressionInput } from './devlab.js';

const V = ['x', 'y', 'z'];
let F = null;
const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
const where = (G) => (G.conditions.length ? G.conditions.map(S.describeCondition).join('; ') : 'everywhere');
function point() { return { x: $('#c3-px').value.trim(), y: $('#c3-py').value.trim(), z: $('#c3-pz').value.trim() }; }
function table() {
  if (!F) return;
  const p = point(), rows = [['f', F], ...V.map((v) => [`∂f/∂${v}`, S.derivative(F, v)])];
  // f by its value; each partial derivative by whether it exists at the point, which is not whether its formula applies
  $('#c3-rows').innerHTML = rows.map(([name, G], i) => {
    const r = i === 0 ? valueAt(G, p) : derivativeAt(F, V[i - 1], p), text = i === 0 ? describeResult(r) : describeDerivativeAt(r);
    return `<tr><th scope="row">${name}</th><td><span aria-hidden="true">${esc(S.pretty(G.expr))}</span><span class="kv-visually-hidden">${esc(S.spoken(G.expr))}</span></td><td>${esc(where(G))}</td><td data-kind="${r.existence || r.kind}">${esc(text)}</td></tr>`;
  }).join('');
  // second derivatives: only where the first-derivative formula applies at the point; otherwise not decided here
  const H = V.map((a) => V.map((b) => { const Da = S.derivative(F, a), ra = valueAt(Da, p); return valueAt(F, p).kind === 'undefined' ? { existence: 'function-undefined' } : ['exact', 'approx'].includes(ra.kind) ? derivativeAt(Da, b, p) : { existence: 'unresolved', kind: 'unresolved', reason: `the formula for ∂f/∂${a} does not apply here, so this is not decided` }; }));
  $('#c3-hess').innerHTML = `<table class="c3-table"><caption class="kv-visually-hidden">Second partial derivatives at the point; row i, column j is the derivative in the i-th then the j-th variable</caption><thead><tr><th></th>${V.map((v) => `<th scope="col">∂/∂${v}</th>`).join('')}</tr></thead><tbody>${H.map((row, i) => `<tr><th scope="row">∂/∂${V[i]}</th>${row.map((r) => `<td data-kind="${r.existence || r.kind}">${esc(describeDerivativeAt(r))}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function kinds() {
  const T = (src, vars = ['x']) => S.fromText(src, vars), I = (src) => S.fromText(src, ['t']);
  const rows = [
    ['f(x, y) = x²/x at x = 3 (simplified to x, with x ≠ 0 kept)', valueAt(T('x^2/x'), { x: 3 })],
    ['sin(x) at x = π/6', valueAt(T('sin(x)'), { x: 'pi/6' })],
    ['sin(x) at x = 1', valueAt(T('sin(x)'), { x: 1 })],
    ['x² + 1 at x = 0.1 typed as a decimal (exact) …', valueAt(T('x^2 + 1'), { x: '0.1' })],
    ['… and at the floating-point number 0.1', valueAt(T('x^2 + 1'), { x: 0.1 })],
    ['x²/x at x = 0', valueAt(T('x^2/x'), { x: 0 })],
    ['1/x at x = 0', valueAt(T('1/x'), { x: 0 })],
    ['ln(x) at x = −1', valueAt(T('ln(x)'), { x: -1 })],
    ['(x² − 1)/(x − 1) at x = 1', valueAt(T('(x^2 - 1)/(x - 1)'), { x: 1 })],
    ['x⁰ at x = 0', valueAt(T('x^0'), { x: 0 })],
    ['1/(x − 0.1) at the floating-point number 0.1, which is not exactly 1/10', valueAt(T('1/(x - 0.1)'), { x: 0.1 })],
    ['eˣ at x = 1000', valueAt(T('e^x'), { x: 1000 })],
    ['∫₀¹ x^(−1/2) dx, exactly', integratePower('-1/2', 0, 1)],
    ['∫₀¹ x^(−1) dx, exactly', integratePower(-1, 0, 1)],
    ['∫₀^π sin t dt, by quadrature', integrate(I('sin(t)'), 0, Math.PI)],
    ['∫₁⁰ e^(10t) dt (bounds reversed: the sign changes)', integrate(I('e^(10t)'), 1, 0)],
    ['∫₀¹ dt/t', integrate(I('1/t'), 0, 1)],
    ['∫₀¹ ln(t) dt (improper: ln is undefined at 0)', integrate(I('ln(t)'), 0, 1)],
    ['∫₀¹ of a peak of width 10⁻⁴ at t = 0.12345, sampled without help: missed', quad((t) => Math.exp(-((t - 0.12345) ** 2) / 1e-8), 0, 1)],
    ['… the same peak, typed, so interval enclosures can find it', integrate(I('exp(-(t - 0.12345)^2/10^(-8))'), 0, 1)],
  ];
  // an expression that is defined nowhere is refused when it is read, with the reason
  try { T('1/(sin(x)^2 + cos(x)^2 - 1)'); } catch (e) { rows.push(['1/(sin²x + cos²x − 1), whose denominator is identically 0', { kind: 'refused', describe: e.message }]); }
  const H = curve(['cos(t)', 'sin(t)', 't/4']), L = length(H, 0, 4 * Math.PI);
  rows.push(['Length of the helix (cos t, sin t, t/4), 0 ≤ t ≤ 4π (exactly √17·π)', L]);
  rows.push(['… its inscribed polygon with 256 chords', { kind: 'bound', describe: `at least ${L.lowerBound.value.toPrecision(6)} (a lower bound: no chord is longer than its arc)` }]);
  $('#c3-kinds').innerHTML = rows.map(([what, r]) => `<tr><th scope="row">${esc(what)}</th><td>${r.kind}${r.kind === 'approx' && r.error ? ` (${r.error.kind})` : ''}</td><td data-kind="${r.kind}">${esc(r.describe || describeResult(r))}</td></tr>`).join('');
}
for (const id of ['#c3-px', '#c3-py', '#c3-pz']) $(id).addEventListener('change', table);
expressionInput($('#c3-f'), { variables: V, msg: $('#c3-f-msg'), readAs: $('#c3-f-read'), conditions: $('#c3-f-cond'), onChange: (G) => { F = G; table(); } });
kinds();
existence();

// Derivative or formula? The cases of brief part 1, section 8, computed live.
function existence() {
  const cases = [['sqrt(x^4)', '0'], ['abs(x)', '0'], ['abs(x)^(3/2)', '0'], ['sqrt(x)', '0'], ['x^(3/2)', '0'], ['cbrt(x)', '0'], ['cbrt(x^3)', '0'], ['x*abs(x)', '0'], ['1/x', '0'], ['abs(sin(x))', '0']];
  const label = { 'function-undefined': 'f undefined', exists: 'exists', 'one-sided': 'one-sided', nonexistent: 'proved not to exist', unresolved: 'not decided' };
  $('#c3-exist').innerHTML = cases.map(([src, x0]) => { const G = S.fromText(src, ['x']), r = derivativeAt(G, 'x', { x: x0 }); return `<tr><th scope="row">${esc(S.pretty(G.expr))} at x = ${x0}</th><td>${esc(r.existence === 'function-undefined' ? '—' : r.formulaApplies ? 'yes' : 'no')}</td><td data-kind="${r.existence}">${esc(label[r.existence])}</td><td>${esc(describeDerivativeAt(r))}</td></tr>`; }).join('');
}

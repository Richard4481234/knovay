// What a computation can come back as, in Calculo 3D (Milestone 3A.0). Every number shown on a page is one of these,
// so a page can never present a guess as a fact or a failure as a number.
//
//   exact         an exact value: a fraction, or an exact expression in √, π, e and function values (√2/2, sin 1).
//                 value is its floating-point approximation for drawing, never shown as the result itself.
//   approx        a floating-point approximation. method says how it was obtained. error, when known, is either
//                 { kind: 'estimate', value } (what the method believes, not a promise) or
//                 { kind: 'bound', value, assumes } (proved under the stated assumption, such as "f is continuous").
//   undefined     the point is outside the domain (1/0, ln(−1), √(−2)). reason says which operation fails.
//   indeterminate the expression takes a form such as 0/0 or 0^0 at the point: it is not defined there, and the form
//                 alone does not say what a limit would be.
//   divergent     the quantity is proved to grow without bound (an improper integral of 1/x on [0, 1], for example).
//   unresolved    the method could not decide or did not reach its tolerance (overflow, a point too close to the
//                 edge of the domain to decide in floating point, quadrature that did not converge). No number is
//                 given, because any number would mislead.
export const KINDS = ['exact', 'approx', 'undefined', 'indeterminate', 'divergent', 'unresolved'];

export const exact = (value, text, extra = {}) => ({ kind: 'exact', value, text, ...extra });
export const approx = (value, method, error = null, extra = {}) => {
  if (!Number.isFinite(value)) return unresolved('The computation overflowed or failed in floating point.', { method });
  return { kind: 'approx', value, method, error, ...extra };
};
export const estimate = (value) => ({ kind: 'estimate', value });
export const bound = (value, assumes) => ({ kind: 'bound', value, assumes });
export const undef = (reason, extra = {}) => ({ kind: 'undefined', reason, ...extra });
export const indeterminate = (form, reason, extra = {}) => ({ kind: 'indeterminate', form, reason, ...extra });
export const divergent = (reason, extra = {}) => ({ kind: 'divergent', reason, ...extra });
export const unresolved = (reason, extra = {}) => ({ kind: 'unresolved', reason, ...extra });
export const isNumber = (r) => r && (r.kind === 'exact' || r.kind === 'approx');

// Six significant figures, the minus sign as − (U+2212), and no "-0".
export function sig(x, digits = 6) {
  if (!Number.isFinite(x)) return String(x);
  if (x === 0) return '0';
  const a = Math.abs(x);
  let s = a >= 1e-4 && a < 1e7 ? String(Number(a.toPrecision(digits))) : a.toExponential(digits - 1).replace(/\.?0+e/, 'e').replace('e+', ' × 10^').replace('e-', ' × 10^−');
  return (x < 0 ? '−' : '') + s;
}

// How a result reads on a page: exact values as written, approximations with ≈ and how they were obtained, and the
// non-numbers in words. Never a bare number for an approximation.
export function describe(r) {
  switch (r.kind) {
    case 'exact': return (r.text.length > 80 ? `≈ ${sig(r.value)} (the exact value is known but too long to show)` : r.text) + (r.oneSided ? ' (one-sided: this point is on the edge of the domain)' : '');
    case 'approx': {
      const err = r.error ? (r.error.kind === 'bound' ? `, error at most ${sig(r.error.value, 2)} (${r.error.assumes})` : `, estimated error ${sig(r.error.value, 2)}`) : '';
      // an estimate that cannot be told from 0 is never presented as a proved 0
      const zero = r.error && r.error.kind === 'estimate' && Math.abs(r.value) <= r.error.value;
      const parts = [r.method + err];
      if (r.gap) parts.push(`its samples are up to ${sig(r.gap, 2)} apart, so a feature narrower than that could be missed`);
      if (r.enclosure) parts.push(`interval enclosures put it between ${sig(r.enclosure[0], 4)} and ${sig(r.enclosure[1], 4)}`);
      return `≈ ${sig(r.value)}${zero ? ', which is 0 within its estimated error but not shown to be exactly 0' : ''} (${parts.join('; ')})`;
    }
    case 'undefined': return `not defined here: ${r.reason}`;
    case 'indeterminate': return `not defined here: the expression takes the form ${r.form}, which does not determine a value${r.reason ? ` (${r.reason})` : ''}`;
    case 'divergent': return `diverges: ${r.reason}`;
    case 'unresolved': return `could not be computed reliably: ${r.reason}`;
    default: return '';
  }
}

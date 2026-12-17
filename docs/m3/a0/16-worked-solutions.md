# 16. Worked solutions for the human review worksheet

These are for comparison after working the worksheet. They were written with the help of an AI assistant, which also
wrote the engine. That is exactly why an independent human review is asked for: please check these too.

## A. Contours and domains

**A1.** On y = 0, f = x³⁰ = 0.01, so x = 0.01^(1/30) = 10^(−2/30) = 10^(−1/15). Then
log₁₀ x = −0.0666…, and x = 10^(−0.0666…) = e^(−0.153505…) ≈ 0.8576958986.
(At 40 digits: 0.8576958985908940…) f is increasing on [0, 1], so this is the only crossing.

**A2.** The expression is defined exactly where its denominator is not 0, so the domain is x ≠ 1/4 (for all y). Where it
is defined, its value is 1. The cell [0, 1] × [0, 1] contains the line x = 1/4, where f is undefined. Drawing the cell
as one flat piece would show f as defined there, so it must not be drawn. Simplifying the formula to 1 does not
change the domain.

**A3.** The domain is x² + y² − 1 ≥ 0, so x² + y² ≥ 1, the closed outside of the unit disc. A cell touching the circle
at a corner from outside lies in the domain: g = x² + y² − 1 ≥ 0 on it, with g = 0 at the corner.
- **Why an interval bound cannot prove it:** an interval method can prove g ≥ 0 only if its computed lower bound is
  ≥ 0. Here the true minimum is exactly 0, and the computed bound is widened outward by rounding, so it comes out
  slightly below 0.
- **Why splitting does not help:** the piece containing the corner always has the same problem.
- **Conclusion:** the cell cannot be proved inside, and calling it "unresolved" is the honest outcome.

**A4.** Yes. For (x − 0.1)(y − 0.1) = 0.05 on one cell over [−1, 1]²:
- the curve meets the left edge at (−1, 0.0545…) and the bottom edge at (0.0545…, −1);
- the straight segment between them has midpoint (−0.473, −0.473);
- there, f = (−0.573)² ≈ 0.328, so |f − c| ≈ 0.278;
- the curve itself crosses the diagonal at (0.1 − √0.05, 0.1 − √0.05) ≈ (−0.124, −0.124), much nearer the cell's
  centre than the segment is.

Accurate vertices make an accurate polyline only when the cells are small compared with the curve's bending.

## B. Integrals

**B1.** Let σ² = 10⁻⁸/2. The integrand is exp(−(x − a)²/(2σ²)), with σ ≈ 7.07 × 10⁻⁵ and a = 0.12345.
- **The integral over the whole line:** √(2π)·σ = √(π · 10⁻⁸) = √π · 10⁻⁴ ≈ 1.7724538509 × 10⁻⁴.
- **Why the ends of [0, 1] do not matter:** the nearest end is 0.12345 from the peak, about 1,746 σ away. The mass
  beyond it is below e^(−1.5×10⁶), so restricting to [0, 1] changes nothing at any printed precision.
- **Answer:** 1.77245 × 10⁻⁴.

**B2.** Gauss–Kronrod samples [0, 1] at 15 fixed points. The nearest to 0.12345 is 0.5(1 − 0.7415…) ≈ 0.129234, about
0.0058 from it, or about 82 σ away. At every sample the integrand is below e^(−3300), so every sum is 0. The error estimate is the difference between
two rules on the same samples, so it is also 0, or rounding-small. The estimate measures disagreement between rules,
not features they never saw.

**B3.** ∫₀¹ e^(10x) dx = (e¹⁰ − 1)/10, so ∫₁⁰ e^(10x) dx = −(e¹⁰ − 1)/10.
e¹⁰ = 22026.46579480672…, so the value is −2202.546579480672… ≈ −2202.546579.

**B4.**
- **The first:** ∫₀¹ x^(−1/2) dx = [2√x]₀¹ = 2 (improper at 0, convergent). So ∫₁⁰ x^(−1/2) dx = −2.
- **The second:** ∫ₑ¹ dx/x = −ln ε → ∞ as ε → 0⁺, so ∫₀¹ dx/x diverges. Reversing the bounds does not change that:
  ∫₁⁰ dx/x diverges.

**B5.** ln t is undefined at t = 0 and unbounded near it, so ∫₀¹ ln t dt is an improper integral. It is the limit of
∫ₑ¹ ln t dt = [t ln t − t]ₑ¹ = −1 − ε ln ε + ε → −1. Calling it improper, and not computing it as an ordinary
(Riemann) integral on [0, 1], is correct. It does converge, to −1. The engine does not claim that it diverges, only
that it does not compute improper integrals numerically.

## C. Derivatives at a point

In every case, f(0) = 0 where f is defined at 0.

| # | (f(h) − f(0))/h | Limit | f′(0) |
|---|---|---|---|
| C1 | √(h⁴)/h = h²/h = h | 0 | 0 (indeed √(x⁴) = x² for every real x) |
| C2 | \|h\|/h = sign h | +1 from the right, −1 from the left | does not exist |
| C3 | \|h\|^(3/2)/h = sign(h)·\|h\|^(1/2) | 0 from both sides | 0 |
| C4 | √h/h = h^(−1/2), for h > 0 only | +∞ | no (finite) one-sided derivative; the tangent is vertical |
| C5 | h^(3/2)/h = h^(1/2), for h > 0 only | 0 | one-sided derivative 0 |
| C6 | ∛h/h = h^(−2/3) | +∞ from both sides | does not exist (vertical tangent) |
| C7 | ∛(h³)/h = h/h = 1 | 1 | 1 (∛(x³) = x for every real x) |
| C8 | h\|h\|/h = \|h\| | 0 | 0: it exists, although the engine does not decide it |
| C9 | (\|h\| + 1/2 − 1/2)/h = \|h\|/h | ±1 | does not exist |

**C10.**
- **The theorem:** if both partial derivatives exist near the point and are continuous at the point, then f is
  differentiable there, and the tangent plane is z = f(a, b) + f_x(a, b)(x − a) + f_y(a, b)(y − b).
- **Why the engine can use it:** when the partial derivative formulas apply on a whole neighbourhood, they are
  continuous there (every function the engine supports is continuous on its domain).
- **A counterexample to "partials suffice":** f(x, y) = xy/(x² + y²) for (x, y) ≠ (0, 0), with f(0, 0) = 0.
  - f(x, 0) = 0 and f(0, y) = 0, so f_x(0, 0) = f_y(0, 0) = 0.
  - Yet f = 1/2 along y = x, so f is not even continuous at the origin, and it has no tangent plane there.

**C11.** The rule is correct.
- **Proof:** u is differentiable at a with u(a) = 0, so |u(a + h)| ≤ M|h| for small h. Then
  ||u(a + h)|^p / h| ≤ M^p |h|^(p − 1) → 0 when p > 1, so the derivative is 0.
- **Is p > 1 needed?** Yes, in general.
  - p = 1 with u = x gives |x|, which has no derivative (C2).
  - For p < 1 with u′(a) ≠ 0, the quotient is unbounded (C6, and |x|^(1/2)).

**C12.**
- **The first part is correct.** If (g + h)′(a) existed, then h′(a) = (g + h)′(a) − g′(a) would exist, which
  contradicts the assumption.
- **The second part: yes, the sum can have a derivative.**
  - g = |x| and h = −|x| have none at 0, but g + h = 0 does.
  - So when two or more terms lack a derivative, nothing follows. That is why the engine answers "not decided" for
    |x| + |2x| (whose derivative in fact does not exist, since |x| + |2x| = 3|x|).

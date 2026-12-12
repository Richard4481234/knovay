# 16. Human mathematical review worksheet: the groundwork corrections

**For a mathematics teacher or another qualified reviewer. No one has reviewed these yet.** The worked solutions are in
a separate file (`16-worked-solutions.md`). Please work each item first, then compare.

For each item:
1. Write your own answer.
2. Check what the engine says (shown under "Engine"), on the reference pages or in report 14.
3. Mark **Agree**, **Disagree** or **Unsure**, and add a note. A disagreement is the most useful outcome: please
   describe it.

Reviewer: ____________________   Date: ____________   Qualification (optional): ____________________

## A. Contours and domains

**A1.** f(x, y) = x³⁰ on [0, 1]². Where does the level curve f = 0.01 cross the bottom edge y = 0? Give x to 10 decimal
places.
Engine: x = 0.8576958985908941. Your answer: __________   Agree / Disagree / Unsure. Notes: __________

**A2.** f(x, y) = (x − 0.25)/(x − 0.25). What is the domain of f? Should a surface drawn over [0, 1]² as one single cell
be drawn?
Engine: the domain is x ≠ 1/4; the single cell is not drawn (excluded). Your answer: __________
Agree / Disagree / Unsure. Notes: __________

**A3.** f(x, y) = √(x² + y² − 1). What is the domain? A square cell whose corner touches the unit circle from outside
lies wholly inside the domain. Why might a method based on interval bounds still be unable to prove that?
Engine: the domain is x² + y² ≥ 1; such cells are left "unresolved" and not drawn. Your answer: __________
Agree / Disagree / Unsure. Notes: __________

**A4.** A contour is drawn as straight segments between points that lie exactly on the level curve. Can the drawn
segment be far from the curve? Give an example.
Engine (report 14): yes; for (x − 0.1)(y − 0.1) = 0.05 on one cell over [−1, 1]², a segment's midpoint has
|f − c| ≈ 0.28. Your answer: __________   Agree / Disagree / Unsure.

## B. Integrals

**B1.** ∫₀¹ exp(−(x − 0.12345)²/10⁻⁸) dx. Give its value to 6 significant figures, and explain why integrating over
(−∞, ∞) instead changes nothing at that precision.
Engine: 1.77245 × 10⁻⁴. Your answer: __________   Agree / Disagree / Unsure. Notes: __________

**B2.** Why can a method that evaluates the integrand at 15 points report ≈ 0 for B1, with a tiny error estimate?
Engine (report 14): every sample misses the peak; the estimate compares two rules on the same missed samples.
Your answer: __________   Agree / Disagree / Unsure.

**B3.** ∫₁⁰ e^(10x) dx. Exact value, and its value to 10 significant figures.
Engine: −2202.546579. Your answer: __________   Agree / Disagree / Unsure.

**B4.** ∫₁⁰ x^(−1/2) dx and ∫₁⁰ x⁻¹ dx.
Engine: −2, and divergent. Your answer: __________   Agree / Disagree / Unsure.

**B5.** ∫₀¹ ln t dt converges (to −1). The engine refuses to compute it as an ordinary integral and calls it improper.
Is that a correct description of the integral?
Your answer: __________   Agree / Disagree / Unsure.

## C. Derivatives at a point

For each, decide from the definition, the limit of (f(0 + h) − f(0))/h, whether f′(0) exists, and its value.

| # | f(x) | Engine | Your answer | Agree / Disagree / Unsure |
|---|---|---|---|---|
| C1 | √(x⁴) | exists, 0 | | |
| C2 | \|x\| | does not exist (one-sided derivatives +1 and −1) | | |
| C3 | \|x\|^(3/2) | exists, 0 | | |
| C4 | √x (domain x ≥ 0) | does not exist (the difference quotient from the right grows without bound) | | |
| C5 | x^(3/2) (domain x ≥ 0) | one-sided derivative 0 | | |
| C6 | ∛x | does not exist (vertical tangent) | | |
| C7 | ∛(x³) | exists, 1 | | |
| C8 | x·\|x\| | **not decided** by the engine | | |
| C9 | ∂/∂x of \|x\| + y at (0, 1/2) | does not exist | | |

**C10.** The engine draws a tangent plane only when both partial derivative formulas apply on a whole neighbourhood of
the point. Name the theorem that justifies this, and give an example of a function whose partial derivatives both
exist at a point where it has no tangent plane.
Your answer: __________   Agree / Disagree / Unsure.

**C11.** Rule used by the engine: if u is differentiable at a with u(a) = 0, and p > 1, then |u|^p has derivative 0 at a.
Is the rule correct? Is the condition p > 1 needed?
Your answer: __________   Agree / Disagree / Unsure.

**C12.** Rule used by the engine: if g′(a) exists and h′(a) does not, then (g + h)′(a) does not exist. Correct?
And if neither g′(a) nor h′(a) exists, can (g + h)′(a) exist?
Your answer: __________   Agree / Disagree / Unsure.

## Overall

Anything the pages or reports state that you think is wrong, misleading or unclear:

______________________________________________________________________________________

______________________________________________________________________________________

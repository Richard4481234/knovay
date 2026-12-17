# 2. Mathematical correction report

The 3B authorization named three defects in the 3A engine. Each is fixed in commit `8a06111`, has its own unit tests
(`tests/unit/calc3b-corrections.test.mjs`, 11 tests) and is checked again, independently, by
`tools/verify/calc3b_check.py` (report 3), with planted errors that reintroduce each defect (all caught). A fourth
defect, introduced by the fix for C, was found by the 3A.0 verification and fixed in `045a995`.

## A. Critical points: scale-aware solving, residual checks, Hessian classification

**Defect.** `criticalPoints` missed the minimum of `0.00000001*(x^2+y^2)` and of `x^4+y^4` on [−1, 1]². It used
absolute thresholds: Newton's method stopped once |∇f| was below a fixed number, and the classification called an
eigenvalue zero below a fixed number. A function multiplied by 10⁻⁸ looked flat everywhere, and x⁴ + y⁴, whose
gradient vanishes to third order, gave a cloud of nearby "critical points" or none.

**Fix** (`assets/kv/calc/critical.js`):
- Every threshold is now relative. The scales are |∇f| and |H| measured over the starting grid of the window: Gscale
  and Hscale.
- Newton steps solve H·d = −∇f through an eigen-decomposition pseudo-inverse. Eigenvalues below 10⁻¹⁴ of the largest
  are dropped, so a singular Hessian (x⁴ + y⁴ at 0) no longer gives a huge step.
- A run iterates until the step is negligible (≤ 10⁻¹⁵ of the window), not until |∇f| is small. The point is then
  accepted only if its residual |∇f| ≤ 10⁻¹⁰·Gscale. Points closer than 10⁻⁶ of the window are merged.
- Classification uses the Hessian's eigenvalues. One counts as 0 when it is ≤ 10⁻⁹·Hscale. Each point is reported as
  `minimum`, `maximum`, `saddle` (test `decided`), or `inconclusive` (test `inconclusive`). The last says the test
  says nothing. It does not say that there is no extremum.
- A curve of critical points, such as (x − y)², is recognised: Newton runs started either side of the point, along the
  Hessian's zero-eigenvalue direction, converge to different points. Such a curve is reported once, as kind `curve`,
  with sample points and a count.
- A constant function returns no points, with `search.constant`.
- The result carries search statistics: starts, converged, left the window, undefined, not converged, flat.

**What the explorers say.** A4 and B5 word an inconclusive point as "the second-derivative test is inconclusive" (or
INCONCLUSIVE), never as "no critical point". The search statistics are shown, followed by "others may exist" whenever
the points came from the numerical search.

**Tests.** Unit tests cover the review cases, four inconclusive cases (x⁴ ± y⁴, −(x⁴ + y⁴), x³ − y³), invariance
under multiplying f by 10⁻¹² … 10¹², invariance under rescaling x and y with the window, a curve, no critical points,
and a constant. The independent check solves ∇f = 0 exactly with SymPy for 123 cases and finds:
- every reported point is an exact solution;
- no solution is missed in the review cases and their rescalings;
- the kind agrees with the determinant test wherever that test decides;
- the kind is `inconclusive` exactly where D = 0;
- results are unchanged across all six scale factors.

## B. Angle normalisation without a fixed tolerance

**Defect.** `normaliseTheta` returned negative angles for −10⁻¹² and for 2π − 10⁻¹² (both should give
2π − 10⁻¹²). A fixed tolerance snapped values near a multiple of 2π the wrong way.

**Fix** (`assets/kv/calc/coords.js`). No tolerance is used. The number of turns k = ⌊θ/2π⌋ is decided as follows:
- **θ = a + bπ with a, b rational (the usual case, decimals included):** exactly, by comparing with rational bounds
  for π that are good to 60 digits. k can be a BigInt, so 10²⁰ has k = 15915494309189533576.
- **Any other θ (such as 100√2):** from the floating-point quotient. The engine then checks the signs of θ − 2πk and
  2π(k + 1) − θ exactly, adjusts k by one turn if either is wrong, and marks the result `uncertain` if neither check
  can decide.

The result is the exact node θ − 2πk in [0, 2π), its value, k, and whether it is exact. Cylindrical and spherical
conversions take their Cartesian floats from that accurate value, so 10²⁰ radians gives cos and sin of
5.5818331494642410947, not of a rounded angle.

**Tests.** The unit tests cover:
- the review cases, and exact multiples of 2π (they give 0, with the right number of turns);
- values 10⁻¹³ either side of every multiple from −40π to 40π;
- the decimal 6.283185307179586, which is exactly just below 2π;
- ±10²⁰ against mpmath, and 100√2.

The independent check covers 211 inputs. It computes k at 120 digits and checks:
- k itself, and the normal form exactly;
- that the normal form lies in [0, 2π);
- the float value to two units in the last place;
- for θ not of the form a + bπ, the float value to the rounding of θ itself.

## C. Derivative orders of curve quantities; small curvature against zero

**Defect.** At t = 0, (t, |t|³, 0) has speed 1 and curvature 0, and no third derivative. The engine gave no speed
there, because every formula carried the conditions of r‴. Separately, (t, 10⁻¹³t², 0) at 0 has curvature
2·10⁻¹³, but `frame()` reported no normal: an absolute threshold treated a small nonzero normal component as zero.

**Fix** (`assets/kv/calc/curves.js`, with a new rule in `diffat.js`):
- Each formula carries only the conditions of the derivatives it uses. The speed needs r and r′, the curvature also
  r″, and the torsion also r‴.
- A new `derivativesAt(C, t)` finds each order from the one below it, with `derivativeAt`. Where the formula for the
  previous order does not apply at t (3t²/|t| at 0), it uses a form proved to agree with that formula near t (6|t|)
  and with the proved value at t, if one is found. Otherwise the order is unresolved, never "does not exist".
- `at()` and `accelerationAt()` fall back to these derivatives where a formula does not apply.
- `frame()` now returns a status:
  - `defined`;
  - `zero`, when the normal part of r″ is exactly 0;
  - `unreliable`, when the normal part is within 64 rounding units of |r″|, so its direction cannot be trusted;
  - `unknown`, when r″ is not available.

  The decision is relative to |r″|, with no absolute threshold, so 2·10⁻¹³ gives a normal.
- `diffat.js` gains three rules:
  - |u|²ᵐ is rewritten as u²ᵐ;
  - a product that vanishes to total order greater than 1 has derivative 0;
  - a partial derivative is decided by substituting the held variables and deciding the one-variable function.

  So x|x| at 0 now has derivative 0, and the cone √(x² + y²) has no partial derivatives at its tip (both were
  "unresolved" in 3A).
- A7 shows r′ and r″ from these derivatives where a formula does not apply, and explains each frame status.

**Tests.** Unit tests cover both review curves, the order of conditions, and the frame statuses (`zero`,
`unreliable`, no frame when r′ = 0). The independent check covers 15 curves. It decides r′, r″ and r‴ at the point
from one-sided limits of difference quotients, then checks:
- speed, curvature, torsion, a_T and a_N, exactly or as undefined;
- the frame's status;
- N and the normal component, where N is defined.

## D. Found by the verification: quantities at a point where r is undefined

The fix for C made speed, curvature and torsion of (t, ln t, 0) at t = 0 *unresolved*. They should be undefined:
r is not defined there, and the 3A.0 check expects that. `derivativesAt` had treated "f is not defined at this point"
as an undecided derivative. It now treats it as nonexistent, and every curve quantity at such a point is undefined,
with the reason "r(t) is not defined at this point". A unit test and two new cases in the 3B export cover it. The
3A.0 check is back to 0 failures.

## What did not change

The documented gaps of 3A.0 that remain open are listed in the known limitations (report 7). One example:
(x² + y²)^(1/3) at the origin, whose partial derivatives do not exist, is still reported as unresolved. That is a
fair refusal, not a wrong answer.

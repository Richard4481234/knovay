# 3. Independent verification results

**Summary.** The Milestone 3B checks ran on the seeded cases with 0 failures. That covers B1–B7, the three new
activities and the three corrections:

- 7 223 exact checks;
- 1 853 floating-point checks;
- 180 heuristic checks;
- 4 cases where the engine declined to decide, each a fair refusal.

All 54 planted errors were caught. The 3A and 3A.0 checks still pass, after one engine fix and one tightening of the
3A checker described below. This is evidence for the cases tested, not a proof for every expression, and no person
has reviewed the mathematics yet (the worksheet, report 8, is for that).

## 3.1 Method

- **Export.** `tools/verify/calc3b-export.mjs` (seed 20261213) exports the engine's answers. It imports the same
  modules the pages run: `calc/critical.js`, `coords.js`, `curves.js`, `calc3d/diffkit.js`, `diffcalc.js` and
  `optkit.js`. To make that possible, the computations of B1–B7 were moved out of the page modules into `diffcalc.js`
  and `optkit.js`, unchanged. A browser comparison of all 55 example states of B1–B7 showed the same panel text before
  and after the move, with no page errors.
- **Check.** `tools/verify/calc3b_check.py` checks the answers with SymPy 1.14.0 and mpmath 1.3.0. It shares no code
  with the engine, and it decides each quantity by a different method from the engine's:

| Area | The engine | The check |
|---|---|---|
| Derivatives at a point | formulas, their conditions, and diffat's existence rules | one-sided limits of difference quotients wherever f is not smooth or the point is special |
| Critical points | Newton's method from a grid | exact solution of ∇f = 0 (`solve`), kinds from the determinant test |
| Extreme values on regions | sampling and golden-section search | exact candidates: interior solutions, boundary pieces as polynomials (a disc by the rational parametrization of the circle) and their real roots, corners |
| Lagrange systems | exact presets checked by substitution, or Newton on (x, y, λ) | exact solution of the polynomial system, and of ∇g = 0, g = c for singular points |
| Angles | exact bounds for π, or floats with sign checks | ⌊θ/2π⌋ at 120 digits, then 0 ≤ θ − 2πk < 2π at 150 digits |
| Curves | formulas, or derivatives order by order | r′, r″, r‴ by limits, then the quantities from them |

- **Planted errors.** `tools/verify/calc3b_planted.py` copies one case at a time, checks that the unchanged case
  passes, plants one error, and requires the check to fail. A crash of the checker is not counted as a catch.
- **Where they run.** `npm run verify:calc3b`, and a CI job after the 3A.0 and 3A checks.

## 3.2 Results by area

| Area | Cases | Exact | Floating point | Heuristic | Unresolved |
|---|---|---|---|---|---|
| Correction A: critical points | 123 | 392 | 245 | 68 | 0 |
| Correction B: angles | 211 | 844 | 211 | 0 | 0 |
| Correction C: curves | 15 | 192 | 14 | 0 | 0 |
| B1 partial derivatives | 81 | 1 186 | 0 | 0 | 2 |
| B2 tangent planes | 60 | 810 | 0 | 54 | 2 |
| B3 gradients and directional derivatives | 47 | 1 944 | 0 | 0 | 0 |
| B4 chain rule (paths, Jacobians, implicit) | 116 | 727 | 2 | 0 | 0 |
| B5 Hessians and critical points | 47 | 600 | 229 | 31 | 0 |
| B6 extreme values on regions | 36 | 36 | 70 | 0 | 0 |
| B7 Lagrange multipliers | 32 | 221 | 226 | 27 | 0 |
| Activities | 190 | 271 | 856 | 0 | 0 |
| **Total** | | **7 223** | **1 853** | **180** | **4** |

How the categories are used:

- **Exact** checks have no tolerance. "Symbolic undecided" comparisons, where SymPy cannot simplify a difference to 0
  or to a nonzero rational, are made at 60 digits and counted as floating point.
- **Heuristic** checks concern completeness of numerical searches that the explorers never claim to be complete:
  every critical point of a random cubic, every Lagrange solution of a typed constraint. They passed. They are
  separate because a miss there would not be a wrong statement on a page, since the page says "others may exist".
- **Unresolved** cases are (x² + y²)^(1/3) at the origin, whose partial derivatives do not exist. The engine says
  "not decided" rather than giving an answer. This is a known gap (report 7).
- **Skipped** checks (19, with a stated reason) are second partial derivatives at points where f has a kink. There
  SymPy's formal derivative (with sign and DiracDelta) is not an ordinary number, and the engine withholds them.

## 3.3 What the cases include

- **The review cases themselves:**
  - 10⁻⁸(x² + y²) and x⁴ + y⁴ on [−1, 1]²;
  - −10⁻¹² and 2π − 10⁻¹²;
  - (t, |t|³, 0) and (t, 10⁻¹³t², 0) at 0.
- **Every example (preset) of every explorer and activity.**
- **Seeded random cases:** functions, points, directions, paths, maps, curves, regions and constraints.
- **Degenerate and adversarial cases:**
  - x⁴ ± y⁴, x³ − y³, x² + y⁴, x²y² and (x − y)², where the test is inconclusive or there is a curve of critical
    points;
  - f with no critical point, and a constant f;
  - scaling by 10⁻¹² … 10¹²;
  - ±10²⁰ and 10⁻³⁰⁰ radians;
  - the counterexamples:
    - Clairaut's xy(x² − y²)/(x² + y²);
    - xy/(x² + y²) and √|xy|, which have partials but no tangent plane;
    - x²y/(x⁴ + y²), which has every directional derivative but no gradient formula;
  - paths through the cone's tip, at speed and slowly;
  - the folium's double point and the cusp;
  - x² + kxy + y² across k = ±2;
  - the cusp y² = x³, whose minimum the Lagrange method misses;
  - a narrow peak that a search can miss.
- **Incomplete numerical searches.** In the adversarial region case, the search did miss the peak: it found 0, the
  true maximum is 0.9987. The check records this as a note. It also checks that the reported value is attained,
  never more than the true maximum. The browser tests check that for a typed function the page says "Largest value
  found" and does not say the list is complete.

## 3.4 Planted errors (54 of 54 caught)

Among them, the review's own defects reintroduced:

- **A:** x⁴ + y⁴ called a minimum by the test; the minimum of 10⁻⁸(x² + y²) missed; 10¹²(x² − y²) decided
  differently from x² − y².
- **B:** −10⁻¹² left negative; 2π not reduced to 0; 2π − 10⁻¹² counted as a turn.
- **C:** no speed at (t, |t|³, 0); no normal for 10⁻¹³t².

And one or more for each explorer:

- **B1:** the counterexample's mixed partials made equal; Clairaut's hypothesis claimed at its origin.
- **B2:** the cone or √|xy| said to be differentiable; xy said not to be, without a reason.
- **B3:** D_u f taken as ∇f · u where f is not differentiable; a vector left unnormalised.
- **B4:** |t| said to be differentiable at 0; the Jacobian product in the wrong order; the folium's double point
  given a slope.
- **B5:** x⁴ − y⁴ decided a saddle; an example missing a critical point.
- **B6:** the cone tip's minimum missed; a grid value above the maximum.
- **B7:** a wrong λ; a missing solution; the cusp's singular point dropped; a rate different from λ.
- **Activities:** λ = x/2 for the box; D = 0 tested as a minimum.

The full list is in `calc3b_planted.py`.

## 3.5 Found by the checks, and fixed

1. **(t, ln t, 0) at t = 0.** The 3A.0 check, rerun after the corrections, found that speed, curvature and torsion
   there had become "unresolved" instead of undefined (report 2, D). Fixed; 3A.0 is back to 0 failures.
2. **A weakness in the 3A checker.** Its "symbolic undecided" comparisons converted both sides to doubles, so a
   difference of 10⁻²⁰ passed although the stated tolerance was 10⁻³⁰. A 3B planted error (an exact difference
   quotient off by 10⁻²⁰) exposed it. Both checkers now compare at 40–60 digits without converting. The 3A check
   still passes with 0 failures and 27 of 27 planted errors.
3. **Two display faults in B5,** found while preparing these tests: a coordinate of 6·10⁻¹⁷ shown as "undefined" in
   the list of critical points, and a floating-point determinant shown with "(undefined)" as its method. Both fixed.
   Coordinates within 10⁻⁹ of the window's width of 0 are written as 0; the floats themselves are kept.

## 3.6 Earlier checks, rerun on this branch

| Check | Result |
|---|---|
| 3A.0 engine (`verify:calc3a0`) | 66 425 exact, 101 floating point, 0 failures; 24 of 24 planted errors caught |
| 3A explorers (`verify:calc3a`) | 30 392 exact, 46 531 floating point, 176 heuristic, 1 unresolved, 0 failures; 27 of 27 planted errors caught |
| Linearia 2C and 2D (`verify:linearia`) | 0 failures in every area; 4 of 4 and 8 of 8 planted errors caught |

## 3.7 Limits of this evidence

- The checks cover the exported cases only.
- SymPy and mpmath are themselves software. Where SymPy could not decide a limit or a solution, the case is skipped
  with that reason, never counted as a pass.
- The checks test the engine's computations, not what a learner understands from a page. That is what the human
  review worksheet and the browser tests are for.
- No independent person has checked these results.

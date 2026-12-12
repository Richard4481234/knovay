# 5. Mathematical verification report

**Result: on seed 20261212, 1,679 exact and 106 floating-point comparisons with SymPy 1.14.0 and mpmath 1.3.0, 0
failures; all 12 planted errors caught.**

These checks are evidence that the engine computes what it claims for the cases tested. They are not a proof, and no
person has reviewed the mathematics.

## 5.1 Method

- **Independent.** `tools/verify/calc3a0-export.mjs` writes the engine's answers to JSON.
  `tools/verify/calc3a0_check.py` checks them with SymPy and mpmath, sharing no code with the engine.
  - Expressions are generated with explicit operators (`x*y`, not `xy`), so both read the same thing.
  - The engine's results are written in a form both accept.
- **Seeded.** The cases are the same on every run: 20 fixed expressions chosen to probe domains and simplification
  (x²/x, (x²)^(1/2), √x², e^(ln x), xʸ, |x|³, |x|^(3/2) and others), plus 110 generated ones.
- **Exact first.** A comparison is exact when SymPy decides `simplify(a − b) == 0`. When it cannot decide, the values
  are compared at 40 digits at points inside the domain, and counted separately.
- **Skips are reported with their reasons, never counted as passes.**
- **Planted errors.** `calc3a0_planted.py` mutates the exported answers the way bugs would and requires the checker to
  fail on each.
- **In CI.** The job "Calculo 3D mathematical verification" installs the two libraries pinned by hash and runs all
  three steps.

## 5.2 Results

| Area | Checks | Kind | Failures |
|---|---|---|---|
| Simplification equals the typed expression | 126 | exact | 0 |
| … where SymPy could not decide symbolically | 9 | floating point, 40 digits | 0 |
| Domains: defined wherever the engine says so (random points, and points on the zero sets of denominators, logarithm and even-root arguments) | 729 | exact | 0 |
| Derivatives equal SymPy's | 246 | exact | 0 |
| … where SymPy could not decide symbolically | 92 | floating point | 0 |
| Exact values at rational points equal SymPy's | 361 | exact | 0 |
| Undefined points really are undefined | 30 | exact | 0 |
| Indeterminate points: undefined, and 0/0 is really 0/0 | 7 | exact | 0 |
| Power integrals: exact values, divergence, not real | 10 | exact | 0 |
| Quadrature: the error estimate covers the actual error | 10 | exact | 0 |
| Curves: speed, curvature, torsion at exact parameters, and none where they do not exist | 150 | exact | 0 |
| Arc length within its estimate; the polygon is a lower bound | 10 | exact | 0 |
| Contour vertices on their level curves (within 10⁻⁸) | 5 | floating point | 0 |

**Skipped, with reasons:**
- 1 expression was refused by the engine as defined nowhere (its denominator simplifies to 0).
- 2 domain samples had a condition SymPy could not decide.
- 23 domain samples were conservative exclusions. All come from one documented convention: xʸ with a variable exponent
  is treated as defined only for x > 0. Some negative bases give real values, for example (−14)^(38/5). This is the
  safe direction: the engine never claims a value where there is none.

**Planted errors, all caught:**
- a derivative's sign;
- a wrong power in a derivative;
- a dropped domain condition (x ≠ 0 for x²/x);
- a wrong simplification ((x²)^(1/2) → x);
- an exact value off by 10⁻⁶;
- a defined point reported undefined;
- an error estimate too small for the actual error;
- a divergent integral reported finite;
- a wrong curvature (17/16 for 16/17);
- a torsion reported for a straight line;
- a "lower bound" above the true length;
- a contour vertex moved by 10⁻⁶.

## 5.3 What the first runs found

**In the engine,** before these results:
- A condition that simplifies to a constant was dropped instead of checked, so a straight line was given torsion 0.
  Fixed: a failing constant condition now makes the formula undefined.
- At the floating-point number 0.1, 1/(x − 0.1) was reported undefined, although a float is not exactly 1/10. Fixed:
  a floating-point value that lands exactly on a boundary is now unresolved.
- The curve sampler followed the wrong half of an interval near an asymptote and joined the two sides of tan t.
  Fixed: each coordinate is now tested for jumps separately.

**In the new checker** (none in the engine):
- Real odd roots were mishandled.
- SymPy's `together` cancelled the x in x²/x and hid the 0/0.
- Infinite intermediate values in a curve's reference were not noticed.
- On the first planted-error run, a dropped x ≠ 0 condition was not caught, because random points never land on x = 0.
  The checker now also probes the zero sets of denominators, logarithm arguments and even-root arguments.

## 5.4 The six kinds of result, and the other requirements of Part 3C

| Requirement | How | Tested by |
|---|---|---|
| Preserve domains during simplification | conditions are recorded from the typed expression and travel with every simplified form and derivative (x²/x → x with x ≠ 0) | `calc-engine.test`, the domains area above |
| Undefined, indeterminate, divergent, unresolved told apart | `result.js`: undefined (outside the domain), indeterminate (0/0, 0^0 at the point), divergent (proved: ∫₀¹ dx/x), unresolved (overflow, a sign floating point cannot decide, quadrature that did not converge) | `calc-engine.test`, `calc-numerics.test`, the reference page "Derivatives and kinds of result" |
| Never a misleading number | `approx()` refuses non-finite values; boundaries in floating point are unresolved; `describe()` never shows an approximation without ≈ and its method | `calc-engine.test` |
| No geometry across discontinuities or undefined regions | `sample.js` bisects each suspicious edge and leaves out cells, segments and arrows across jumps, asymptotes, holes and the window's edge | `calc-numerics.test` (floor, tan, 1/r², ln(x − y), steep but continuous functions) |
| Exact symbolic results apart from approximations | kind `exact` with its expression; kind `approx` with its method | throughout |
| Estimated errors apart from guaranteed bounds | `estimate` (quadrature) and `bound` with its assumption (the inscribed polygon below the length) | `calc-numerics.test`, the curves area above |
| Singularities, degenerate cases, extremes, invalid expressions | 1/x, ln 0, tan(π/2), 0/0, 0^0, a cusp (r′ = 0), a straight line (no N, B or τ), 10³⁰⁸, 5×10⁻³²⁴, NaN, ∞, hostile strings | `calc-engine.test`, `calc-numerics.test`, `view3d-camera.test` |
| Numerical agreement never presented as proof | no page or report says so; the reference page states it | the reference page, this report |
| No unrestricted computer algebra system | `sym.js` differentiates, simplifies by a short list of identities true on the domain (one trigonometric identity, sin² + cos² = 1), and evaluates; it does not integrate symbolically, solve or take limits | code review |
| SymPy and mpmath only for verification | in `requirements-calc.txt` and CI only; no page loads them | `labs-3a0.test` (no network use in the engine) |

## 5.5 Limits of this verification

- The generated expressions are small (depth 2–3). Large expressions are covered by the size limits, not by checks.
- Domain checks sample points: random ones, and the zero sets of polynomial denominators, logarithm arguments and
  even-root arguments. A missed condition on a non-polynomial locus could escape them.
- The contour, field and surface sampling are checked for what they draw (vertices on level curves, no arrows at
  undefined points, no cells across jumps in tests), not for every feature they might miss. A feature narrower than
  1/64 of a grid step can be missed, and the pages say so.
- Nothing here checks the explanations, the teaching or the wording.

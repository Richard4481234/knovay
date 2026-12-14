# 6. Known limitations

Each limitation below was observed, and each one ends in an answer the page labels honestly: unresolved, not computed,
or evidence rather than proof. None of them produces a confident wrong number in any case the verification found.

## 6.1 Integrals the engine leaves unresolved

- **Spheres and hemispheres in Cartesian coordinates, in three dimensions.** Example: z from −√(1 − x² − y²) to
  √(1 − x² − y²) over the disc, in C4.
  - The integrand's mapping onto the unit cube has square-root edges on two sides, and the cubature does not meet its
    stopping rule within 3 million evaluations. The page says "unresolved" and gives no number.
  - The same solids in spherical or cylindrical coordinates (C5) are computed, and the verification checks them.
  - A smoothing change of variables was tried and made the convergence worse; it was removed.
- **Fast oscillation.** sin(50x)·cos(50y) on [0, 1]² is unresolved at the pages' tolerance (10⁻⁹ relative): the two
  divisions do not agree within the budget.
- **Highly oscillatory 3D integrands** behave the same way, sooner (the budget is per integral).
- **|det J| for a map that folds along a slanted curve (C6).** |det J| has a crease where det J = 0. When the crease
  runs along a line the pieces are cut on (the example fold (u, v²) creases along v = 0), the integral converges and is
  checked. When it runs obliquely, the cubature can run out of budget: one of the verification's 15 maps, with
  det J = 0 along a slanted conic, came back unresolved (estimated error 3.5 × 10⁻⁸ against a tolerance of 10⁻⁹
  relative). The page then says unresolved for ∬ |det J| and for the change of variables, and gives no number.
- **Angles that are not multiples of π/12** are integrated numerically, never exactly, even for polynomials.

## 6.2 What the numerical method cannot promise

- **The estimate is not a bound.** It is what the method believes, and every page says so. Wherever the integrand
  has finite interval enclosures (every integrand the pages accept), a **certified bound** is shown as well. That bound
  is a proof up to the accuracy of the browser's exp, sin and the other functions, but it is usually much wider.
- **Without enclosures** the cubature's estimate can miss a narrow feature. Called directly without enclosures during
  development, the cubature gave an error 13 times its estimate for a peak of width about 0.01 placed between the first
  samples. The pages never integrate without enclosures: through the pages' route the same peak is found and covered
  (unit test "a narrow peak between the first samples").
- **Narrow features in three dimensions.** For the feature test, pieces are not split below 1/16 of the region's
  coordinates in 3D (1/512 in 2D). A piece still suspect at that size is reported on the page: "the enclosures could
  not rule out a narrow feature between the samples; the certified bound includes whatever could be there, the estimate
  does not". The verification's 3D peak (standard deviation about 0.02) was found and covered.

## 6.3 Evidence, not proof (and labelled so)

- **Same region (C2).** Two descriptions are compared on 14,641 test points and by their areas. A sliver thinner than
  the grid could differ unseen. The page says "evidence".
- **One-to-one (C6).** No overlap among the images of 32 × 32 cells is evidence that T is one-to-one, not a proof. A
  found overlap is confirmed by solving T(u, v) = (x, y) again, so a reported overlap is real.
- **The area of T(D) counted once (C6)** is measured from a 400 × 400 picture of the images of 128 × 128 cells with
  straight sides. It is approximate: within 2% of the true area in the tests.
- **The body's symmetry (C7)** is checked on up to 9,409 test points (2D) or 12,167 (3D); the page gives the number. The density's symmetry is decided
  exactly. The moment is computed in any case.
- **Edge cells.** Near a cusp or where a condition holds with equality, the region's and the integrand's conditions are
  checked at sample points in small cells. The page names the share of the region where that happened.

## 6.4 Pages and devices

- **Measured only in this workspace's headless Chrome** (software-rendered WebGL, two CPU cores), not on a phone or
  tablet. The physical-device check of 3B (`docs/m3/3b1/06-device-testing.md`) has not been repeated for the 3C pages.
- **Long computations.** The longest example (C4, the exponential over the tetrahedron) takes about 3 s in this
  workspace and about 5 s at 4× CPU. It runs in the worker with progress and Cancel, and the page stays usable meanwhile.
- **Without a worker** (very old browsers), the same code runs on the page in slices of under 40 ms. This is slower,
  and was not tried in a browser without workers for 3C.
- **No screen-reader session** was run with VoiceOver, NVDA or TalkBack. See `05-accessibility.md`.

## 6.5 Not built

- Vector calculus (line and surface integrals, Green, Stokes, divergence) remains planned (3D and 3E). Search lists it
  as planned.
- Improper integrals are refused, not computed: there is no "limit of proper integrals" mode.
- C2 does not reverse typed bounds for the learner, by design: finding the new bounds is the exercise.

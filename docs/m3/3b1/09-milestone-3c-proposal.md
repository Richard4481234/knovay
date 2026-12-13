# 9. Milestone 3C proposal: multiple integrals (revised in 3B.1)

**Status: approved in principle; implementation not authorized.** Nothing in this proposal has been started. No 3C
engine module, explorer, activity or test has been written.

This revision keeps the 3B proposal's scope unchanged (C1–C7, both activities, pathway steps 16–22). It adds what your
3B.1 brief asked for (§9.4–§9.12) and one lesson from 3B.1 itself (§9.13).

## 9.1 Scope (unchanged)

| | Explorer | Core | Activity |
|---|---|---|---|
| C1 | Double integrals as volume | Riemann sums over rectangles, signed volume, the limit | |
| C2 | Iterated integrals and the order of integration | type I and II regions, Fubini, reversing the order with the right bounds; the Fubini counterexample | Turn the order around |
| C3 | Double integrals in polar coordinates | dA = r dr dθ and where the r comes from; discs, annuli, cardioids, petals | Unwrap the disc |
| C4 | Triple integrals | boxes and general solids, six orders, projections | |
| C5 | Cylindrical and spherical integrals | dV = r dz dr dθ, ρ² sin φ dρ dφ dθ, choosing coordinates by symmetry | |
| C6 | **Jacobian and coordinate-transformation laboratory** (flagship) | the image of a small square, \|det J\| as the area factor, linear maps as in Linearia's determinant lab, general maps | |
| C7 | Volume, mass and centre of mass | densities, centroids, symmetry arguments | |

Pathway steps 16–22 follow C1–C7 in this order, in a new hub group, "Integration".

## 9.2 What 3A, 3B and 3B.1 already provide

- **Engine**
  - Exact arithmetic and symbolic derivatives with domains.
  - Interval enclosures (`enclose.js`).
  - One-dimensional adaptive Gauss–Kronrod quadrature with an error *estimate* and narrow-feature detection
    (`quad.js`, used by A6's arc length).
  - B6's region descriptions with exact boundaries, B4's Jacobian matrices, A8's coordinate conversions.
- **Pages:** OGL with the Canvas fallback; the worker runner of 3B.1 (`jobs.js`: newest request wins, a page
  fallback); the "Calculating…" state; the explorer and investigation helpers; the activity runtime.
- **Verification:** the export, check and planted-error pattern; checks over scale factors (3B.1); running the pages'
  own modules.

## 9.3 What 3C needs that does not exist yet

1. **`poly.js`.** Exact integration of polynomials over rectangles, triangles, polygons, boxes and polytopes, in
   fractions.
2. **Multidimensional quadrature.** Iterated adaptive quadrature in 2 and 3 dimensions, built on `quad.js` (§9.4–9.6).
3. **Iterated regions.** Bounds as functions of the outer variables, and splitting where a boundary is not a graph.
4. **The Jacobian laboratory (C6)** (§9.7–9.9, §9.11).
5. **Refusals.** Improper integrals, unbounded regions and singular integrands are refused with a reason, not computed.

## 9.4 Estimated and certified quadrature errors (new)

- Every numerical integral will carry one of three labels, and the page will use the words exactly:
  - **exact**: `poly.js`, or a closed form checked symbolically;
  - **certified bound**: an error bound proved by interval arithmetic. On each piece, an enclosure of the integrand
    times the piece's size bounds the integral. The pieces' widths sum to a bound that rounding is included in;
  - **estimate**: the difference between Gauss and Kronrod rules. This is what the method believes, never presented as
    a bound.
- A certified bound is attempted where the integrand's enclosure is tight enough on the region (polynomials, exp, sin
  and cos on bounded pieces). It will be wide; the page will show the estimate and the bound side by side.
- The verification will check every certified bound against mpmath's 30-digit value: a bound that fails to contain
  the true value is a failure. Every estimate will be checked too, and a missed estimate is reported (not a skip).

## 9.5 Conservative convergence criteria (new)

- Refinement continues until **both** hold:
  - the estimate is below the tolerance;
  - two successive refinements agree to that tolerance. Then a single lucky rule pair cannot stop it.
- The minimum number of pieces is chosen from the region's size and the integrand's enclosure. The answer is
  "unresolved" (no number) when the evaluation budget runs out, as `quad.js` does now.
- Tolerances are relative to the size of the integrand on the region (enclosure, or the largest sampled |f|), never
  absolute. 3B.1's scale checks (factors ±10⁻¹⁴ to ±10¹⁴) will apply to every integral.

## 9.6 Adversarial integrands (new)

The verification and the examples will include integrands that defeat sampling:

- narrow peaks: exp(−10⁴((x − 0.3)² + (y − 0.2)²)), placed between grid points;
- fast oscillation: sin(50x)·cos(50y), and sin(1/(x² + y² + 0.01));
- near-singular integrands: 1/√(x² + y² + 10⁻⁶);
- cancellation between large positive and negative parts.

For each, the engine must either compute a value whose stated error covers the truth, or say it cannot. It must never
give a confident wrong number. The `quad.js` narrow-feature test (enclosures that show a piece may hide a feature) will
extend to two and three dimensions, within a budget.

## 9.7 Singular Jacobians and actual folds (new)

- det J = 0 at a point does not by itself mean that the map folds there. u ↦ u³ has J = 0 at 0 and is injective. A
  fold (a change of orientation) needs a sign change of det J across the curve.
- C6 will draw the zero set of det J, and mark separately:
  - where det J changes sign (the map folds: orientation reverses);
  - where det J = 0 without a sign change (the map is singular but locally injective there, or the test is
    inconclusive).
- Each claim will be decided from the signs on both sides, with enclosures, or reported as unresolved.

## 9.8 Injectivity and overlapping regions (new)

- The change-of-variables formula ∫_{T(D)} f dA = ∫_D f(T(u)) |det J| dA needs T to be injective on D, except on a set
  of zero area. If T is not injective, ∫_D f(T)|det J| counts the overlap once per preimage.
- C6 will test injectivity on the drawn region:
  - sample a grid, find cells whose images overlap (by an exact or enclosed test of the image polygons);
  - where they overlap, say so, and show both ∫_D f(T)|det J| (with multiplicity) and the area of T(D) counted once,
    when it can.
- Polar coordinates on r ≥ 0, θ ∈ [0, 2π) are the standard non-overlapping example. θ ∈ [0, 4π) is the overlapping
  counterexample, which shows twice the area.

## 9.9 Correct change of variables (new)

- The factor is |det J|, the absolute value. A planted error will drop it (a negative area for a reversing map).
- The region is transformed with the map's *inverse* image: the bounds come from D, not from T(D). A planted error will
  use T(D)'s bounds.
- The factor belongs to dA, not to f: the dV = ρ² sin φ dρ dφ dθ example will be checked with SymPy in all three
  forms. A planted error will put the factor on the wrong side.

## 9.10 Fubini and Tonelli (new)

- C2 will state the hypotheses:
  - **Fubini**: f integrable on the rectangle (∫∫|f| < ∞); then both iterated integrals equal the double integral.
  - **Tonelli**: f ≥ 0 measurable; then the iterated integrals are equal, possibly both infinite.
- The counterexample f = (x² − y²)/(x² + y²)² on [0, 1]² will be shown as such. Its iterated integrals are π/4 and
  −π/4, computed exactly, and ∫∫|f| = ∞, so neither theorem applies. The page will not compute a double integral for
  it.
- When both orders are computed numerically and agree, the page will call that evidence, not a proof, unless the
  hypotheses are established (a bounded continuous f on a bounded region, decided by enclosures).

## 9.11 Linearia's determinant lab (new)

- C6's linear maps will link to Linearia's *Determinants and volume* (`/linear-algebra/determinants-volume/`): same
  matrix, same unit square. Linearia's exact determinant (`la/det3.js`) is reused, not reimplemented.
- The link goes both ways: Linearia's page will gain a "Beyond linear maps" link to C6. That is a one-line change to
  Linearia, subject to your approval at the time, because it changes a published page.
- C6 shows that the local area factor of a general map is the determinant of its *linearization* (B4's Jacobian), so
  the two labs teach one idea.

## 9.12 Workers, cancellation and progress (new)

- Every integral that can take more than about 50 ms on a slowed phone (4× CPU) runs in a worker through 3B.1's
  `jobs.js`:
  - the newest request wins, and an outdated result is never shown;
  - the page draws at once and shows "Calculating…".
- Long computations, mainly triple integrals, will report progress ("12 of 40 pieces") and have **Cancel**, which ends
  the worker (A4's level surfaces already do this). A cancelled result is never shown.
- Without workers, the same code runs on the page in slices of under 50 ms.

## 9.13 From 3B.1: scale

Every tolerance in the 3C engine will be relative to the problem's own scale. The checks will multiply integrands,
regions and maps by factors from ±10⁻¹⁴ to ±10¹⁴, as 3B.1's checks do for B1–B7: an integral scales by a, an area by
the square of a length factor.

## 9.14 Order of work and limits

1. `poly.js` and multidimensional quadrature (§9.4–9.6), with their verification and planted errors, before any page.
2. C1, C2 and its activity, C3 and its activity, C4, C5, C6, C7.
3. Pathway steps 16–22 and the "Integration" group.
4. Verification, accessibility, performance, a review package, screenshots, a worksheet.
5. At most five implementation, review and repair iterations per explorer. Anything unresolved is reported.

## 9.15 Risks

| Risk | Mitigation |
|---|---|
| Triple quadrature too slow on phones | workers with progress and Cancel; coarse first; exact `poly.js` wherever the integrand allows |
| Certified bounds too wide to be useful | shown beside the estimate, never instead of it; the estimate keeps its label |
| An estimate that is too optimistic | every estimate checked against mpmath; adversarial integrands; refinement until two agree |
| A fold or an overlap misreported | sign changes decided on both sides with enclosures; overlaps tested on image cells; unresolved otherwise |
| Scope creep into vector calculus | 3D and 3E stay separate milestones |

## 9.16 Decisions for you

1. Authorize 3C's implementation when you are ready, as scoped here, or change its scope.
2. Approve, at that time, the one-line link from Linearia's determinant lab to C6 (§9.11).

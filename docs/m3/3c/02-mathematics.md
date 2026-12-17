# 2. The mathematics: how each answer is obtained

Every integral on the 3C pages comes from one function, `regions.integrateSteps`, run in the worker. It tries an exact
computation first and falls back to a numerical one. This report says what each label on a page promises.

## 2.1 Regions

A region is given by its bounds, innermost variable first, in one of five systems:

| System | Variables | Factor in dA or dV |
|---|---|---|
| Cartesian, plane | x, y | 1 |
| Polar | r, θ | r |
| Cartesian, space | x, y, z (any of six orders) | 1 |
| Cylindrical | z, r, θ | r |
| Spherical | ρ, φ, θ | ρ² sin φ |

Each bound may use only the variables outside it, and the outermost bounds are numbers. Before any integral, the
region is checked (`checkRegion`), with interval arithmetic over the whole region:

- every bound is defined where it is used (√(1 − x²) needs |x| ≤ 1);
- lower ≤ upper for every value of the outer variables;
- r ≥ 0 and ρ ≥ 0 (distances), and 0 ≤ φ ≤ π;
- θ running over more than one turn is accepted, with the note that points are covered more than once.

A check that fails gives a point where it fails. Interval arithmetic cannot always decide near places where a condition
holds with equality (a cardioid's bounds meet at its cusp). There, small cells are checked at sample points instead, and
the page says so ("checked at sample points only").

## 2.2 Exact integrals (`poly.js`)

When the integrand and every bound are polynomials in the system's own variables, the iterated integral is computed in
exact arithmetic:

- Cartesian systems: polynomials in x, y, z with rational coefficients;
- polar, cylindrical and spherical: polynomials in r (or ρ), cos θ, sin θ (and cos φ, sin φ), with angle bounds at
  multiples of π/12. x² + y² is rewritten as r² (cos² + sin² = 1) before this test.

The numbers are of the form Σ (a + b√2 + c√3 + d√6) πᵖ with rational a, b, c, d. That set is closed under the
operations needed: cos and sin of multiples of π/12 lie in Q(√2, √3), and ∫ cosᵐ θ sinⁿ θ dθ between such angles is
computed by the reduction formulas. The factor (r, or ρ² sin φ) is part of the integrand, never of the bounds.

The page then says **Exact**. An exact result is not rounded anywhere; its decimal is shown beside it.

## 2.3 Numerical integrals (`cubature.js`)

Otherwise the region is mapped onto the unit square or cube by its own bounds: for dy dx, x = a + (b − a)s and
y = g(x) + (h(x) − g(x))t, with Jacobian (b − a)(h(x) − g(x)), times the coordinate factor. Then:

1. **Rule.** The degree-7 rule of Genz and Malik, with an embedded degree-5 rule, on each piece (17 points in two
   dimensions, 33 in three). Pieces are split in half across the direction where the fourth difference is largest.
2. **Estimate.** The difference between the two rules, summed over the pieces. This is what the method believes its
   error to be. The page shows it as "Estimated error … what the method believes … not a guarantee".
3. **Stopping.** Refinement continues until the estimate is below the tolerance **and** a uniform refinement of every
   piece (to a tolerance eight times smaller) agrees with it to that tolerance (§9.5). The tolerance is relative to the
   size of the integrand: the largest value sampled of the mapped integrand (the Jacobian of the mapping included). So
   multiplying the integrand or stretching the region changes nothing but the scale.
4. **Narrow features.** For each piece, an interval enclosure of the integrand shows how far it could go beyond the
   piece's samples. A piece whose enclosure goes far beyond its samples, in a way that matters for the total, is split
   further, down to a smallest width (2⁻⁹ of the region's coordinates in two dimensions, 2⁻⁴ in three). Pieces still
   suspect at that width are reported: "the enclosures could not rule out a narrow feature between the samples".
5. **Certified bound.** After convergence, the enclosures give a proved interval for the integral: on each piece the
   integral lies between the piece's volume times the enclosure's ends, and the sums are rounded outward. Each
   enclosure is the intersection of the natural one and a centred form. The bound is refined within a budget and shown
   beside the estimate, never instead of it. It assumes only that the browser computes exp, sin and the others to
   within a few units in the last place, and the page says so.
6. **Budget.** At most 1.5 million evaluations in two dimensions and 3 million in three. A computation that has not met
   its stopping rule by then is **unresolved**, with its last estimate in words, and gives no number.

One-dimensional integrals on the pages (C2's slices, the Fubini illustration) use the existing adaptive Gauss–Kronrod
code (`quad.js`).

## 2.4 Refusals

The integrand's own conditions (where it is defined) are decided over the region, as the bounds' are. If one fails at
a point of the region, the integral is improper or does not exist, and the page says **Not computed**: "The integrand is
not defined at x ≈ 0, y ≈ 0, a point of the region … it is not computed as an ordinary one". The point found is kept
(the verification checks that the integrand really is undefined there). An integrand that may be unbounded near the
edge is refused in the same way.

## 2.5 What each explorer adds

- **C1.** A Riemann sum of a polynomial over a rectangle with rational corners is exact (a finite sum). A midpoint sum
  of a plane equals the integral for every grid; the page shows the difference "0 exactly". The Monte Carlo value is
  labelled a rough cross-check, with its standard error.
- **C2.** Both orders are integrated separately. Whether the two descriptions are the same region is tested on a grid of
  14,641 points, together with their areas; the page calls agreement evidence, not a proof. Fubini's theorem is stated
  with its hypotheses. For f = (x² − y²)/(x² + y²)² on [0, 1]², the double integral is refused (f is undefined at the
  corner and ∬|f| = ∞), and the two iterated integrals, π/4 and −π/4, are derived on the page and illustrated
  numerically slice by slice.
- **C3.** One polar cell has area (r + Δr/2)Δr Δθ exactly. The ratio of this area to Δr Δθ is shown for the selected cell.
  The integral without r is labelled as the integral over the unwrapped (θ, r) region.
- **C4.** Each order of an example is a separate description of the same solid, integrated on its own. "All 6 orders
  give exactly 1/3" is said only when all six exact results are equal.
- **C5.** The volume of one coordinate cell is computed from the factor, and compared with the product of the steps.
- **C6.**
  - J and det J are found symbolically, and det J at the point exactly where possible.
  - The sign of det J on D is decided with interval arithmetic: > 0 or < 0 throughout (proved); both signs (a
    **fold**, with a point on each side); ≥ 0 or ≤ 0 with zeros (**singular, no fold**: u ↦ u³ is one-to-one although
    det J = 0 at 0); identically 0; or unresolved.
  - A one-to-one test looks for two far-apart cells whose images overlap, and confirms the overlap by solving
    T(u, v) = (x, y) again with Newton's method. Finding none is evidence, not proof.
  - ∬_D |det J| counts every point of T(D) once per preimage. The area of T(D) counted once is measured separately from
    a picture and labelled approximate.
  - The change of variables uses |det J|; where det J has one sign, the absolute value is replaced by ±det J, so the
    integral can still be exact.
- **C7.**
  - The centre of mass is each moment divided by the mass. It is shown exactly (as in 4/(3π)) when the mass is a single
    power of π times a number in Q(√2, √3).
  - A symmetry statement needs two things: the density's formula unchanged by the reflection, decided exactly; and the
    body unchanged, on test points. The moment is computed anyway, and the page says the computation confirms it.

## 2.6 Departures from the proposal

1. **The rule.** §9.4 of the proposal described the estimate as "the difference between Gauss and Kronrod rules", and
   §9.3 described iterated one-dimensional quadrature. The engine uses a cubature rule over the mapped square or cube
   instead (Genz–Malik, degree 7 with an embedded degree 5), the standard multidimensional counterpart.
   - With iterated quadrature, the inner integrals' errors become noise in the outer integrand, so there is no honest
     single estimate.
   - Nested adaptive rules also cost the square or cube of the one-dimensional count.
   - With cubature there is one estimate, one stopping rule and one certified bound per integral. The labels and their
     wording are the proposal's.
2. **Where the feature test stops.** In three dimensions, pieces are not split below 1/16 of the region's coordinates
   for features. A narrower feature is reported as unsettled, never silently ignored (§6.2 of the limitations).

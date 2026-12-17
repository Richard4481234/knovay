# 9. Milestone 3C proposal: multiple integrals

**Status: a proposal for review. Nothing in it has been started.** Milestone 3C is not to begin before you have
reviewed Milestone 3B and decided on the combined public beta of 3A and 3B. The scope below is the approved
inventory's (`../04-explorers.md`, package 3C, and `../09-activities.md`), unchanged.

## 9.1 Scope

| | Explorer | Core | Activity |
|---|---|---|---|
| C1 | Double integrals as volume | Riemann sums over rectangles, signed volume, the limit | |
| C2 | Iterated integrals and the order of integration | type I and II regions, Fubini, reversing the order with the right bounds; the Fubini counterexample | Turn the order around |
| C3 | Double integrals in polar coordinates | dA = r dr dθ and where the r comes from; discs, annuli, cardioids, petals | Unwrap the disc |
| C4 | Triple integrals | boxes and general solids, six orders, projections | |
| C5 | Cylindrical and spherical integrals | dV = r dz dr dθ, ρ² sin φ dρ dφ dθ, choosing coordinates by symmetry | |
| C6 | **Jacobian and coordinate-transformation laboratory** (flagship) | the image of a small square, \|det J\| as the area factor, linear maps as in Linearia's determinant lab, general maps | |
| C7 | Volume, mass and centre of mass | densities, centroids, symmetry arguments | |

## 9.2 What 3A and 3B already provide

- **Engine:**
  - exact arithmetic and symbolic derivatives with domains;
  - existence at a point kept apart from formulas;
  - region descriptions: rectangles, discs and triangles in B6, with exact boundaries;
  - the coordinate conversions of A8, with the corrected angle normalisation;
  - Jacobian matrices (B4's chain rule).
- **View and pages:**
  - OGL with the Canvas fallback, and views reset without a new WebGL context;
  - the worker pattern used by A4's level surfaces and now its contour lines;
  - explorer helpers, investigations, activities.
- **Verification:**
  - the export, check and planted-error pattern;
  - the stricter "symbolic undecided" comparisons at 40–60 digits;
  - running the pages' own modules (`diffcalc.js`, `optkit.js`) rather than copies.

## 9.3 What 3C needs that 3B does not have

1. **`poly.js`.** Exact integration of polynomials over rectangles, triangles, polygons, boxes and polytopes, with
   fractions.
2. **`quad.js`.** Adaptive Gauss–Kronrod in 1–3 dimensions, in a worker, with an error estimate that the verification
   checks against the true error (the estimate must cover it).
3. **Iterated regions.** Bounds as functions of the outer variables, and splitting a region where a boundary is not a
   function of the other variable. Fubini's hypotheses are checked, with the counterexample shown as such.
4. **Improper integrals refused, not computed.** Singular integrands and unbounded regions are refused with a reason,
   as A6 already does for lengths.
5. **The Jacobian laboratory (C6).** The image of a grid under a typed map (u, v) ↦ (x, y). |det J| is shown as the
   local area factor, with its sign (orientation), and the zero set of det J, where the map folds. Linear maps link
   to Linearia's determinant lab.

## 9.4 Mathematical safeguards

- Every integral states how it was computed: exactly (polynomial), by quadrature with its error estimate, or not at
  all, with the reason.
- Both orders of integration, and both coordinate systems, are computed independently and compared on the page. That
  is evidence, not a proof.
- Monte Carlo appears only as a labelled rough cross-check, never as the answer.
- The verification gains an area per explorer:
  - SymPy's exact integrals in several orders;
  - mpmath's quadrature at 30 digits;
  - the error estimate covering the actual error.
  
  Each area has planted errors, among them a missing r, a swapped order without new bounds, and a Jacobian without
  its absolute value.

## 9.5 Order of work and limits

1. `poly.js` and `quad.js` with their verification first.
2. C1, C2 and its activity, C3 and its activity, C4, C5, C6, C7.
3. Pathway steps 16–22; the hub's groups ("Integration").
4. Verification, accessibility, performance, a review package, screenshots and a worksheet, as for 3B.
5. At most five implementation, review and repair iterations per explorer. Anything unresolved is reported, not
   hidden.

## 9.6 Risks

| Risk | Mitigation |
|---|---|
| Quadrature in three dimensions is slow on phones | in a worker, with progress and Cancel (the pattern of A4); coarse first, refined on request |
| Error estimates that are too optimistic | the verification checks every estimate against mpmath; a failing estimate is a failure, not a skip |
| Regions that need splitting are described wrongly | the explorer splits only where a boundary provably fails to be a graph; otherwise it refuses with the reason |
| Scope creep into vector calculus | 3D (fields and line integrals) and 3E (surfaces and the theorems) stay separate milestones |

## 9.7 Decisions for you

1. Approve Milestone 3B as built, or ask for changes.
2. Decide on the combined 3A + 3B public beta once representative mobile testing has been done (report 6). The release
   candidate is prepared (report 11).
3. Approve starting 3C as scoped here, or change its scope.

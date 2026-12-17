# 7. Milestone 3B proposal: multivariable differentiation

**Status: proposal for review. Nothing in it is started.** Milestone 3B is not to begin before the owner has reviewed
Milestone 3A. Package 3B is the second half of the first combined release (3A + 3B), which waits for the owner's
approval and for representative device testing.

## 7.1 Scope

The seven explorers of package 3B from the approved inventory (`../04-explorers.md`, unchanged) and its three guided
activities (`../09-activities.md`):

| | Explorer | Core | Activity |
|---|---|---|---|
| B1 | Partial derivatives | f_x and f_y as slopes of traces; second partials; Clairaut, and xy(x² − y²)/(x² + y²) where it fails | |
| B2 | Tangent planes and local linearization | the plane, the linear approximation, differentiability as the error ratio → 0 | |
| B3 | The gradient and directional derivatives | D_u f = ∇f · u, steepest ascent, ∇f ⟂ level curves | Walk uphill fastest |
| B4 | The multivariable chain rule | rate of climb along a path = ∇f · r′; Jacobian products; implicit differentiation | |
| B5 | The Hessian and critical points | the second-derivative test and its inconclusive case; eigenvalues as principal curvatures | Is it a saddle? |
| B6 | Extreme values on a region | interior critical points, boundary extrema and corners | |
| B7 | Lagrange multipliers | ∇f = λ∇g; λ as the rate of change of the optimum; the case ∇g = 0 the method misses | The best box on a budget |

## 7.2 What 3A already provides

- **Engine.** Symbolic partial derivatives, gradients and Hessians with their domains (`sym.js`); derivative
  existence at a point kept apart from the formula (`diffat.js`, 3A.0); critical points by Newton's method
  (`critical.js`, new in 3A); contour lines and level surfaces; curves with r′ and r″.
- **View.** OGL with the Canvas fallback, draggable points, tangent-plane drawing with a correct depth buffer
  (3A.0's reference page), arrows, translucent planes.
- **Pages.** The explorer helpers (`calc3d/explorer.js`): inputs, investigations in the lab store, links, tables,
  announcements; the activity framework with lab-owned progress.
- **Verification.** The 3A export and checker pattern (exact, floating point, heuristic, unresolved, skipped) and
  planted errors.

## 7.3 What 3B needs that 3A does not have

1. **Error ratios for differentiability (B2).** (f(a + h, b + k) − L)/√(h² + k²) sampled on circles of shrinking
   radius, presented as evidence, never as proof; exact limits for presets computed in the verification.
2. **Directions (B3).** A direction control (angle or typed vector, normalised visibly), the vertical section in that
   direction, and the gradient drawn on the contour map from A4.
3. **Paths on the map (B4).** A parametric path in the plane, with f along it as a one-variable graph and the rate of
   climb compared with ∇f · r′.
4. **2 × 2 eigenvalues for the Hessian (B5)**, exact with square roots where possible, reusing Linearia's exact
   eigenvalue code (`la/eig2.js`), so the second-derivative test can be shown as eigenvalue signs.
5. **Closed regions and their boundaries (B6).** Rectangles, discs and triangles; boundary pieces parametrized; a
   one-variable search on each (sampling, then a bracketing method), with corners.
6. **Lagrange systems (B7).** Newton's method on ∇f = λ∇g, g = c from many starts, cross-checked by a search along a
   parametrization of the constraint; the case ∇g = 0 on the constraint shown explicitly (y² − x³ = 0, minimizing x).
7. **Exact solutions where they exist.** For the presets, systems with closed-form solutions are solved exactly (the
   specification's examples are linear or quadratic); general functions get numerical results with their method.

## 7.4 Mathematical safeguards (from 3A's experience)

- Existence before formulas: a partial or directional derivative is shown only where it exists (3A.0's existence
  classification), and "exists" is kept apart from "is given by ∇f · u".
- Numerical evidence is labelled as evidence (error ratios, Newton searches, sampled boundaries).
- Every preset value in the specification becomes a fixed test, and the independent checker gains an area per explorer
  with its own planted errors.

## 7.5 Order of work and limits

1. B1, B2 (the derivative at a point), then B3 and its activity, B4, B5 and its activity, B6, B7 and its activity.
2. Integration into the existing hub, pathway steps 9–14 of the overall pathway (`../07-pathway.md`).
3. Verification, accessibility, performance and a review package as for 3A, with screenshots and a worksheet.
4. At most five implementation-review-repair iterations per explorer; anything unresolved is reported, not hidden.

## 7.6 Risks

| Risk | Mitigation |
|---|---|
| Lagrange and region searches miss solutions | two independent methods per problem; "found N; others may exist" on the page; exact presets |
| Differentiability shown as if proved | the error ratio is evidence only; the counterexamples (xy/(x² + y²), √|xy|) are presets |
| Main-thread time for region searches on phones | bounded searches; the level-surface worker pattern if needed |
| The combined release waits on device testing | device testing of the 3A explorers can proceed in parallel with 3B |

## 7.7 Decisions for the owner

1. Approve Milestone 3A as built, or ask for changes (the review package).
2. Approve starting 3B as scoped here, or change its scope.
3. When the iPhone and other devices have been tested, confirm OGL for release and the removal of the three.js
   comparison backend.

# 10. Independent mathematical verification plan

**Status: proposal.** The same method as Linearia's (`docs/m2d/verification.md`), extended to calculus. Passing these
checks is evidence that the engine computes what it claims for the cases tested; it is not a proof, and no human has
reviewed the mathematics until a person actually does.

## 10.1 Principles

1. **Independent code.** The engine's answers are exported by a Node script (`tools/verify/m3*-export.mjs`) and checked
   by Python that shares nothing with it: SymPy for exact symbolic work, mpmath for high-precision numbers, SciPy for
   differential equations and as a second quadrature, NumPy for linear algebra.
2. **Exact checks without tolerance** where the answer is exact: derivatives, gradients, Hessians, divergence and curl
   compared by `simplify(a − b) == 0` (with a numeric fallback at random rational points when SymPy cannot decide,
   counted separately as "symbolic undecided, checked numerically"); exact integrals and preset values compared as
   SymPy expressions.
3. **Floating-point checks against references computed more accurately**: mpmath at 30–50 digits for integrals,
   lengths and fluxes; the engine's reported error estimate must cover its actual error (a check of the estimate
   itself, not only of the value).
4. **Identities computed from both sides independently**: Green, Stokes and the divergence theorem; change of
   variables; the fundamental theorem for line integrals; κ by two formulas; directional derivative as ∇f · u and as
   a limit.
5. **Skips only with a stated reason** (for example "the reference integral did not converge in mpmath", "SymPy
   could not decide; checked numerically"), counted and reported; no tolerance changed and no case removed to make a run
   pass.
6. **Planted errors**: copies of the engine's answers with deliberate mistakes; the checker must catch every one.
7. **Seeded, reproducible cases**: fixed seeds, the presets, random rational cases, and adversarial cases (below).

## 10.2 What is checked, by package

| Package | Areas | Exact checks | Floating-point checks |
|---|---|---|---|
| 3A | distances and spheres; domains; quadrics and traces; contours; curves; derivatives; lengths; curvature, torsion and frames; coordinate conversions | distances, sphere centres and radii; domain conditions; parametrizations satisfy equations; trace types; derivatives; preset lengths, curvatures, torsions; special-angle conversions | contour vertex residuals; lengths against mpmath; κ by two formulas; frame orthonormality; round-trip conversions |
| 3B | partials; tangent planes; gradients; directional derivatives; chain rule; Hessians; critical points; extreme values; Lagrange systems | symbolic derivatives; tangent planes; the chain rule as a product of Jacobians; critical points and classifications of presets; Lagrange solutions of presets | difference quotients converge; Newton's critical points satisfy ∇f = 0 to tolerance and match SymPy's solutions where it finds them; constrained optima match a parametrized search |
| 3C | Riemann sums; double and triple integrals; orders of integration; polar, cylindrical, spherical; Jacobians; mass and centroids | Riemann sums in fractions; polynomial integrals over rectangles, triangles, boxes, polytopes; Jacobian determinants; preset volumes and masses | quadrature against mpmath; both orders of integration agree; integrals in two coordinate systems agree; error estimates cover the error |
| 3D | fields; divergence and curl; streamlines; scalar and vector line integrals; potentials | div and curl; potentials satisfy ∇f = F; preset line integrals | streamlines against SciPy `solve_ivp` (rtol 10⁻¹⁰); tangency residuals; line integrals against mpmath; sign reversal with direction; path independence for gradient fields |
| 3E | parametric surfaces and normals; surface area; flux; Green, Stokes, divergence | normals; preset areas; preset fluxes; both sides of each theorem for presets, separately | both sides of each theorem by quadrature for random polynomial fields and deformed surfaces; orientation sign rules |

## 10.3 Adversarial and edge cases

- Singular points on or inside the domain (1/r, the vortex, the inverse-square field): the engine must refuse or report
  the integral as improper, never return a number silently; the checker verifies the refusal and its reason.
- The textbook counterexamples of `05-vector-calculus-principles.md` §5.2, each as a fixed case with its known answer
  (f_xy ≠ f_yx, the non-integrable iterated integrals, zero curl but not conservative, ∇g = 0 in Lagrange).
- Theorem cases whose hypotheses fail: the checker verifies that the page reports the failed hypothesis, and does not
  count the two sides' disagreement as an engine failure.
- Near-degenerate geometry: curves with r′ ≈ 0, surfaces with r_u × r_v ≈ 0, Jacobians near 0, extremely flat or steep
  functions, values near 10±³⁰⁸ (refused or handled as in Linearia's SVD).
- Discontinuities and piecewise functions: no contour, streamline or mesh drawn across a jump.

## 10.4 Dependencies and CI

`tools/verify/requirements.txt` gains SymPy, mpmath and SciPy, pinned by version and hash with `--require-hashes
--only-binary ':all:'`, as NumPy is today. They are verification-only: never in `package.json`, never loaded by the
site. A CI job per package (or one job with sections) runs the export, the checks and the planted errors, fails on any
real failure or any uncaught planted error, and writes cases, checks (exact and floating point separately), failures
and skips by reason to the job summary.

## 10.5 Beyond automated checks

For each package, a personal review worksheet like Linearia's (examples to predict, then check in the explorer, with
separate worked solutions) and the human testing checklist (real phones, keyboard, screen readers). Their results are
reported only when someone has actually done them.

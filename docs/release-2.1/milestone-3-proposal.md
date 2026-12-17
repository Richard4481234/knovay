# Milestone 3 proposal: multivariable and vector calculus

**Status: proposal only. Nothing here is implemented, and nothing should be until you approve a scope.** Linear algebra
is complete for now (no more Linearia explorers, brief §15). This document proposes what the next subject could be,
how it would be built on what exists, and the decisions it needs from you.

## 1. Why this subject next

- Search on Knovay already lists multivariable calculus as **planned**: searches for "gradient", "double integral",
  "curl", "Lagrange multipliers", "Stokes theorem" and similar say it is coming (`data/curation.json` lists the
  subject with status "planned").
- It is the natural sequel to both existing strands: single-variable calculus in Calculo (23 resources) and linear
  algebra in Linearia (the derivative of a map ℝⁿ → ℝᵐ *is* a matrix; the Jacobian determinant *is* the volume factor of
  the 3D determinants explorer).
- It is the most visual part of first-year university mathematics and the part least served by static textbook figures:
  surfaces, level curves, vector fields and flux need to be turned and moved to be understood.

## 2. Proposed scope: ten explorers in four groups

Sized like Linearia at 2D, and in an order that works as a pathway. Each is one page with presets, exact readouts where
possible, keyboard equivalents and text descriptions.

| Group | Explorer | The learner can |
|---|---|---|
| Functions of several variables | 1. Surfaces and level curves | turn a surface z = f(x, y), slice it, and see the slices as a contour map |
| | 2. Partial derivatives and the tangent plane | move a point and see the two slopes, the tangent plane and the linear approximation's error |
| | 3. The gradient and directional derivatives | turn a direction and see D_u f = ∇f · u; the gradient across the level curves |
| | 4. Critical points and the second-derivative test | find minima, maxima and saddles; the Hessian's eigenvalues (links to Linearia's eigen explorer) |
| | 5. Lagrange multipliers | slide along a constraint curve and see ∇f and ∇g line up at the optimum |
| Multiple integrals | 6. Double integrals as volume | Riemann boxes over a region, either order of integration, the limit |
| | 7. Change of variables and the Jacobian | map a grid by polar or a linear map and see |det J| as the area factor (links to 3D determinants) |
| Vector fields | 8. Vector fields and flow lines | draw ℝ² fields, release particles, see divergence and curl as local expansion and rotation |
| | 9. Line integrals and work | drag a path through a field; conservative fields and path independence |
| The big theorems | 10. Green's theorem (and a window onto Stokes and divergence) | compare the circulation around a boundary with the curl integrated inside |

Three or four guided activities in the existing activity engine (`assets/kv/learn/`), for example "Walk uphill fastest"
(gradient), "The best box under a budget" (Lagrange), "Unwrap the disc" (polar Jacobian) and "Is this field
conservative?".

Not in scope: surface integrals in full generality, differential forms, manifolds, partial differential equations,
symbolic integration of arbitrary functions, and anything requiring an account.

## 3. How it would be built

- **Where it lives (decision 1).** Either on `knovay.com/multivariable-calculus/` with Linearia's architecture (a
  `lab.json`, generated pages, the shared strip, the registry, the hub pattern), or inside Calculo as more single-file
  pages. The first reuses the most and keeps one engine; the second keeps all calculus in one product. Recommendation:
  `knovay.com`, linked prominently from Calculo, with Calculo named in the pathway as the prerequisite.
- **Mathematics engine.** Functions are chosen from a library of presets plus a typed-expression parser (the activity
  engine's `expr.js` already parses expressions). Partial derivatives of polynomials and of the preset functions are
  exact (symbolic); typed functions are differentiated numerically with a stated error. Integrals over simple regions
  of polynomial integrands are exact; others use adaptive quadrature with an error estimate shown. The same "exact
  where possible, ≈ where not" rule and wording as Linearia.
- **Drawing.** Linearia's 3D view is SVG and works for boxes and planes; a shaded surface needs hundreds to a few
  thousand polygons. **Decision 2:** SVG with a coarse mesh and painter's order (no new dependency, may be slow on old
  phones), canvas 2D (fast, but every drawn fact must also be in text), or three.js, which GeoProof already uses under
  the MIT licence (fastest, adds a dependency to knovay.com). Recommendation: canvas 2D for surfaces and fields, SVG
  for everything with labels, and a measured performance budget before committing.
- **Verification.** The same method as Linearia: an export of the engine's answers on seeded cases, checked in Python
  with SymPy (exact derivatives and integrals) and SciPy (quadrature, ODE flow lines), pinned by hash in a CI job,
  with planted errors. Verification-only dependencies stay out of the site.
- **Accessibility.** Text descriptions that change with the drawing; tables of values as an alternative to every
  surface and field; keyboard control of every point, path and direction; reduced motion for flow animations.
- **Privacy and cost.** No accounts, no new data collection, no database reads or writes, no paid services; progress
  in the browser only, as now.

## 4. Work packages (each approved before the next)

- **3A**: the engine (functions, exact and numerical derivatives, quadrature with error estimates), the surface view
  with a measured performance budget on an emulated slow phone, explorers 1–2, and the verification harness.
- **3B**: explorers 3–5 and two activities.
- **3C**: explorers 6–7 and one activity.
- **3D**: explorers 8–10, the remaining activity, the hub and pathway, the release review.

## 5. Risks

- Surfaces on slow phones: the largest technical risk, and the reason 3A measures before building further.
- Exactness is rarer than in linear algebra: most integrals of typed functions have no closed form, so more readouts
  will be approximate, and the error estimates must be honest.
- Typed expressions are a parser and a security surface: no `eval`, a strict grammar, and limits on size.
- Scope creep into a full course: the pathway would be a sequence of explorers, as with Linearia, not a course.

## 6. Decisions needed from you before any work

1. Approve, change or postpone the subject.
2. Where it lives (§3, decision 1).
3. How surfaces are drawn (§3, decision 2).
4. The explorer list and its order (§2), and how many activities.
5. Whether human review (the worksheet, the beta testing checklist, the Firestore rules review) should be finished
   before Milestone 3 starts.

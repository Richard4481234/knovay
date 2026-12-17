# 12. Milestone 3D proposal: vector calculus (preliminary)

**A proposal only.** Nothing in this file has been implemented, and nothing will be until you approve a scope. 3C is not
merged or deployed either; 3D would start from 3C as released, after your decision on 3C.1.

## 12.1 Scope

3D would finish the multivariable course that 3A–3C began, in the order most textbooks use:

| # | Explorer | What the learner does |
|---|---|---|
| D1 | Vector fields | Draw a field in the plane or in space; follow its flow lines; see divergence and curl as numbers at a point |
| D2 | Line integrals | Integrate a function along a curve (arc length) and a field along a curve (work); see why orientation matters for one and not the other |
| D3 | Conservative fields and potentials | Test curl F = 0, find a potential when the domain allows it, and meet the field (−y, x)/(x² + y²), which has curl 0 and is not conservative on the punctured plane |
| D4 | Green's theorem | Compute both sides for a region and its boundary, separately, and see them agree; circulation and flux forms |
| D5 | Parametric surfaces and surface area | A surface r(u, v), its tangent vectors, the normal r_u × r_v, and area as ∬ ‖r_u × r_v‖ du dv |
| D6 | Surface integrals and flux | ∬ f dS and ∬ F · n dS, with the orientation chosen and shown |
| D7 | Stokes' theorem | Circulation around the boundary and the flux of the curl through a surface it bounds, computed separately, for several surfaces with the same boundary |
| D8 | The divergence theorem | The flux out of a closed surface and the integral of the divergence inside, computed separately |

Two or three activities in the 3C style (tasks only from the learner's own actions), for example "Work done by a
field", "Is it conservative?" and "Same boundary, same flux".

**Out of scope for 3D:** differential forms, manifolds in general, the general Stokes theorem, fluid dynamics beyond the
pictures, and electromagnetism as a topic (examples may borrow its fields).

## 12.2 What 3C already provides

- The exact engine (`poly.js`: polynomials over Q(√2, √3), with π) and its rewriting of cos² + sin².
- `regions.js`: regions by their bounds in five systems, with checks that say how each condition was established
  (exact, interval, sampled), and the honest labels: exact, interval bound, conditional interval bound, estimate,
  not computed, unresolved.
- The Genz–Malik cubature with its estimate, stopping rule, feature test and interval bound, in a worker, with progress
  and cancellation.
- Bernstein sign proofs for polynomial conditions, the dip search for narrow invalid regions, and the verification
  pipeline (export → SymPy/mpmath → planted errors).
- The 3D view (OGL with its Canvas fallback), tubes and arrows meshes (`meshes.js`), and the explorer framework
  (presets, links, investigations, announcements).

## 12.3 What 3D would need that does not exist yet

1. **Curves as objects.** A parametrized curve r(t), t ∈ [a, b], with ‖r′(t)‖ and orientation. Arc-length integrals are
   one-dimensional, but ‖r′‖ is a square root, so they are exact only in special cases (a circle, a line segment);
   work integrals ∫ F(r(t)) · r′(t) dt are exact whenever the components are polynomials in t (or in cos t, sin t with
   angle ends at multiples of π/12, which the engine already handles).
2. **Surfaces as objects.** r(u, v) over a region of the (u, v) plane described as in 3C, so the region machinery is
   reused unchanged. ‖r_u × r_v‖ is a square root: surface area is usually numerical. Flux ∬ F · (r_u × r_v) du dv has
   no square root and is often exact.
3. **Boundaries.** Green's, Stokes' and the divergence theorem need the boundary of a region or surface with its
   induced orientation. For regions given by bounds (3C's form) the boundary is the image of the unit square's edges,
   which `outline` already computes; its orientation must be derived and shown, and degenerate edges (a polar region's
   r = 0 edge) recognised as points that contribute nothing.
4. **Closed surfaces.** For the divergence theorem, a closed surface as several patches (a cylinder's side, top and
   bottom), each with its outward normal. The page must check that the normals point outward, not assume it.

## 12.4 Correctness rules, carried over from 3C.1

- **Both sides separately.** A theorem's two sides are computed independently and shown side by side, each with its
  own label. Agreement of two numbers is evidence for the theorem in that case; the theorem's proof is stated in words
  with its hypotheses. No page says "verified" for a theorem.
- **Hypotheses before conclusions.** Green's theorem needs a piecewise smooth, simple, closed, positively oriented
  boundary and a field that is continuously differentiable on an open set containing the region. Where the field is
  undefined inside the region (the vortex field around the origin), the page refuses Green's theorem and says why,
  rather than showing two different numbers as a paradox.
- **Conservative is a statement about a domain.** curl F = 0 is checked exactly when the components are rational
  functions; that F is conservative follows only on a simply connected domain, and the page names the domain. A
  potential is found by symbolic integration and checked by differentiating it back, exactly.
- **Orientation is explicit.** Every curve shows its direction, every surface its chosen normal; reversing either
  changes the sign of the result, and the page says so.
- **Labels as in 3C.1.** Exact; estimate with an interval bound (conditional where a condition was only sampled);
  estimate; not computed (improper); unresolved. Improper line or surface integrals are not evaluated, as in 3C.
- **Numerical evidence is never proof.** Same-region tests, Newton-refined overlaps and sampled conditions stay labelled
  as evidence.

## 12.5 Pictures

- Vector fields in space need many arrows. The 3D view already has arrow meshes (`meshes.js`, used by the gradient
  and curve explorers); D1 would need about 10 × 10 × 10 arrows, whose cost on phones must be measured, with lengths scaled and the
  scale disclosed on the drawing (as 3C.1 now does for heights).
- Flow lines by a fixed-step integrator are illustrations; the page says so.
- Surfaces with their normals as short arrows; the chosen orientation coloured on one side.

## 12.6 Verification plan

- SymPy for every exact result: line integrals, potentials (differentiated back), curl and divergence, flux.
- mpmath for numerical ones, with the same containment checks as 3C (estimate within its error, interval bound
  containing the true value).
- Planted errors for each new label and theorem: a reversed orientation, a wrong normal, a non-simply-connected domain
  called conservative, a theorem's two sides fed from one computation.
- Adversarial cases in the 3C.1 style: a field undefined at one point inside a region, a surface whose normal vanishes
  (a cone's tip), a boundary traversed twice.

## 12.7 Performance and accessibility

- The same worker, progress and cancellation; the same budgets (3C.1 §3 measurements as the baseline).
- Two integrals per theorem page means twice the work; both run in one job and each shows when ready.
- Every picture with a text description and a table of values, as in 3C; orientation described in words ("counter-
  clockwise as seen from above").

## 12.8 Order of work and size

1. Curves and line integrals (D1, D2), then conservative fields (D3).
2. Green's theorem (D4), reusing 3C's regions.
3. Parametric surfaces (D5, D6).
4. Stokes and the divergence theorem (D7, D8).
5. Activities, verification, accessibility, performance, device kit, review package.

Roughly the size of 3C: eight explorers instead of seven, with more symbolic work (potentials, orientation) and less new
numerical machinery.

## 12.9 Risks

- **Orientation mistakes** are easy to make and hard to see; each needs a planted-error test.
- **Square roots** make arc length and surface area mostly numerical; learners may expect exact answers. The pages
  would say why they are not.
- **Visual load** of 3D vector fields on phones (many arrows); the Canvas fallback would draw fewer arrows and say so.
- **Scope creep** towards physics; the proposal keeps examples mathematical.

## 12.10 Decisions for you

1. Approve, reduce or reorder D1–D8 (for example, a smaller 3D without D8, leaving it for a later milestone).
2. Whether 3D should begin only after 3C is merged and has had a period of public use.
3. Which activities you want (the three above are suggestions).
4. Whether the vortex field's refusal on Green's theorem should be its own investigation ("why the two sides differ")
   or a note.

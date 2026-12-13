# 1. Milestone 3A implementation report

**Status: built on branch `knovay-3/3a-explorers` (from the 3A.0 checkpoint `550ebef`, which is preserved), for
review. Not merged, not deployed.** Calculo 3D is a private preview under `dev/`. Milestone 3B has not been started.

## 1.1 What was built

**Eight explorers**, exactly the package 3A inventory (`../04-explorers.md`, specified in `../08-math-specs-3a.md`),
under `dev/calculo-3d/<slug>/`:

| | Explorer (page) | What a learner does | Exact | Approximate, and said so |
|---|---|---|---|---|
| A1 | Coordinates and distance in space (`coordinates-distance`) | moves two points (typed, dragged or by keyboard); reads octants, the distance box, the midpoint; completes the square for a sphere | distances as simplest square roots, octants, midpoints, sphere centre and radius, inside / on / outside | the drawing |
| A2 | Functions of two variables (`functions-of-two-variables`) | types f(x, y) or picks one of ten examples; reads its domain (in words, as inequalities and shaded), range, and exact values | domain conditions, values at exact points, the examples' ranges | the surface, the shaded domain, a typed function's sampled range |
| A3 | Traces and quadric surfaces (`traces-quadrics`) | chooses a quadric (or a graph), flips signs, slides a plane x, y or z = k | the surface's kind, the trace's equation, type and standard form | the parametrized surfaces, graph traces |
| A4 | Contour maps and level surfaces (`contour-maps`) | slides a level over a surface and its map; finds saddles and steep places; computes level surfaces f(x, y, z) = c | values at exact points, the equations of levels | contour lines, critical points (Newton), level surfaces (marching tetrahedra in a worker) |
| A5 | Curves in space (`space-curves`) | moves a point along r(t); traces the same curve twice as fast or backwards; sees its shadows | points at exact t | the drawn curve |
| A6 | Tangent vectors and arc length (`tangents-arc-length`) | shrinks h until the difference quotient becomes r′(t₀); adds chords to an inscribed polygon | r′(t), r′(t₀), speed, five example lengths | difference quotients, lengths by quadrature with error estimates and lower bounds |
| A7 | Velocity, acceleration and curvature (`velocity-curvature`) | plays the motion; shows v, a, its two components, T, N, B and the osculating circle | speed, a_T, a_N, κ, τ at exact t, where the engine can simplify | the frame and vectors drawn |
| A8 | Cylindrical and spherical coordinates (`cylindrical-spherical`) | enters a point in any system; sees the coordinate surfaces through it; builds regions by bounds | every conversion; special angles; undefined angles on the z-axis and at the origin | the drawn surfaces |

Each explorer has examples, exact readouts, a description of its drawing that changes with it, keyboard control of
everything it draws, a table of values where the drawing shows values, three investigations checked from what the
learner sets (never from opening a page or picking an example), a link that reproduces its state, and an explanation
of how it works and what its drawing can miss.

**Two guided activities**, in Knovay's lesson framework (stages Predict, Explore, Experiment, Observe, Explain,
Practise, Mastery), under `dev/learn/<id>/`:

- **Read the mountain** (`read-the-mountain`, with A4 and A3): a mountain with two peaks, f = h·e^(−((x−d)²+y²)) +
  h·e^(−((x+d)²+y²)), sliced at height c, with its contour map; tasks: two loops, one curve, a high point, the saddle's
  exact height 2h·e^(−d²) (to within 0.005), the steeper of two marked paths, unequal spacing of equal height steps,
  merging the peaks.
- **Ride the helix** (`ride-the-helix`, with A6 and A7): constant speed and still accelerating; curvature a/(a² + b²),
  exactly 1/2 at a = 1, b = ±1; a parametrization that speeds up, where a_T ≠ 0 and a_N grows with the square of the
  speed.

Both have predictions revealed only after the related tasks, at least three tasks each, a table of observations,
practice with feedback for every option, and a mastery check with new numbers on every attempt. Opening a stage
completes nothing. Their progress is kept in Calculo 3D's own store (`kv-learn:lessons:calculo-3d`), never in
Linearia's `kv-learn`, and nothing is sent to Firebase or anywhere else.

**The hub** `dev/calculo-3d/` (which becomes `/calculo-3d/` at release): the lab's facts counted from its data, the
explorers grouped, an eight-step pathway with prerequisites and objectives linking the activities, "continue where you
left off" and investigation counts from this browser's Calculo 3D progress only.

## 1.2 How it maps to the brief (continuation parts 3 and 4)

| Section | Done | Where |
|---|---|---|
| 14 Authorization | separate branch from the preserved 3A.0 checkpoint; exactly A1–A8; no topic removed or substituted; no 3B–3E work | `content/calculo-3d/lab.json`; a browser test checks the eight slugs |
| 15 Coverage | every listed topic, with prerequisites from Calculo and Linearia in the pathway | report 1.1; the hub's pathway |
| 16 Surfaces | the listed presets (plane, paraboloid, hyperbolic paraboloid, cone, hemisphere, ellipsoid, hyperboloids, restricted logarithm, rational with excluded points, oscillatory) across A2 and A3; explicit and implicit distinguished; the corrected sampler, with excluded, unresolved, clipped and under-resolved cells reported; mesh gaps described as the grid's | A2, A3 |
| 17 Level surfaces | bounded marching tetrahedra in a module worker; caps on grid, triangles and time; cancel, progress, undefined values, worker errors, a main-thread fallback; stale results cannot overwrite (a new job ends the old worker; job numbers); sampled approximations stated; tests on spheres, ellipsoids, two components, an empty set, a cone and a pole | `calc/isosurface.js`, `calc3d/level-worker.js`, `calc3d/levels.js`, A4 |
| 18 Space curves | r, r′, r″, speed, T, N, B, κ, τ, length; a slider and Play move the frame; lines, circles, helices, polynomial curves, the trefoil, a stationary point (t³, t³, t³), a cusp; no N where κ = 0 and nothing where r′ = 0; t distinguished from distance; numerical limits qualified | A5–A7, `calc/curves.js` |
| 19 Coordinates | all six conversions; φ from +z and θ as the azimuth, stated in words; nonuniqueness, r = 0, the poles and the origin; reconstruction verified and reported | A8, `calc/coords.js` |
| 20 Activities | the two activities, predictions, no credit for opening pages, separate local progress, nothing to Firebase | report 1.1 |
| 21 Integration | Proposal C and the Calculo identity kept (Calculo green); the hub prepared at `/calculo-3d/`; the Calculo link prepared, not applied; previews out of production, search and sitemaps | report 11 |
| 22 Verification | the SymPy/mpmath harness extended to every 3A area, with planted errors, in CI | report 2 |
| 23 Accessibility | keyboard, accessible drag handles, text alternatives, readouts, themes, reduced motion, focus, responsive layout; untested items listed | report 3 |
| 24 Performance | measured in this workspace, kept apart from the owner's device result | reports 4 and 5 |
| 25 Regression | Linearia, Calculo's original simulations, other products, ad-free, storage, no Firebase writes | report 10 |
| 26 Order | explorers, activities, integration, verification, then this review; iterations within the limit | report 1.4 |

## 1.3 Engine and page code added

- `assets/kv/calc/space.js`: exact distances, octants, midpoints, spheres by completing the square, membership.
- `assets/kv/calc/quadrics.js`: the centred quadrics and paraboloids, their kinds, exact trace classification and
  standard forms, parametrizations, trace curves.
- `assets/kv/calc/coords.js`: exact conversions with the special-angle table checked exactly, undefined angles,
  normalisation of θ, refusals, reconstruction.
- `assets/kv/calc/isosurface.js`: marching tetrahedra on f itself (the contour solver), caps, connected pieces.
- `assets/kv/calc/critical.js`: critical points by Newton's method with the symbolic gradient and Hessian; crossings.
- `assets/kv/calc/curves.js`: added the components of acceleration a_T and a_N (a_N written as √(|a|² − a_T²), which
  the simplifier can reduce where |v × a|/|v| does not).
- `assets/kv/view3d/meshes.js`: parametric surfaces, indexed meshes, and graphs cut cleanly at the z-window.
- `assets/kv/calc3d/`: the eight explorers, `explorer.js` (shared page helpers), `curvekit.js` (A5–A7), `levels.js`
  and `level-worker.js` (level surfaces), `hub.js`.
- `assets/kv/learn/sims/mountain.js`, `helix.js`: the activities' simulations; `labstore.js` gains activity stores.
- `tools/build.mjs`: development labs' activities built under `dev/learn/` (never in the registry, sitemap, search or
  lesson index); a lab's own label and word for its activities.

The 3A.0 reference pages moved to their own development lab, `dev/calculo-3d-reference/`, so that Calculo 3D holds
exactly the eight explorers; they still offer the three drawing methods for comparison.

## 1.4 Iterations

| Package | Implement, review, repair | Issues found and fixed in review |
|---|---|---|
| Lab structure and build | 2 | Linearia's lesson pages changed by the runtime's version token (now pinned with the token normalised, report 10) |
| Engine | 2 | trace forms with a denominator of 1; coordinate conversions rebuilt the given system's values; a_N not simplified |
| A1–A8 | 4 | a destroyed 3D view still reacting to the context loss its own destroy caused, which 3 seconds later restarted A4's level-surface job and undid a Cancel (found in the final regression run; fixed in the shared view, so a destroyed view ignores context events and drops its listeners); a view replaced mid-change (a link setting the window) left a reference to the old one; a mode's drawing reaching the other mode's view; the ice-cream region's default was the answer; preset matching from links ignored spacing; rounding noise in frame vectors; the cusp's exact length mis-typed |
| Activities | 2 | a task already true when its stage opened (caught by the lesson tests); wording the schema refuses; a misconception answer equal to the right one at g = 1 |
| Verification | 3 | float comparisons at 40 digits made in double precision; a missing z symbol; a reference length that ignored a corner where the speed vanishes; a frame tolerance too loose to catch κ off by 10⁻⁹ |

No package needed more than four of the five allowed iterations. No significant issue is left open; the remaining
limitations are in report 6.

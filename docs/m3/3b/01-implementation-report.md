# 1. Implementation report

**Status.** The work is on branch `knovay-3/3b-explorers`. The branch starts from the 3A checkpoint `412066e`, with
production `main` merged in (`b54368f`), so the About 2.2.1 maintenance is kept and not reverted.

- Not merged and not deployed.
- Milestone 3C has not been started.
- Calculo 3D remains a private preview under `dev/`.
- The release candidate for the combined public beta is a separate branch, also not deployed (report 11).

## 1.1 Baseline kept

- **3A unchanged.** 3A's checkpoint is preserved. No 3A rendering decision, About maintenance or earlier derivative
  correction was redone.
- **Rendering.** OGL is the primary renderer and Canvas 2D the fallback. three.js stays a comparison backend that no
  explorer page loads; a browser test checks this on every explorer.
- **Linearia and Calculo.** All functionality is untouched: no Linearia file changed, and the calculo repository was
  not changed.
- **Owner-controlled settings.** Firestore rules, DNS, licensing, advertising and founder attribution are unchanged.
- **No new data handling.** No new database operations or accounts were added, and no information leaves the
  browser. Progress stays in `localStorage` under Calculo 3D's own keys.

## 1.2 Commits

| Commit | What |
|---|---|
| `b54368f` | production `main` (About 2.2.1) merged into the 3B line |
| `8a06111` | the three mathematical corrections (report 2) |
| `d2e2153` | B1–B5, the shared `diffkit.js`, diffat's partial-derivative rule |
| `2aef76f` | B6, B7 |
| `3e2ac55` | the three activities, pathway steps 9–15 |
| `700d7a0` | performance work (report 5) |
| `fc87449`, `5be9596` | B1–B7's computations moved into `diffcalc.js` and `optkit.js` (same behaviour, verified in a browser), so that the verification runs the pages' own code |
| `045a995` | the independent verification, and the fix it found (report 3) |
| `e9997a0` | the browser tests, the B5 display fixes, curves as lines in the Canvas fallback, caches, the lab's introduction |
| `3b799bb` | B4's slug renamed `multivariable-chain-rule` (its first slug would have clashed with Calculo's single-variable *chain-rule* in the registry) |
| last | the box activity's view description no longer states the best volume while it is hidden; documents and screenshots |

## 1.3 The seven explorers

Each explorer:
- is a page fragment (`content/calculo-3d/<slug>.html`) plus a module (`assets/kv/calc3d/<slug>.js`);
- has examples, a typed function, keyboard routes, three investigations kept in `kv-learn:lab:calculo-3d`, a link
  that restores its state, and a text description of the 3D view;
- distinguishes the existence of a quantity from the formula that would compute it. "Exists", "does not exist" and
  "not decided" are separate answers throughout.

**B1. Partial derivatives** (`partial-derivatives`)
- f_x and f_y as slopes of traces, with the trace drawn on the surface and as a graph.
- Exact difference quotients for h = 10⁻¹ … 10⁻¹², with a cancellation warning where floating point has lost the
  digits.
- The four second partial derivatives, by formula.
- Clairaut's theorem with its hypothesis decided: are both mixed partial formulas defined on a box around the point?
- The counterexample xy(x² − y²)/(x² + y²) with f(0, 0) = 0. There f_xy = −1 and f_yx = 1, from the definition; the
  page says the hypothesis fails there, so the theorem is not contradicted.
- The mixed partial as a quotient of f_x.
- Examples with a crease (|x| + y²) and a cone, whose partials do not exist.

**B2. Tangent planes and linearization** (`tangent-planes`)
- The plane z = f(P) + f_x(x − a) + f_y(y − b), drawn only where both partials exist.
- A verdict in three kinds:
  - *proved differentiable*: f and both partial formulas are defined on a box, so the partials are continuous and a
    theorem applies;
  - *proved not differentiable*: a partial does not exist, or, for the examples, a stated direction along which
    (f − L)/r does not tend to 0;
  - *not decided, evidence only*.
- The estimate L(Q) at a nearby point and its error.
- The error ratio (f − L)/r along a chosen direction, exactly where possible.
- The largest ratio on circles of shrinking radius, on log scales, with the rounding floor marked. It is labelled as
  evidence: finite sampling never proves differentiability.
- The examples include xy/(x² + y²) and √|xy|, which have partial derivatives at the origin but no tangent plane.

**B3. The gradient and directional derivatives** (`gradient-directional`)
- The direction is given as an angle, or as a typed vector that is visibly normalised (v = (3, 4), |v| = 5,
  u = (3/5, 4/5)).
- D_u f is the derivative at s = 0 of f(P + s·u), decided by diffat (two-sided), so its existence never depends on the
  gradient formula. ∇f · u is shown beside it, and called equal only where f is proved differentiable.
- Steepest ascent and descent, the level curve's direction, and the angle between u and ∇f.
- ∇f is drawn on the contour map, perpendicular to the level curve.
- Zero gradients are handled.
- The example x²y/(x⁴ + y²): every directional derivative exists at the origin (u₁²/u₂), yet ∇f · u = 0.

**B4. The chain rule** (`multivariable-chain-rule`; its first slug, `chain-rule`, would have shared the registry id `calculo/chain-rule` with Calculo's single-variable lab of that name), in three tabs:
- **A path r(t) on the map.** The rate of climb ∇f · r′ is compared with the derivative of the composite computed
  directly. Through the cone's tip the composite |t| has no derivative. Along (t², 0) it does, although the chain
  rule's hypothesis fails.
- **The Jacobian product** Df(g)·Dg for polar coordinates and a shear, against the partial derivatives of f∘g, with
  why the order matters. Linked to Linearia's composition lab.
- **Implicit differentiation.** dy/dx = −F_x/F_y on a circle, an ellipse, the folium and the cusp, with the cases the
  implicit function theorem does not cover: a singular point, and a vertical tangent.

**B5. The Hessian and critical points** (`hessian-critical-points`)
- The family x² + kxy + y² with a k slider, plus six examples whose critical points are solved exactly and checked
  on the page. Egg crate is searched numerically, with "others may exist".
- At any point: the exact Hessian, its determinant, its eigenvalues (exact with square roots, using Linearia's code)
  and eigenvectors.
- The second-order Taylor surface.
- uᵀHu along a direction, always between the eigenvalues.
- The test is stated by eigenvalue signs, with its inconclusive case (x⁴ ± y⁴, k = ±2, a valley floor).
- The page says that the eigenvalues are second derivatives along directions in the plane, and *not* in general the
  principal curvatures of the graph.
- Linked to Linearia's eigenvalue lab.

**B6. Extreme values on a region** (`extreme-values`)
- Rectangles, discs and triangles, typed exactly.
- Candidates: interior critical points, points where f is not differentiable, extremes along each boundary piece, and
  corners.
- For the five examples the candidates are exact and complete, with the hypotheses for the extreme value theorem
  (continuous f, closed and bounded region).
- For a typed function: Newton's method inside, a grid for points where ∇f is undefined, sampling then golden-section
  search on the boundary, and corners. The page says "largest value found", never that the list is complete.
- A dense grid as an independent, inexact cross-check.
- An open-region toggle shows when an extreme is not attained.

**B7. Lagrange multipliers** (`lagrange-multipliers`)
- Level curves of f and the constraint g = c.
- A point moving along the constraint, with the angle between ∇f and ∇g.
- The Lagrange solutions: exact for the examples, checked on the page; Newton on (x, y, λ) from 169 starts for a typed
  constraint, with "others may exist".
- The constraint's singular points (∇g = 0 on it).
- An independent search along the constraint that does not use ∇f, compared with the Lagrange solutions.
- Local against global: closed and bounded constraints only.
- λ as the rate of change of the optimal value, compared by following the solution as c changes.
- The cusp y² = x³ (minimise x), whose minimum is at a singular point and is missed by the method.

## 1.4 The three activities

Each activity has all eight stages: introduction, prediction, exploration, experiment, observation, explanation,
practice and mastery. In each:
- predictions are revealed only after their tasks;
- tasks are completed only by the learner's own actions (opening a stage completes nothing);
- each has a record, an explanation with proofs, practice and a mastery check with new numbers on each attempt;
- progress is kept only in `kv-learn:lessons:calculo-3d`.

| Activity | Simulation | Core |
|---|---|---|
| Walk uphill fastest | `uphill`: the hill 6 − x² − 2y², a direction θ, the gradient on demand | D_u f = ∇f · u = \|∇f\| cos φ; steepest ascent and descent; level directions |
| Is it a saddle? | `saddle`: x² + kxy + y², x³ − 3x + y², x⁴ ± y⁴ | the test from eigenvalue signs; D = 0 says nothing |
| The best box on a budget | `box`: an open box with surface S; the best box x = y = √(S/3), z = x/2, λ = x/4 | ∇V ∥ ∇g at the optimum; λ as volume per unit of material |

- **Answers stay hidden while a task asks for them.** The box's "best possible" and "λ at the best box" readouts are
  hidden during the explore stage, so the learner has to find the best box.
- **Exact answers.** Every task's answer lies on the controls' grid; for example, the best box for S = 12 is 2 × 2 × 1
  with V = 4 exactly.
- **Generators.** The lesson files are generated by `tools/lessons/*.py`, kept in the repository.

## 1.5 Integration in the preview

- The hub lists the 15 explorers in five groups (3A's three, plus "Derivatives" and "Optimization"), and the
  pathway has 15 steps. The lab's introduction now describes all fifteen.
- The five activities sit at steps 4, 7, 11, 13 and 15.
- The B explorers link to Linearia's composition and eigenvalue labs where these help.

## 1.6 Iterations (at most five per package)

Each explorer was implemented, reviewed in the browser against its examples, and repaired. The repairs are recorded
in the commits:

| Explorer | Repairs |
|---|---|
| B1 | the window around the point, the tangent and secant objects, superscripts |
| B2 | the gap line without a plane, the "(exact)" labels |
| B3 | the arrow colours, the window centred on f(P) |
| B4 | the cone-tip readouts, parenthesised negatives |
| B5 | numerical points evaluated as floats, not as rounded "exact" strings; the "(undefined)" method labels |
| B6 | the open-region verdict, the region-fitted window |
| B7 | a crash before the window existed, an imprecise search along a sampled curve (now refined on the true curve) |

No package needed more than four iterations.

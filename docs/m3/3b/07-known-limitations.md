# 7. Known limitations

These are the limitations known at the end of Milestone 3B. Each is stated on the page where a learner could meet it,
or is a gap in the engine that leads to a fair "not decided", never to a wrong answer.

## 7.1 Mathematics

- **Existence not decided everywhere.**
  - (x² + y²)^(1/3) at the origin: its partial derivatives do not exist, but the engine says "not decided" (the 4
    unresolved cases in report 3).
  - Some kinks of other functions can also be left undecided. In each case the page says "not decided", never
    "exists".
- **Differentiability.**
  - B2 proves differentiability only by the continuous-partials theorem: the formulas must be defined on a box around
    the point.
  - A function that is differentiable without continuous partials near the point would be reported as "not decided,
    evidence only". None of the examples is such a function, and a typed formula cannot define a separate value at a
    single point (x² sin(1/x) is simply undefined at x = 0).
  - Non-differentiability is proved only where a partial derivative does not exist, or for the examples along their
    stated direction.
  - The error-ratio graph is evidence and is labelled so.
- **Clairaut's hypothesis** is decided by the same test (mixed partial formulas defined on a box). "Not shown" is not
  "fails", except at the counterexample's origin, where the page explains why it fails.
- **Numerical searches are incomplete by nature.** Newton's method for critical points (A4, B5, typed functions),
  Newton's method for the Lagrange system (typed constraints), and sampling with golden-section search on region
  boundaries (typed functions) can miss solutions:
  - The pages say "others may exist" or "largest value found".
  - The verification found no misses in its random cases (heuristic checks), and one deliberate miss: a narrow peak.
- **Typed constraints in B7** are followed along the longest piece of the sampled curve g = c in the window. Other
  pieces are searched by Newton's method only.
- **The angle normalisation** is exact for θ = a + bπ with rational a and b. For other θ (such as 100√2) it is decided
  in floating point and checked by exact signs. Its value is then accurate to the rounding of θ itself (about 10⁻¹⁴
  for |θ| near 100), and it is marked `uncertain` when the signs cannot decide.
- **Curve derivatives at a kink** are taken from the next order only when the conservative identities give a form
  that agrees with the formula nearby. Otherwise the order is "not decided".

## 7.2 Pages and learning

- **Activities.** The five activities share the lesson engine's structure. No learner, teacher or user study has
  tried them.
- **The second-derivative test.** Its explanation (B5, *Is it a saddle?*) covers two variables only.
- **Lagrange multipliers** are taught with one constraint in two variables. The box activity has three variables and
  one constraint, solved in closed form.

## 7.3 Rendering and performance

- **No physical devices tested in this milestone.**
  - Every measurement in report 5 comes from this workspace's headless Chrome with software WebGL.
  - Representative mobile testing remains a public-beta requirement (report 6).
  - The iPhone and Android phones, tablets, screen readers and switch access are untested.
- **Budgets missed in the workspace.** Under 4× CPU throttling some budgets are still missed (report 5), mainly when
  an example is switched in A2 and B1, waiting for a software-WebGL frame. Whether a real phone behaves the same is
  for device testing to show.
- **A4's grey contour levels** are traced in a worker. Until they arrive (tens of milliseconds) the page says
  "tracing in the background". Without module workers, they are traced on the page.
- **Canvas 2D fallback.** Surfaces are drawn in painter's order, so where surfaces cross the picture can be inexact.
  Every page says so when it falls back, and every number and description is unaffected.

## 7.4 Release and process

- **Not public, not deployed.** Calculo 3D is not public. The release candidate (report 11) is prepared on its own
  branch and has not been deployed.
- **The Calculo link** is prepared as a patch for the separate calculo repository and has not been applied.
- **No human review yet.** No human has reviewed the mathematics (worksheet: report 8) or tested accessibility with
  assistive technology.
- **Tracked separately, and not changed here:**
  - the Firestore security review (production data security is not verified);
  - licensing;
  - the Linearia trademark review;
  - the founder questionnaire;
  - UIL permission;
  - the owner-side release tags.

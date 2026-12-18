# Milestone 4A — specification (authorized, dormant)

Received 17 December 2026 with the 4A.0 authorization. **This specification becomes active only when the
completed 4A.0 report is explicitly approved.** Nothing in it has been started: no explorer, no activity, no
engine work. It is recorded here so the authorized scope is on the branch rather than only in a chat.

## Scope as authorized

Eight differential-equations explorers and three guided activities, developed **within Calculo**, not as a new
top-level product.

| | Explorer | Core |
|---|---|---|
| E1 | Direction fields and solution curves | y' = f(x, y), slope fields, equilibria, existence vs uniqueness, draggable initial points |
| E2 | First-order equations | separable and linear, integrating factors, IVPs, growth, decay, logistic; equilibrium solutions preserved through division; solutions verified by substitution |
| E3 | Exact equations | M dx + N dy = 0, reusing the conservative-field and potential machinery; local vs global exactness |
| E4 | Numerical methods | Euler, improved Euler, RK4; step size; local and global error; instability distinguished from error; y' = λy stability |
| E5 | Second-order | constant coefficients, three root cases, damping, forcing, resonance; connects to Physica |
| E6 | Series solutions | bounded power series at ordinary points; exact coefficients distinguished from convergence claims; unresolved reported |
| E7 | Laplace transforms | deliberately bounded symbolic transformation; convergence conditions stated; narrowed rather than made unrestricted |
| E8 | Systems and phase portraits | **flagship**: 2×2 x' = Ax, eigenvalues, invariant directions, nullclines, classification, stability; degenerate cases not forced into six portraits; connects to Linearia |

Activities: *Predict the future*, *Why smaller steps matter*, *Will the system recover?*

## Order

4A.1: E1–E3 · 4A.2: E4–E5 · 4A.3: E6–E7 · 4A.4: E8, activities, pathway, integration.

Verification complete before each next package. Five implementation-review-repair iterations per package.

## Constraints carried

Reuse the exact arithmetic, symbolic differentiation, domain analysis, numerical integration, the RK4 flow
solver, workers, the rendering abstraction and the learning framework; reuse Linearia's matrix and eigenvalue
work. No second unrelated mathematical engine. Keep computation, geometry, rendering and content separate.
Independent SymPy and mpmath verification; planted-error testing preserved; unresolved cases, tolerances and
skipped comparisons reported honestly. Preserve OGL and Canvas, Proposal C, free access, no advertising, the
existing registry, global search and local progress. Bounded computation, workers, cancellation, stale-result
protection. Keyboard access, mathematical descriptions, reduced motion, responsive layouts, visual regression.
Representative physical-phone testing of the completed explorers. No new database operations, paid
infrastructure, runtime CDNs, advertising or attribution changes. No merge or deploy without explicit approval.

## Risks recorded now, before any of it starts

- **E7 is the hard one.** It needs symbolic integration the engine does not have, and a transform table is not
  the same as computing a transform. If it will not verify honestly it should be narrowed or cut, not shipped
  to a weaker standard than the rest of the lab.
- **E6's radius of convergence** is where exact arithmetic runs out. Expect unresolved cases and say so.
- **E8 is the flagship and the most likely to look wrong before it is wrong** — the exact class of defect that
  reached production three times in 3D. It needs eyes on it, not only tests.
- **E3 and E8 are already half-built**: E3 is D3's curl test with the letters changed, and E8 is Linearia's
  eigenvector work applied to a flow. That is the strongest argument for this subject and the reason the
  estimate is not larger.

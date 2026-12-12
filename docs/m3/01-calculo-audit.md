# 1. Calculo repository audit, and what Linearia can lend

**Status: audit for the Milestone 3 proposal. Nothing was changed in Calculo.** Audited: `calculo` at `main`
`d66df3d` (Knovay 2.1), and the parts of `knovay` that Linearia is built from. Measurements were made in this
workspace on local copies served by `tools/perf/serve.py` (outside hosts such as Google Fonts and Firebase blocked,
as in every Knovay benchmark).

## 1.1 Calculo today

**What it is.** 23 single-variable calculus labs in five groups (Limits & Continuity 2, The Derivative 5,
Applications of the Derivative 5, The Integral 5, Volumes, Curves & Series 6), a home page, a 10-question practice
quiz, an optional sign-in page and a small bridge page for Knovay's settings. Levels in the registry: 17
Intermediate, 6 Advanced. Served by GitHub Pages at `calculo.knovay.com`; 41 commits since July 2026; 904 KB without
`.git`.

**How a lab is built.** Each lab is one self-contained HTML file (19–28 KB) with its own CSS and one inline script of
62–257 lines. Every lab draws on a single 2D `<canvas>`, scaled for the device's pixel ratio; five animate with
`requestAnimationFrame`. Input is through 1–3 sliders per lab and preset buttons. Functions are presets written as
JavaScript closures, often with their exact companions written by hand (for example, the volume-of-revolution lab
carries each profile f together with an antiderivative of f², so it can print the exact volume π(G(b) − G(a)) next to
the disk sum). There is no typed-expression input, no `eval`, no shared mathematics library and no build step.

**Look.** Calculo has its own identity: Fraunces, Inter and JetBrains Mono from Google Fonts, green accent
`#0E9C74`, light and dark themes (the shared `kv_look` cookie). It is not the Proposal C design of knovay.com; since
Knovay 2.0 it carries the shared "Knovay labs" strip and a lab switcher.

**Shared scripts.**

| File | Size | Does |
|---|---|---|
| `calculo-switcher.js` | 42 KB | the floating lab switcher, embed mode (`?embed`), and the per-lab "Quick check" questions |
| `calculo-quiz.js` | 10 KB | the question bank behind the quiz and the quick checks |
| `calculo-visits.js` | 2 KB | a visit counter: increments `stats/site.calculoVisits` in Firestore once per browser |
| `calculo-total.js` | 3 KB | reads three labs' counters for the home page (read only) |
| `calculo-auth.js` | 4 KB | optional sign-in; favourites in `localStorage`, synced to `users/{uid}.calculoFavs` when signed in |

So Calculo already writes to Firestore in two ways (the visit counter on every lab, favourites when signed in).
Milestone 3 must not add database operations, so new pages should not load `calculo-visits.js` or write favourites
until you decide otherwise (see the architecture proposal, decision 5).

**Quality today.**

| Area | Finding |
|---|---|
| Tests in the repository | None of its own. Its CI checks out the other Knovay repositories and runs knovay's suites: the strip check, the navigation check, the secret scan, the registry and unit tests, and the browser tests. |
| What those suites check on Calculo | every slider has an accessible name and spoken units (all lab pages); no script from a CDN; the ε–δ lab's reported δ really works; axe on two Calculo pages in both themes; the flagship verification script checks the ε–δ and Taylor labs (4 + 3 checks). The other 21 labs have no mathematical tests. |
| Accessibility (axe, every impact, 6 pages × light/dark × desktop/phone = 24 runs) | 0 violations. "Needs review": colour contrast over drawn areas, and label-in-name on the strip's search icon. |
| Drawings for screen readers | The canvases have no accessible name or description; the numbers are in the text readouts beside them. Nothing describes the picture itself. |
| Keyboard | Sliders and buttons only; nothing on a canvas can be focused or moved by keys. |
| Speed (slow-phone profile, 4× CPU, slow 4G; home and 3 labs) | largest contentful paint 0.30–0.37 s, no layout shift, no long tasks (outside hosts blocked). |
| Content Security Policy | none (the labs load Google Fonts and the Firebase SDK from Google). |

**What this means for Milestone 3.** Calculo's single-file pattern is fast and simple, and fine for one slider and
one curve. It does not suit Calculus III as briefed: there is no shared mathematics to build on (every lab
re-implements its own), no typed functions, no tests of the mathematics in 21 of 23 labs, and no 3D drawing at all
(the volume lab's "3D" is an oblique sketch on a 2D canvas, not a turnable view). Everything Milestone 3 needs that
Calculo lacks already exists in knovay, built and tested for Linearia (§1.2).

## 1.2 Linearia's reusable components

Each component is rated **reuse as is**, **reuse with changes**, or **new work**.

| Component | Where | Rating | Notes for Milestone 3 |
|---|---|---|---|
| Three-dimensional rendering | `assets/kv/la/space3.js` (10 KB; 4 KB gzipped) | Reuse with changes, for light scenes only | An SVG orthographic view with painter's ordering, depth fading, dashed negative axes and a floor grid. Right for a few points, vectors, planes and boxes. Not for surfaces or dense fields: measured, it costs 40 ms of main-thread time per frame at 1,600 surface patches on a 4× slowed CPU, and the painter's algorithm draws crossing surfaces wrongly (`03-rendering.md`). |
| Camera controls | `space3.js` | Reuse the interaction design, not the code | Drag to turn, arrow keys, Front/Side/Top/Reset buttons, the camera chosen so flat objects are never edge-on. The same controls are needed in the new renderer; the yaw/pitch camera maps directly (the prototypes use it). |
| Mathematical input parsing | `assets/kv/learn/expr.js` (8 KB) | Reuse with changes | A safe recursive-descent parser: numbers, + − × ÷ ^, implicit multiplication, a fixed function list, named variables, limits on length, tokens and depth, no `eval`. It evaluates; it has no symbolic form. Milestone 3 needs it to return a syntax tree, so that partial derivatives, gradients, divergence and curl of typed functions can be computed symbolically (new work: differentiation and simplification of the tree), and variables x, y, z, t, u, v, r, θ, φ, ρ. |
| Exact rational arithmetic | `assets/kv/la/rational.js` (12 KB) | Reuse as is | Arbitrary-size fractions with limits, correctly rounded conversion to doubles. Useful for exact coefficients, exact polynomial derivatives and integrals of polynomials over rectangles and triangles, exact Jacobians of linear maps. Most Calculus III answers involve π, square roots and transcendental functions, so most results will be approximate; the "exact where possible, marked ≈ otherwise" rule still applies. |
| Numerical utilities | `assets/kv/la/numeric.js` (18 KB) | Reuse as is, plus new modules | The SVD with convergence reporting, the numerical rank rule and the condition-number kinds: useful for Jacobians and Hessians (eigenvalues of a symmetric 2 × 2 or 3 × 3 matrix, conditioning of a change of variables). New: adaptive quadrature in 1, 2 and 3 dimensions with error estimates, ODE integration for flow lines and space curves, Newton's method for critical points and Lagrange systems. |
| Matrix and determinant operations | `assets/kv/la/linalg.js`, `det3math.js` | Reuse as is | Determinants, inverses and eigenvalues of 2 × 2 and 3 × 3 matrices, exactly or in floating point. The Jacobian laboratory, the Hessian test and the chain rule (a product of Jacobian matrices) call these directly. |
| Guided learning framework | `assets/kv/learn/` (schema, runtime, render, check, models, `sims/`) | Reuse as is | Lesson files are data; stages Predict, Explore, Experiment, Explain, Practice and Mastery; tasks complete only from the learner's actions; mastery uses new numbers. New simulations register in `sims/manifest.js`. |
| Local progress | `assets/kv/learn/progress.js` | Reuse with changes | Format `kv-learn` version 1 keeps explorer progress in an optional `labs` field, **capped at 20 explorers**. Linearia uses 13; Calculo 3D would add up to 32. The cap must rise (or become per lab) before 3A ships, with a test that old saved data still loads unchanged. Nothing is sent to a server. |
| Cross-explorer links | `assets/kv/la/share.js` (3 KB) | Reuse with changes | `#matrix=` style fragments carry exact values between explorers, and bad links are refused. Milestone 3 needs fragments for functions (`#f=`, as text through the parser), points, regions and fields. |
| Verification infrastructure | `tools/verify/` and the `linearia-verification` CI job | Reuse the method and the CI job | An export of the engine's answers on seeded random and adversarial cases, checked by independent Python (fractions; NumPy/LAPACK pinned by hash), with skip reasons and planted errors. Milestone 3 adds SymPy, mpmath and SciPy in the same pinned way (`10-verification-plan.md`). |
| Shared navigation and content registry | `tools/build.mjs`, `tools/shared-nav.mjs`, `data/registry.json` | Reuse with changes | The build supports **one** lab (`content/linear-algebra/lab.json` is read by name). It must become a list of labs, each with its own `lab.json`, before a second lab can use it. The strip, the Labs menu, search and subject pages then follow from the data. |
| Accessibility components | `assets/kv/la/ui.js` (matrix entry), spoken forms in `rational.js`, `plane.js` | Reuse with changes | Exact entry with clear errors, values read aloud in words ("the square root of 6, over 3"), live text readouts beside each drawing, drawings with changing descriptions, keyboard equivalents for every drag, the inset focus ring. New: spoken forms for functions and integrals, data tables as an alternative to surfaces and fields. |

## 1.3 Conclusions

1. **Build Calculus III with Linearia's engine and framework, not with Calculo's single-file pattern.** The
   mathematics, verification, lessons, progress and accessibility components exist and are tested; Calculo has
   none of them to reuse.
2. **Keep it inside the Calculo product.** The brief asks to expand Calculo, not to start an unrelated product. The
   architecture proposal (`02-architecture.md`) gives two ways to host it under Calculo's name and recommends one.
3. **Three pieces of groundwork come first, before any explorer:** the build must support several labs, progress must
   hold more than 20 explorers, and the expression parser must produce syntax trees.
4. **A new renderer is needed for surfaces and fields.** The SVG view stays for light scenes; `03-rendering.md`
   compares the options with measurements.
5. **Calculo's existing labs need nothing for Milestone 3**, apart from links to the new explorers from its home page
   and lab pages (and, later and separately, the missing descriptions of its canvases, which this audit records but
   does not propose to change now).

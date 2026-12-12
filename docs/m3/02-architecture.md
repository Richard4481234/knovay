# 2. Milestone 3 architecture proposal: Calculo 3D

**Status: proposal for review. Nothing here is implemented.** Working name: **Calculo 3D**, the multivariable and
vector calculus part of Calculo.

## 2.1 Goals and constraints

- Expand **Calculo**, not a new product: one name, Calculo's colour and mark, reachable from Calculo's home page and
  every Calculo lab, counted as Calculo in search and on the homepage.
- Connect expressions, geometry, numerical computation and the integral theorems, with the mathematics checked
  independently, as Linearia's is.
- Keep: Proposal C, free access without accounts, no ads, no paid services, no new database operations, no change to
  Firestore rules, DNS, licences or attribution; no deployment without approval.
- Reuse what exists (`01-calculo-audit.md` §1.2) and add only what is missing.

## 2.2 Where it lives (decision 1)

Calculo's existing labs are single files on `calculo.knovay.com`; Linearia's engine, lessons, build, tests and
verification live in the `knovay` repository and are served from `knovay.com`.

| | **A. Built and served by knovay, under Calculo's name** (recommended) | **B. Served from calculo.knovay.com** |
|---|---|---|
| Address | `https://knovay.com/calculo-3d/…` | `https://calculo.knovay.com/3d/…` |
| How | the knovay build generates the pages from `content/calculo-3d/`, exactly as for Linearia | the knovay build writes generated pages and a copy of the engine into the calculo repository, kept identical by a sync-and-check step like the lab strip's |
| Engine, lessons, progress | the same files Linearia uses, same origin (Web Workers need that) | a second copy in the calculo repository, synchronised and checked |
| Design | Proposal C, as on knovay.com | Proposal C carried into Calculo's site, next to Calculo's own design |
| Tests and verification | in knovay's CI, as for Linearia | split: generated in knovay, served from calculo; both repositories' CI must pass |
| Security policy | knovay.com's `script-src 'self'` applies at once | Calculo has none today; one would be added for the new pages |
| Main cost | Calculo is on two addresses | a cross-repository build and a second engine copy to keep in step |

**Recommendation: A.** It reuses everything without copying, and it is how Linearia already works. Calculo stays
one product: its home page gets a "Calculo 3D: multivariable and vector calculus" group linking to the new
explorers, every Calculo 3D page names Calculo in its header and breadcrumbs ("Calculo / Calculo 3D / Partial
derivatives"), the registry counts them under the `calculo` product (with a section `Calculo 3D` for filtering), and
the subject "Multivariable calculus", today listed as planned, becomes available. Whichever you choose, choose it
before 3A ships: moving pages later breaks shared links, and GitHub Pages cannot redirect except with a placeholder
page.

## 2.3 Groundwork before any explorer (package 3A, step 0)

1. **Several labs in the build.** `tools/build.mjs` reads one lab (`content/linear-algebra/lab.json`). It becomes a
   list: `content/<lab>/lab.json` for each, with the same hub, explorer page, pathway, quick-launch, flagship and
   application features, and the same checks (every explorer has its page body, script and thumbnail). Linearia's
   generated pages must come out byte-for-byte unchanged; a test compares them.
2. **Progress for more explorers.** `kv-learn` version 1 caps explorer records at 20 (`progress.js`). The cap becomes
   per lab (for example 60 per lab), still format 1, with tests that every existing saved file loads unchanged and
   that a newer file read by the current production code loses nothing a learner already had.
3. **Expressions as trees.** `expr.js` gains `parseTree()` returning the syntax tree it already builds internally,
   and the variables x, y, z, t, u, v, r, θ (`theta`), φ (`phi`), ρ (`rho`). Evaluation keeps its limits and stays free
   of `eval`.
4. **The renderer interface** `view3d` (§2.5), with its WebGL, Canvas 2D and SVG-overlay parts, and real-device
   measurements before more than two explorers depend on it.

## 2.4 The mathematics engine (`assets/kv/calc/`)

| Module | Purpose | Exact or approximate |
|---|---|---|
| `sym.js` (new) | symbolic differentiation and simplification of `expr.js` trees: sums, products, quotients, powers, chain rule through sin, cos, tan, exp, ln, sqrt, atan and powers; gradient, Jacobian, Hessian, divergence, curl; printing as text, MathML and spoken words | exact symbolic forms; coefficients as fractions (`rational.js`) |
| `poly.js` (new) | polynomials in several variables with fraction coefficients: exact derivatives, exact integrals over rectangles, triangles and boxes | exact |
| `quad.js` (new) | adaptive Gauss–Kronrod (7–15 points) in one dimension, iterated for two and three, with an error estimate; tanh–sinh for endpoint singularities | approximate, with a stated error estimate |
| `ode.js` (new) | Dormand–Prince 5(4) with step-size control, for flow lines, particles and curves defined by differential equations; reports when it stops early | approximate, with a stated tolerance |
| `newton.js` (new) | damped Newton's method for systems (critical points, Lagrange systems), several starting points, the Jacobian from `sym.js` | approximate; says that roots may be missed |
| `geometry.js` (new) | space curves (T, N, B, curvature, torsion), parametric surfaces (r_u × r_v, area element), regions (types I and II, polar, cylindrical, spherical) | exact when the inputs are symbolic, otherwise approximate |
| `linalg.js`, `det3math.js`, `numeric.js`, `rational.js` (Linearia) | determinants, inverses, eigenvalues of 2 × 2 and 3 × 3 matrices (Jacobians, Hessians), condition numbers | as in Linearia |

Exactness follows Linearia's rule: exact where the method allows (polynomial derivatives and integrals, symbolic
gradients and curls of the presets, Jacobians of linear maps), approximate everywhere else, every approximation
marked ≈ with how it was obtained and how large its error is believed to be. Agreement between a numerical result
and a formula is evidence, never a proof; the pages say so where it matters (`05-vector-calculus-principles.md`).

Heavy computations (a 3D integral at fine resolution, hundreds of flow lines) run in a Web Worker with progress and a
Stop button, as Linearia's picture SVD does.

## 2.5 Rendering (`view3d`, decision 3)

One interface for every explorer: `createView(container, options)` returning `setCamera`, `addSurface`, `addCurve`,
`addArrows`, `addPoints`, `addRegion`, `overlay` (SVG for labels and focusable handles), `describe()` (the text
description of what is drawn) and `destroy`. Behind it: WebGL through a small vendored library for the geometry,
an SVG/HTML overlay for text and handles, Canvas 2D as the fallback, Linearia's camera controls (drag, arrow keys,
Front/Side/Top/Reset). The choice and the measurements are in `03-rendering.md`.

Reduced motion: no automatic rotation or particle animation unless the learner starts it; animations have a pause
control and respect `prefers-reduced-motion`.

## 2.6 Pages, links, lessons and progress

- **Explorer pages** come from the same template as Linearia's: header and breadcrumbs, the explorer, "Why it
  works", "Keep going" with pathway position and related explorers, the beta label while in beta.
- **Links between explorers** carry exact values in the fragment, as Linearia's do, extended to functions
  (`#f=` with the expression as text, parsed and checked before use), points (`#p=`), regions (`#R=`) and fields
  (`#F=`). Bad links are refused with a message. Links also go to Linearia (a Jacobian to *Determinants and volume*, a
  Hessian to *Eigenvalues and eigenvectors*) and back to Calculo's single-variable labs.
- **Guided activities** use the existing lesson framework unchanged; new simulations register in
  `assets/kv/learn/sims/manifest.js`.
- **Progress** stays in the browser (`kv-learn`), with the larger cap of §2.3. Nothing is sent to a server.

## 2.7 Data, privacy and security

- **No new database operations.** Calculo 3D pages do not load Calculo's visit counter or favourites sync (both
  write to Firestore today). Decision 5 asks whether you want them later; the default is no.
- **No analytics beyond what knovay.com pages already have** (off by default, schema-limited).
- **Security policy:** knovay.com's `script-src 'self'` covers vendored modules and same-origin workers; WebGL needs
  no change to it. No CDN.

## 2.8 Navigation and registry

The Labs menu and the lab strip keep one "Calculo" entry (Calculo 3D is part of it; the strip's link stays Calculo's
home). Calculo's home page and its labs' "related" panels gain links to Calculo 3D; the shared strip and switchers are
unchanged, so no lab page needs regenerating for 3A. The registry adds the new explorers under `calculo`, with
section `Calculo 3D`, subject `multivariable-calculus`, levels and keywords; search, subject pages, counts and the
sitemap follow automatically.

## 2.9 Verification and testing

As for Linearia, plus what the subject needs (`10-verification-plan.md`): an export of the engine's answers on
seeded cases, checked by independent Python (SymPy for exact derivatives, integrals, divergence and curl; mpmath for
high-precision integrals; SciPy for flow lines), pinned by hash, with planted errors and skip reasons, in a CI job.
Unit tests for every engine module; browser tests for every explorer and activity; axe in both themes; performance
budgets (`11-performance-accessibility.md`).

## 2.10 Documenting AI-assisted development

As in every milestone so far: the specifications come from you (developed with an AI assistant, as you have
described); the code, explanations, activities and tests are written by Claude; each package's report says which
checks are automated and which human checks have actually been done, and claims nothing else.

## 2.11 Decisions for you

1. Where Calculo 3D lives: A (recommended) or B.
2. The name "Calculo 3D", or another.
3. The WebGL library: OGL (recommended, 14 KB) or three.js (134 KB).
4. The scope: all 32 explorers in five packages, or a smaller first release (for example 3A and 3B only, then
   review).
5. Whether Calculo 3D pages should ever use Calculo's visit counter or favourites (both write to Firestore). Default:
   no.
6. The device set for real-device testing (`11-performance-accessibility.md` §11.3).

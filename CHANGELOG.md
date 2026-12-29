# Changelog

Versions 2.2 to 2.4 were added to this file on 16 December 2026, after the fact; 2.5 was written at its release. **Knovay 2.4 is a retrospective
name**, given to the multiple-integral expansion on 16 December 2026; the work itself was deployed on 14 and
15 December 2026 under no version name. The 2.2, 2.2.1–2.2.3 and 2.3 names were used at the time of their releases.
Each entry names the commit that was published and the time GitHub Pages finished deploying it.

## Math Games result sharing

Published commit [`04d7f78`](https://github.com/Richard4481234/knovay/actions/runs/52640439225/job/162900907127).
GitHub Pages finished deploying on 29 December 2026 at 17:52:36 CST (2026-12-29 23:52:36 UTC).

Players can select **Share result** after a round to preview a scorecard and a link back to that game.
They can copy the message, save the illustrated PNG, or open a draft in WhatsApp, X or Bluesky.
Compatible devices also offer native text and image sharing. Knovay creates the image on the player's
device and leaves puzzle answers, account details and URL query parameters out of the message.

All five [release checks](https://github.com/Richard4481234/knovay/actions/runs/52637223687) passed.
Local tests covered 37 games and eight daily puzzles in all seven languages, including 315 preview checks.
On the live [Four in a row](https://knovay.com/games/#/four) page, a seven-move win showed the correct
player and move count. The three social links carried the same result and game URL. Starting a new game
cleared the previous result. Verification stopped at the preview. No social post was sent.

## Seven languages across Knovay and the four learning sites

The language menu now offers English, Spanish, Simplified Chinese, French, Brazilian Portuguese, German and Japanese.
Students can choose a language once and keep it as they move between Knovay, GeoProof, Physica, Calculo and UIL Practice.

The [release checks](https://github.com/Richard4481234/knovay/actions/runs/51255337296) passed before rollout.
On the live sites, we checked all seven menu options and followed a Spanish session from Knovay through
Viviani's Theorem, Projectile Motion, Area Under the Curve and UIL Practice, then back to Knovay.
We restored English and verified the change on all five sites.

| Site | Published commit | Pages deployment finished (CST) | UTC |
| --- | --- | --- | --- |
| Knovay | [`bf12f44`](https://github.com/Richard4481234/knovay/actions/runs/51258897170/job/158336317545) | 2026-12-22 23:45:08 | 2026-12-23 05:45:08 |
| GeoProof | [`6d1c8d5`](https://github.com/Richard4481234/geoproof/actions/runs/51259409827/job/158337803046) | 2026-12-22 23:47:47 | 2026-12-23 05:47:47 |
| Physica | [`62110f2`](https://github.com/Richard4481234/physica/actions/runs/52636241856/job/162886927517) | 2026-12-29 17:24:47 | 2026-12-29 23:24:47 |
| Calculo | [`d441aee`](https://github.com/Richard4481234/calculo/actions/runs/52636793309/job/162888681175) | 2026-12-29 17:28:17 | 2026-12-29 23:28:17 |
| UIL Practice | [`08feab1`](https://github.com/Richard4481234/uil/actions/runs/52637017952/job/162889487925) | 2026-12-29 17:30:00 | 2026-12-29 23:30:00 |

## Knovay 2.5 — Vector calculus in Calculo 3D (Milestone 3D)

Published commit `a78f208`, deployed 17 December 2026, 00:23 CST (2026-12-17 06:23 UTC).

With this release multivariable calculus is complete as a first course: **thirty explorers and ten guided
activities**, from a point in space to the divergence theorem.

### Added
- **Eight explorers in Calculo 3D** (`/calculo-3d/`), grouped as "Vector calculus": vector fields with divergence
  and curl, line integrals and work, conservative fields and potentials, Green's theorem, parametric surfaces,
  surface integrals and flux, Stokes' theorem, and the divergence theorem.
- **Three guided activities** (`/learn/`): "Where does the fluid go?" on divergence and curl as flux and circulation
  per unit area, "Does the path matter?" on path independence and the hole that breaks it, and "The boundary tells
  the story" on one circle spanned by many surfaces.
- **The vector-calculus engine** (`assets/kv/calc/`): fields with their Jacobians, divergence and curl
  (`vector.js`); an exact decision procedure for "is this identically zero?" over one quotient of polynomials
  (`ratfun.js`); flow lines by Runge–Kutta with step doubling and a domain test over each whole step
  (`fieldline.js`); line integrals, exact where the integrand and both ends are polynomial (`lineint.js`);
  potentials, their construction and three ways of verifying one (`potential.js`); both forms of Green's theorem
  with the hypotheses tested rather than assumed (`green.js`); surfaces with the area element, orientation and the
  singular-parameterization test (`surfint.js`); and Stokes' theorem and the divergence theorem, each side computed
  from its own definition (`stokes.js`).
- **The surface and theorem integrals run off the page** in a worker (`calc3d/vector-worker.js`), with progress and
  a Cancel that stops them, as the multiple-integral explorers do.
- Five pathway steps that had a guided activity but did not name it now do, so all ten activities are reachable from
  the pathway; two of those gaps were from 3C.

### Changed
- **The public wording.** The hub, the subject page and every explorer's beta notice described a lab that stopped at
  multiple integrals and said vector calculus was planned for a future release. They now describe what the lab
  holds. The "Public beta" stage is unchanged.
- **The site's search no longer calls vector calculus planned.** Searching for Stokes' theorem, the divergence
  theorem, Green's theorem, curl, a vector field, flux, a line integral or a surface integral was answered with
  "Vector calculus is planned but not available yet"; each now finds its explorer.

### Fixed
- The three guided activities' lesson pages did not load the lab's stylesheets, so their figures drew as solid black
  shapes with no field arrows (the two 3D activities were affected from the day they were built).
- Green's theorem's evaluation-budget slider had no effect: the budget was passed under a name the integrator
  ignores, so every setting ran at the default.
- Without WebGL, the four new 3D pages drew surfaces with six times the triangles they should have, because they
  asked the drawing profile for a key that does not exist. On the laptop this was measured at, parametric surfaces
  went from 23 frames a second to 60.
- A readout's name and its value sat side by side at every width, so conservative fields was 357 pixels wide on a
  320-pixel screen. Below 420 pixels every readout now puts its value under its name.

### Verified
- **5,865 exact comparisons** against SymPy and mpmath, 890 floating-point, **0 failures**, and **63 of 63 planted
  errors caught**. The checker shares no code with the engine: it differentiates the sources again, rebuilds the
  boundary of each surface itself, writes the five solids out again as its own iterated integrals, and checks each
  boundary face's outward choice geometrically.
- 353 unit and content tests; 464 desktop, 188 phone and 84 tablet browser tests, including axe scans in light and
  dark on every new page.
- One Windows laptop with a real GPU: every page drew inside 1.4 s, turned at 60 frames a second with and without
  WebGL, fitted the screen, recovered from a simulated graphics reset, and reported no errors.

### Known limitations at release
- Two of fifty-six divergence-theorem cases end **unresolved**: the engine reaches its tolerance but cannot afford
  the refinement that would confirm it, and says so rather than reporting a number it cannot stand behind.
- The test of a theorem's hypotheses is interval arithmetic over a grid of boxes: evidence, not proof. The pages say
  so, and they say that agreement between two numbers is a check and not a proof of a theorem.
- **No phone or tablet has been tested**, and the device check's by-hand questions are unanswered. Human
  screen-reader testing is outstanding. The production Firestore security review is tracked separately and is not
  complete.
- Nothing in this release adds a database write or collects anything about a learner; all progress stays on the
  learner's own device.

## Knovay 2.4 — Multiple integrals in Calculo 3D (Milestones 3C, 3C.1, 3C.2)

Published commit `896a285`, deployed 15 December 2026, 18:38 CST (2026-12-16 00:38 UTC). The milestone first went
live as `e9c3b00` on 14 December 2026, 18:23 CST (2026-12-15 00:23 UTC); `896a285` added one fix and is the state the
2.4 name refers to. The later commits `660d093`, `9d4dcac` and `cea484b` change only documentation and the
developer-only device check, neither of which is published, so the site they serve is identical.

### Added
- **Seven explorers in Calculo 3D** (`/calculo-3d/`): double integrals as volume, iterated integrals and the order of
  integration, double integrals in polar coordinates, triple integrals, cylindrical and spherical integrals, the
  Jacobian and changes of variables, and volume, mass and centre of mass. The hub groups them as "Integration".
- **Two guided activities** in the same style as 3B: tasks are completed by the learner's own actions, and progress
  stays on the learner's own device.
- **The exact integration engine** (`assets/kv/calc/`): polynomials over Q(√2, √3) with π (`poly.js`), Genz–Malik
  cubature (`cubature.js`), regions by their bounds in five coordinate systems with a decision procedure that records
  how each condition was established (`regions.js`), interval arithmetic (`enclose.js`) and exact sign proofs by
  Bernstein coefficients (`bernstein.js`).
- **Results say what they are**: exact, an estimate with an interval bound, an estimate with a conditional interval
  bound, an estimate, not computed, or unresolved. No result is described as certified.
- **Independent verification** (`npm run verify:calc3c`): every explorer's mathematics exported and checked against
  SymPy and mpmath, with planted errors to confirm the checker catches mistakes.

### Changed
- **Integrals are computed in a worker** where the browser provides one, so a long calculation leaves the page
  scrolling and responding, with a Cancel button and a spoken status.
- **The Jacobian explorer decides the sign of det J and any overlap first**, then the integrals, and caches that
  decision per map and domain.
- **A paragraph in Linearia's determinants-and-volume page** points to the Jacobian explorer as the nonlinear case.

### Fixed
- **Results are shown before a page reports it is idle** (3C.2). A page could say it had finished while its last
  results were still being drawn, which a test or an assistive technology could read as the earlier state. Pages that
  finish asynchronously now keep the busy mark until the results are on screen.
- **An older calculation can no longer overwrite a newer one** (3C.2) on the explorers that compute in two stages,
  after rapid changes of input.
- **Narrow screens**: readouts with several notes are laid out in one column below 600 px.
- **The region check for a round region** is decided by exact sign proofs rather than a search, which brought its
  worst case from 325 ms to about 1 ms.

## Knovay 2.3 — Calculo 3D public beta (Milestones 3A.0, 3A, 3B, 3B.1)

Published commit `4ae55bc`, deployed 13 December 2026, 22:58 CST (2026-12-14 04:58 UTC).

### Added
- **Calculo 3D** (`/calculo-3d/`), a sixth lab: fifteen explorers covering functions of several variables, limits and
  continuity, partial derivatives, tangent planes, the gradient and directional derivatives, the chain rule, extreme
  values on a region, and Lagrange multipliers, with five guided activities.
- **A shared 3D view** (`assets/kv/view3d/`) with an OGL renderer, a Canvas fallback for devices without WebGL, and a
  replaceable rendering abstraction between them.
- **The differentiation and optimisation engine** (`diffcalc.js`, `optkit.js`), kept apart from the page modules.
- **Independent verification** of every explorer and activity against SymPy and mpmath, with planted errors.

### Changed
- **A matte look for the 3D views** instead of the earlier plastic one: a perceptual colour ramp in OKLab with rising
  lightness, and mesh lines.
- **Expensive mathematics moved into workers** (map levels, solving) and first computations split into tasks, so the
  pages stay responsive while they calculate.

## Knovay 2.2.3 — The monthly-active-users badge on the homepage

Published commit `bd43325`, deployed 13 December 2026, 21:03 CST (2026-12-14 03:03 UTC). The figure is the owner's own
count of users in person; it is not measured by the site, which collects no such analytics.

## Knovay 2.2.2 — The homepage introduction video

Published commit `dbefd19`, deployed 13 December 2026, 13:01 CST (2026-12-13 19:01 UTC).

## Knovay 2.2.1 — About page maintenance

Published commit `f0c7d55`, deployed 12 December 2026, 19:01 CST (2026-12-13 01:01 UTC).

## Knovay 2.2 — Post-release maintenance

Published commit `bdd0fd3`, deployed 12 December 2026, 11:06 CST (2026-12-12 17:06 UTC).

### Changed
- **"Six labs, one platform"** and the resource counts on the homepage are generated from the product registry rather
  than written by hand.
- **Linearia's three flagship explorers** are named on its hub.

### Fixed
- **The resource-count audit** corrected the counts the homepage had been showing.
- **The UIL service worker** was investigated and left unchanged: no defect was found in a supported browser.


## Knovay 2.1 — Release review: Linearia public beta release candidate (branch `knovay-2.1/milestone-2d`, not yet deployed)

A narrow mathematical and release review of the approved Milestone 2D. No new explorers, activities or redesign.

### Changed
- **Condition numbers are named by kind.** A new `conditionFacts` gives the condition number that applies: κ₂ = σ₁/σₙ
  for an invertible matrix; ∞ for inversion when the matrix is singular, with σ₁/σᵣ on the nonzero singular values
  reported separately as effective conditioning; the least-squares condition number for a tall matrix with independent
  columns; the minimum-norm one for a wide matrix with independent rows; none for the zero matrix. The SVD, least
  squares and projection readouts, the SVD page's text and `docs/m2d/math-specs.md` use it. diag(2, 0) now reads
  "κ₂ = ∞ … σ₁/σ₁ = 1 on the one nonzero singular value", not a condition number of 1.
- **SVD reliability.** The one-sided Jacobi SVD stops after 80 sweeps and says so if it has not converged (every page
  that uses it warns, and the result is not presented as confident); it reports whether its input was finite; each
  rotation is computed with scaling, so entries near 10³⁰⁸ or 10⁻³⁰⁸ no longer overflow or stall; a matrix beyond double
  precision gets a clear message. The page's reconstruction and orthogonality errors are measured, as before.
- **Flat images of the cube.** When the 3 × 3 determinant is 0 with rank 2, the page and the "When volume disappears"
  activity say whether the flattened cube is a hexagon (three different edge directions in one plane) or a
  parallelogram, decided exactly. For columns (1, 0, 0), (0, 1, 0), (1, 1, 0) it is a hexagon; it was called a
  parallelogram before.
- **Floating-point wording** (`docs/m2c/numerics.md`, `docs/m2d/numerics.md`): the smallest normal double (2⁻¹⁰²²), the
  subnormals, the smallest positive double (2⁻¹⁰⁷⁴) and rounding to zero are distinguished; values below 2⁻¹⁰⁷⁴ round
  to 0 or to 2⁻¹⁰⁷⁴ under round-to-nearest, not always to 0. Exact fractions are now converted to doubles with correct
  rounding (ties to even), subnormals included.
- **Claims review** of the explorers' text and the lesson data: least-squares uniqueness only for independent columns;
  Gram–Schmidt loses "at most about κ·u (often less)"; "a best approximation of rank k (the only one unless
  σₖ = σₖ₊₁)"; low-rank denoising "often removes more noise than signal"; the hub's "How the numbers work" no longer
  implies every exact input gives an exact output.
- **Picture safety** in low-rank approximation: files over 40 MB or 50 million pixels, unsupported or damaged files are
  refused with a message before decoding where the header allows; a newer choice cancels an older one and a stale result
  is never shown; the same file can be chosen twice; if Web Workers are unavailable or fail, the SVD runs on the page
  in slices of about 8 ms at 64 × 64 with a note, so the page does not freeze. The 128 px limit and local-only
  processing are unchanged; nothing is uploaded, stored or counted.
- **Lab strip, Option B.** At 740 px and below "Search all labs" becomes a magnifying-glass icon with the same
  accessible name, destination and keyboard focus (an inset ring) and a target of about 28 × 43 px. The narrow layout
  now starts at 740 px instead of 700 px, because between 701 and 717 px the desktop strip overflowed by up to 17 px;
  below 440 px the gap between links is 8 px instead of 10 px, so the strip fits from 390 px with 12 px to spare. A
  focused strip link is now scrolled wholly into view (browsers scroll a focused link only when it is entirely hidden,
  so a partly hidden link stayed partly hidden; this also applied to lab links in 2.0). One canonical source
  (`shared/kv-strip/`) propagated with `npm run nav:sync`; desktop unchanged; the strip still scrolls sideways when
  needed (58 px at 320 px, 18 px at 360 px). The browser test now measures the strip in its real font on every
  machine.
- **Public beta presentation.** The hub states what the beta is, counted from the data (13 explorers, 9 activities, a
  14-step pathway, exact arithmetic where supported, marked approximations where necessary, no account, progress and
  pictures kept in the browser, no advertisements), names the three flagships and features low-rank approximation as
  the practical application.
- **Naming option.** The lab's public names come from `content/linear-algebra/lab.json`; `tools/rename-lab.mjs` can
  switch every public mention to "Knovay Linear Algebra Lab" without changing a URL (tested, not applied).

### Added
- CI job `linearia-verification`: the Python cross-checks with NumPy pinned by hash, both seeds fixed, the planted-error
  test, and a report of cases, checks, failures and skips by reason.
- `docs/release-2.1/`: release report, trademark search checklist, beta testing checklist, Search Console notes,
  Milestone 3 proposal (not implemented). The public technical case study for the Technology page is a draft kept
  outside the repository until its wording on who did what is approved.
- Unit and browser tests for all of the above.

### Fixed
- `docs/m2d/verification.md` and `docs/m2d/README.md` gave the exact-check total as 17 675; it is 16 675.
- The cross-check did not count the singular-subspace comparisons it leaves out where singular values are too close
  (242); they are now reported as skipped with their reason. The 119 skips reported at 2D are unchanged.
- Lesson pages no longer embed authoring notes (`$comment`) in their lesson data.

## Knovay 2.1 — Milestone 2D: Linearia completion and public beta candidate (branch `knovay-2.1/milestone-2d`, not yet deployed)

### Added
- Six explorers: **Orthogonality and projections** (ℝ² and ℝ³; exact P = B(BᵀB)⁻¹Bᵀ; residual at a right angle;
  closest point; an oblique projection for contrast), **Gram–Schmidt and QR** (one step at a time or played; exact
  square roots; dependent and zero columns skipped, never divided by; classical and modified Gram–Schmidt and
  Householder compared in floating point), **Least squares** (fitting up to 12 data points with a line or parabola,
  exact residuals, SSR and RMSE, non-unique fits with the minimum-norm answer, κ(AᵀA) = κ(A)²; a geometry view with
  the column space), **The singular value decomposition** (third flagship; 2 × 2 to 3 × 3; before and after; the steps
  Vᵀ, Σ, U; exact σ where AᵀA or AAᵀ is 2 × 2; non-uniqueness stated), **Low-rank approximation** (an original
  built-in picture, a noisy version, or the learner's own image processed in the browser only; the SVD in a Web
  Worker with progress and Stop; Eckart–Young errors checked directly; matrix mode), and **Determinants and volume in
  three dimensions** (det three ways, orientation, the cube flattened to a plane, a line or a point).
- Four guided activities: "How close can you get?", "Undo the tilt", "Which directions matter most?" and "When volume
  disappears".
- The **Linearia pathway** grows to fourteen steps, in the order of the brief; the hub gains a grouped quick-launch
  (Foundations, Transformations, Orthogonality, Numerical applications) with the three flagships marked and a
  "continue" line read from this browser only.
- Links between explorers: subspaces → projections and least squares; projections → Gram–Schmidt and least squares;
  Gram–Schmidt → least squares; transformations → SVD and 3D determinants; SVD → low-rank approximation. Exact values
  only; expressions in links are refused.
- Engine: `ortho.js` (projections, Gram–Schmidt, QR with radicals, three floating-point QR methods, least squares,
  pseudoinverse), the SVD with U and V (one-sided Jacobi, never via AᵀA), `det3math.js`, `cubeimage.js`,
  `lowrankmath.js`, `svd-worker.js`; complete square-free parts in a stated range; spoken forms of symbolic values.
- An independent 2D cross-check (`npm run verify:linearia-2d`): exact identities in Python fractions and floating-point
  results against NumPy/LAPACK (development only), reported separately.
- **Public beta candidate**: Linearia is labelled "Public beta" (hub, explorer pages, homepage panel, subject page);
  `npm run release:check` compares the release candidate with production (deep links, sitemap, canonical URLs, outside
  hosts, registry, navigation order, storage keys); Linearia is added to the shared lab strip and the five lab
  switchers (prepared on same-named branches in the four lab repositories, not merged).
- Docs: `docs/m2d/` (review package, numerical stability report, math specs, verification, accessibility, benchmarks,
  usability protocol, integration plan, public beta checklist, rollback, known limitations).

### Changed
- One rank rule per kind of number on every page (exact elimination, or the SVD-based numerical rank).
- Approximate projections use an orthonormal basis from the SVD, never the normal equations.
- The 10⁻¹⁵ example in `docs/m2c/numerics.md` now says the value is rounded, not lost, and separates rounding, loss of
  significance, cancellation and underflow. `docs/m2c/math-specs.md`: the subspaces explorer accepts exact entries only.
- The hub's sentence on exactness now says results stay exact wherever the method allows; the linear algebra subject
  intro no longer says orthogonality and the SVD are still to come.
- Darker SVG label colours (lowest measured contrast 4.77 : 1).

### Fixed
- Exact least squares failed for more than 8 exact data points (it row-reduced A itself; it now uses AᵀA).
- In low-rank approximation, a picture's SVD that finished after switching to matrix mode overwrote matrix mode's
  numbers.
- The 3D view repeated the id of a title kept outside the drawing (duplicate id on "When volume disappears").
- The projection drawing's spoken description said "about ≈2.214".
- Floating-point checks of QR and the SVD gave NaN or 0 for matrices with entries near 10²⁰⁰ or 10⁻²⁰⁰ (they now scale
  first).
- Layout shift on the new pages before their scripts ran (space reserved; fonts preloaded on Linearia activities).

## Knovay 2.1 — Milestone 2C: Linearia (branch `knovay-2.1/milestone-2c`, not yet deployed)

### Added
- **Linearia**, the new name of the linear algebra laboratory ("An interactive linear algebra laboratory", from
  Knovay; tagline "See what matrices do. Understand why they work."). URLs are unchanged. A preliminary name review
  (web searches only; official trademark registers not searched) is in `docs/m2c/branding.md`.
- Four explorers: **The four fundamental subspaces** (any matrix up to 4 × 5; domain and codomain drawn in 2D or a
  turnable 3D view, algebraic above three dimensions; right-angle checks), **Eigenvalues and eigenvectors** (second
  flagship: turn v, exact, symbolic and complex eigenvalues, multiplicities, diagonalizability, unit-circle mode),
  **Composition and inverse transformations** (A·B next to B·A, staged animation, determinants multiply, undo), and
  **Change of basis and diagonalization** (the B grid, [v]_B = P⁻¹v, [A]_B = P⁻¹AP, eigenbasis, PDP⁻¹, powers).
- Four guided activities: "Where does the dimension go?", "Does order matter?", "Discover an eigenvector" and "A new
  coordinate system", with exact simulations, predictions, tasks that need the learner, and mastery checks.
- The **Linearia pathway**: eight steps from vectors to diagonalization, with prerequisites and objectives, on the hub
  and on each explorer page.
- Links between explorers that carry exact matrices (`#matrix=…`), validated (plain numbers only, size limits).
- Engine modules `numeric.js` (singular values, numerical rank, conditioning), `spaces.js`, `eig2.js`, `space3.js`,
  `share.js`, `shapes.js`; an independent cross-check in Python (`npm run verify:linearia`).
- Interface: collapsible secondary readouts and explanations (closed at first on phones), Reset, Enlarge for the
  drawings, camera presets and labelled axes in 3D.
- Docs: `docs/m2c/` (review package, numerical review, math specs, verification, accessibility with a screen-reader
  checklist, benchmarks, usability testing protocol, Milestone 2D proposal).

### Changed
- Approximate mode is scale-aware: numerical rank from singular values with tolerance max(m, n)·ε·σ_max, condition
  numbers and their levels on the flagship (Stretching, Conditioning), and wording that never calls an approximate
  matrix mathematically singular. Exact computation is unchanged.
- Floating-point row reduction normalizes the scale first, and checks multipliers against exact 0 (it could refuse
  its own steps for large entries, or take normalized entries for zeros).
- Exact-to-decimal conversion no longer gives NaN for large fractions, keeps subnormals, and the drawings say when a
  point is too far out to show; approximate values print in scientific notation instead of "≈0".
- Corrected explanations: row operations keep the row space and null space and *can* change the column space; the
  zero matrix's kernel is the whole plane; a nonzero determinant means invertible, not well conditioned.
- The 2B benchmark summary no longer says every interaction responded within 100 ms ("Finish automatically" took
  115 ms in that run).
- Search: planned topics are now the Milestone 2D ones.

### Fixed
- The exact integer square root could freeze the eigenvalue page for very large entries.
- Focus outlines on lesson answer boxes, stage headings and the new summaries were never drawn (an invalid CSS value).
- Layout shift on the subspaces page, and on Linearia pages on slow phones when fonts arrived late (the two fonts
  are preloaded on Linearia pages).

## Knovay 2.1 — Milestone 2B: Linear Algebra Lab, first three explorers (branch `knovay-2.1/milestone-2b`, not yet deployed)

### Added
- The Linear Algebra Lab (working name) at `/linear-algebra/`, with three of its planned explorers; the lab says on
  every page that it is not complete. Review package: `docs/m2b/README.md`.
  - **Matrix transformations** (flagship): drag where î and ĵ land or type the entries; transformed grid, shapes,
    A·v, det, area factor, orientation, rank, kernel, image, inverse, one-to-one and onto; presets from identity to
    singular and nearly singular; honest drawings for singular and nearly singular matrices.
  - **Vectors, span and linear combinations**: 2D and 3D, exact weights, span, independence with the dependency,
    basis, dimension, plane equation, targets solved exactly.
  - **Gaussian elimination and RREF**: the learner does the row operations (undo, redo, explanations), with echelon
    checks, pivots, free variables, solutions, null, column and row spaces, inverses, and optional suggested or
    automatic steps.
- An exact linear algebra engine (`assets/kv/la/`): BigInt rationals, exact expressions, Gauss–Jordan with recorded
  steps, determinants, rank, inverses, spaces, systems; an approximate mode that marks every value with ≈; limits
  on input and on number size.
- A guided lesson, "Matrices as transformations of the plane" (`/learn/matrices-as-transformations/`), whose
  simulation uses the lab's engine and drawing code.
- Lab progress (explorers visited, investigations done by the learner) in the same browser-only store as lessons.
- Registry, search, Explore, the linear algebra subject page, Labs menu, footer, homepage panel, sitemap and
  structured data include the lab.
- Lesson maths can write matrices as `[[a, b], [c, d]]`, drawn as a bracketed grid with a spoken reading.
- Tests: an independent engine suite (13 tests, seeded random cases), display, content and browser tests (drawing
  versus numbers, keyboard, phones, axe); benchmarks `tools/perf/la-sims.js`, `tools/perf/la-engine-bench.mjs`,
  page and axe configurations for the lab.

### Changed
- The four guided lessons are now in the registry, so they appear in search and on Explore (the filter group
  "Guided paths" is now "Guided lessons and paths"); search weighs a lesson slightly below a simulation that
  matches equally well.
- Homepage sections rendered on demand keep placeholders close to their real heights (fixes the guided-path links
  being overlapped on phones once a 14th subject was added).
- Lesson cards on /explore/ use a text colour that passes contrast in dark mode.

## Knovay 2.1 — Milestone 2A: Interactive Learning Framework (branch `knovay-2.1/milestone-2a`, not yet deployed)

### Added
- Guided lessons at `/learn/`: a lesson framework (validated JSON lessons, static rendering, a small runtime) and
  three pilot lessons: the Pythagorean theorem (evidence versus proof), projectile motion (why 45°, and when not),
  and Riemann sums (four methods, error rates, the integral as a limit). Review package: `docs/m2a/README.md`.
- Stages: introduction, prediction, exploration, experiment, observation, explanation, practice, mastery.
  Experiment tasks complete only after the learner changes something; a lesson is completed only by passing its
  mastery check.
- Lesson simulations (right triangle, projectile, Riemann sums) built on tested models in
  `assets/kv/learn/models.js`; the original lab simulations are unchanged and linked from each lesson.
- Progress kept only in the browser: resume, bookmarks, measurements, attempts, mastery, download and load
  (merge or replace), erase, and recovery from damaged data. Nothing is sent to Firebase.
- "Guided lessons" on the geometry, mechanics and calculus subject pages; lessons in the sitemap with
  `LearningResource` structured data.
- Tests: framework, models (independent methods, seeded random cases), lesson content, browser walk-throughs,
  keyboard, reduced motion, axe on desktop and phone, CSP, staging. Lesson benchmarks
  (`tools/perf/learn-sims.js`, `tools/perf/learn-axe.js`).
- `docs/LESSON_AUTHORING_GUIDE.md` rewritten for the framework; `docs/m2a/` with the architecture, mathematical
  specifications, verification, accessibility, benchmarks and the post-release maintenance check.

### Changed
- `tools/build.mjs` validates lessons and writes the lesson pages; `pageShell()` accepts module scripts (only the
  lesson pages use them, so other generated pages are byte-for-byte unchanged).
- CI also runs on pushes to `knovay-2.1/**` development branches.

## Knovay 2.0 — Milestone 1 (branch `knovay-2.0/milestone-1`, not yet deployed)

### Added
- Content registry (`data/registry.json`) of all 247 resources across the five labs, extracted from the labs' own hubs and merged with an editorial layer (`data/curation.json`); validated on every build.
- Global search: suggestions as you type on the homepage, a search palette on every page (header button, `/`, Ctrl/⌘ K), and a full Explore page with subject, lab, kind and level filters, highlighted matches, related searches, recent searches kept in the browser, and a plain "planned, not available yet" notice for topics like eigenvectors.
- Subject pages for 13 subjects and a Subjects index; two planned subjects shown as planned.
- New homepage: "Don't just learn it. Experience it."; a live figure with three working labs (triangle angle sum, Riemann sums with exact error, ideal projectile) that state their models; subject index; featured simulations; GeoProof guided paths; today's challenge; tools for teachers; a catalogue table with generated counts.
- Design system (`assets/kv/kv.css`): tokens, light and dark themes, components, reduced-motion support; self-hosted Source Sans 3 and Source Serif 4.
- Theme button in the header that shares the `kv_look` cookie with /settings/.
- "Search all labs" in the navigation of every GeoProof, Physica and Calculo page, and in the UIL Practice and Math Games lab switchers.
- Structured data, generated sitemap, test suite (unit, math, content, browser workflows, accessibility, visual), documentation and the Milestone 0 audit.

### Changed
- The Firebase SDK is loaded only when someone sends feedback or a report (previously on every homepage view).
- The knovay.com top strip now matches the strip on the lab pages.
- The footer "Report an issue" is a real button; the report dialog keeps and returns keyboard focus.
- Homepage counts come from the registry (the old UIL figure of "18,940 questions from 317 past tests" and "eleven contests" was out of date).

### Fixed
- The labs strip's home link had no accessible name on phones (all 185 strip pages).
- Dark-mode search highlights lacked contrast.

### Kept
- Every existing URL, the `#labs` and `#feedback` anchors, the feedback survey, the report widget, the AdSense slot, /settings/, /games/, /privacy.html.

## Final release preparation (same branch, after the release authorization)

- Phones: the hero search says "Search a concept…" at 560 px and narrower; at 360 px and narrower the hero is
  tightened so the live demonstration starts on the first screen (320×568: from y=606 to y=476). Wider layouts unchanged.
- The owner's email address is no longer written in public client code (inbox, settings, GeoProof responses page):
  the owner is recognised by a hash of the sign-in email; the Firestore rules still decide access.
- Privacy policy: removed the cdnjs row (three.js has been self-hosted since 1.5); says where the Firebase code loads from.
- GeoProof, Physica and Calculo hub footers link "About Knovay" and "How it's built"; UIL Practice's footer links
  "About Knovay".
- UIL Practice: `tools/uil/postgen.mjs` re-applies Knovay's changes to the generated pages after a regeneration
  (`build_web.py` is not in any repository); `npm test` fails if they are missing. Procedure: `docs/m1.6/uil-cls.md`.
- Advertising remains reversible: `docs/m1.6/restore-ads-privacy.patch` restores the privacy page's ad text on top of
  the later correction (tested by `npm test`).
- **Fixed before release:** GitHub Pages (Jekyll) would not have published `assets/kv/thumbs/*/_mark.svg`, the
  fallback thumbnails of 43 resources on the homepage, Explore and subject pages. Renamed to `mark.svg`;
  `tests/content/publish.test.mjs` now fails on any file Pages would leave out, and staging leaves them out too.
- Search fields hide the browser's clear button while empty, so the 320 px placeholder is no longer cut off.
- GeoProof, Physica and Calculo describe how they are made accurately: AI-assisted programming, with mathematical
  validation and automated testing of selected simulations (replacing "hand-built", "checked by a human" and
  GeoProof's unsupported fuzz-testing and "provably equal" claims).
- Staging on a phone: `tools/staging/build.mjs --lan <IP>` and `serve.mjs --bind 0.0.0.0` (docs/STAGING.md).
- Rules tests for cross-team access, members reading each other, and an unverified account claiming the owner's email.

## Milestone 1.6 — final design and release preparation (branch `knovay-2.0/milestone-1.6`)

- **Design (Proposal C):** one compact navy header on every knovay.com page with a Labs menu and About; homepage
  with the navy graph-paper hero ("Don't just learn it. Experience it."), Explore Simulations / Browse Subjects,
  generated counts and the tabbed lab with instructions; five coloured lab panels; eight flagship simulations with
  previews captured from the simulations; subject tiles grouped by Mathematics, Physics and Academic competitions,
  with planned subjects as one "Coming next" line; guided paths with goals and prerequisites; teacher tools that
  exist today; About Knovay; feedback as an invitation that opens into the form. The count table is gone; `#labs`
  now marks the lab panels.
- **New pages:** `/about/` (no personal details; `noindex` until approved) and `/about/technology/` with five case
  studies whose check tables come from the verification script's latest run.
- **UIL Practice:** layout shift while loading from up to 1.15 to about 0.01 (contest bar, starting view, start-page
  cards, offline box); new end-to-end tests. Generated files patched; the generator must be updated.
- **Mathematics:** black-hole page separates exact readouts from the schematic picture and fixes "~3 km across";
  double pendulum, orbital, ε–δ and Taylor pages qualify claims about accuracy; verification script 19 → 21 checks.
- **Advertising:** ad-free candidate in separate commits; `site.ads` switch; homepage CSP when ads are off.
- **Firebase:** owner checklist and client inventory; client-compatibility rules tests; the proposed counter rule
  fixed (it would have stopped four labs' counters). Nothing deployed.
- **Accessibility:** Settings and Inbox brand links, footer touch targets, Explore filters on phones.

## Milestone 1.5 — release readiness (branch `knovay-2.0/milestone-1.5`)

- Accessibility across all five sites: 416 controls named with units, GeoProof diagrams keyboard-described, text
  contrast to AA in light and dark; automated serious/critical findings on 252 pages: 1,767 → 0 (light),
  1,221 → 0 (dark). Manual checks still to do.
- Feedback reliability (validation, offline, timeouts, no duplicates, staging test data); Physica works without
  Firebase; proposed Firestore rules with emulator tests (not deployed).
- Shared navigation from one source with drift checks; CI in all five repositories; staging copy; CSP on
  generated pages; three.js self-hosted; secret scan; privacy-first analytics layer (off).
- Performance: no font preloading (homepage mobile LCP 852 → 636 ms); Math Games CLS 0.23 → 0.
- Correctness: ε–δ largest δ fix; orbital softening warning; 19 numerical checks of five flagship simulations.
- Metadata: written level criteria, 13 levels revised, "contest categories".
- Docs: Firebase, staging, shared navigation, CI, metadata, analytics, advertising, security, performance,
  deployment checklist and rollback, accessibility report, flagship write-ups, Milestone 1.5 report.

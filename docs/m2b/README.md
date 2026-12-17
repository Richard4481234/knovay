# Knovay 2.1 — Milestone 2B review package: Linear Algebra Lab, first three explorers

Branch `knovay-2.1/milestone-2b` in `knovay`, from `knovay-2.1/milestone-2a` (ead12c9). Not merged, not deployed.
No other repository changed. The lab's name is not chosen; it is built under the working name "Linear Algebra Lab"
(options in [branding.md](branding.md)).

**The Linear Algebra Lab is not complete.** Three explorers exist; four more are planned (eigenvectors,
orthogonality and least squares, 3D determinants, change of basis). The hub, every explorer page, the subject
page and the registry say so.

## What was built

- **An exact linear algebra engine** (`assets/kv/la/rational.js`, `linalg.js`): rationals as reduced BigInt
  fractions, exact typed input and expressions, vectors and matrices, row operations with recorded reasons,
  REF and RREF with plain-language checks, determinants, rank, inverses, independence, bases, null, column and row
  spaces, and systems. A separate approximate mode for irrational input (`cos(30°)`) marks every value with ≈ and
  says "within rounding". Limits on input size and on number size fail safely with a message.
- **Explorer 1, Matrix transformations (the flagship)** at `/linear-algebra/matrix-transformations/`. Drag where î
  and ĵ land, or type the entries; watch the grid, a shape (square, letter F, circle) and a vector move, with the
  matrix, A·v, det, area factor, orientation, rank, kernel, image, inverse, one-to-one and onto beside the drawing.
  Twelve presets from identity to singular and nearly singular, and rotation by any angle. Singular matrices are
  drawn as a line or a point with the kernel marked; nearly singular ones get a warning and a thinned grid instead
  of a misleading picture. The "Why it works" section explains why the columns are where î and ĵ land and why
  det 0 loses a dimension.
- **Explorer 2, Vectors, span and linear combinations** at `/linear-algebra/vectors-span/`: 2D and 3D, the
  geometric and algebraic views side by side, exact weights, span, independence with the dependency, basis,
  dimension, the plane's equation, and targets solved exactly. Sends its matrix to explorer 3.
- **Explorer 3, Gaussian elimination and RREF** at `/linear-algebra/row-reduction/`. Not a calculator: the
  learner does the row operations (with undo and redo); the lab checks each, explains it, detects REF and RREF,
  highlights pivots, names free variables, reads off rank and the solution set (none, one, infinitely many, in
  parametric and vector form), the three spaces, or an inverse; and shows what row operations keep and change,
  with the matrix's own numbers. Suggested and automatic steps are optional and labelled.
- **A guided lesson**, "Matrices as transformations of the plane" (`/learn/matrices-as-transformations/`), in the
  2A framework, whose simulation uses the lab's engine and drawing code.
- **Integration:** registry (the 3 explorers, and all 4 guided lessons, which were not in it before), search and Explore, the linear algebra subject page (now
  "available"), Labs menu, footer, homepage lab panel, sitemap and structured data, related resources, local
  progress (visited explorers and investigations done by the learner; nothing is sent anywhere).

## Screenshots

| | |
|---|---|
| ![Lab hub, desktop](img/hub-desktop.jpg) | ![Flagship on a phone](img/transform-default-mobile.jpg) |
| ![Flagship, a singular matrix: image line and kernel](img/transform-singular-desktop.jpg) | ![Flagship, nearly singular, dark](img/transform-near-desktop-dark.jpg) |
| ![Flagship, rotation by 30°: approximate mode](img/transform-approx-desktop.jpg) | ![Span, 3D on a phone, dark](img/span-3d-mobile-dark.jpg) |
| ![Span, 2D](img/span-2d-desktop.jpg) | ![Span, three vectors in one plane](img/span-3d-flat-desktop.jpg) |
| ![Row reduction after three learner steps](img/rref-steps-desktop.jpg) | ![An inconsistent system reduced, phone, dark](img/rref-none-done-mobile-dark.jpg) |
| ![The lesson, exploration stage](img/lesson-explore-desktop.jpg) | ![The lesson's practice, phone](img/lesson-practice-mobile.jpg) |

The full set (64 screenshots: 16 states, desktop and phone, light and dark) is in the review package sent with
this report.

## Documents

| Document | Contents |
|---|---|
| [math-specs.md](math-specs.md) | Exact and approximate numbers, limits, the engine, conventions, each explorer and the lesson |
| [verification.md](verification.md) | Independent checks, drawing-versus-number tests, results, problems found and fixed, what is not shown |
| [accessibility.md](accessibility.md) | axe, pixel contrast, keyboard, phones, what the pages do, known gaps |
| [benchmarks.md](benchmarks.md) | Page load, layout shift, code size, explorer responsiveness on a slowed phone, the engine at its limits |
| [branding.md](branding.md) | Name options with what a quick search found, hosting, colour and mark |
| [../LESSON_AUTHORING_GUIDE.md](../LESSON_AUTHORING_GUIDE.md) | Updated: the linear-algebra subject, the `matrix2` simulation, matrices and products in lesson maths |
| [../m2a/framework.md](../m2a/framework.md) | Updated: the `labs` part of local progress |

The technical case study (brief Part 6) is a draft for your review and describes your contributions, so it is
**not in this public repository**; it is in the private review package.

## Results

| Check | Result |
|---|---|
| Unit and content tests (`npm test`) | 133 passed, 0 failed (21 new) |
| Browser tests (`npx playwright test`, desktop, tablet, phone) | 259 passed, 0 failed, 230 skipped by design (tests that apply to one viewport only) |
| Build check and generated-file check | registry ok (254 items, 243 counted), 3 lab explorers, 4 lessons; generated files up to date |
| Navigation check, secret scan, links on new and changed pages | 0 problems, 0 secrets, 0 broken links of 955 |
| axe (WCAG 2.0–2.2 A/AA), 11 URLs × 2 themes × 2 widths | 0 violations in 44 runs |
| Text contrast in the drawings (from pixels), every state checked | lowest 5.5:1 |
| Lab pages and the lesson, phone with slow 4G and 4× slower CPU | LCP 0.64–0.82 s, CLS ≤ 0.005, no blocking time |
| Explorer interactions, same phone profile | median 10–48 ms, worst 85 ms; slide animation at 60 fps |
| CI on the pushed branch (GitHub Actions run 48897386204, commit 8b87d48) | all three jobs passed: 133 unit and content tests, 259 browser tests (230 skipped by design), 20 tests of the proposed Firestore rules in the emulator |

## Limitations

- **Three of seven planned explorers.** No eigenvectors, orthogonality, least squares, 3D determinants or change of
  basis yet.
- **No hosted preview on knovay.com.** GitHub Pages serves only `main`. The lab can be tried in a private preview
  page made from this branch (link in the report; header search and the progress download do not work there), or
  with the local staging copy (`docs/STAGING.md`).
- **The shared lab strip is unchanged.** The strip at the top of GeoProof, Physica and Calculo pages (185 pages in
  other repositories) still lists the five existing labs; adding the sixth is a coordinated change in four
  repositories, best done when the lab is released. The knovay.com header, footer and homepage already include it.
- **Size limits.** The row-reduction editor stops at 6 × 7, the engine at 8 × 9; numbers past 4096 bits stop with
  a message. These are deliberate for a teaching tool.
- **Approximate mode** is ordinary floating point with a scale-relative tolerance; fine for the small typed
  matrices here, not a numerical library.
- **The 3D view** is an orthographic projection; depth is judged from the numbers, which the page says.
- **Tests, not proofs.** The engine is checked against independent methods on many seeded cases; that is evidence,
  not a formal proof.
- **No learner has used the lab or the lesson.** Their teaching value is untested.
- English only; mathematics is HTML, not MathML.

## Recommendations

1. Choose a name (Linearia after a trademark check, or keep "Linear Algebra Lab" until the lab is complete).
2. Try the flagship and the row-reduction explorer with a few students or a teacher: watch whether they use the
   row operations themselves or reach for "Finish automatically", and whether the singular-case drawing is read
   correctly.
3. A short screen-reader session on the flagship; the live announcements while dragging may need to be calmer.
4. Next explorers, in this order: eigenvectors (it builds directly on the flagship), then orthogonality and least
   squares.
5. Update the shared lab strip in the four repositories when the lab is released, not before.

## Boundaries kept

Development branch only; nothing merged into `main` or deployed. Production Firestore rules unchanged; no new
database writes; no student accounts; no new data collection (lab progress stays in the browser). No DNS changes
or paid services; the lab is a path on the existing site. No new dependencies. The Proposal C design is kept
(existing tokens and components; one new colour for the lab). The licensing proposal branches remain local and
unpushed. Git history was not rewritten. Founder attribution was not changed.

## Waiting on you

- Review of this package and the private case study draft.
- The lab's name.
- Still open from earlier: the production Firestore rules for review, the founder questionnaire, the licensing
  review, and sending the UIL email yourself.

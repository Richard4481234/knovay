# Milestone 2D review package: Linearia completion and the public beta candidate

**Status: approved (2D). The release review that followed is in `../release-2.1/README.md`, which supersedes the test
figures below. Not merged, not deployed.** Nothing in production,
DNS, Firestore rules, analytics, advertising, licensing or attribution was changed, and no data is collected. The
navigation change for the four lab sites is prepared on branches of the same name in those repositories, not merged.

## 1. Source

- Repository `knovay` (public), branch `knovay-2.1/milestone-2d`, based on the approved 2C head `598132c`.
- Lab repositories `geoproof`, `physica`, `calculo`, `uil`: branch `knovay-2.1/milestone-2d` each, from their `main`
  (`integration-plan.md` §2).
- Head commits and CI runs: in the report that accompanies this package.
- Before any change, a verified Git bundle of the 2C branch was made (outside the repository; `rollback.md`).

## 2. What was built, by section of the brief

| § | Item | Where |
|---|---|---|
| 1 | Decisions applied: working name kept; URLs, colours, icons and Proposal C kept; font preload on Linearia pages only (now including Linearia's activities); the six explorers in the order given; 3D determinants separate and linked from Matrix transformations; exact results wherever practical, approximations labelled; four substantial activities; a small built-in picture with optional local upload; no paid infrastructure or database operations | throughout |
| 2 | Baseline verified (151 unit tests, 286 browser tests, 1800 cross-check cases, all passing), rollback bundle made, production untouched | `verification.md` §1, `rollback.md` |
| 3 | Corrections: complete square-free radicals in a stated range with partial results marked; the 10⁻¹⁵ statement corrected (rounding, loss of significance, cancellation, underflow); one rank rule per kind of number; approximate projections through an SVD basis; exactness claims reviewed; spoken forms | `numerics.md` §1 |
| 4 | Explorer 8: **Orthogonality and projections** | `/linear-algebra/orthogonality-projections/` |
| 5 | Explorer 9: **Gram–Schmidt and QR** (with the classical, modified and Householder stability comparison) | `/linear-algebra/gram-schmidt-qr/` |
| 6 | Explorer 10: **Least squares** (geometric and data-fitting modes) | `/linear-algebra/least-squares/` |
| 7 | Explorer 11: **The singular value decomposition** (third flagship) | `/linear-algebra/singular-value-decomposition/` |
| 8 | Explorer 12: **Low-rank approximation** (picture and matrix modes; the learner's image stays in the browser) | `/linear-algebra/low-rank-approximation/` |
| 9 | Explorer 13: **Determinants and volume in three dimensions** | `/linear-algebra/determinants-volume/` |
| 10 | Four activities: *How close can you get?*, *Undo the tilt*, *Which directions matter most?*, *When volume disappears* | `/learn/…`; `math-specs.md` §8 |
| 11 | The fourteen-step pathway, in the brief's order, described as a sequence, not a course | the hub |
| 12 | Hub: grouped quick-launch (Foundations, Transformations, Orthogonality, Numerical applications), the three flagships marked, "continue" from this browser only; no redesign | `/linear-algebra/` |
| 13 | Links between explorers carrying exact values only | `math-specs.md` §9 |
| 14 | Independent verification extended: 3312 cases, 26 966 checks at delivery (26 965 at the release candidate), exact and floating-point reported separately, 0 failures; planted errors caught | `verification.md` |
| 15 | Accessibility (axe 0 violations in 44 runs, SVG label contrast, keyboard, spoken maths, reduced motion, 320 px, touch) and slow-phone benchmarks | `accessibility.md`, `benchmarks.md` |
| 16 | Usability testing protocol (not run; no participants or results exist; no data collection) | `usability-testing-protocol.md` |
| 17 | Four work packages, tests completed before each next package; problems found and fixed are listed in `CHANGELOG.md` | commits 2D.1 to 2D.4 |
| 18 | Case study with the five contribution categories: **private, outside the repository** | the review package's private folder |
| 19 | Public beta candidate: Linearia labelled "Public beta"; release checks against production; navigation prepared in all five repositories; checklist and integration plan | `public-beta-checklist.md`, `integration-plan.md` |
| 20 | Deliverables: this folder, the preview, screenshots, the review package | below |

## 3. Test results on the final commit

| Suite | Result |
|---|---|
| `npm test` (unit and content) | **166 of 166 passed** |
| `npx playwright test` (desktop, tablet, phone) | **316 passed, 329 skipped, 0 failed** (skips are tests that run on one screen size only; 286 passed at the 2C baseline) |
| `npm run verify:linearia` (Python cross-checks) | 2C: 1800 cases, 0 failures. 2D: 3312 cases, 26 966 checks (16 675 exact, 10 291 floating point; the exact figure was first printed here as 17 675, an addition error), **0 failures**; 119 comparisons skipped where the answer is not determined at double precision |
| `npm run release:check` | 0 problems (deep links, sitemap, canonical URLs, outside hosts, registry, navigation order, storage keys) |
| `npm run check`, `npm run verify`, `npm run nav:check`, secret scan | pass; generated files up to date; 185 lab pages and 5 switchers consistent; 0 possible secrets in all five repositories |
| axe, every severity (44 runs) | 0 violations |

## 4. Screenshots

A selection is in `img/`; the full set (25 images: every new page and activity, desktop and phone, light and dark) is
in the review package.

| | |
|---|---|
| ![The SVD, before and after](img/svd-before-after-desktop.jpg) | ![Gram–Schmidt, step by step](img/gram-schmidt-steps-desktop.jpg) |
| ![Least squares, fitting data](img/least-squares-fit-desktop.jpg) | ![Low-rank approximation of the built-in picture](img/low-rank-image-desktop.jpg) |
| ![Determinants and volume, flattened, dark](img/determinants-volume-plane-desktop-dark.jpg) | ![Projections in space, dark](img/projections-3d-desktop-dark.jpg) |

## 5. Limitations

In short (all of them in `known-limitations.md`): Linearia is **not complete** and not a whole course; sizes are small
on purpose; exact singular values only where the Gram matrix is 2 × 2; **no human verification yet** (no mathematician,
teacher, learner or screen-reader user has used the 2D pages); measurements are on emulated phones, and the picture
worker may not be slowed by the emulation; the name awaits the trademark search.

## 6. Decisions for the owner

1. Approve (or change) 2D.
2. Approve the public beta release, or not yet (`public-beta-checklist.md`; items marked **Owner**).
3. The strip on narrow phones: keep as prepared, show Search as an icon on phones, or drop Search from the strip on
   phones (`integration-plan.md` §4).
4. The trademark search before the name is used publicly.
5. Whether any human review (mathematics, screen reader, learners) should happen before the beta opens.
6. The private case study's open questions (its §10).
7. Still open from earlier milestones: the production Firestore rules review, the founder questionnaire, the
   licensing review, and the UIL email (drafted, to be sent by you).

## 7. Files in this folder

`numerics.md` (numerical stability report), `math-specs.md`, `verification.md`, `accessibility.md`, `benchmarks.md`
(and raw results in `benchmarks/`), `usability-testing-protocol.md`, `integration-plan.md`, `public-beta-checklist.md`,
`rollback.md`, `known-limitations.md`, `img/`.

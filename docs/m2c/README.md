# Milestone 2C review package: Linearia

**Status: built on branch `knovay-2.1/milestone-2c` for review. Not merged, not deployed.** Nothing in production,
DNS, Firestore rules, analytics or licensing was changed, and no data is collected. As the brief asks, Milestone 2D
will not start until this is reviewed.

## 1. Source

- Repository `knovay` (public), branch `knovay-2.1/milestone-2c`, based on `knovay-2.1/milestone-2b` at 6763647.
- Head commit and CI run: see the report that accompanies this package.
- Before any change, a verified Git bundle of the 2B branch was made (outside the repository).

## 2. What was built, by section of the brief

| § | Item | Where |
|---|---|---|
| 1 | **Branding**: Linearia, subtitle, parent brand, tagline; colour, mark and URLs kept. Preliminary name review: ordinary web searches done; **official trademark registers not searched** (to do before public adoption); nothing registered | `branding.md`; `content/linear-algebra/lab.json`, `data/curation.json`, `tools/build.mjs` |
| 2 | **2B preserved**: baseline 133/133 unit and 259 browser tests passing before any change; 2B explorers, exact engine, progress storage and design kept (their pages gained links, Reset, collapsible secondary readouts and Enlarge) | `verification.md` §1 |
| 3–5 | **Numerical stability**: scale-aware numerical rank, conditioning, safe exact-to-float conversion, bounded drawing; four further defects found and fixed | `numerics.md` |
| 6 | **Corrections**: column space "can change"; zero matrix kernel is the whole plane; invertible ≠ well conditioned; the 115 ms benchmark statement | `CHANGELOG.md`; the pages; `docs/m2b/benchmarks.md` |
| 7 | Explorer 4: **the four fundamental subspaces** | `/linear-algebra/fundamental-subspaces/` |
| 8 | Explorer 5: **eigenvalues and eigenvectors** (second flagship) | `/linear-algebra/eigenvalues-eigenvectors/` |
| 9 | Explorer 6: **composition and inverses** | `/linear-algebra/composition-inverses/` |
| 10 | Explorer 7: **change of basis and diagonalization** | `/linear-algebra/change-of-basis/` |
| 11 | **Interface**: collapsible secondary readouts and explanations (closed at first on phones, the main readouts never), Reset, Enlarge, shorter intros, 3D axis labels, camera presets, depth cues | `accessibility.md` §2 |
| 12 | **Links between explorers** carrying exact matrices; validated, plain numbers only | `math-specs.md` §6 |
| 13 | **Four guided activities** | `/learn/where-does-the-dimension-go/`, `/learn/does-order-matter/`, `/learn/discover-an-eigenvector/`, `/learn/a-new-coordinate-system/` |
| 14 | **Linearia pathway**: eight steps with prerequisites and objectives; not called a course; nothing locked | the hub; `docs/CONTENT_REGISTRY.md` |
| 15 | **Usability testing protocol** (no sessions run; no participants or results exist) | `usability-testing-protocol.md` |
| 16 | **Verification**: an independent Python cross-check (1800 cases, 0 failures), unit, content and browser tests | `verification.md` |
| 17 | **Accessibility**: 88 axe runs with 0 violations, pixel contrast, keyboard walk, screen-reader checklist; not a conformance claim | `accessibility.md` |
| 18 | **Performance**: same profiles as 2B; three CLS misses found and fixed (with an LCP cost reported) | `benchmarks.md` |
| 19 | **Milestone 2D proposal** | `milestone-2d-proposal.md` |
| 20 | **Docs** updated: math specs, verification, accessibility, benchmarks, lesson authoring guide, content registry, roadmap, changelog; private case study kept outside the repository | this folder; `docs/` |

## 3. Test results on the final commit

| Suite | Result |
|---|---|
| `npm test` (unit and content) | **151 of 151 passed** |
| `npx playwright test` (desktop, tablet, phone) | **286 passed, 275 skipped, 0 failed** (skips are tests that run on one screen size only) |
| `npm run verify:linearia` (Python cross-check) | 1800 cases, **0 failures** |
| `npm run check`, `npm run verify`, secret scan | pass; generated files up to date; 0 possible secrets |
| axe (88 runs) | 0 violations |

## 4. Screenshots

A few are in `img/`; the full set (17 pages and states × desktop and phone × light and dark, 68 images) is in the
review package.

| | |
|---|---|
| ![Eigenvalues, desktop, dark](img/eigen-desktop-dark.jpg) | ![Composition, desktop, dark](img/composition-desktop-dark.jpg) |
| ![Change of basis with the eigenbasis, desktop, dark](img/basis-eigenbasis-desktop-dark.jpg) | ![The four subspaces on a phone, dark](img/subspaces-phone-dark.jpg) |

## 5. Limitations

- Linearia is **not complete**: orthogonality, projections, least squares, QR, the SVD and 3D determinants are
  proposed for 2D. The pages and search say so.
- Eigenvalues are for 2 × 2 matrices; the subspaces explorer goes up to 4 × 5; pictures only for ℝ² and ℝ³.
- **No human verification yet**: nobody has reviewed the mathematics by hand, no screen-reader user has used the
  pages, and no learner has tried them. The checklist and protocol are ready for that.
- The name review is preliminary (web searches only).
- The links between explorers are offered for exact matrices only.
- Symbolic eigenvalues have no purpose-made spoken form.
- The shared lab strip on the other four sites still says what it said in 2B (a release-time change).

## 6. Decisions for the owner

1. Approve (or change) 2C, including the new name on the pages.
2. The official trademark search (`branding.md` lists the registers, classes and variants).
3. Whether the font preload on Linearia pages (CLS fixed, LCP about 0.1 s later on slow phones) should stay, be
   extended to the whole site, or be replaced by a different fix.
4. The questions in `milestone-2d-proposal.md`.
5. Still open from earlier milestones: the production Firestore rules review, the founder questionnaire, the
   licensing review, and the UIL email (drafted, to be sent by you).

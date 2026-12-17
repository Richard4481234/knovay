# Verification: Linearia, Milestone 2C

What was checked, how, and what the checks do and do not show. Commands: `npm test` (unit and content),
`npx playwright test` (browser), `npm run verify:linearia` (the independent cross-check). Accessibility and
performance runs are in `accessibility.md` and `benchmarks.md`. Final results of every suite are in `README.md`.

## 1. Before any change (§2 of the brief)

On the 2B head (6763647), before 2C began: **133 of 133** unit and content tests passed, and Playwright reported
**259 passed, 230 skipped, 0 failed** (skips are tests that run on one screen size only). There were no failures to
record. A complete Git bundle of the 2B branch was made and verified before any change
(`knovay-milestone-2b-6763647.bundle`, in the review package's parent folder, not in the repository).

## 2. Independent cross-check in another language (`tools/verify/`)

`la2c-export.mjs` runs Linearia's engine on seeded random cases (seed 20261213) and writes every answer as exact
fractions; `la2c_check.py` checks each answer with separate code written for this purpose, using only Python's
`fractions` module (its own elimination, rank, products, determinants, and arithmetic in Q(√f)). It shares no code
with the engine.

| Area | Cases | What is checked |
|---|---|---|
| Four subspaces | 400 matrices up to 5 × 6, a third built with low rank (including zero) | rank against an independent elimination; rank–nullity both ways; A·x = 0 and Aᵀ·y = 0; each basis independent and of the right size; row and column bases inside the right spaces; row ⟂ null, column ⟂ left null; the column basis is exactly the pivot columns of A |
| Eigenvalues | 600 matrices: random, planted P·diag·P⁻¹, Jordan-type, scalar, rotation–scaling, and near-cancellation cases with entries up to 10⁸ and tiny offsets (271 distinct, 207 repeated, 122 complex) | t, D and Δ; the kind; p(λ) = 0 exactly for rational λ and **in Q(√f)** for symbolic λ (f square-free and not a square); complex parts; eigenspace dimensions against rank(A − λI); (A − λI)x = 0 exactly, including symbolic eigenvectors in Q(√f); geometric multiplicity and the defective flag; A = PDP⁻¹ and A⁵ = PD⁵P⁻¹ = A·A·A·A·A exactly; every refusal to diagonalize has a reason |
| Composition | 400 pairs, a fifth with singular B | A·B and B·A; (AB)v = A(Bv); det(AB) = det A · det B; a singular product has no inverse; otherwise the inverse times the product is I on both sides |
| Change of basis | 400 cases, 74 with dependent bases | dependent bases refused; P·[v]_B = v; P·[A]_B = A·P; trace and determinant unchanged |

Result: **0 failures** in all 1800 cases. To show the checker is not vacuous, five errors were planted in a copy of
the engine's answers (a rank, a polynomial coefficient, a product entry, a coordinate, a symbolic eigenvalue); the
checker reported all five, plus the eigenvector check that depends on the changed eigenvalue.

## 3. Unit tests of the engine (`tests/unit/`)

- `la-engine.test.mjs` (18 tests; 13 from 2B, 5 new): exact-to-float conversion (huge numerators and denominators
  with finite ratios, subnormals, underflow, overflow); size limits (the 8 × 8 inverse through [A | I], a 9 × 9
  matrix refused); singular values against known cases; numerical rank and conditioning (Hilbert κ values,
  invariance under scaling by powers of two); **approximate elimination is scale-invariant** (300 random matrices,
  RREF of 2^k·A equals RREF of A for k = −40, −20, 20, 40 and 50; pivots exactly 1; multipliers refused only when exactly 0).
- `la-eigen-spaces.test.mjs` (9 tests, seed 20261212): four subspaces (random and known, degenerate); change of
  basis; characteristic polynomial; planted eigenvalues recovered exactly; repeated, defective, complex, zero,
  identity and symbolic cases with Q(√f) arithmetic; nearly repeated and cancellation-sensitive cases with residuals;
  diagonalization and powers with the refusals; **isqrt** on 400 numbers up to 1500 bits, and eig2 with
  40-character entries in well under a second, with finite approximations.
- `la-ui.test.mjs` (2): approximate values print in scientific notation when small or large; only an exact 0 prints
  as 0; speech reads "times 10 to the power".
- `learn-la-activities.test.mjs` (4): every fact the four activities state (examples, products, coordinates,
  diagonal forms); rank + nullity over 21 609 matrices of the 2 × 3 simulation; for the eigenvector activity, every
  whole degree from 0° to 359° for the four task matrices (kept directions exactly where the texts say, none for
  the rotation) and no false "on the line" for 1029 other matrices at 60 angles each; which of the 36 composition pairs commute;
  the shear is diagonal in none of about 5000 half-step bases, and for the other maps a basis diagonalizes exactly when
  both vectors are eigenvectors.

## 4. Content tests (`tests/content/`)

- `lessons.test.mjs` (6): exactly the eight lessons, each valid; the quality bar (all stage kinds, both question
  types, three or more tasks, a record table, a callout, a mastery pool larger than the check); every generated
  question over 300 seeds (finite answers, filled templates, feedback placeholders filled, misconceptions
  distinguishable in at least 90 % of draws); **no task is already complete when its simulation is set up**.
- `la-lab.test.mjs` (5): seven explorers in the registry; the "not complete" status on the lab, the hub, the
  subject page and in search; canonical URLs, structured data, scripts as modules; planned topics now orthogonality,
  least squares, QR, SVD, low-rank approximation and 3D determinants, and none of the 2C topics.
- `search.test.mjs`: the planned-topic notice for Milestone 2D topics; each new explorer found first for its topic.

## 5. In the browser (`tests/e2e/linearia-2c.spec.mjs`, 15 tests; with `linear-algebra.spec.mjs` from 2B)

These read what is actually drawn on the built pages:

- **Eigenvalues**: at 45° for [[2, 1], [1, 2]] the drawn A·v lies on v's line (sine of the angle under 0.02) and is
  drawn about three times as long; the 90° rotation draws no eigen-line and reports complex values; the zero vector
  is refused; the Jordan block is not diagonalizable; [[2, 1], [1, 1]] stays symbolic (√5); a 40-character link
  finishes at once; an address with `alert(1)` is refused.
- **Four subspaces**: for all eight presets, rank + nullity = n, rank + left nullity = m, row ⟂ null and
  column ⟂ left null for the bases the page uses; a link from row reduction opens the same matrix.
- **Composition**: A·B ≠ B·A for the default; det(AB) = det A · det B = det(BA); the drawn images of î and ĵ in the
  last panel point along the columns of A·B with the right length ratio; the collapse explains why there is no
  inverse; undo restores.
- **Change of basis**: the coordinates rebuild v exactly; [v]_B = (2, −1) for the linked example; the eigenbasis
  diagonalizes; a dependent basis gives no coordinates and no [A]_B.
- **Links, pathway, interface**: the flagship sends its exact matrix to the eigenvalue page; fractions stay exact
  through a link; approximate matrices are not sent; the hub has eight pathway steps, seven explorers, links to the
  four activities and "Linearia is not complete"; the subject page lists twelve resources; secondary readouts are
  open on desktop and collapsed on phones, the main readouts never; Reset; Enlarge and Esc with focus returned.
- **Activities**: each walked through on desktop. Tasks complete only after learner actions (for example, 44° does
  not count, 45° does, and the line turns green only then); recorded tables obey rank + nullity = 3 and
  det(AB) = det A · det B row by row; the shape v does not move when the basis changes; the shear is never
  diagonal; the mastery check fails on wrong answers and passes on right ones.
- **Every screen**: no sideways scrolling at 412, 360 and 320 px on the new explorers, the hub and the activities;
  axe (WCAG 2.0 to 2.2 A and AA) finds no serious or critical issue on any of them, light and dark, desktop and phone.

## 6. Human verification still to do

The automated checks above are not a substitute for:

- a mathematician (or the owner) reading `math-specs.md` and the explanations on each page;
- people who use screen readers following the checklist in `accessibility.md`;
- learners trying the pages, following `usability-testing-protocol.md`.

None of these has been done yet, and no result of them is claimed.

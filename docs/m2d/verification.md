# Verification: Linearia, Milestone 2D (brief §2 and §14)

What was checked, how, and what the checks do and do not show. Commands: `npm test` (unit and content),
`npx playwright test` (browser), `npm run verify:linearia` (the independent cross-checks of 2C and 2D),
`npm run release:check` (release-candidate checks against production). Final results of every suite are in
`README.md`. Exact and approximate results are reported separately throughout.

## 1. Before any change (§2)

On the 2C head (598132c, CI run 48916596467 successful), before 2D began: **151 of 151** unit and content tests passed,
Playwright reported **286 passed, 275 skipped, 0 failed** (skips are tests that run on one screen size only), the 2C
cross-check passed its 1800 cases with 0 failures, and `npm run check` passed. There were no failures to record. A
complete Git bundle of the 2C branch was made and verified before any change (`knovay-milestone-2c-598132c.bundle`,
kept outside the repository; see `rollback.md`).

## 2. Independent cross-check (`tools/verify/la2d-export.mjs`, `la2d_check.py`)

`la2d-export.mjs` runs Linearia's engine on seeded random and adversarial cases (seed 20261211) and writes every answer.
`la2d_check.py` checks them with code that shares nothing with the engine:

- **Exact answers** (fractions and radicals) are checked exactly with Python's `fractions` module, with no tolerance:
  identities such as P² = P, Pᵀ = P, QᵀQ = I and A = QR hold or they do not. Projection matrices are recomputed from a
  basis the checker chooses itself.
- **Floating-point answers** are checked two ways: their residuals (A − UΣVᵀ, QᵀQ − I, …) are computed exactly from the
  doubles the engine returned, so the check adds no rounding of its own; and reference values come from NumPy 2.5.3
  (LAPACK), a development-only dependency that is never shipped to the site.
- Singular vectors are **not** compared one by one (they are not unique). The subspaces they span are compared through
  their projectors, only across clear gaps in the singular values; ranks are not compared when a singular value lies
  within a factor 2 of the tolerance. Such comparisons are counted as "skipped: answer not determined".

### Exact results

| Area | Cases | What is checked | Checks | Failed |
|---|---|---|---|---|
| Square-free radicals | 300 numbers, including squares of primes above 10⁶ and products of three large primes (104 of them marked partial by the engine) | s²·f = N always; f square-free whenever the engine says the split is complete | 496 | 0 |
| Projections | 400 (zero and full subspaces, dependent spanning vectors, zero vectors) | p in the span; r ⟂ every spanning vector; p = Px; P² = P; Pᵀ = P; rank P = dim W; the dependence flag; P recomputed from the checker's own independent basis | 3 520 | 0 |
| Gram–Schmidt and QR | 400 (rank-deficient, zero columns, tall and wide) | rank; a column skipped exactly when it depends on the earlier ones; wᵢ ⟂ wⱼ; span(w₁…wⱼ) = span(a₁…aⱼ); A = W·R̃ with R̃ in staircase form with unit pivots; |qᵢ| = 1 and qᵢ·qⱼ = 0 in Q(√f); one square root per column of Q, fully simplified; A = QR exactly; R upper trapezoidal with positive pivots; rank 0 only for the zero matrix | 7 851 | 0 |
| Least squares | 400 (full rank, rank-deficient, the zero matrix, data fits with up to 12 points, repeated x) | rank and uniqueness; fit = A·x̂ and residual = b − A·x̂; Aᵀ(b − A·x̂) = 0; the reported SSR; A·x̂ equals the checker's own projection of b onto C(A); minimum norm (x̂ in the row space); n − r free directions, each in the null space and ⟂ x̂ | 2 185 | 0 |
| Singular values squared | 300 matrices whose AᵀA or AAᵀ is 2 × 2 | σ² are the eigenvalues of the Gram matrix, exactly (in Q(√f)); order; repeated values | 623 | 0 |
| 3 × 3 determinants | 500 (dependent columns, rank 0 to 3, fractions) | the three methods equal the Leibniz formula; orientation; volume; rank against independent elimination | 2 000 | 0 |
| **Exact, total** | | | **17 675** | **0** |

### Floating-point results

| Area | Cases | What is checked | Checks | Failed | Skipped |
|---|---|---|---|---|---|
| QR in floating point | 126 (Läuchli matrices over a range of ε, random) | each method's reported QᵀQ − I and A − QR against the same quantities computed exactly from its doubles; A = QR to rounding level for all three; Householder orthogonal to rounding level; modified Gram–Schmidt's loss of orthogonality within c·κ·u | 1 390 | 0 | 0 |
| SVD | 366 (rectangular, rank-deficient, repeated σ, zero, entries from 10⁻²⁰⁰ to 10²⁰⁰) | σ ≥ 0 and ordered; full U (m × m) and V (n × n); σ against LAPACK; A = UΣVᵀ; U and V orthogonal; numerical rank against NumPy; leading singular subspaces against LAPACK's, through projectors, across clear gaps | 3 211 | 0 | 24 |
| Projections in floating point | 200 (dependent and nearly dependent spanning vectors) | numerical rank against NumPy; p against NumPy's projection; P² = P and Pᵀ = P to rounding; r ⟂ the spanning vectors; the nearly-dependent flag | 1 200 | 0 | 0 |
| Least squares in floating point | 200 (ill-conditioned and rank-deficient included) | numerical rank against NumPy; x̂ against LAPACK's (the minimum-norm solution when rank-deficient), relative to κ; Aᵀr = 0 to rounding; the method (QR at full rank, the SVD otherwise) | 800 | 0 | 0 |
| σ² against LAPACK | 300 | the exact σ² agree with LAPACK's σ to rounding | 300 | 0 | 0 |
| Low-rank approximation | 120 (random, planted low rank, scaled by 10⁻¹⁰⁰ to 10¹⁰⁰, equal σ, 12 all-zero), every k from 0 to min(m, n) | ‖A − A_k‖₂ = σ_{k+1} and ‖A − A_k‖_F = √(Σσᵢ², i > k), computed from A − A_k; rank A_k ≤ k; A_k against LAPACK's truncation where it is unique; the figures the page reports (from the page's own module): both errors, the directly computed error, the energy kept, storage k(m + n + 1) against mn; errors never increase with k; A₀ = 0; k = min(m, n) reconstructs A; the zero matrix | 3 390 | 0 | 95 |
| **Floating point, total** | | | **10 291** | **0** | **119** |

**Total: 26 966 checks on 3 312 cases, 0 failed.** The summary is in `benchmarks/cross-check-summary.json`.

The skipped comparisons are cases where the answer is not determined at double precision (a singular value within a
factor 2 of the rank tolerance, or two singular values too close for their directions to be defined). The other
checks of those cases (reconstruction, orthogonality) still ran.

**The checker is not vacuous**: six errors were planted in a copy of the engine's answers (a square-free part off by
one, a projection entry off by 10⁻⁶, an R̃ entry off by 10⁻⁶, a least-squares coefficient off by 10⁻⁶, σ₁ off by a
relative 10⁻⁹, a determinant off by 1). The checker reported every one, 10 failures in all, and exited with an error
(`benchmarks/cross-check-planted-errors.txt`).

The 2C cross-check (`la2c_check.py`, 1800 cases) still passes on the 2D branch. Both cross-checks run locally
(`npm run verify:linearia`, with Python 3 and NumPy installed); CI does not run them.

## 3. Unit and content tests (`tests/unit/`, `tests/content/`)

`npm test`: **166 of 166** passed (151 at the 2C baseline). New in 2D:

- `la-ortho.test.mjs` (9 tests): square-free parts in and beyond the complete range; spoken forms; the SVD with
  vectors (rectangular, rank-deficient, scaled by 10⁻²⁰⁰ and 10²⁰⁰, the zero matrix); one rank rule; exact projections
  and QR with radicals; the three floating-point QR methods; least squares exact and in floating point, including 12
  rows, two equal columns and the zero matrix.
- `learn-la-activities-2d.test.mjs` (6 tests): every number the four activities quote is recomputed, and every task's
  answer is the only one on its control's grid.
- Content tests updated from the data (13 explorers, 12 lessons, the 14-step pathway, the strip with Linearia).

## 4. In the browser (`tests/e2e/linearia-2d.spec.mjs`, 27 tests, with the 2B and 2C suites)

Covers each explorer's mathematics as shown on the page (for example: p on the line and r at a right angle in exact
numbers; Gram–Schmidt steps ending in an exact A = QR with radicals; dependent columns never divided by; an exact fit
with keyboard moves and Delete; κ(AᵀA) = κ(A)²; exact σ = 3√5 and √5 with the semi-axes drawn at the right lengths;
Eckart–Young errors checked directly; det three ways and the collapse to a plane, a line and a point), the four
activities (only the exact answers complete the tasks; mastery needs right answers), investigations that complete
only from the learner's actions, links (exact values out, bad links refused), the hub, unique ids and resolvable
aria references, no sideways scrolling from 320 to 412 px, and axe in light and dark.

`npx playwright test` on desktop, tablet and phone profiles: **316 passed, 329 skipped, 0 failed** on the final code (skips are
tests that run on one screen size only).

## 5. Release-candidate checks (`tools/release-check.mjs`, §19)

Against `origin/main` (what production serves): all 22 production pages still exist at their paths; all 19
production sitemap URLs are kept and all 47 listed URLs have pages; all 47 pages name themselves as canonical; pages
load nothing from outside hosts (production pages load Google Fonts on one page; no new host is added); 13 explorers and
12 guided activities are in the registry that search reads; the lab strip and the site's Labs menu list the same six
labs in the same order; browser storage keys only grow (`kv-learn` is added, nothing is renamed or removed).

## 6. Human verification still to do

Nothing in this milestone has been verified by a person other than through the automated checks above:

- No mathematician or teacher has reviewed the mathematics, the explanations or the activities by hand.
- No screen-reader user has used the new pages (`accessibility.md` §5 has the checklist).
- No learner has used them (`usability-testing-protocol.md`).

These are listed in the public beta checklist as items for the owner.

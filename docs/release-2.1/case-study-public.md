# Public technical case study: Linearia (draft for the Technology page)

**Status: draft for the owner's approval. Not on the Technology page, not in the release candidate.** Written in the
style of the existing case studies on `/about/technology/` ("Derived" for what follows from the mathematics,
"Measured" for what the code did on the cases tested). It names no person and gives no personal details. The paragraph
in §7 on how Linearia was made is worded to match the facts in the project record, but who did what is still an open
question for the owner (see the private portfolio draft), so §7 has two options and the owner chooses one or rewrites it.
If the descriptive name is chosen at release, replace "Linearia" with "the Knovay Linear Algebra Lab".

---

## Linearia: exact linear algebra in the browser

Thirteen explorers, from vectors to the singular value decomposition, that compute with exact fractions and square
roots wherever the mathematics allows, and say so plainly where they cannot.

### 1. Why it is hard

Linear algebra software usually computes in floating point, where "det A = 0" comes out as 1e-17 and a rank depends
on a tolerance. A learner cannot tell whether a matrix is singular or only looks singular. Drawing makes it harder:
a flattened box, a repeated eigenvalue or two equal singular values are exactly the cases where pictures mislead.

### 2. One engine, two kinds of number

**Derived.** Every page computes with the same small engine, written for the site with no mathematics library:

- **Fractions** of arbitrary size, with limits so that a page cannot freeze. Elimination, rank, determinants, null
  spaces, inverses, projections, Gram–Schmidt, QR and least squares are exact when the input is.
- **Square roots, exactly.** Lengths such as √6/3 and eigenvalues such as 1 ± √6 are kept as a rational part and a
  square-free root, and read aloud in words ("the square root of 6, over 3").
- **Floating point when needed.** Decimal input, a picture, or a computation with no closed form (singular vectors,
  most eigenvectors) runs in double precision. Every approximate value is marked ≈, and the rank rule says which kind
  of arithmetic decided it: exact elimination, or the standard numerical rank max(m, n)·2⁻⁵²·σ₁ from the singular values.

### 3. The singular value decomposition

**Derived.** σᵢ² are the eigenvalues of AᵀA, so where AᵀA (or AAᵀ) is 2 × 2 the singular values are exact: for
A = [[3, 0], [4, 5]], AᵀA = [[25, 20], [20, 25]] gives σ₁ = 3√5 and σ₂ = √5.

**The method.** For U and V the page uses one-sided Jacobi rotations, which never form AᵀA, so small singular values
keep their relative accuracy instead of being squared into rounding error. Each rotation is computed with scaling, so
entries between about 10⁻³⁰⁸ and 10³⁰⁸ neither overflow nor stall. The iteration stops after at most 80 sweeps; if it
has not converged the page says so and does not present the result as reliable. Every result is checked on the page:
the reconstruction error ‖A − UΣVᵀ‖ and the loss of orthogonality of U and V are measured, not assumed.

**Condition numbers are not one number.** For an invertible square matrix κ₂ = σ₁/σₙ. For a singular one the condition
number for inversion is ∞, even though the ratio of its nonzero singular values can be 1 (diag(2, 0): σ₁/σ₁ = 1).
A tall matrix with independent columns has a least-squares condition number, a wide one with independent rows a
minimum-norm one, and the zero matrix has none. The pages name which one they report.

### 4. Pictures that follow the mathematics

Drawings are plain SVG built by the pages. A 3 × 3 matrix with det A = 0 flattens the unit cube: to a point, a
segment, or a flat shape whose outline the page decides exactly. **Derived.** The image of the cube is the zonotope
spanned by the three columns; with rank 2 it is a parallelogram when two of the columns are parallel (or zero) and a
hexagon when the three columns point in three different directions in one plane. For columns (1, 0, 0), (0, 1, 0),
(1, 1, 0) it is a hexagon.

### 5. How it was checked

- **An independent cross-check in another language.** A script runs the engine on 3 312 seeded random and adversarial
  cases (rank-deficient, repeated singular values, the zero matrix, entries from 10⁻²⁰⁰ to 10²⁰⁰, up to 12 data
  points) and a Python program that shares no code with it checks every answer: exact answers with Python's
  `fractions`, with no tolerance; floating-point answers through residuals computed exactly from the returned doubles
  and against NumPy and LAPACK. **Measured:** 26 965 checks (16 675 exact, 10 290 floating point), 0 failed.
- **Skipped comparisons, with reasons.** 361 comparisons are not made because the quantity is not determined at double
  precision: 24 ranks within a factor 2 of the threshold, 95 best rank-k approximations that are not unique
  (σₖ = σₖ₊₁), and 242 singular subspaces whose singular values are too close for them to be defined. The other checks
  of those cases still run.
- **The checker is tested too.** Twelve errors are planted in copies of the engine's answers (an entry off by 10⁻⁶,
  σ₁ off by a relative 10⁻⁹, a determinant off by 1, …); the checker must catch every one, and does.
- **On every change.** The cross-checks run in continuous integration with NumPy pinned by hash, next to unit tests,
  browser tests on desktop, tablet and phone sizes, and automated accessibility checks (axe-core). NumPy is used only
  for checking; it is not part of the site.

### 6. What the checks found

Checking changed the code. Among the defects found and fixed before the public beta, each now has a test:

- The SVD overflowed to NaN for [[1.5 × 10³⁰⁸, 0], [0, 10³⁰⁰]] and stalled, giving σ₂ = 1 instead of 10⁻¹⁰⁰, for
  [[10²⁰⁰, 1], [10⁻²⁰⁰, 10⁻¹⁰⁰]].
- diag(2, 0) was described with a condition number of 1.
- The flattened cube for (1, 0, 0), (0, 1, 0), (1, 1, 0) was called a parallelogram.
- Exact least squares failed for more than 8 data points.
- A slow picture computation could overwrite newer numbers.
- The verification report itself added its exact checks up wrongly (17 675 instead of 16 675).

### 7. How Linearia was made

*Option A (shorter, matches the About page):* Linearia was built with AI assistance. Its code, explanations and
activities were written by Anthropic's Claude, working from written specifications, and nothing is released without
the founder's approval.

*Option B (fuller):* Linearia was built with AI assistance. Its specifications were developed by Knovay's founder with
the help of an AI assistant (ChatGPT). Its code, explanations, activities and automated tests were written by
Anthropic's Claude from those specifications. The founder decided the scope, approved each stage, and approves every
release.

Either way: the checks above are automated. They are evidence, not proofs, and not a substitute for review by people.

### 8. Limits

- **Not a complete course.** Thirteen explorers and nine guided activities, labelled a public beta.
- **Small sizes on purpose**: matrices of at most 3 × 3 for the SVD, 4 × 4 for Gram–Schmidt and low-rank matrix mode,
  4 × 5 for the four subspaces and 6 × 7 for elimination; at most 12 data points; pictures reduced to at most 128
  pixels on their longer side.
- **Exact singular values only where AᵀA or AAᵀ is 2 × 2**; elsewhere singular values and vectors are approximate,
  and singular vectors are not unique (their signs, and their directions when singular values repeat).
- **Double precision** for decimal input: results are accurate to rounding, relative to the condition number.
- **Pictures stay on your device.** An uploaded picture is processed in the browser and is not uploaded, stored or
  counted. Progress is kept in this browser only.
- **No human review yet.** At the time of writing no mathematician, teacher, learner or screen-reader user has reviewed
  Linearia; the review checklists are in the project's documentation.

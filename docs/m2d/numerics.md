# Numerical stability report: Linearia, Milestone 2D (brief §3, and the numerics of §4 to §9)

Two kinds of number appear in Linearia, and they are never mixed on one line without saying so:

- **Exact**: typed entries that are whole numbers, fractions or decimals are kept as fractions. Results that need
  square roots (lengths, unit vectors, Q in A = QR, singular values of small matrices) are written as a fraction
  times the square root of a square-free whole number. Nothing exact is ever rounded.
- **Approximate**: anything typed as an expression (`sqrt(2)`, `cos(30°)`), and anything for which no exact form is
  computed (singular vectors, a picture's SVD), is a double and is shown with ≈.

This report covers the corrections the brief asked for in §3 and the numerical design of the six new explorers.
Results of the independent cross-check are in `verification.md`.

## 1. Corrections asked for in §3

### Square-free parts of radicals (§3, "Symbolic radical simplification")

2C simplified √N by trial division up to a fixed bound and said nothing when the bound was reached. 2D
(`assets/kv/la/eig2.js`, `squareSplit`):

- Trial division by every prime below **10⁶**, stopping as soon as p³ exceeds the unfactored rest m. At that point m
  has at most two prime factors, so it is 1, a prime, a product of two different primes or the square of a prime,
  and one integer square-root test settles which. The split is therefore **complete** whenever trial division gets
  that far, which it always does for m below 10¹⁸.
- Otherwise the result is marked **partial**: no square of a prime below 10⁶ is left under the root, but the square of
  a larger prime might be. The pages then add "simplified as far as checked: no square of a prime below one million
  is left under the root". A perfect-square cofactor is still detected and removed.
- No unbounded factorization: the worst case is one pass over the 78 498 primes below 10⁶ (a few milliseconds), and
  results are cached.
- Unit tests: every N below 20 000, and products with squares of primes above the old bound (for example
  1 000 003² · 5 and 1 000 000 007² · 3), are split completely; a product of two primes near 10¹² is still split
  correctly (s²·f = N) and carries the complete/partial flag. The cross-check (`verification.md`) found 0 errors in
  300 cases built with squares of primes above 10⁶ and products of three large primes; 104 of them were marked partial
  by the engine, and every split marked complete was confirmed square-free.

### The floating-point statement about 10⁻¹⁵ (§3, "Floating-point documentation")

`docs/m2c/numerics.md` said the 10⁻¹⁵ in [[1, 2], [1, 2 + 10⁻¹⁵]] was "lost" when stored as a double. That was wrong,
and the corrected text is now in that file, marked as a 2D correction. In short:

- **Rounding**: doubles near 2 are 2⁻⁵¹ ≈ 4.44 × 10⁻¹⁶ apart, so 2 + 10⁻¹⁵ is stored as 2 + 8.88 × 10⁻¹⁶. It is still
  different from 2.
- **Loss of significance**: the perturbation is now 8.88 × 10⁻¹⁶ instead of 10⁻¹⁵, an 11 % error in the part that
  decides the rank.
- **Cancellation**: det = 1·(2 + δ) − 2·1 subtracts two nearly equal numbers. Here the subtraction is exact, but it
  exposes the earlier rounding: the stored matrix has det 8.88 × 10⁻¹⁶.
- **Underflow** is a different effect and plays no part in this example. The smallest positive normal double is
  2⁻¹⁰²² ≈ 2.2 × 10⁻³⁰⁸; below it, subnormal doubles (multiples of 2⁻¹⁰⁷⁴) keep fewer and fewer significant bits; the
  smallest positive representable double is 2⁻¹⁰⁷⁴ ≈ 4.9 × 10⁻³²⁴. A smaller positive value is not always 0: values
  above half of 2⁻¹⁰⁷⁴ round up to it, and only values at most half of it round to zero (half itself is a tie that
  goes to the even neighbour, 0). *(Wording corrected in the release review; Linearia's exact-to-double conversion
  now rounds this way too, where it was previously accurate only to within one unit in the last place.)*

The smallest singular value, 3.1 × 10⁻¹⁶, is below the rank tolerance, so the page says "numerically singular": a
statement about double precision, not about the matrix. Typed as an exact fraction, the matrix is rank 2.

### One rank rule per kind of number (§3, "Numerical rank consistency")

Some 2C pages decided the rank of an approximate matrix with an elimination tolerance in one place and with the SVD
in another, so in rare near-singular cases the rank in a readout and the drawn grid could disagree. 2D adds
`rankAny(exact, M)` (`linalg.js`): exact elimination for exact entries, and for doubles the SVD-based numerical
rank with the tolerance max(m, n) · 2⁻⁵² · σ_max (the rule used by MATLAB's `rank` and NumPy's `matrix_rank`).
The pages that decided an approximate rank in two ways (composition, change of basis, the eigenvalue page's grid) now
use it, as do all 2D explorers; the other 2C pages already used the SVD-based rule throughout. The approximate kernel
on the composition page now comes from the SVD as well.

### Approximate projections (§3)

For approximate input, projections are computed from an **orthonormal basis given by the SVD** of the spanning vectors:
p = U_r U_rᵀ x, with r the numerical rank (`ortho.js`, `projectApprox`). The normal equations BᵀB c = Bᵀx are never
used for doubles. The page names dependent or nearly dependent spanning vectors (numerical rank below the number of
vectors, or the condition number of the spanning set above 10⁸) instead of producing a confident but meaningless
projection matrix. Exact input still uses P = B(BᵀB)⁻¹Bᵀ on an independent subset of the vectors, computed exactly.

### Review of exactness claims (§3, "Other documentation")

Every sentence that promises exact results was checked against what the code does:

- The hub's sentence "Every number is computed exactly, as a fraction, whenever what you type is exact" was no
  longer true once the SVD and the picture explorer existed. It now says results stay exact (fractions, and square
  roots where they appear) **wherever the method allows**, and that anything computed approximately is marked ≈.
- `docs/m2c/math-specs.md` said the four-subspaces explorer accepts approximate entries; it accepts exact entries
  only. Corrected and marked.
- The subject page's intro still said orthogonality, least squares and the SVD were "still to come". Updated.
- Kept, because they are true: "Every number on this page is an exact fraction" (four subspaces), and the same in
  the activity *How close can you get?* (its simulation works in quarters and fractions only).

### Spoken forms of symbolic results (§3)

Symbolic values carry a spoken form next to the printed one, read by screen readers instead of the symbols:

| Printed | Read as |
|---|---|
| (3 ± √5)/2 | "the quantity 3 plus or minus the square root of 5, all over 2" |
| √6/3 | "the square root of 6, over 3" |
| 2√2 | "2 times the square root of 2" |

The printed form is hidden from screen readers (`aria-hidden`) and the words are visually hidden, so neither is read
twice. Matrices of radicals (Q and R in Gram–Schmidt) use the same forms cell by cell.

## 2. The new explorers: how each number is computed

| Explorer | Exact input | Approximate input |
|---|---|---|
| Orthogonality and projections | P = B(BᵀB)⁻¹Bᵀ on an independent subset; residual, right angles and lengths exact; distances as radicals | SVD basis (above); numerical rank and conditioning of the spanning vectors shown |
| Gram–Schmidt and QR | w_j, w_j·w_j and coefficients as fractions; Q and R with radicals (one square-free root per column); A = W·R̃ without roots; QᵀQ = I and A = QR checked exactly | the same steps in doubles; the stability table compares classical and modified Gram–Schmidt with Householder |
| Least squares | normal equations solved exactly (full column rank), the exact minimum-norm solution otherwise; SSR as a fraction, RMSE as a radical | Householder QR at full numerical column rank, the SVD minimum-norm solution otherwise; never the normal equations alone |
| SVD | exact rank; σ² exact when AᵀA or AAᵀ is 2 × 2 (eigenvalues of a 2 × 2 rational matrix, as radicals); U, V approximate | one-sided Jacobi (Hestenes), not via AᵀA |
| Low-rank approximation | exact rank in matrix mode | Jacobi SVD (in a Web Worker for pictures); errors checked against A − A_k computed directly |
| Determinants and volume | det three ways (scalar triple product, cofactors, elimination), all exact and compared | the same formulas in doubles, with ≈ |

### Gram–Schmidt stability (§5, "Numerical methods")

The page computes three factorizations of the same matrix in doubles and reports, for each, the loss of
orthogonality max|QᵀQ − I| and the reconstruction error ‖A − QR‖/‖A‖. Both are computed with every entry divided by
the largest entry of A first, so matrices of size 10⁻²⁰⁰ or 10²⁰⁰ give honest relative errors instead of an underflowed
0 or an overflowed NaN (a defect found and fixed during 2D.1). On the Läuchli matrix with ε = 10⁻⁶ (κ₂ ≈ 1.7 × 10⁶):

| Method | Loss of orthogonality | Reconstruction |
|---|---|---|
| Classical Gram–Schmidt | 5.1 × 10⁻⁵ | 0 to the last bit |
| Modified Gram–Schmidt | 6.3 × 10⁻¹¹ | 0 to the last bit |
| Householder QR | 4.4 × 10⁻¹⁶ | 6.4 × 10⁻¹⁷ |

The page shows these next to the rough sizes from the standard error analysis (modified Gram–Schmidt about κ·u,
classical up to about κ²·u, Householder near u) and says that they are rough sizes, not predictions.

### Least squares and conditioning (§6)

The page states κ₂(AᵀA) = κ₂(A)² and, for the learner's data, what solving the normal equations in doubles would have
cost compared with Householder QR (both computed, not estimated). For exact data the page itself solves exactly, so
the comparison is only shown, never used. A rank-deficient fit (for example a parabola through two distinct x values)
is reported as not unique, with the minimum-norm solution and the free directions. Perpendicular (total least
squares) distances are shown as a separate quantity, with their own line through the mean point, so they are not
confused with the vertical residuals that least squares minimizes.

**Defect found during 2D.4 and fixed:** the exact solver called exact row reduction on A itself, which is limited to
8 rows, while the data mode allows 12 points; 9 or more exact points failed. The solver now reads rank, pivot columns
and null space from the n × n matrix AᵀA (in exact arithmetic A·x = 0 exactly when AᵀA·x = 0), so A may have any
number of rows. Covered by a unit test (12 rows: full rank, two equal columns, the zero matrix), a browser test with
12 exact points and the cross-check (fits with up to 12 points). The
solver now also returns the free directions for the zero matrix, as it does for the other rank-deficient cases.

### The SVD (§7)

- Computed by one-sided Jacobi: plane rotations make the columns of A·V orthogonal, and their lengths are the singular
  values. AᵀA is never formed, so small singular values keep their relative accuracy.
- The rank shown for exact input is decided exactly, not from the computed σ.
- Signs follow a stated convention (the largest entry of each v_i is positive). The page says that flipping v_i and
  u_i together gives another valid SVD and that repeated singular values have no unique directions, and it flags
  repeated σ (exactly for exact input, within a tolerance otherwise).
- Checks shown on the page: ‖A − UΣVᵀ‖/‖A‖, ‖UᵀU − I‖ and ‖VᵀV − I‖, scale-safe as above, and the numerical rank
  tolerance with its value.

### Low-rank approximation (§8)

**Defect found during 2D.4 and fixed:** if the learner switched to matrix mode while a picture's SVD was still
running, the late result redrew the picture's numbers into the shared readouts (and the rank slider), so matrix mode
showed the picture's errors. A finished computation is now stored and shown only if its picture is still the one on
screen. The browser test switches mode at once and checks again after the computation has had time to finish.

- The best rank-k approximation A_k keeps the k largest singular values. The page shows the two Eckart–Young–Mirsky
  errors from the formulas (σ_{k+1}, and √(σ_{k+1}² + …)) **and** the same errors computed directly from A − A_k, and
  states how closely they agree (for the built-in picture at k = 8, to about 5 × 10⁻¹⁶). The direct computation is
  the check; the formula is the explanation.
- Storage is stated as k(m + n + 1) numbers against mn, and called "a count of numbers, not a file size".
- Pixels are brightness values from 0 to 1. Values of A_k outside 0 to 1 are clipped **for display only**, and the
  page says so. The error image shows A − A_k around mid-grey, brightened by a stated factor.
- The zero matrix gives A_k = 0 with error 0, k = 0 gives A₀ = 0 with error ‖A‖, and k = min(m, n) reconstructs A;
  the errors never increase with k (all in the cross-check, which also checks the page's own figures, including
  storage, from `lowrankmath.js`).

### Determinants and volume (§9)

det A is computed exactly three ways and the page shows that they agree. The rank decides what the unit cube becomes
(a solid; a flat hexagon, or a parallelogram when two of the nonzero columns are parallel; a segment; or the origin),
and the drawing follows the rank: a flat image is drawn as
its outline (the convex hull of the eight image corners), not as overlapping faces, so the picture and the numbers
cannot disagree.

## 3. Bounds and cancellation (§15)

| Computation | Bound | If slow |
|---|---|---|
| Exact row reduction | 8 × 9 (unchanged) | not reached by the new explorers, which use smaller matrices or AᵀA |
| Square-free parts | primes below 10⁶ | partial results flagged, never unbounded |
| Gram–Schmidt and QR | 4 × 4 | — |
| Least squares | 12 points; geometry mode up to 5 × 3 | — |
| SVD explorer | 3 × 3 | — |
| Low-rank, matrix mode | 4 × 4 | — |
| Low-rank, pictures | longer side at most 128 pixels | SVD in a Web Worker with progress and a Stop button; on the main thread with the same output if workers are unavailable |

## 4. What is not claimed

- The cross-check and the tests are evidence that the implementation is right on the cases tried, not a proof.
- Floating-point results are accurate to the stated checks on the matrices tried; extreme inputs (entries near the
  overflow or underflow limits of doubles) are handled without NaN, but their results are only as accurate as
  double precision allows, and the pages say when that is the case.
- No mathematician has yet reviewed the mathematics by hand (see `verification.md` §6).

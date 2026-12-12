# Numerical stability review (Milestone 2C, brief §3 to §5)

Reviewed and changed on branch `knovay-2.1/milestone-2c`, December 2026. Exact arithmetic is untouched: whenever every
entry is rational (whole numbers, fractions, terminating decimals), Linearia computes with BigInt fractions and every
statement is exact. Everything below is about the **approximate mode**, which a page enters only when an entry is
irrational (cos 30°, √2) and which marks every number with ≈.

## 1. What was wrong with the 2B tolerance

2B decided "zero" in approximate mode with the absolute tolerance `1e-10 × max(1, largest entry)`. That rule is not
scale-aware:

| Matrix | Truth | 2B tolerance said |
|---|---|---|
| [[10¹², 0], [0, 1]] | rank 2 (κ = 10¹²) | rank 1: the 1 was below 10⁻¹⁰ × 10¹² = 100 |
| [[10⁻¹², 0], [0, 10⁻¹²]] | rank 2, a scaled identity, κ = 1 | rank 0: both entries below 10⁻¹⁰ |
| 10⁻¹² × [[1, 2], [3, 4]] | rank 2, κ ≈ 14.9 | rank 0 |
| 10¹² × [[1, 2], [3, 4]] | rank 2 | an error: the elimination multiplier 3 was "zero" next to the tolerance 400, and the step was refused |

Two further defects were found while testing the replacement (both fixed, both have regression tests):

- **Multipliers were compared with an entry tolerance.** A row operation's multiplier is a pure number, but it was
  checked with the matrix's (dimensional) tolerance, so with large entries a valid elimination step threw "Adding 0
  times a row changes nothing". Multipliers are now refused only when exactly 0 (`zeroFactor` in `linalg.js`).
- **Normalized RREF rows were compared with an entry tolerance.** After a pivot row is divided by its pivot, its
  entries are pure numbers, while the other rows keep the matrix's units. With entries near 10¹⁵ the tolerance is
  about 1, and entries of a normalized row were taken for zeros: the RREF of 10¹⁵·A differed from the RREF of A.
  Floating-point row reduction now scales the matrix by a power of two to largest entry about 1 (exact, and the
  tolerance scales with it), reduces, and scales back the rows still in the matrix's units (`rowReduceFloat`).
  RREF(10^e·A) now matches RREF(A) to about 10⁻¹⁴ for e = −12, 12 and 15 (`benchmarks/numerics-table.md`).

## 2. The replacement

- **Numerical rank from singular values.** `numeric.js` computes singular values (a closed form for 2 × 2, `svd2`,
  with σ_min = |det|/σ_max so it keeps relative accuracy; one-sided Jacobi with power-of-two scaling for larger
  matrices). The **estimated numerical rank** counts σᵢ above the standard tolerance `max(m, n) · ε · σ_max`
  (ε = 2⁻⁵²). Multiplying a matrix by any nonzero scale changes nothing.
- **The field's tolerance follows the matrix** (`approxFor(M)`): the same tolerance is used for elimination, and
  the field carries the singular values, rank and condition number for the pages.
- **Conditioning, separately from rank.** κ = σ_max/σ_min, with teaching levels: well conditioned (κ under 10),
  moderate (under 1000), ill conditioned (under 10⁸), severely ill conditioned (10⁸ or more), and numerically
  singular when κ ≥ 1/(n·ε) or σ_min is at the tolerance. Digits at risk ≈ log₁₀ κ.
- **Words the pages use.** "Exact rank" only for exact input. For approximate input: "estimated numerical rank",
  "numerically singular at this precision", "ill conditioned". A matrix is never called mathematically singular
  because a pivot fell below a tolerance: the flagship says that double-precision arithmetic "cannot tell this
  matrix from a singular one" and that this "does not prove A is singular"; when the input is rational it simply
  computes exactly.
- **No arbitrary-precision floats.** Not needed: rational input is already exact, and for irrational input the
  question is conditioning, which more digits would hide rather than explain.

## 3. The test matrices of the brief

Produced by `node tools/verify/la2c-numerics-table.mjs` (`benchmarks/numerics-table.md`):

| Matrix | Truth | 2B rank | 2C numerical rank | σ_max | σ_min | κ | Level |
|---|---|---|---|---|---|---|---|
| [[1e12, 0], [0, 1]] | rank 2 | 1 | 2 | 10¹² | 1 | 10¹² | severe |
| [[1, 0], [0, 1e-8]] | rank 2 | 2 | 2 | 1 | 10⁻⁸ | 10⁸ | severe |
| [[1e-12, 0], [0, 1e-12]] | rank 2, κ = 1 | 0 | 2 | 10⁻¹² | 10⁻¹² | 1 | well |
| 10⁻¹² × [[1, 2], [3, 4]] | rank 2 | 0 | 2 | 5.46 × 10⁻¹² | 3.66 × 10⁻¹³ | 14.9 | moderate |
| 10¹² × [[1, 2], [3, 4]] | rank 2 | error | 2 | 5.46 × 10¹² | 3.66 × 10¹¹ | 14.9 | moderate |
| [[1e8, 1], [1, 1e-8]] (mixed magnitudes) | singular (det 1 − 1) | 1 | 1 | 10⁸ | 0 | ∞ | singular |
| [[1e6, 2], [3, 1e-6]] (mixed magnitudes) | det −5, rank 2 | 1 | 2 | 10⁶ | 5 × 10⁻⁶ | 2 × 10¹¹ | severe |
| [[1, 2], [1, 2 + 1e-9]] (nearly dependent rows) | rank 2 | 2 | 2 | 3.16 | 3.16 × 10⁻¹⁰ | 10¹⁰ | severe |
| [[1, 2], [1, 2 + 1e-15]] | stored as a double, 2 + 10⁻¹⁵ is rounded to 2 + 8.88 × 10⁻¹⁶: still different from 2, but below the rank tolerance | 1 | 1 | 3.16 | 3.1 × 10⁻¹⁶ | 10¹⁶ | numerically singular |
| [[1, 2], [2, 4]] (exactly singular) | rank 1 | 1 | 1 | 5 | 0 | ∞ | singular |
| [[cos 30°, 1/2], [√3, 1]] (approximately entered, exactly singular) | rank 1 | 1 | 1 | 2.24 | 5 × 10⁻¹⁷ | 4.5 × 10¹⁶ | numerically singular |
| Hilbert 5 × 5 as decimals | rank 5 | 5 | 5 | 1.57 | 3.29 × 10⁻⁶ | 4.8 × 10⁵ | ill |
| Hilbert 8 × 8 as decimals | rank 8 | 8 | 8 | 1.70 | 1.11 × 10⁻¹⁰ | 1.5 × 10¹⁰ | severe |

When the same matrices are typed exactly ("1e12", "1/100000000", "2000000001/1000000000"), the exact engine gives
rank 2 and the exact determinant every time. The case [[1, 2], [1, 2 + 10⁻¹⁵]] shows the limits of finite precision.
*(Corrected in Milestone 2D: this paragraph first said the 10⁻¹⁵ was "lost".)* The number is not lost: it is
**rounded**. Doubles near 2 are 2⁻⁵¹ ≈ 4.44 × 10⁻¹⁶ apart, so 2 + 10⁻¹⁵ is stored as the nearest double,
2 + 2·2⁻⁵¹ = 2.000000000000000888…, which is distinguishable from 2. The perturbation is now 8.88 × 10⁻¹⁶ instead of
10⁻¹⁵, an 11 % error in the part that matters (a **loss of significance**). Computing det A = 1·(2 + δ) − 2·1 then
subtracts two nearly equal numbers (**cancellation**), which is exact here but exposes the earlier rounding: the
stored matrix has det 8.88 × 10⁻¹⁶, not 10⁻¹⁵. Its smallest singular value, 3.1 × 10⁻¹⁶, is below the rank tolerance
2·ε·σ_max ≈ 1.4 × 10⁻¹⁵, so at double precision the page cannot tell this matrix from a singular one and says
"numerically singular", which is a statement about precision, not about the matrix. (**Underflow**, the fourth
effect, is different again, and plays no part here. *(Corrected in the Knovay 2.1 release review.)* The smallest
positive **normal** double is 2⁻¹⁰²² ≈ 2.2 × 10⁻³⁰⁸. Below it come the **subnormal** doubles, evenly spaced multiples of
2⁻¹⁰⁷⁴ with fewer significant bits the smaller they are (gradual underflow). The smallest positive **representable**
double is 2⁻¹⁰⁷⁴ ≈ 4.9 × 10⁻³²⁴. A positive value smaller than that does not always become 0: rounding to nearest
sends anything above half of 2⁻¹⁰⁷⁴ up to 2⁻¹⁰⁷⁴, and only values at most half of it **round to zero** (exactly half
is a tie, which goes to the even neighbour, 0).) Typed as the exact fraction 2000000000000001/1000000000000000, the
matrix is exactly rank 2.

## 4. Near-singular detection on the flagship (§4)

The flagship's readouts now include **Stretching** (σ_max, σ_min, the directions stretched most and least, and the
ratio σ_min/σ_max, "how much the most-squeezed direction is compressed relative to the least") and **Conditioning**
(κ, its level, and "a nonzero determinant guarantees an inverse exists; it does not say how sensitive that inverse
is"). Two situations are told apart on the page:

- **Grid crowding** (the transformed grid looks dense because |det A| is small) is a drawing effect, reported as such;
  a scaling by 1/1000 crowds the grid but has κ = 1.
- **Ill conditioning** (κ large) is a property of the matrix: a new preset, "Ill-conditioned, perpendicular columns"
  ([[1, 0], [0, 1/1000]], κ = 1000), shows a matrix whose columns are perpendicular yet which is ill conditioned, and
  "Nearly singular" ([[1, 1], [1, 21/20]], det = 1/20) shows the classic nearly dependent case.

A new section of the flagship's explanation, "Invertible is not the same as well conditioned", explains the
difference with these examples.

## 5. Exact values that must be drawn (§5)

`Q.toNumber()` was rewritten. The old conversion divided `Number(numerator)` by `Number(denominator)`, which gives
Infinity/Infinity = NaN for large numbers with a finite ratio, and 0 for values in the subnormal range. The new
conversion keeps 64 bits of the quotient and scales by a power of two (`ldexp`):

| Exact value | Old conversion | 2C |
|---|---|---|
| (10⁴⁰⁰ + 1) / 10³⁹⁹ | NaN | 10 |
| (2¹¹⁰⁰ + 1) / 2¹⁰⁹⁹ | NaN | 2 |
| 1 / 10³²⁰ (subnormal) | 0 | 1 × 10⁻³²⁰ |
| 1 / 10⁴⁰⁰ (less than half of the smallest positive double) | 0 | 0 |
| −10⁴⁰⁰ (beyond the largest double) | −∞ | −∞ |

The exact value is always what the readouts show; only the drawing uses the double. When a point cannot be drawn
(off screen, or beyond the double range), the flagship says so ("… lies outside the drawing; zoom out to see more",
or "too far out to show at any zoom", and "the numbers on the right are exact") instead of drawing a clipped or
wrong point, and the grid drawing is bounded: when the image grid lines would be too close together to draw, it
says so and draws only the images of the axes, instead of looping over billions of lines. `approxText` now prints small and large approximate values in
scientific notation (≈ 1.23 × 10⁻⁸) instead of "≈0", and only an exact 0 prints as 0; screen readers hear "times 10
to the power minus 8".

Two more defects of the same kind were found by the 2C benchmarks and fixed:

- `isqrt` (exact integer square root, used to find rational and Q(√f) eigenvalues) started Newton's method from a
  floating-point estimate; for 40-character entries that estimate could fall below the root and the final unit-step
  correction ran practically forever, **freezing the eigenvalue page**. It now starts above the root (2^⌈bits/2⌉),
  from where the iteration decreases to ⌊√n⌋ (regression test: 400 random numbers up to 1500 bits, and eig2 with
  40-character entries in well under a second; browser test: a 40-character link finishes at once).
- Approximations of q·√f used `Math.sqrt(Number(f))`, which overflows for very large f; `sqrtNum` shifts out an even
  number of bits first.

## 6. Size limits and the inverse (§5)

The engine accepts at most 8 rows and 9 columns (`SIZE`), so an 8 × 8 system with its right-hand side fits. An
inverse row-reduces the augmented matrix [A | I], which is n × 2n: the inverse routine passes its own column limit,
and a unit test checks that the 8 × 8 Hilbert inverse is computed exactly and that a 9 × 9 matrix is refused with
`LimitError` rather than a wrong answer. Pages accept smaller sizes (2 × 2 on the flagship, eigenvalue and
composition pages; up to 4 × 5 on the subspaces page; 6 × 7 in row reduction).

## 7. What is not claimed

- The numerical rank is an estimate at double precision; the pages say so. Only exact input gives exact rank.
- Condition levels are teaching thresholds, not standards.
- The Python cross-check (`verification.md`) verifies exact results; approximate results are checked against
  tolerances, which is evidence, not proof.

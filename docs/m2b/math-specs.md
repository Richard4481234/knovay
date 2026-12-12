# Mathematical specification: Linear Algebra Lab, first three explorers (Milestone 2B)

What the code computes, how, and with which conventions. File names are under `assets/kv/la/` unless stated.

## 1. Numbers: exact rationals and labelled approximations

### Exact rationals (`rational.js`, class `Q`)

- A number is a pair of JavaScript `BigInt`s `n/d` with `d > 0` and `gcd(|n|, d) = 1`, kept reduced after every
  operation. Zero is `0/1`. So equality is equality of the pairs, and "= 0" is a test, not a tolerance.
- Operations: `add sub mul div neg inv pow` (integer powers), `cmp sign abs isZero isOne isInteger`,
  `toNumber` (nearest double, only for drawing), `toString` (U+2212 minus), `toExactDecimal` (a terminating
  decimal when the denominator has only the factors 2 and 5, otherwise nothing).
- Division by zero throws; the pages never divide by a value they have not tested.

### Reading what people type

- `parseRational`: integers, fractions (`3/-4`), decimals (`0.25` is read as exactly 1/4) and exponents (`1.5e3`).
- `parseExact`: an expression evaluator for `+ − × ÷ ^` (integer powers), parentheses and implicit
  multiplication, all in exact arithmetic (`(1/2)^3 − 2(3/4)` gives −11/8 exactly).
- Anything with letters, `√`, `π` or a degree sign is **not** treated as exact: `parseExact` refuses it with a flag
  that says the input is not rational, and the explorers' entry fields then read it with the existing approximate
  expression reader (`assets/kv/learn/expr.js`, the one the lessons use). Degrees (`30°`) become `30·π/180`.

### Limits (`LIMITS`)

| Limit | Value | What happens past it |
|---|---|---|
| Digits in one typed number (each part) | 30 | refused with a message |
| Exponent in a typed number | ±30 | refused |
| Size of any intermediate numerator or denominator | 4096 bits | `LimitError`; the page says the numbers got too large and keeps the last good state |
| Expression length / nesting / power | 120 characters / 12 levels / 12 | refused |
| Matrix size accepted by the engine (`SIZE`) | 8 rows × 9 columns | `RangeError` |
| Matrix size in the row-reduction editor | 6 × 7 | the size menus stop there |

The size check runs on every result, by comparing magnitudes with a cached 2^4096 rather than counting bits.

### Approximate numbers

`linalg.js` is written once, over a *field* object: `EXACT` (the rationals above) or `approx(tol)` (doubles with
a zero tolerance, partial pivoting). `approxFor(M)` sets `tol = 1e-10 × max(1, largest |entry|)` *(superseded in Milestone 2C, which found this misclassifies matrices with entries of very different sizes; see `docs/m2c/numerics.md`)*. Every result
carries `exact: true/false`.

A page computes exactly whenever every entry is exact, and switches the whole computation to the approximate
field as soon as one entry is not (for example `cos(30°)`). In that mode every displayed number is prefixed with ≈
(`approxText` in `ui.js` always adds it, including "≈0"), the page shows a notice, and every "zero" statement says
"within rounding". Mixed displays, with some numbers exact and some approximate in one computation, do not occur.

## 2. The engine (`linalg.js`)

| Area | Functions | Method |
|---|---|---|
| Vectors | `vadd vsub vscale dot cross combination isZeroVector` | definitions |
| Matrices | `madd mscale mmul mvec transpose identity zeros fromColumns col meq` | definitions (triple loop for products) |
| Row operations | `validOp applyOp inverseOp elementary lead` | swap Rᵢ ↔ Rⱼ; Rᵢ → c·Rᵢ (c ≠ 0); Rᵢ → Rᵢ + c·Rⱼ (i ≠ j) |
| Elimination | `rowReduce(F, M, {mode, cols, colName})`, `rref`, `ref` | Gauss–Jordan; the first nonzero entry as pivot (exact) or the largest (approximate); every step recorded with its reason and the matrix after it |
| Forms | `echelonCheck`, `isREF`, `isRREF` | the textbook conditions, with a plain-language list of what fails |
| Numbers from a matrix | `rank`, `det`, `inverse` | rank = pivots of an echelon form; det by elimination (swap flips the sign, scaling by c multiplies by c, adding a multiple changes nothing; then the diagonal product); inverse by reducing [A | I] |
| Spaces | `nullspace`, `colspace`, `rowspace`, `independence`, `basisFrom` | null space from the RREF's free columns; column space = the pivot columns of the **original** matrix; row space = nonzero rows of the RREF; independence = rank equals the number of vectors, with a dependency found from the null space |
| Systems | `solve(F, A, b)` | reduce [A | b]; `none` if a row reads 0 = nonzero; otherwise a particular solution (free variables 0) plus a null-space basis; `unique` when there are no free variables |
| 2 × 2 | `describe2x2(F, A)` | det, rank, invertible, orientation (sign of det), inverse, kernel and image bases |

### Conventions decided during review

- **The RREF of an augmented matrix [A | b] is the RREF of the whole matrix.** For a consistent system no pivot
  falls in the last column, and the result is the same as reducing the coefficient part only. For an inconsistent
  one the last column is a pivot column: the contradictory row becomes `0 … 0 | 1` and the rest of the last column
  is cleared. This is the definition in the common textbooks and what MATLAB's and SymPy's `rref` compute. (The first
  build reduced only the coefficient part and called the result RREF in the inconsistent case; that was corrected
  before this report, and a test now checks the fixed example and 300 random systems.) Rank, pivot columns and free
  variables are read from the coefficient part, which is valid because the first columns of rref([A | b]) are
  exactly rref(A) (tested).
- The column space is spanned by the pivot columns of the starting matrix, not of its RREF. Row operations keep the
  row space and the null space; they *can* change the column space, though they do not in every example (for
  instance, never when the rows are independent). The row-reduction page checks which happened, with the matrix's
  own numbers ("Kept" and "Can change"). *(Wording corrected in Milestone 2C.)*
- Multiplying a row by 0 is refused (`validOp`), with the reason: it cannot be undone, so it would change the
  solutions.

## 3. Explorer 1: Matrix transformations (flagship, `transform.js`)

- **Model.** A = [a b; c d] sends x to A·x. Its columns are A·î = (a, c) and A·ĵ = (b, d); the page draws them as the
  two arrows, and dragging an arrow tip edits that column.
- **Shown at once:** the transformed grid, the shape before and after, the column arrows, an optional vector v and
  A·v, the matrix, A·v written out as x·(column 1) + y·(column 2), and the facts: det A = ad − bc, area factor
  |det A| with the shape's area before and after, orientation (kept if det > 0, reversed if det < 0, lost if 0),
  rank, invertibility with A⁻¹ when it exists, kernel, image, one-to-one and onto.
- **Shapes and exact areas.** Unit square (area 1); the letter F, a polygon with exact area 39/20 by the shoelace
  formula, chosen because it has no symmetry, so reflections and rotations are visible; the unit circle (area π),
  whose image is reported as an ellipse of area |det A|·π, with |det A| exact (the circle itself is drawn as a
  many-sided polyline).
- **Presets:** identity, rotation by 90°, reflections in the x-axis and in y = x, scaling by 2, stretch of x by 3,
  shear [1 1; 0 1], projections onto the x-axis and onto y = x, a rank-1 matrix [1 2; 2 4], the zero matrix, and
  a nearly singular matrix [1 1; 1 21/20] (det = 1/20). "Rotate by θ" gives exact entries for multiples of 90° and
  the text `cos(θ°)`, `sin(θ°)` otherwise, which switches the page to approximate mode.
- **Singular matrices are drawn as what they are.** When det = 0 the image of the grid is drawn as the image line
  (rank 1) or the single point 0 (rank 0), not as a grid of overlapping lines; the kernel is drawn as a dashed line
  and labelled "lands on 0". The area readout says the shape becomes a flat shape of area 0.
- **Nearly singular matrices.** When the columns are invertible but within about 3° of each other
  (|det A| / (|col₁|·|col₂|) = sin of the angle between them < 0.05), the page says "Nearly singular", gives the
  angle and the exact determinant, and states that A is still invertible. If the image grid lines would be closer
  than the drawing can separate, only every m-th line is drawn (at most 70 per family) and the page says which.
  The animation (1 − t)·I + t·A is a straight-line slide of each point, which the page states; with reduced motion
  it jumps to the end.
- **Why the columns, why det 0 loses a dimension.** The page's "Why it works" section explains, without
  JavaScript: A·(x, y) = x·(column 1) + y·(column 2) because a matrix respects combinations, so the grid follows the
  two arrows; the unit square lands on the parallelogram of the columns, of area |ad − bc|, and every area scales by
  the same factor; a negative determinant reverses orientation (the F is mirrored); det 0 exactly when the columns
  lie on one line, so every A·x lies on that line; the kernel is a whole line (the whole plane for the zero matrix) and A cannot be undone;
  one-to-one, onto and invertible coincide for a square matrix, with A⁻¹ = (1/det A)·[d −b; −c a]. A last part
  says what the drawing can and cannot show (exact versus approximate, nearly singular, the straight-line
  animation). The guided lesson adds the area derivation from the picture.

## 4. Explorer 2: Vectors, span and linear combinations (`span.js`)

- **2D:** vectors u, v and optionally w with exact weights a, b, c. The combination a·u + b·v (+ c·w) is drawn tip to
  tail, with the sum. The span is shaded: the whole plane (rank 2), a line (rank 1) or the point 0. Optional
  lattice of whole-number combinations, and a target T with "Solve for the weights", which solves
  [u v]·(a, b) = T exactly and says when no weights exist (T off the line) or when infinitely many do.
- **3D:** two or three vectors in ℝ³ with an orthographic view you can turn by dragging or with the arrow keys.
  Span: the plane through 0 (drawn as a parallelogram patch with the equation n·x = 0, n the integer normal
  u × v divided by its gcd), a line, or all of space. Independence is decided exactly by rank; when dependent, the
  page writes the dependency (for example "w = u + v").
- **Facts:** independent or not (with the dependency), the span, a basis, the dimension, and the matrix with the
  vectors as columns, with a link that opens it in the row-reduction explorer (`#matrix=…`).
- Depth in a flat projection is hard to judge, so the 3D view is always accompanied by the exact numbers.

## 5. Explorer 3: Gaussian elimination and RREF (`rref.js`)

- **Input:** a matrix up to 6 × 7 with 0–3 right-hand-side columns (none: just a matrix; one: a system A·x = b;
  three: [A | I] for an inverse). Presets: one solution, infinitely many, no solution, a null space, an inverse,
  and decimals (kept exact).
- **The learner does the operations** (swap, multiply by a nonzero number, add a multiple of another row), each
  checked by `validOp`, with undo, redo and start over. Each step is explained: why it keeps the solutions, what it
  did (an entry made zero, a leading 1), and its inverse operation.
- **Optional help:** "Suggest a next step" (one Gauss–Jordan step with its reason) and "Finish automatically";
  these steps are tagged "suggested" or "automatic" in the list, and never count for the investigations.
- **Readings, always from the current matrix:** echelon and reduced echelon checks with what fails, pivots and
  leading entries highlighted, rank of the coefficient part, pivot columns, free variables, and:
  - systems: no solution (a row 0 = nonzero, visible in any form, with the rank comparison; in echelon form this is
    a pivot in the right-hand column), exactly one solution, or infinitely many, written parametrically and in
    vector form, with the dimension of the solution set;
  - plain matrices: null space, column space, row space, and rank + nullity = number of columns;
  - [A | I]: A⁻¹ once the left block is I, or "no inverse" when a zero row appears on the left.
- **Elementary operations vs row equivalence vs the transformation.** "Row operations versus the transformation"
  shows E (the product of the elementary matrices so far, with det E ≠ 0, so the current matrix is E·A), and
  states with the matrix's own numbers what is kept (solutions, null space, row space, rank; checked by applying the
  current matrix to the starting null-space vectors) and what changes (the column space and the map x ↦ A·x,
  checked on e₁).

## 6. The guided lesson "Matrices as transformations of the plane"

`content/lessons/matrices-as-transformations.json`, eight stages, about 35 minutes, Intermediate. The lesson's
simulation `matrix2` uses `models.matrix2()`, which rounds the entries to tenths and passes them to the lab's exact
engine, so the determinant, rank and orientation it checks are exact fractions (det of entries in tenths is a
multiple of 1/100). The facts the lesson relies on (the area factor equals |det A|, the sign gives orientation, det 0
flattens) are properties of the engine that `tests/unit/la-engine.test.mjs` checks against the shoelace formula and
the definitions; the content tests check that no experiment task is already complete before the learner acts,
that every control the lesson sets exists, and that the page is generated. The mastery check draws 4 of 7 question
templates with new numbers each time; 3 correct pass.

## 7. What is not claimed

- The engine is tested, not formally verified (see verification.md). Exact arithmetic removes rounding error, not
  programming error.
- The approximate mode uses ordinary floating point with partial pivoting and a scale-relative tolerance. It is
  adequate for the small, well-scaled matrices typed here; it is not a robust numerical linear algebra library,
  and the pages say "within rounding" rather than claiming exact zeros.
- The 3D view is a projection; it can make a line look like a point or a plane look like a line from some
  directions. The numbers decide, and the page says so.

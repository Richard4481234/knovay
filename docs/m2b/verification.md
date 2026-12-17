# Verification: Linear Algebra Lab (Milestone 2B)

What was checked, how, and what the checks do and do not show. Run everything with `npm test` (unit and content)
and `npx playwright test` (browser); the commands for the accessibility and performance runs are in
accessibility.md and benchmarks.md.

## 1. Independent checks of the engine (`tests/unit/la-engine.test.mjs`, 13 tests)

Each check compares the engine with a method that shares none of its code. Random cases come from a seeded
generator (seed 20261211), so every run checks the same cases and any failure can be replayed.

| Property | Reference method | Cases |
|---|---|---|
| Rational arithmetic: field laws, reduced form, sign of the denominator | a separate fraction implementation (BigInt pairs, recursive gcd) and floating point | 3000 random cases, plus edge cases |
| Typed input: integers, fractions, decimals, exponents, exact expressions; refusal of irrational input and of oversized numbers | hand-written expected values | fixed list |
| Vector identities (commutativity, distributivity, dot and cross product rules) and matrix products | a direct triple loop; (AB)C = A(BC), (AB)ᵀ = BᵀAᵀ | 300 random cases, sizes up to 4 |
| Determinants | the Leibniz formula (sum over all permutations); det(AB) = det A·det B; det Aᵀ = det A | 400 random matrices up to 5 × 5 |
| Rank | the size of the largest nonzero minor; rank A = rank Aᵀ; rank + nullity = number of columns | 250 random matrices up to 4 × 5, including low-rank products |
| RREF | the shape conditions; replaying the recorded steps reproduces it; E·A = R for the elementary matrices; **uniqueness**: rref(P·A) = rref(A) for random invertible P | 300 random matrices up to 5 × 6 |
| Inverses | A·A⁻¹ = A⁻¹·A = I exactly; an inverse exists exactly when det A ≠ 0 | 300 random square matrices up to 5 × 5, including singular ones |
| Null, column and row spaces; independence; bases | A·v = 0 for each null-space vector and the right dimension; column-space vectors are columns of A; dependency vectors combine to 0 | 250 random cases |
| Systems | Cramer's rule when det A ≠ 0; consistent exactly when rank A = rank [A | b]; every particular solution plus any multiple of a null-space vector solves the system | 400 random systems, all three outcomes seen more than 20 times |
| Augmented RREF | the worked "No solution" example by hand; the last column of rref([A | b]) is a pivot column exactly when the system has no solution; the coefficient part of rref([A | b]) is rref(A); consistent systems reduce the same whether or not the last column may hold a pivot | 300 random systems |
| 2 × 2 maps | the shoelace area of the image of a polygon equals det A × its area (sign included); kernel and image against the definitions | 500 random matrices, about a quarter of them built singular |
| Approximate mode | agrees with exact arithmetic to within its tolerance on random matrices; results carry `exact: false` | 200 random matrices up to 4 × 5 |
| Degenerate and limit cases | zero matrix, 1 × 1, a zero row or column, repeated rows; the 6 × 6 Hilbert determinant 1/186313420339200000; a deliberately small size limit raises `LimitError` instead of returning a wrong value | fixed |

`tests/unit/la-ui.test.mjs` (2 tests): typed entries are exact when rational and approximate only where a page
allows functions; exact values print exactly (fractions, U+2212 minus); approximate values always print with ≈,
even when they look whole ("≈1", "≈0").

`tests/content/la-lab.test.mjs` (5 tests): the three explorers are in the registry under the available linear
algebra subject and counted like other simulations; the lab says it is not complete; each page has its canonical
URL, structured data, its script as a module and no inline scripts; navigation, homepage, sitemap and the lesson
link the lab; the shared lab strip in GeoProof, Physica and Calculo is unchanged.

`tests/unit/learn-framework.test.mjs` gained assertions for the matrix notation in lesson mathematics (grid in
row order, spoken reading, escaping kept, malformed input left as text).

## 2. The pictures, the equations and the numbers agree (`tests/e2e/linear-algebra.spec.mjs`, 14 tests)

These run in Chrome on the built pages and read what is actually drawn.

- **Flagship.** For five matrices (including fractions and a reflection), the drawn tips of the two column arrows
  are converted back from screen coordinates and must match the matrix columns within 0.02; the drawn image of the
  unit square, measured with the shoelace formula, must match det A (signed) within 0.03; the determinant shown
  must be the exact value; the orientation shown must match the sign. The inverse shown must be exact.
- **Singular, nearly singular, approximate.** A rank-1 matrix draws one image line and a kernel line and says
  det 0 and rank 1; the zero matrix says everything lands on 0; the nearly singular preset shows the warning and
  the exact det 1/20 and says it is invertible; `cos(30°)` entries switch the page to approximate mode, every
  number carries ≈, and nothing claims to be exact.
- **Keyboard.** The column tips move with the arrow keys (one step of the chosen snap); investigations complete
  only from the learner's own changes, never from presets.
- **Span.** The drawn combination tip equals a·u + b·v (checked against (7/2, 1/2)); dependent vectors give the
  dependency, a line and dimension 1; targets are reached exactly. In 3D: a plane with its equation
  (x − 2y − z = 0 for the flat example), a line, all of space; the view turns from the keyboard.
- **Row reduction.** Learner operations, undo and redo, echelon checks with their reasons, a contradiction; the
  automatic steps reach the engine's RREF and do not count as the learner's; the "No solution" example finishes
  as the textbook RREF of [A | b] (last row 0 0 0 | 1, its pivot in the b column, highlighted); a matrix passed in
  the address (`#matrix=…`) loads.
- **Every screen.** No sideways scrolling at 412, 390, 360 and 320 px on any lab page, and the default examples fit
  inside their own boxes; axe on desktop and phone in light and dark; reduced motion.

## 3. Results

| Suite | Result |
|---|---|
| `npm test` (unit and content, whole site) | 133 passed, 0 failed (21 new for 2B) |
| `npx playwright test` (desktop, tablet, phone) | see README for the final run on the pushed branch |
| `node tools/build.mjs --verify` | registry ok: 254 items, 243 counted; lab explorers 3; lessons 4; generated files up to date |
| `npm run nav:check` | 185 lab pages and 5 switchers, 0 problems |
| `npm run scan:secrets` | 0 possible secrets |
| Links on the new and changed pages | 955 links followed to files on disk, 0 broken |

## 4. Problems found by these checks and fixed before this report

- The approximate determinant of a rotation printed "1" without ≈. Now every approximate value carries ≈.
- The F's area was computed in floating point; it is now exact (39/20).
- The singular preset's kernel contained the default vector v, so A·v was 0 and the picture was confusing; the
  preset is now [1 2; 2 4].
- Inconsistency was detected only in echelon form; a row 0 = nonzero is now recognised in any form.
- **The RREF of an inconsistent augmented system was wrong by the textbook definition** (the first build stopped
  at the coefficient part and labelled that RREF). Fixed; see math-specs.md §2, with the new tests above.
- The approximate path and `cos(30°)` input, the hidden handle when a value is not finite (a console error
  "translate(NaN NaN)"), SVG elements that ignored `.hidden`, a wide displayed formula on phones (516 px), a
  right-hand entry that overflowed its cell on phones, and the current-matrix table on a 320 px phone.

## 5. What this does not show

- **No formal proof.** These are tests: independent methods on many seeded random cases and chosen edge cases.
  They make errors unlikely in what they cover; they do not prove the code correct.
- The browser geometry checks use five matrices and tolerances of 0.02 to 0.03 in plane units; they would not catch
  an error smaller than that, or one that appears only for other matrices.
- The approximate mode is checked against exact arithmetic on small, well-scaled matrices only.
- Teaching value is untested: no learner or teacher has used the lab or the lesson.

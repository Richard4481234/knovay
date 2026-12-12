# Mathematical specification: Linearia, Milestone 2C

Extends `docs/m2b/math-specs.md` (numbers, engine, the first three explorers), which still applies. Numerical
questions are in `numerics.md`. Every statement below is about **exact** arithmetic unless it says "approximate";
approximate values are always shown with ≈.

## 1. New engine modules (`assets/kv/la/`)

| Module | Exports | What it computes |
|---|---|---|
| `numeric.js` | `EPS`, `svd2`, `singularValues`, `rankTol`, `numericFacts`, `conditioning`, `sci` | singular values (closed form for 2 × 2, one-sided Jacobi otherwise), numerical rank, κ and its level, scientific formatting |
| `spaces.js` | `fourSubspaces`, `project`, `dot`, `basisMatrix`, `coordinates`, `inBasis`, `power` | the four fundamental subspaces with bases and relations; orthogonal splitting; change of basis; matrix powers |
| `eig2.js` | `eig2`, `diagonalize`, `isqrt`, `squareSplit`, `sqrtQ`, `sqrtNum`, `symText`, `realRoots`, `residual` | 2 × 2 eigenvalues: exact rational, exact symbolic in Q(√f), complex, or approximate; eigenspaces; multiplicities; diagonalization |
| `space3.js` | `createSpace`, `CAMERAS` | the turnable 3D view (orthographic, painter's order, depth fade, labelled axes, camera presets) |
| `share.js` | `readHash`, `decodeMatrix`, `decodeVector`, `encodeMatrix`, `encodeVector`, `link`, `URL_LIMITS` | validated links between explorers |
| `shapes.js` | `F_SHAPE`, `SQUARE`, `CIRCLE`, `apply`, `lerpI`, `mul2` | the shared letter F and helpers |

### fourSubspaces(F, A) for an m × n matrix

- R = RREF(A), pivots p₁ < … < p_r, rank r.
- **Row space** (in ℝⁿ): the nonzero rows of R. **Column space** (in ℝᵐ): columns p₁, …, p_r of **A** (not of R,
  because row operations can change the column space). **Null space** (in ℝⁿ): one vector per free column, read
  from R. **Left null space** (in ℝᵐ): the null space of Aᵀ.
- Dimensions r, n − r, r, m − r; `columnRelations` express each free column of A as a combination of pivot columns
  (the coefficients are the entries of R), `rowRelations` the same for rows.
- `project(F, basis, x)` splits x = x_∥ + x_⊥ with x_∥ in span(basis), by solving the Gram system (Bᵀ B) c = Bᵀ x
  exactly. On the subspaces page, x ∈ ℝⁿ splits into a row-space part and a null-space part (they are orthogonal
  complements), and y ∈ ℝᵐ into column-space and left-null-space parts.

### eig2(F, A) for A = [[a, b], [c, d]]

- Characteristic polynomial λ² − tλ + D with t = a + d and D = ad − bc; discriminant Δ = (a − d)² + 4bc (the same
  as t² − 4D, but without the cancellation of t² − 4D when the eigenvalues are close).
- **Exact input.** Δ > 0: if Δ is the square of a rational, two rational eigenvalues (t ± √Δ)/2; otherwise
  √Δ = s√f with f square-free (`squareSplit`: trial division by the primes below 2000, then a perfect-square test of
  the cofactor, so f is free of small square factors and is not itself a square), and the eigenvalues are
  t/2 ± (s/2)√f, shown symbolically, for example "(3 ± √5)/2", with a labelled approximation. Eigenvectors are
  exact in Q(√f): (b, λ − a) when b ≠ 0, else (λ − d, c). Δ = 0: one repeated eigenvalue t/2; the eigenspace is
  the null space of A − (t/2)I, of dimension 2 (A = (t/2)I) or 1 (a defective matrix). Δ < 0: two complex
  eigenvalues t/2 ± (√−Δ/2)i (symbolic when √−Δ is irrational), **no real eigenvector**, nothing drawn as one.
- **A rational matrix need not have rational eigenvalues**: the page says "Irrational" or "Complex" and never
  rounds a symbolic value into a fraction.
- **Approximate input.** The roots come from `realRoots(t, D, Δ)`: the root of larger size, (t + sign(t)·√Δ)/2,
  is computed directly and the other as D divided by it (Vieta), which avoids the cancellation in (t − √Δ)/2 when t
  is large and √Δ is close to it. Δ is treated as 0 when |Δ| ≤ 16ε·((a − d)² + 4|bc|); the page
  then says that "at this precision a repeated eigenvalue cannot be told from two very close ones". Each
  approximate eigenvector is reported with its scale-aware residual ‖Av − λv‖ / ((‖A‖_F + |λ|)·‖v‖).
- **Multiplicities**: algebraic 1 + 1 (distinct or complex) or 2 (repeated); geometric = dimension of each real
  eigenspace. **Diagonalizable over ℝ** exactly when there are two independent real eigenvectors (distinct real
  eigenvalues, or A = λI); **defective** when Δ = 0 and A ≠ λI; complex eigenvalues are diagonalizable over ℂ only.
- `diagonalize(F, A)` returns P (eigenvectors as columns), D and P⁻¹, exactly when the eigenvalues are rational,
  approximately when they are irrational (labelled), and refuses with the reason ("complex" or "defective")
  otherwise.

### Change of basis

For a basis B = (b₁, b₂) with P = [b₁ b₂]: [v]_B = P⁻¹v (`coordinates`) and [A]_B = P⁻¹AP (`inBasis`). A dependent
pair is refused (`basisMatrix` throws "dependent"), never inverted. `power(F, A, k)` computes Aᵏ by repeated
squaring; with a diagonalization Aᵏ = P Dᵏ P⁻¹ is shown next to it as a check.

## 2. Explorer 4: The four fundamental subspaces (`four.js`)

- Input: any m × n matrix up to **4 × 5**, typed exact entries (whole numbers, fractions, decimals). *(Corrected in
  Milestone 2D: this line first said approximate entries were accepted; the page accepts exact entries only.)* Presets: rank-deficient
  3 × 3 (default), rank 1, tall (full column rank), wide (full row rank), invertible, zero, a 2 × 2 that flattens
  the plane, rank 4 (4 × 5).
- Shown: A, its RREF with pivots marked, rank and nullity, a basis and the dimension of each subspace, the
  equations that define each one, the domain ℝⁿ and codomain ℝᵐ, "kernel" and "image" as other names.
- **Views**: ℝ² drawn flat, ℝ³ drawn in the turnable 3D view, ℝ¹ and ℝ⁴ and up shown **algebraically** (no flat
  picture pretends to show four dimensions). The camera is chosen so that no line points straight at the viewer.
- **Orthogonality checks**: the learner chooses one vector from each of a pair of subspaces (row with null, column
  with left null) and the page computes the dot product exactly (always 0). x is split into its row-space and
  null-space parts, y into column-space and left-null-space parts, with a right-angle mark.
- **Why pivot columns of A, but rows of R**: shown for the current matrix, with each free column of A written as
  a combination of the pivot columns, and a comparison of the column spaces of A and of R.
- Investigations (counted only from the learner's own changes): make the null space a plane; find a tall matrix of
  full column rank; see all four spaces nonzero; check a right angle; make the column spaces of A and R differ.

## 3. Explorer 5: Eigenvalues and eigenvectors (`eigen.js`, second flagship)

- Input: a real 2 × 2 matrix (typed or by dragging the two column tips), and a nonzero vector v (typed, dragged,
  or turned by angle in **unit-circle mode** with a slider, ±1° buttons and a sweep). The zero vector is refused:
  "The zero vector is never an eigenvector: A·0 = 0 = λ·0 for every λ, which says nothing." 
- Drawn: the grid, v, A·v, the line through v (it turns green when A·v lies on it), the **real** eigen-directions
  with their eigenvalues, and in circle mode the unit circle and its image ellipse.
- Readouts: characteristic polynomial and Δ, eigenvalues (exact, symbolic or ≈), eigenvectors and eigenspaces,
  algebraic and geometric multiplicities, diagonalizability, and for the current v whether A·v = λv and with which λ
  (exactly when v and A are exact).
- Presets: symmetric, diagonal, positive and negative, irrational ("golden": [[2, 1], [1, 1]]), reflection,
  projection, shear, Jordan block (defective), repeated scalar (2D eigenspace), nearly repeated
  ([[2, 1], [1/10000, 2]]), 90° rotation, 30° rotation (approximate), identity, zero.
- Explanations: Av = λv; negative λ reverses; λ = 0 means v is sent to 0 (A singular); the zero vector is never an
  eigenvector; why a rotation has none; repeated versus defective.
- Investigations: find a kept direction by turning v; find a reversed one; find one sent to 0; see a matrix with no
  real eigenvector; see a defective matrix.

## 4. Explorer 6: Composition and inverse transformations (`compose.js`)

- Input: A and B (2 × 2, typed; approximate entries allowed). Presets: rotation then shear, shear then rotation,
  two rotations (60° and 30°, approximate), diagonal (commuting), inverse pair, collapse (projection then
  rotation), identity.
- Two rows of three panels: first B, then A (**A·B**) and first A, then B (**B·A**), each showing the start, the
  intermediate image and the final image; **Play** animates the stages (instant under reduced motion).
- Readouts: A·B and B·A, whether they are equal, det A, det B, det(A·B) = det A · det B = det(B·A), and the columns
  of A·B as A applied to the columns of B.
- **Undo**: choose A, B or A·B and apply its inverse to restore the shape; when the determinant is 0 the page
  explains why no two-sided inverse exists (two different points have the same image).
- Investigations: a pair whose orders differ; a pair that commutes; undo a product; see a collapse that cannot be
  undone.

## 5. Explorer 7: Change of basis and diagonalization (`basis.js`)

- Input: b₁, b₂, v and a 2 × 2 map A, typed or by dragging b₁ and b₂. Presets: skew basis, standard, symmetric,
  upper triangular, repeated, shear, rotation, golden (irrational).
- Two views of the same plane: the **standard grid** and the **B grid** (with an animated morph between them). The
  arrow v never moves: only the grid used to measure it changes. Shown: [v] in standard coordinates,
  [v]_B = P⁻¹v with the check c₁b₁ + c₂b₂ = v, P and P⁻¹, [A]_B = P⁻¹AP, and A·v in both coordinate systems.
- **Diagonalization mode**: "Use the eigenvectors of A as the basis" sets B to an eigenbasis when one exists (exactly
  for rational eigenvalues, approximately and labelled for irrational ones); [A]_B becomes D, and A = PDP⁻¹ is
  verified; powers Aᵏ = P Dᵏ P⁻¹ (k from 0 to 12). Repeated, defective, complex and rotation cases are explained, and no
  eigenbasis is invented for them.
- A dependent basis is reported ("b₁ and b₂ lie on one line … not a basis") and nothing is inverted.
- Investigations: see that the arrow stays put; reach coordinates (1, 1); use A's own eigenbasis; try a pair that
  is not a basis.

## 6. Links between explorers (`share.js`)

- Addresses carry values only: `#matrix=1,2;3,4&v=1,1`, `#a=…&b=…`, `#b1=…&b2=…&v=…`, `#rhs=1`. Each entry is read
  by `parseRational` (integers, fractions, decimals, scientific notation): **no expression is evaluated** from an
  address, so `alert(1)`, `cos(30°)` or anything else that is not a plain number is refused.
- Limits: 800 characters in all, 40 characters per entry, 6 rows and 7 columns, and each page's own size limit.
  A refused link leaves the page at its default example (the flagship also says "The matrix in the link could not
  be read").
- Links are offered only for exact matrices ("Links to the other explorers are offered for exact matrices only"),
  so a transfer never silently replaces a value with a rounded one.
- Transfers: matrix transformations → eigenvalues, subspaces, composition, row reduction; span → row reduction and
  subspaces; row reduction → subspaces; eigenvalues → change of basis (diagonalize), transformations, subspaces;
  composition → transformations (A·B) and eigenvalues; change of basis → eigenvalues, transformations.

## 7. The four guided activities

Each uses a simulation in `assets/kv/learn/sims/` whose mathematics is in `models.js` and goes through Linearia's
exact engine. Tasks complete only after the learner changes something (the content tests check that no task is
already true at its starting set-up), and **mastery** needs at least 3 of 4 questions with fresh numbers.

| Activity | Simulation and state | What the tasks require |
|---|---|---|
| Where does the dimension go? | `subspaces23`: a 2 × 3 matrix with whole-number entries −3 to 3; rank, nullity, dimensions of all four spaces, rank + nullity | make the null space a plane; rank 0; rank 2 with a zero first column; record matrices of all three ranks |
| Does order matter? | `compose2`: two named maps (rotation by 90°, shear, scaling by 2, stretch, reflection, projection); A·B, B·A, determinants, whether they commute; the other order hidden until the learner shows it | predict first; change B; show the other order; find a commuting pair, a non-commuting pair without the shear, a product that flattens; record four pairs |
| Discover an eigenvector | `eigen2`: entries in halves, a unit vector v at whole-degree angles; (A·v)·v, the distance of A·v from v's line, the characteristic polynomial, eigenvalues hidden until the observation stage | find λ = 3 and λ = 1 directions; a reversed one (λ = −1); one sent to 0; turn v a half-turn under a rotation and find none; record three different stretches |
| A new coordinate system | `basis2`: b₁, b₂ in halves, v = (3, 1) fixed, a chosen map; det P, [v]_B, [A]_B | coordinates (1, 1); (1, 0); a dependent pair; diagonal [A]_B for a symmetric and a triangular map; three attempts with the shear, which never becomes diagonal |

"On v's line" means a distance of at most 10⁻⁶ (exact up to the rounding of cos and sin): the matrices used in the
tasks have their eigen-directions at whole-degree angles (45°, 135°), and a unit test checks every whole degree from
0° to 359° to show that the tasks' directions are found there and nowhere else, and that for 1029 other matrices
with half-step entries an "on the line" position always has an eigenvalue as its stretch.

## 8. What is not claimed

- Linearia is not a complete course: orthogonality, projections, least squares, QR and the SVD are planned (§19 of
  the brief; `milestone-2d-proposal.md`).
- Approximate results are numerical evidence. Only exact input gives exact statements.
- The 3D pictures are orthographic projections with depth cues; the algebraic descriptions next to them are the
  reference.

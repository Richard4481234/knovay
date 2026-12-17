# Mathematical specification: Linearia, Milestone 2D

What each new explorer and activity computes, from what, and how it decides. Numerical design and stability are in
`numerics.md`; the checks are in `verification.md`.

## 1. Engine additions (`assets/kv/la/`)

| Module | New in 2D | What it provides |
|---|---|---|
| `ortho.js` | yes | radicals r·√f (`rootOf`, `radText`, `radSpeech`, `radHTML`); exact projections (`projectExact`, idempotence and symmetry checks); exact Gram–Schmidt with recorded steps; `qrExact` (Q and R with radicals, and A = W·R̃ without roots); floating-point `cgs`, `mgs`, `householder`, `qrErrors`; `projectApprox` (SVD basis); `lstsqExact` (normal equations, or the exact minimum-norm solution through A = C·F); `lstsqApprox` (Householder QR, or the SVD); `pinvApprox` |
| `numeric.js` | extended | `svd(M)` with U, Σ, V by one-sided Jacobi (optional per-sweep callback for progress); `svdChecks`; `nullspaceApprox`; `subspacesApprox`; the rank tolerance `rankTol` |
| `eig2.js` | extended | complete square-free parts in a stated range (`squareSplit`, `SQUARE_LIMIT`), spoken forms (`symSpeech`), HTML with spoken text (`symHTML`) |
| `linalg.js` | extended | `rankAny(exact, M)`: one rank rule per kind of number |
| `det3math.js` | yes | `det3All`: det of a 3 × 3 matrix by the scalar triple product, cofactor expansion and elimination, with the intermediate values |
| `cubeimage.js` | yes | `cubeImage`: the image of the unit cube as faces (rank 3), a convex outline (rank 2), a segment (rank 1) or a point |
| `space3.js` | extended | arrows with labels at the middle, closed polygons, `bestCamera` (a view where no drawn line is seen end-on and no drawn plane edge-on) |
| `svd-worker.js` | yes | the SVD of a picture in a Web Worker, with progress per sweep and cancellation |
| `hub.js` | yes | the hub's local "continue" line (reads this browser's progress only) |

## 2. Explorer 8: Orthogonality and projections (`proj.js`)

- **Input**: v and up to two spanning vectors s₁, s₂ in ℝ² or ℝ³; W is chosen as {0}, a line, a plane or all of the
  space. Exact or approximate entries.
- **Exact**: an independent subset B of the spanning vectors is chosen (the pivot vectors); P = B(BᵀB)⁻¹Bᵀ;
  p = P·v, r = v − p; checks r·sᵢ = 0, P² = P, Pᵀ = P exactly; |v|² = |p|² + |r|²; the distance |r| as a radical; the
  angle between v and s₁ as cos θ (exact, as a radical) and θ (≈). Dependent spanning vectors are named, and the
  projection is the same as for the independent subset.
- **Closest point**: a slider moves w through W; |v − w|² = |r|² + |p − w|² is shown exactly, so it is visibly smallest at
  w = p.
- **Oblique projection**: projecting along a chosen direction d that is not perpendicular gives a different point
  and a longer residual; the page shows both, so "closest" is seen to require the right angle.
- **Approximate**: the SVD basis (`numerics.md`).
- **Investigations**: perpendicular already (p = 0); v inside W (r = 0); dependent spanning vectors; an oblique
  projection that is not the closest point.
- **Links** to Gram–Schmidt (the spanning vectors) and to least squares (A = [s₁ s₂], b = v).

## 3. Explorer 9: Gram–Schmidt and QR (`gs.js`)

- **Input**: up to 4 vectors with up to 4 entries each.
- **Steps**, one per action and never completed automatically unless asked: take aⱼ; subtract its projection on each
  earlier wᵢ (cᵢⱼ = (aⱼ·wᵢ)/(wᵢ·wᵢ), exact); what is left, wⱼ, with |wⱼ|² exact; normalize, qⱼ = wⱼ/|wⱼ| as radicals.
  Next, Previous, Play (1.5 s per step, 2.6 s with reduced motion) and Show the result.
- **Dependent or zero columns** give wⱼ = 0: reported as "nothing is left", skipped, never divided by.
- **QR**: with rank r = n, Q is m × n with orthonormal columns and R is n × n upper triangular with positive diagonal |wⱼ|
  (the unique thin QR with that sign rule; the page says flipping a column of Q and the matching row of R gives
  another). With r < n, Q is m × r and R is r × n (upper trapezoidal), and the page says the factorization is no
  longer the unique full-column-rank QR. QᵀQ = I and A = QR (through A = W·R̃) are checked exactly.
- **Stability table**: classical and modified Gram–Schmidt and Householder in doubles on the Läuchli columns
  (1, ε, 0, 0), (1, 0, ε, 0), (1, 0, 0, ε) for a chosen ε, or on the learner's matrix.
- **Investigations**: a vector already orthogonal; a dependent column; a rational matrix whose Q needs no roots; a
  choice of ε at which classical Gram–Schmidt loses orthogonality.

## 4. Explorer 10: Least squares (`lsq.js`)

- **Data fitting** (default): up to 12 points (drag, arrow keys, typed coordinates; Delete removes), a line
  y = c₀ + c₁x or a parabola y = c₀ + c₁x + c₂x². The design matrix A has rows (1, xᵢ) or (1, xᵢ, xᵢ²).
  - Exact data: x̂ from AᵀA·x̂ = Aᵀy exactly when the columns are independent; otherwise the fit is not unique and the
    page gives the minimum-norm x̂ and the free directions (for example a parabola through only two distinct x).
  - Readouts: the fitted equation, SSR = Σ(yᵢ − ŷᵢ)² exactly, RMSE = √(SSR/n) as a radical, predictions and residuals,
    Σr = 0 (the column of 1s), line against parabola (a parabola never does worse, and the page says a smaller SSR
    from more coefficients is not evidence of a better model).
  - Perpendicular distances are a separate, optional quantity: SSR/(1 + c₁²) for the line shown, and the total least
    squares line through the mean point (from the SVD of the centred data), labelled as a different method.
  - Conditioning: κ₂(A) and κ₂(AᵀA) = κ₂(A)², with the measured error of the normal equations and of Householder QR in
    doubles for the same data.
- **Geometry**: A up to 5 × 3 and b; the column space drawn in ℝ³ when m = 3; x̂, A·x̂ (the closest point), r = b − A·x̂
  with Aᵀr = 0 exactly; uniqueness; the normal equations.
- **Links**: from a fit to the geometry view (exact data with at most 5 points), to projections and to Gram–Schmidt.
- **Investigations**: an exact fit; a parabola; many points; squared conditioning (κ(AᵀA) above 10⁶).

## 5. Explorer 11: The singular value decomposition (`svdx.js`, flagship)

- **Input**: 2 × 2, 2 × 3, 3 × 2 or 3 × 3; exact or approximate.
- **Before and after**: the unit circle (or sphere) with v₁, v₂(, v₃), and its image ellipse (or ellipsoid, or a flat
  ellipse when rank < 3) with the semi-axes σᵢuᵢ. A·vᵢ = σᵢuᵢ is shown numerically.
- **Step by step**: Vᵀ (a rotation or reflection that takes the vᵢ to the axes), Σ (stretch along the axes, including
  the change of dimension for rectangular A), U (a rotation or reflection into place). Animated for 2 × 2 (one
  orthogonal step is drawn as a rotation, and a reflection as an instant flip, so no step is drawn as something it is
  not); stepped for the other sizes.
- **Exact parts**: the rank always (exact elimination); σᵢ² exactly when AᵀA or AAᵀ is 2 × 2 (σ shown as radicals,
  for example σ₁ = 3√5); repeated σ flagged exactly.
- **Approximate parts**: U and V, and σ for 3 × 3, from one-sided Jacobi; the sign convention is stated.
- **Also**: full and reduced SVD; the four fundamental subspaces from U and V; whether U and V are rotations or include
  a reflection; the condition number that fits the matrix (below); the checks and the tolerance; how σ differs from eigenvalues (link to the eigenvalue
  explorer).
- **Investigations**: a circle that becomes a circle (σ₁ = σ₂); a matrix whose singular values are not its
  eigenvalues; a flat image (rank 1); the three steps.

### Condition numbers (corrected in the release review)

The pages never use one ratio for all of these (`numeric.js`, `conditionFacts`):

| Matrix | What the page states | Meaning |
|---|---|---|
| square, rank n | κ₂ = σ₁/σₙ | the condition number for solving A·x = b and for inverting A |
| square, rank r < n | κ₂ = ∞ for inversion; separately σ₁/σᵣ on the nonzero singular values | A has no inverse; σ₁/σᵣ is the effective conditioning between row space and column space (pseudoinverse, minimum-norm solutions). Example: diag(2, 0) has κ₂ = ∞ but σ₁/σᵣ = 1 |
| m > n, rank n | σ₁/σₙ | the condition number of least-squares problems with A (A has no inverse) |
| m < n, rank m | σ₁/σₘ | the conditioning of the minimum-norm solutions of A·x = b |
| rectangular, rank r < min(m, n) | ∞ for a unique least-squares solution; σ₁/σᵣ on the nonzero singular values | as for the singular square case |
| zero | no condition number | every σ is 0 |

The numerical rank threshold max(m, n)·2⁻⁵²·σ₁ is a different thing again: it decides which computed σ count as 0 at
double precision.

### Reliability of the computed SVD (release review)

One-sided Jacobi runs at most 80 sweeps. The result records whether the last sweep still had to rotate
(`converged`), and every page that shows a decomposition says it is unconfirmed when it did not converge. Each pair of
columns is compared after scaling each column by its own largest entry, so squares of very small entries cannot
underflow and stall the iteration; the overall scale factor is kept inside the range of doubles. An entry that is not
a finite number, or a singular value larger than the largest double (about 1.8 × 10³⁰⁸), is reported instead of shown.
Typed entries are limited anyway (exponents up to ±30, approximate values below 10⁹ in size), so on the pages these
limits matter mostly for robustness.

## 6. Explorer 12: Low-rank approximation (`lowrank.js`, `svd-worker.js`)

- **Picture mode**: an original 96 × 96 picture drawn by the page itself (no outside image, no licence question), a
  noisy variant, or the learner's own image. Own images are read with `createImageBitmap`, turned grey, and shrunk to
  at most 128 pixels on the longer side, **in the browser only**: never uploaded, never stored; the page says so.
  - The SVD runs in a Web Worker with progress and Stop (main thread if workers are unavailable).
  - A rank slider k; the original, A_k and the error A − A_k (brightened, around mid-grey); the singular value
    spectrum on a log scale with the kept values marked; both errors from the formula and computed directly; the
    energy kept, (σ₁² + … + σ_k²)/(σ₁² + … + σ_r²); storage k(m + n + 1) against mn.
- **Matrix mode**: up to 4 × 4, the rank-one terms σᵢuᵢvᵢᵀ, the sum A_k, the errors, the spectrum; the zero matrix and
  exact rank handled.
- **Eckart–Young–Mirsky** is stated: no matrix of rank at most k is closer to A in the largest-stretch norm or the
  Frobenius norm.
- **Investigations**: keep 90 % of the energy; noise lives in the small singular values; an exactly low-rank
  matrix; the storage break-even k < mn/(m + n + 1).

## 7. Explorer 13: Determinants and volume in three dimensions (`det3.js`)

- **Input**: a 3 × 3 matrix (exact entries), column sliders for one column at a time, presets (unit cube, stretch,
  shear, tilted box, mirror, flattened into a plane, squashed onto a line, zero matrix, fractions).
- **Exact**: det A by the scalar triple product a₁·(a₂ × a₃), cofactor expansion and elimination, shown to agree;
  volume |det A|; orientation (right-handed for det > 0, left-handed for det < 0, undefined for det = 0); the rank and
  what the unit cube becomes.
- **Drawing**: the unit cube and its image; for rank 2 the image is drawn as its flat outline, for rank 1 as a segment,
  for rank 0 as the origin; a camera chosen so that the flat image is not seen edge-on.
- **Investigations**: flip the orientation; flatten into a plane; squash onto a line; a skewed box with the same volume.
- **Links** from Matrix transformations (with the 2 × 2 matrix embedded as a 3 × 3) and to the four subspaces, row
  reduction and the SVD.

## 8. The four guided activities

| Activity | Simulation | What the learner does | What is checked |
|---|---|---|---|
| How close can you get? | `fit2` | slide a point along a line to the closest point; tune intercept and slope to the smallest SSR; two more data sets (a far-off point; the two conditions Σr = 0 and Σx·r = 0) | the exact minimum (every answer lies on a grid of quarters, so "smallest" is decided exactly); recorded rows where only the best line has both sums 0 |
| Undo the tilt | `gs2` | remove c·a₁ from a₂ until what is left is perpendicular to a₁; scale (3, 4) to length 1; the same with the order reversed; a dependent pair; rounding in three methods | c exactly; length 1 exactly; the dependent case (everything removed); an ε at which classical Gram–Schmidt is off by more than 0.01; three recorded values of ε |
| Which directions matter most? | `svd2` | turn v to find the most and least stretched directions and an eigen-direction; record three directions; a symmetric matrix, where the most stretched direction is an eigen-direction; rebuild a small picture from rank-one pieces | each direction on the slider's grid; the plus sign rebuilt exactly with as few pieces as possible; the smallest k that keeps at least 90 % of the energy of the face picture |
| When volume disappears | `vol3` | double the volume; lean the box with the volume back to 4; make det negative; flatten the box with a₃ not on the line of a₁ or a₂; record determinants; scale a₁ so det becomes −2 times its value; squash the cube onto a line | each determinant exactly; four recorded positions with four different determinants; s = −2; rank 1 |

Each activity asks for predictions before the simulation is shown, explains after, and has a mastery check with new
numbers each time (generated from the same models, checked exactly). Predictions are shown again next to the result
and are not scored; mastery questions are.

## 9. Links between explorers (§13)

| From | To | Carries | Offered when |
|---|---|---|---|
| Four fundamental subspaces | Projections | the column space and a vector | exact, 1 ≤ rank < m ≤ 3 |
| Four fundamental subspaces | Least squares | A and y | exact, 2 ≤ m ≤ 5, n ≤ 3 |
| Projections | Gram–Schmidt | the spanning vectors | exact |
| Projections | Least squares | A = [s₁ s₂], b = v | exact |
| Gram–Schmidt | Least squares, four subspaces | A | exact |
| Least squares (fit) | Least squares (geometry) | design matrix and y | exact, at most 5 points |
| Matrix transformations | SVD | A | exact |
| Matrix transformations | Determinants and volume | A embedded as a 3 × 3 | exact |
| SVD | Low-rank approximation, eigenvalues, four subspaces | A | exact (eigenvalues: 2 × 2) |
| Determinants and volume | four subspaces, row reduction, SVD | A | exact |

Links carry exact values only (fractions as text in the URL fragment). Received values are parsed with the same
validator as typed input, sizes are checked against the receiving page's limits, expressions are rejected (no code is
ever evaluated from a link), and a value that cannot be represented exactly is refused with a message rather than
silently approximated. Links are not offered for approximate input.

## 10. What is not claimed

- Linearia is not a complete course and does not cover, among other things, general n × n eigenvalue problems,
  complex vector spaces or abstract vector spaces. The hub lists what is not covered.
- Exact results involve no rounding, but whether the code computes them correctly is checked by tests and the
  cross-check, which are evidence, not proof.
- No learner has used these pages yet, so nothing is claimed about what they teach (`usability-testing-protocol.md`).

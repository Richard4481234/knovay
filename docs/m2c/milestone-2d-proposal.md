# Proposal: Linearia, Milestone 2D (for review; nothing here is implemented)

The brief (§19) reserves these topics for 2D: orthogonality, orthogonal projections, Gram–Schmidt, QR, least squares,
the SVD, low-rank approximation, and 3D determinants and volume. This proposal orders them, names what each explorer
would show, and lists what 2C already provides. It is for the owner's decision; scope, order and the number of
explorers can change.

## 1. What 2C already provides

- `spaces.js`: orthogonal splitting `project(F, basis, x)` with the Gram system, exact; the four subspaces, which
  are the setting of projections and least squares.
- `numeric.js`: singular values (2 × 2 closed form, Jacobi for larger), numerical rank and conditioning.
- `space3.js`: a 3D view with camera presets, used for planes and lines in ℝ³.
- The pathway structure (`lab.json` → `pathway`), the activity framework with simulations in `learn/sims/`, links
  between explorers (`share.js`), and the verification pattern (an independent Python check of exact answers).

## 2. Proposed explorers

| Order | Explorer | What the learner does | Exact or approximate | Pathway step |
|---|---|---|---|---|
| 1 | **Orthogonality and projections** | project a vector onto a line and onto a plane in ℝ³; see the error vector at a right angle; orthogonal complements; the projection matrix P = A(AᵀA)⁻¹Aᵀ and P² = P | exact (rational) | 9 |
| 2 | **Gram–Schmidt and QR** | turn a basis into an orthonormal one, step by step, with each subtraction drawn; A = QR | exact up to the normalization: lengths with square roots are kept symbolic or labelled ≈ (a design decision for review: Q(√…) arithmetic for several square roots is not built) | 10 |
| 3 | **Least squares** | fit a line (then a parabola) to points the learner drags; the residuals; the normal equations AᵀAx̂ = Aᵀb; why x̂ is the projection of b onto the column space; when AᵀA is ill conditioned | exact for rational data | 11 |
| 4 | **The singular value decomposition** | the unit circle to the ellipse (extending the flagship's stretching readout); A = UΣVᵀ for 2 × 2 and 2 × 3; rank, κ and the four subspaces read from the SVD | approximate in general (singular values are roots of polynomials), labelled; exact when they are rational | 12 |
| 5 | **Low-rank approximation** | a small image or a data table; keep k singular values and see the error ‖A − A_k‖ = σ_{k+1} | approximate | 13 |
| 6 | **Determinants and volume in 3D** | a 3 × 3 matrix acting on the unit cube; signed volume, orientation (handedness), cofactor expansion next to elimination | exact | after step 3 of the current pathway, or 14 |

Possible activities, in the 2C style: "How close can you get?" (least squares, predicting the best line first),
"Which directions matter most?" (SVD), "Undo the tilt" (Gram–Schmidt).

## 3. Engine work it would need

- An n × n symmetric eigen-solver (Jacobi) for the SVD of larger matrices, tested against the 2 × 2 closed form and
  against random orthogonal similarity.
- QR by modified Gram–Schmidt and by Householder reflections, with a comparison of their stability on nearly
  dependent columns (a good teaching point).
- Exact least squares through AᵀA for rational data, plus a QR-based solver for approximate data, with κ(AᵀA) = κ(A)²
  explained.
- 3 × 3 determinants and volumes exactly (the engine already has them); a 3D parallelepiped in `space3.js`.

## 4. Questions for the owner

1. Is the order above right, or should least squares come before Gram–Schmidt for a course that needs it early?
2. Square roots: keep exact symbolic lengths (more engine work, more exact) or label normalized vectors ≈ (simpler)?
3. Should 3D determinants and volume be a separate explorer, or a 3 × 3 mode of the flagship?
4. One activity per explorer again, or fewer, deeper ones?
5. Is a small built-in image (for low-rank approximation) acceptable, given that it adds a few kilobytes to the page?

## 5. Before 2D starts

As the brief says, 2C is presented for review first. Nothing in this proposal will be started until the owner
approves it.

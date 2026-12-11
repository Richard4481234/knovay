# Milestone 2 proposal: an interactive learning framework and a Linear Algebra lab

Prepared at the end of Milestone 1.6 for discussion. Nothing here has been built. Priorities, as briefed: educational
usefulness first, technical depth second.

## Why these two

Knovay's simulations let students explore, but they rarely ask anything back. The registry, the shared header and
the verification tooling from Milestones 1 to 1.6 make it possible to add one learning layer that every lab can use,
instead of five separate ones. Linear algebra is the subject students most often meet as pure symbol manipulation,
it is already listed under "Coming next", and it is a natural showcase for exact computation.

## Part 1: the learning framework

A small, framework-free JavaScript module (`shared/kv-learn/`) that any lab page can include, driven by a JSON
activity file next to the page.

| Piece | What it does | Notes |
|---|---|---|
| Activity | 3 to 8 steps: a prompt, an action in the simulation, a check | authored as JSON; no build step for authors |
| Checks | read the simulation's state through a small adapter (`getState()`) and compare with a target: a value within a tolerance, a condition (angle sum equals 180°), or a multiple-choice prediction made **before** the action | predictions first, then the simulation, is the well-supported "predict–observe–explain" pattern |
| Feedback | specific to the mistake where the author provides it ("you measured the exterior angle") | authors write the feedback, not a model |
| Progress | stored on the device (`localStorage`), synced through the existing optional account | no account required |
| Teacher view | a link that opens an activity in a "class" mode; with the existing UIL-team pattern, an optional class code to see who finished | reuses the reviewed Firestore pattern, so it needs the rules work in `docs/m1.6/firebase-owner-checklist.md` first |
| Accessibility | every step usable by keyboard and screen reader; checks never depend on dragging alone (each draggable value also has a number field) | the 1.5/1.6 accessibility tests extend to activities |
| Registry | activities become registry items (`type: "activity"`), searchable and listed on subject pages | counts stay generated |

First content: ten activities on existing flagships (Pythagorean theorem, projectile motion, Riemann sums, Morley,
orbital mechanics, ε–δ), written with a teacher if one is available.

Success measure for the framework, decided before building: a new activity takes under an hour to author, and works
with keyboard, phone and screen reader without page-specific code.

## Part 2: the Linear Algebra lab ("Matrix" working title)

A new lab at `linear.knovay.com` or under Calculo, built to the standard of the flagships: every number exact where
it can be, every approximation labelled, every core result verified by the script.

| Explorer | What students do | Mathematics shown |
|---|---|---|
| Vectors and combinations | drag two vectors; reach a target as a·u + b·v | span, linear independence |
| A matrix is a transformation | drag the images of î and ĵ; watch the grid, a shape and its area | columns as images of the basis; determinant as signed area scaling |
| Composition | apply two transformations in either order | matrix multiplication; non-commutativity |
| Solving Ax = b | row-reduce step by step with exact fractions | Gaussian elimination; pivots; no solution / one / infinitely many |
| Inverse | undo a transformation; see when it cannot be undone | inverse via elimination; det = 0 |
| Eigenvectors | rotate a probe vector until it keeps its direction | eigenvalues and eigenvectors, real and complex cases |
| Change of basis / diagonalisation | view a transformation in its eigenbasis | A = PDP⁻¹ |
| Least squares | fit a line to points; see the projection | normal equations, projection |
| Singular value decomposition (advanced) | a circle mapped to an ellipse, decomposed | SVD as rotate–stretch–rotate |

Technical depth:

- Exact rational arithmetic (BigInt fractions) for elimination, inverses and determinants of small matrices, so
  steps show exact fractions; floating point only where it must be (eigenvalues of general matrices), and labelled.
- Eigenvalues for 2×2 and 3×3 by closed form with a numerically careful fallback; verified against the
  characteristic polynomial and against reconstructing A from the decomposition.
- `tools/flagship/verify.mjs` gains checks for every explorer: elimination against a reference solver, det(AB) =
  det(A)det(B) on random matrices, ‖A − PDP⁻¹‖, SVD reconstruction, least-squares normal equations.
- A technology case study, like the five in `/about/technology/`.

## Order of work and approval points

1. Framework skeleton and two activities on existing labs; review with you (and a teacher, if possible).
2. Linear Algebra: vectors, transformations, determinant (three explorers) with verification; review.
3. Remaining explorers and the case study.
4. Activities for the new lab.
5. Release, after the same approval gates as Knovay 2.0.

## Prerequisites from Milestone 1.6

- Approval and release of Knovay 2.0 (or a decision to build on the 1.6 branch).
- The Firestore rules work (production rules → merged candidate → your approval) before any class/teacher feature
  writes new data.
- A decision on advertising, since activities are aimed at classrooms.

## Not proposed

No accounts required for learning, no AI-generated feedback to students, no tracking analytics, no paid
infrastructure, no framework migration.

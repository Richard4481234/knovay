# 7. Prerequisites and the learning pathway

**Status: proposal.** The diagram is generated from `inventory.json` by `pathway-diagram.py`, so it cannot disagree
with the inventory; a test (proposed for 3A) would check that every prerequisite exists and comes earlier.

![Calculo 3D: five columns, one per package from 3A to 3E, list the proposed explorers in order; arrows run from each prerequisite to the explorer that needs it; the first column lists the existing Calculo and Linearia explorers they build on](pathway.svg)

## 7.1 How to read it

- **Columns** are the five development packages; the order within a column is the proposed pathway order.
- **Solid arrows** are prerequisites inside Calculo 3D; **dashed arrows** come from explorers that already exist: nine
  Calculo labs (the derivative, the chain rule, optimization, Riemann sums, accumulation and the FTC, parametric and
  polar curves, arc length, polar area, slope fields) and six Linearia explorers (vectors and span, matrix
  transformations, composition and inverses, determinants and volume, eigenvalues and eigenvectors, orthogonality and
  projections).
- **Flagships** have a heavy border; explorers with a guided activity carry its name.
- Every arrow points from an earlier package to a later one or down its own column: the order can be followed without
  going back.

## 7.2 The pathway

A single recommended route for a learner meeting the subject, as Linearia's 14-step pathway is for linear algebra. It
is a sequence of explorers and activities, **not a complete course**; the page will say so.

| Step | Explorer or activity | Why here |
|---|---|---|
| 1 | A1 Coordinates and distance in space | the setting for everything else |
| 2 | A2 Functions of several variables | the main object of the subject |
| 3 | A3 Interactive surfaces: traces and quadrics | how to see a surface |
| 4 | A4 Contour maps and level curves, then *Read the mountain* | the second way to see a function |
| 5 | A5 Parametric curves, A6 Vector-valued functions, A7 Motion, then *Ride the helix* | curves and motion |
| 6 | A8 Cylindrical and spherical coordinates | needed for integrals later |
| 7 | B1 Partial derivatives, B2 Tangent planes | the derivative in two variables |
| 8 | B3 The gradient, then *Walk uphill fastest* | the derivative as a vector |
| 9 | B4 The chain rule | derivatives along paths |
| 10 | B5 The Hessian, then *Is it a saddle?*; B6 Extreme values | optimization |
| 11 | B7 Lagrange multipliers, then *The best box on a budget* | constrained optimization |
| 12 | C1 Double integrals, C2 Iterated integrals, then *Turn the order around* | integrating over regions |
| 13 | C3 Double integrals in polar coordinates | the first change of variables |
| 14 | C4 Triple integrals, C5 Cylindrical and spherical integrals | integrating over solids |
| 15 | **C6 Jacobian laboratory**, then *Unwrap the disc* | why a change of variables multiplies by the absolute value of the Jacobian determinant |
| 16 | C7 Volume, mass and centre of mass | applications |
| 17 | **D1 Vector field laboratory** | fields, divergence, curl |
| 18 | D2 Scalar line integrals, D3 Work, then *Work against the wind* | integrating along curves |
| 19 | D4 Conservative fields, then *Is this field conservative?* | the fundamental theorem for line integrals |
| 20 | E1 Parametric surfaces, E2 Surface integrals, E3 Flux | integrating over surfaces |
| 21 | E4 Green's theorem | the first integral theorem |
| 22 | **E5 Stokes' theorem laboratory**, then *Same boundary, different surfaces* | circulation and curl |
| 23 | E6 The divergence theorem, then *What flows out* | flux and divergence |

## 7.3 Entry points for learners who already know some of it

- From single-variable calculus: start at step 1; the dashed arrows show which Calculo labs to revisit first.
- From linear algebra: Linearia's determinant, eigenvalue and composition explorers lead straight to C6, B5 and B4
  (each lists its other prerequisites).
- For a course that reaches vector calculus quickly: steps 1–4, 7–8, 12, then 17–23 (the vector-field and theorem
  explorers list their prerequisites, so a learner who skips ahead is told what is assumed).

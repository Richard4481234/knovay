# Flagship simulations

Five existing simulations chosen as the most mathematically substantial on Knovay, documented in depth and
verified numerically against the code the pages actually run (`tools/flagship/verify.mjs`, 19 checks, all
passing after the two fixes noted below). No new module was built.

| Simulation | Mathematics | Method in the page | Verification highlights |
|---|---|---|---|
| [Double pendulum](double-pendulum.md) (Physica) | Lagrangian mechanics, nonlinear ODEs, chaos | RK4, 8 substeps per frame | equations match an independent derivation to 2·10⁻¹⁴; energy drift 2·10⁻⁷ over 60 s of chaos; normal modes to 0.02% |
| [Orbital mechanics](orbital-mechanics.md) (Physica) | Kepler problem, conic sections, orbital elements | velocity Verlet (symplectic), 80 substeps | Kepler's third law to 0.19%; energy drift 0.14% over 10 orbits; a softening limitation now flagged on the page |
| [Morley's trisector theorem](morley.md) (GeoProof) | Euclidean geometry, trigonometric identities | exact construction from signed angle trisection | equilateral to 2.5·10⁻¹¹ over 19,914 random triangles; side = 8R·∏sin(angle/3) |
| [Epsilon and delta](epsilon-delta.md) (Calculo) | the ε–δ definition of a limit | sampled search for the largest δ | found and fixed a floating-point bug that could report a δ about 1% too large |
| [Taylor approximation](taylor.md) (Calculo) | power series, radius of convergence, remainder | closed-form coefficients | 198 coefficients match Cauchy's integral formula to 3·10⁻¹⁰; Lagrange bound holds |

Selection criteria: depth of the mathematics behind the page (not visual polish), whether the page computes
rather than animates a fixed picture, originality of the interaction, and how much a student can discover by
experimenting. Considered and not chosen: the black-hole page (its lensing image is a schematic point-mass
warp, not a ray trace, although its numbers — Schwarzschild radius, photon sphere 1.5 r_s, ISCO 3 r_s, time
dilation — are exact), Maxwell–Boltzmann, special relativity, the nine-point circle.

Screenshots are in the Milestone 1.5 deliverables (`flagship-screenshots/`).

## Proposal for the next expansion

The registry already shows two planned subjects with search demand: **linear algebra** and **multivariable
calculus**. A proposal, in order:

1. **Linear algebra (first)** — fits GeoProof's drag-a-figure style directly: 2×2 matrices as transformations
   of the plane (grid, unit square, determinant as signed area), eigenvectors as directions that stay on their
   line, a matrix-power/Markov chain lab, least squares as projection. All exact, all 2-D, testable with the same
   approach as Morley.
2. **Differential equations** — Physica already has three ODE engines (RK4, Verlet, analytic). A phase-plane lab
   (direction field, nullclines, trajectories, linearisation at equilibria) reuses them and connects to Calculo's
   slope fields.
3. **Multivariable calculus** — needs 3-D rendering (three.js is now self-hosted) for surfaces, gradients and
   level curves; larger effort, so after the two above.
4. **Fractal geometry** — attractive and accessible (Koch snowflake perimeter/area, Sierpinski, iterated function
   systems, Mandelbrot escape-time), but lighter in curriculum alignment; a good Math Games-style module later.

Each would start with a registry entry marked planned, a written mathematical specification, and verification
tests before any page is built.

# 4. Proposed explorer inventory

**Status: proposal. Nothing is implemented.** 32 explorers in five packages (8 + 7 + 7 + 4 + 6), three of them
flagships, and 11 guided activities. The same list, with prerequisites, is in `inventory.json`, from which the
pathway diagram (`pathway.svg`, `07-pathway.md`) is drawn. Package 3A is specified in full in
`08-math-specs-3a.md`, the flagships in `06-flagships.md`, the activities in `09-activities.md`. The rules in
`05-vector-calculus-principles.md` (conventions, distinctions, theorem hypotheses, singularities) apply to every
entry.

For each explorer: **Objectives**, **Prerequisites**, **Equations**, **Assumptions**, **Parameters** (what the learner
changes), **Geometry** (what is drawn and what it means), **Exact / approximate**, **Algorithms**, **Misconceptions**
(addressed on the page), **Edge cases**, **Activity**, **Verification** (beyond the general plan in
`10-verification-plan.md`).

| Package | Explorers |
|---|---|
| 3A Three-dimensional foundations | A1 Coordinates and distance in space · A2 Functions of several variables · A3 Interactive surfaces: traces and quadrics · A4 Contour maps and level curves · A5 Parametric curves in space · A6 Vector-valued functions: tangents and arc length · A7 Velocity, acceleration and curvature · A8 Cylindrical and spherical coordinates |
| 3B Multivariable differentiation | B1 Partial derivatives · B2 Tangent planes and local linearization · B3 The gradient and directional derivatives · B4 The multivariable chain rule · B5 The Hessian and critical points · B6 Extreme values on a region · B7 Lagrange multipliers |
| 3C Multiple integrals | C1 Double integrals as volume · C2 Iterated integrals and the order of integration · C3 Double integrals in polar coordinates · C4 Triple integrals · C5 Cylindrical and spherical integrals · **C6 Jacobian and coordinate transformation laboratory (flagship)** · C7 Volume, mass and centre of mass |
| 3D Vector fields and line integrals | **D1 Vector field laboratory (flagship)** · D2 Scalar line integrals · D3 Vector line integrals and work · D4 Conservative fields and path independence |
| 3E Surface integrals and the theorems | E1 Parametric surfaces and normal vectors · E2 Surface area and scalar surface integrals · E3 Flux through an oriented surface · E4 Green's theorem · **E5 Stokes' theorem laboratory (flagship)** · E6 The divergence theorem |

Every topic in the brief's five lists is covered: 3D coordinates (A1), functions of several variables (A2), surfaces
(A3, E1), parametric curves (A5), vector-valued functions (A6), contour maps (A4), cylindrical and spherical
coordinates (A8, C5), velocity, acceleration and curvature (A7); partial derivatives (B1), tangent planes and
linearization (B2), gradients and directional derivatives (B3), the chain rule (B4), Hessians and critical points
(B5), constrained optimization (B6, B7), Lagrange multipliers (B7); double and iterated integrals and changing the
order (C1, C2), triple integrals (C4), polar, cylindrical and spherical coordinates (C3, C5), Jacobians and
coordinate transformations (C6), volume and mass (C7); 2D and 3D fields, streamlines, divergence and curl (D1),
conservative fields and potentials (D4), scalar and vector line integrals and work (D2, D3), path independence (D4);
parametric surfaces, normals and orientation (E1), surface area and scalar surface integrals (E2), flux (E3), Green's,
Stokes' and the divergence theorems (E4, E5, E6).

---

## Package 3A: Three-dimensional foundations

Specified in full in `08-math-specs-3a.md`; summarised here.

### A1. Coordinates and distance in space
- **Objectives:** place points in a right-handed system; read coordinates from projections; use the distance
  formula; recognise x = c as a plane and the equation of a sphere.
- **Prerequisites:** Linearia *Vectors and span*.
- **Equations:** d = √((x₂ − x₁)² + (y₂ − y₁)² + (z₂ − z₁)²); (x − a)² + (y − b)² + (z − c)² = R².
- **Assumptions:** Euclidean space, equal units on all axes.
- **Parameters:** two points (drag, arrow keys, or exact entry); a sphere's centre and radius; projections on/off.
- **Geometry:** the distance as the diagonal of a box with edges |Δx|, |Δy|, |Δz|; shadows on the coordinate planes.
- **Exact / approximate:** exact for fractional coordinates (square roots simplified, as in Linearia).
- **Algorithms:** none beyond square-root simplification.
- **Misconceptions:** "x = 2 is a line" (in space it is a plane); a left-handed picture of the axes.
- **Edge cases:** equal points; points on an axis or a coordinate plane (no octant).
- **Activity:** none.
- **Verification:** distances and sphere membership in exact arithmetic.

### A2. Functions of several variables
- **Objectives:** domain and range of f(x, y); the graph z = f(x, y) as a surface; why f(x, y, z) cannot be graphed and
  is shown by level surfaces instead.
- **Prerequisites:** A1.
- **Equations:** graph {(x, y, f(x, y))}; domain conditions from square roots (≥ 0), logarithms (> 0), denominators (≠ 0).
- **Assumptions:** real-valued functions in the parser's grammar.
- **Parameters:** preset or typed f; the window; a probe point.
- **Geometry:** the surface above its domain, the domain shaded in the plane, excluded points and curves marked.
- **Exact / approximate:** domain conditions derived symbolically from the expression; values exact for polynomials at
  fractional points; the drawn surface approximate.
- **Algorithms:** grid sampling with refinement near the domain's edge; values outside the window clipped with a note.
- **Misconceptions:** the domain is a region of the plane, not an interval; the graph and a level set are different
  objects.
- **Edge cases:** empty domain; undefined along a curve (1/(x − y)); unbounded values.
- **Activity:** none.
- **Verification:** values and domain conditions against SymPy on sampled points.

### A3. Interactive surfaces: traces and quadrics
- **Objectives:** understand a surface by its traces in x = k, y = k, z = k; recognise the six quadric surfaces from
  their equations.
- **Prerequisites:** A2.
- **Equations:** ellipsoid x²/a² + y²/b² + z²/c² = 1; hyperboloid of one sheet x²/a² + y²/b² − z²/c² = 1; of two sheets
  −x²/a² − y²/b² + z²/c² = 1; elliptic cone x²/a² + y²/b² = z²/c²; elliptic paraboloid z/c = x²/a² + y²/b²; hyperbolic
  paraboloid z/c = y²/b² − x²/a².
- **Assumptions:** a, b, c > 0; axis-aligned forms (rotated quadrics are out of scope).
- **Parameters:** surface type, a, b, c, the trace plane and its position k.
- **Geometry:** the trace drawn on the surface and, flattened, beside it as a conic.
- **Exact / approximate:** trace equations and their conic type exact; the mesh approximate.
- **Algorithms:** quadrics drawn from exact parametrizations (no implicit meshing).
- **Misconceptions:** one sheet against two (the sign of the z² term); "a paraboloid's traces are all circles".
- **Edge cases:** a trace plane that misses the surface (empty trace); a trace that is a point or two lines; the
  cone's apex.
- **Activity:** Read the mountain.
- **Verification:** each parametrization satisfies its equation symbolically; trace types against SymPy.

### A4. Contour maps and level curves
- **Objectives:** level curves f(x, y) = c; spacing and steepness; matching a contour map with its surface; level
  surfaces of f(x, y, z).
- **Prerequisites:** A2.
- **Equations:** L_c = {(x, y) : f(x, y) = c}.
- **Assumptions:** f continuous on the window.
- **Parameters:** f; the levels (count or spacing); a highlighted level; a probe point; surface and map side by side.
- **Geometry:** each level is the shadow of a horizontal slice of the surface.
- **Exact / approximate:** the equations of the levels exact; the drawn curves approximate.
- **Algorithms:** marching squares with the crossing on each cell edge refined by Newton's method, an asymptotic
  decider for ambiguous cells; level surfaces by marching tetrahedra.
- **Misconceptions:** contours are paths to walk; equally spaced levels mean a linear surface; contour lines can never
  meet (they can, at a saddle's level).
- **Edge cases:** a saddle level where curves cross; a flat region where the level set has area; a level that is not
  attained; spacing finer than the grid.
- **Activity:** Read the mountain.
- **Verification:** every drawn point's residual |f − c| within tolerance; component counts for presets against known
  answers.

### A5. Parametric curves in space
- **Objectives:** r(t) = (x(t), y(t), z(t)); the difference between a curve and a parametrization; direction of travel.
- **Prerequisites:** A1; Calculo *Parametric and polar curves*.
- **Equations:** r(t), t ∈ [a, b].
- **Assumptions:** continuous components.
- **Parameters:** preset or typed components; the t-interval; a moving point; reparametrizations t → 2t, t → −t.
- **Geometry:** the moving point and its trail; the curve's shadows on the coordinate planes.
- **Exact / approximate:** points exact for polynomials at fractional t; the drawn curve approximate.
- **Algorithms:** adaptive sampling by turning angle.
- **Misconceptions:** the picture is not a graph of t; the same curve has many parametrizations.
- **Edge cases:** a constant curve; self-intersections; cusps where r′ = 0.
- **Activity:** Ride the helix.
- **Verification:** sampled points satisfy the components; reparametrizations trace the same set.

### A6. Vector-valued functions: tangents and arc length
- **Objectives:** r′(t) as the limit of secant vectors; the tangent line; unit tangent T; arc length and why it does
  not depend on the parametrization.
- **Prerequisites:** A5; Calculo *The derivative and tangent line*, *Arc length*.
- **Equations:** r′(t) = lim_{h→0} (r(t + h) − r(t))/h; T = r′/|r′|; L = ∫_a^b |r′(t)| dt.
- **Assumptions:** r continuously differentiable on [a, b].
- **Parameters:** t₀; h for the secant; the interval; the number of chords in an inscribed polygon.
- **Geometry:** secant vectors turning into the tangent; inscribed polygons approaching the length.
- **Exact / approximate:** derivatives symbolic; lengths exact where a closed form exists (the helix), otherwise by
  quadrature with an error estimate.
- **Algorithms:** adaptive Gauss–Kronrod for the length.
- **Misconceptions:** |r′| is speed, not length; the tangent vector's length depends on the parametrization, the
  curve's length does not.
- **Edge cases:** r′(t₀) = 0 (no unit tangent); a corner; infinite length.
- **Activity:** Ride the helix.
- **Verification:** SymPy derivatives; lengths with mpmath; invariance under reparametrization.

### A7. Velocity, acceleration and curvature
- **Objectives:** v, a and speed; tangential and normal components of a; curvature; the T, N, B frame; the osculating
  circle.
- **Prerequisites:** A6; Linearia *Determinants and volume* (the cross product).
- **Equations:** κ = |r′ × r″|/|r′|³; a = (d|v|/dt) T + κ|v|² N; B = T × N; τ = (r′ × r″) · r‴ / |r′ × r″|².
- **Assumptions:** r three times differentiable; r′ ≠ 0 where κ is shown.
- **Parameters:** t (the moving point), the preset, the speed of traversal.
- **Geometry:** the frame moving with the point; the osculating circle of radius 1/κ in the osculating plane.
- **Exact / approximate:** symbolic for presets (the helix (a cos t, a sin t, bt) has κ = a/(a² + b²)).
- **Algorithms:** evaluation of symbolic derivatives.
- **Misconceptions:** constant speed means zero acceleration; curvature depends on how fast the curve is traced.
- **Edge cases:** a straight line (κ = 0, N undefined); r′ = 0; points where N flips.
- **Activity:** Ride the helix.
- **Verification:** κ by two formulas (cross product and |dT/ds|) agree symbolically; T, N, B orthonormal; the two
  components rebuild a.

### A8. Cylindrical and spherical coordinates
- **Objectives:** convert between systems; the coordinate surfaces (cylinder, half-plane, cone, sphere); describe
  regions by symmetry.
- **Prerequisites:** A1; Calculo *Polar area*.
- **Equations:** §5.1 of the principles.
- **Assumptions:** r, ρ ≥ 0; θ ∈ [0, 2π); φ ∈ [0, π] from the positive z-axis.
- **Parameters:** a point by any of the three systems; the coordinate surfaces through it; the convention named in
  words.
- **Geometry:** the three surfaces through a point meet at it.
- **Exact / approximate:** exact for special angles (multiples of π/6 and π/4), otherwise approximate.
- **Algorithms:** atan2 for θ; φ = arccos(z/ρ), clamped.
- **Misconceptions:** φ measured from the xy-plane; confusing r with ρ; negative r or ρ.
- **Edge cases:** the origin (θ and φ undefined); the z-axis (θ undefined).
- **Activity:** none.
- **Verification:** round trips; exact special angles against SymPy.

---

## Package 3B: Multivariable differentiation

### B1. Partial derivatives
- **Objectives:** f_x and f_y as slopes of traces; notation; second partials; when mixed partials agree.
- **Prerequisites:** A3, A4; Calculo *The derivative and tangent line*.
- **Equations:** f_x(a, b) = lim_{h→0} (f(a + h, b) − f(a, b))/h; Clairaut: f_xy = f_yx where both are continuous.
- **Assumptions:** the limit exists.
- **Parameters:** the point, the variable, h, the function.
- **Geometry:** the trace through the point and its tangent line; the difference quotient as a secant.
- **Exact / approximate:** partials symbolic; difference quotients exact for polynomials at fractional h.
- **Algorithms:** `sym.js`; difference quotients with a cancellation warning for very small h.
- **Misconceptions:** "hold y at zero" instead of constant; partials existing means f is continuous (counterexample in
  §5.2); mixed partials always equal.
- **Edge cases:** |x| at 0 (no partial); f = xy(x² − y²)/(x² + y²) with f(0, 0) = 0, where f_xy(0, 0) = −1 and
  f_yx(0, 0) = 1.
- **Activity:** none.
- **Verification:** SymPy partials; the counterexamples' values computed exactly from limits.

### B2. Tangent planes and local linearization
- **Objectives:** the tangent plane; the linear approximation; differentiability as the error shrinking faster than
  the distance; zooming in until the surface looks flat.
- **Prerequisites:** B1; Linearia *Matrix transformations*.
- **Equations:** z = f(a, b) + f_x(a, b)(x − a) + f_y(a, b)(y − b); f differentiable at (a, b) when
  (f(a + h, b + k) − L(a + h, b + k))/√(h² + k²) → 0.
- **Assumptions:** partials exist at the point.
- **Parameters:** the point; the zoom; a distance for the error.
- **Geometry:** the surface and plane meeting (drawn correctly by the depth buffer); the error ratio against distance.
- **Exact / approximate:** the plane symbolic; errors exact for polynomials at fractional points.
- **Algorithms:** the error ratio sampled on circles of decreasing radius (evidence, not proof).
- **Misconceptions:** a tangent plane exists whenever the partials do; the approximation is good far away.
- **Edge cases:** the cone √(x² + y²) at the origin; xy/(x² + y²) (partials exist, not differentiable); √|xy|.
- **Activity:** none.
- **Verification:** SymPy planes; the error ratio's limit for presets computed symbolically.

### B3. The gradient and directional derivatives
- **Objectives:** D_u f = ∇f · u for a unit vector u; the gradient's direction and length; the gradient is
  perpendicular to level curves.
- **Prerequisites:** B2, A4; Linearia *Orthogonality and projections*.
- **Equations:** ∇f = (f_x, f_y); D_u f = ∇f · u, |u| = 1; max_u D_u f = |∇f|, at u = ∇f/|∇f|.
- **Assumptions:** f differentiable at the point.
- **Parameters:** the point, the direction (an angle or a typed vector, normalised and the normalisation shown).
- **Geometry:** the gradient drawn in the plane on the contour map; the vertical section in direction u and its
  slope.
- **Exact / approximate:** exact for polynomials at fractional points and special angles.
- **Algorithms:** the section's slope by difference quotient, shown beside ∇f · u.
- **Misconceptions:** the gradient lies on the surface; using a vector that is not a unit vector; "uphill along the
  surface".
- **Edge cases:** ∇f = 0; a point where directional derivatives exist but are not ∇f · u (f = x²y/(x⁴ + y²)).
- **Activity:** Walk uphill fastest.
- **Verification:** SymPy gradients; ∇f · u against the limit; ∇f perpendicular to the level curve's tangent.

### B4. The multivariable chain rule
- **Objectives:** d/dt f(x(t), y(t)) = f_x x′ + f_y y′; tree diagrams; the chain rule as a product of Jacobian
  matrices; implicit differentiation.
- **Prerequisites:** B2, A6; Calculo *The chain rule*; Linearia *Composition and inverses*.
- **Equations:** D(f ∘ g)(t) = Df(g(t)) Dg(t); dy/dx = −F_x/F_y for F(x, y) = 0.
- **Assumptions:** f and g differentiable.
- **Parameters:** a path on the contour map; f; t.
- **Geometry:** the rate of climb along the path = ∇f · velocity.
- **Exact / approximate:** symbolic.
- **Algorithms:** a finite difference of the composite shown beside the formula.
- **Misconceptions:** adding partials without the inner derivatives; multiplying matrices in the wrong order.
- **Edge cases:** a path through a point where f is not differentiable; velocity 0; F_y = 0.
- **Activity:** none.
- **Verification:** SymPy derivative of the composite against the product of Jacobians.

### B5. The Hessian and critical points
- **Objectives:** find critical points; classify them; the Hessian's eigenvalues as the principal curvatures of the
  quadratic approximation.
- **Prerequisites:** B3; Calculo *Optimization*; Linearia *Eigenvalues and eigenvectors*.
- **Equations:** ∇f = 0; H = [[f_xx, f_xy], [f_yx, f_yy]]; D = f_xx f_yy − f_xy²; D > 0 and f_xx > 0 minimum, D > 0 and
  f_xx < 0 maximum, D < 0 saddle, D = 0 inconclusive.
- **Assumptions:** second partials continuous near the point.
- **Parameters:** presets with parameters; a probe; the quadratic approximation's surface.
- **Geometry:** bowl, cap and saddle as quadratic forms; eigenvectors as principal directions.
- **Exact / approximate:** critical points exact when the system is solvable in closed form (linear or quadratic
  presets); the Hessian exact; eigenvalues with square roots (Linearia's engine).
- **Algorithms:** Newton's method from a grid of starts, deduplicated, for other functions; the page says "found N
  critical points in the window; others may exist".
- **Misconceptions:** D = 0 means a saddle; testing f_xx alone; every critical point is an extremum.
- **Edge cases:** x⁴ + y⁴ and x⁴ − y⁴ (D = 0); a line of critical points (f = (x − y)²).
- **Activity:** Is it a saddle?
- **Verification:** SymPy solutions and classifications for presets; the determinant test against the eigenvalue
  signs.

### B6. Extreme values on a region
- **Objectives:** a continuous function on a closed bounded region has a maximum and a minimum; find them among
  interior critical points, boundary extrema and corners.
- **Prerequisites:** B5, A5.
- **Equations:** candidates = interior critical points ∪ extrema of f along each boundary piece ∪ corners.
- **Assumptions:** f continuous on a closed, bounded region.
- **Parameters:** the region (rectangle, disc, triangle); f.
- **Geometry:** f along the boundary drawn as a one-variable graph beside the surface.
- **Exact / approximate:** exact for polynomial presets.
- **Algorithms:** boundary pieces parametrized; one-variable search (sampling then Brent's method); interior Newton.
- **Misconceptions:** forgetting the boundary or the corners; expecting extrema on open or unbounded regions.
- **Edge cases:** f constant along a boundary piece; an unbounded region; a discontinuous f.
- **Activity:** none.
- **Verification:** SymPy candidates; a dense grid as an independent (inexact) check.

### B7. Lagrange multipliers
- **Objectives:** extremize f subject to g = c; ∇f = λ∇g at constrained extrema where ∇g ≠ 0; the level curve of f
  tangent to the constraint; λ as the rate at which the optimum changes with c.
- **Prerequisites:** B3, B6.
- **Equations:** ∇f = λ∇g, g = c; λ = d f*/dc.
- **Assumptions:** f and g continuously differentiable; ∇g ≠ 0 on the constraint.
- **Parameters:** f, g, c; a point moving along the constraint; both gradients drawn.
- **Geometry:** the level curves of f sliding until one just touches the constraint.
- **Exact / approximate:** exact for presets whose systems have closed-form solutions.
- **Algorithms:** Newton on the system from many starts, and, independently, one-variable search along a
  parametrization of the constraint.
- **Misconceptions:** λ must be positive; every solution is a maximum; the method finds extrema on unbounded
  constraints.
- **Edge cases:** ∇g = 0 on the constraint: minimizing f = x on y² − x³ = 0 has its minimum at the origin, which the
  Lagrange equations miss; a constraint with no maximum; two constraints in 3D.
- **Activity:** The best box on a budget.
- **Verification:** SymPy solutions of the systems; agreement with the parametrized search.

---

## Package 3C: Multiple integrals

### C1. Double integrals as volume
- **Objectives:** Riemann sums over rectangles; the double integral as their limit; signed volume.
- **Prerequisites:** A2; Calculo *Riemann sums*.
- **Equations:** ∬_R f dA = lim Σ f(x*_ij, y*_ij) ΔA.
- **Assumptions:** f integrable on R (continuous, or with discontinuities on a set of area zero).
- **Parameters:** subdivisions m × n; sample point rule; f.
- **Geometry:** boxes approaching the solid; boxes below the plane counted negative.
- **Exact / approximate:** sums exact for polynomials at fractional points; integrals exact for polynomials over
  rectangles.
- **Algorithms:** `poly.js`; adaptive quadrature otherwise.
- **Misconceptions:** a double integral is always a volume; the midpoint rule is always best.
- **Edge cases:** f changing sign; f discontinuous along a line.
- **Activity:** none.
- **Verification:** sums recomputed with fractions; integrals against SymPy.

### C2. Iterated integrals and the order of integration
- **Objectives:** regions of type I and II; Fubini's theorem; reversing the order with correct bounds.
- **Prerequisites:** C1; Calculo *Accumulation and the FTC*.
- **Equations:** ∬_D f dA = ∫_a^b ∫_{g₁(x)}^{g₂(x)} f dy dx = ∫_c^d ∫_{h₁(y)}^{h₂(y)} f dx dy.
- **Assumptions:** f continuous on D; boundaries continuous.
- **Parameters:** the region; the slice; the order.
- **Geometry:** a slice sweeping the region; the cross-section's area A(x) as a graph.
- **Exact / approximate:** exact for polynomial integrands between polynomial boundaries.
- **Algorithms:** inner and outer Gauss–Kronrod; regions split where a boundary is not a function of the other
  variable.
- **Misconceptions:** reversing the order by swapping the numbers; constant bounds on a non-rectangular region.
- **Edge cases:** a region that must be split; the Fubini counterexample (§5.2).
- **Activity:** Turn the order around.
- **Verification:** both orders computed independently and compared with SymPy's exact value.

### C3. Double integrals in polar coordinates
- **Objectives:** dA = r dr dθ and why the factor r appears; polar descriptions of discs, annuli, cardioids and petals.
- **Prerequisites:** C2, A8.
- **Equations:** ∬_D f dA = ∫_α^β ∫_{r₁(θ)}^{r₂(θ)} f(r cos θ, r sin θ) r dr dθ.
- **Assumptions:** r₁ ≤ r₂, both ≥ 0; 0 ≤ β − α ≤ 2π.
- **Parameters:** Δr, Δθ; the region; f.
- **Geometry:** polar rectangles of area ≈ r Δr Δθ; the error if the r is left out, shown.
- **Exact / approximate:** exact for polynomials in x and y over discs and annuli.
- **Algorithms:** iterated quadrature.
- **Misconceptions:** forgetting r; the θ-range of a petal; negative r.
- **Edge cases:** the origin; a region not star-shaped from the origin.
- **Activity:** Unwrap the disc.
- **Verification:** polar and Cartesian results computed independently and compared with SymPy.

### C4. Triple integrals
- **Objectives:** triple integrals over boxes and general solids; the six orders; projections of solids.
- **Prerequisites:** C2, A3.
- **Equations:** ∭_E f dV over solids of types 1, 2 and 3.
- **Assumptions:** f continuous; E bounded by graphs of continuous functions.
- **Parameters:** the solid (a tetrahedron, between a paraboloid and a plane, …); the order; a slice.
- **Geometry:** the solid, a slice, its projection onto a coordinate plane.
- **Exact / approximate:** exact for polynomials over polytopes; otherwise iterated quadrature in a worker.
- **Algorithms:** iterated adaptive quadrature; Monte Carlo as an independent rough check (labelled as such).
- **Misconceptions:** the innermost bounds may depend only on outer variables; using the wrong projection.
- **Edge cases:** solids needing to be split; singular integrands; unbounded solids (refused).
- **Activity:** none.
- **Verification:** SymPy in several orders.

### C5. Cylindrical and spherical integrals
- **Objectives:** dV = r dz dr dθ and dV = ρ² sin φ dρ dφ dθ; choosing coordinates by symmetry.
- **Prerequisites:** C4, A8.
- **Equations:** as stated; volume elements drawn as small curved boxes.
- **Assumptions:** the conventions of §5.1.
- **Parameters:** the solid (cylinder, cone, sphere, an "ice-cream cone"); the system; Δ-sizes of the curved box.
- **Geometry:** the curved box and its approximate edge lengths dr, r dθ, dz or dρ, ρ dφ, ρ sin φ dθ.
- **Exact / approximate:** exact volumes in π and square roots for the presets.
- **Algorithms:** iterated quadrature.
- **Misconceptions:** missing ρ² sin φ; φ running to 2π.
- **Edge cases:** the origin and the z-axis, where the volume element is 0.
- **Activity:** none.
- **Verification:** the same integral in two systems against SymPy.

### C6. Jacobian and coordinate transformation laboratory (flagship)
Specified in `06-flagships.md` §6.2.

### C7. Volume, mass and centre of mass
- **Objectives:** mass = ∭ δ dV; first moments; centre of mass; symmetry arguments and when they fail.
- **Prerequisites:** C4, C5.
- **Equations:** m = ∭_E δ dV; x̄ = (1/m) ∭_E x δ dV, and likewise ȳ, z̄.
- **Assumptions:** density continuous and ≥ 0, not identically 0.
- **Parameters:** the solid; the density.
- **Geometry:** the balance point; symmetry planes drawn.
- **Exact / approximate:** exact for polynomial densities on the presets.
- **Algorithms:** iterated quadrature.
- **Misconceptions:** the centre of mass is always inside the solid (a thin hemispherical shell's is not); symmetry
  applies even when the density is not symmetric.
- **Edge cases:** zero mass (refused); a negative density (refused).
- **Activity:** none.
- **Verification:** SymPy.

---

## Package 3D: Vector fields and line integrals

### D1. Vector field laboratory (flagship)
Specified in `06-flagships.md` §6.1.

### D2. Scalar line integrals
- **Objectives:** ∫_C f ds as a weighted length; mass of a wire; average value along a curve; independence of
  parametrization and direction.
- **Prerequisites:** A6, C1.
- **Equations:** ∫_C f ds = ∫_a^b f(r(t)) |r′(t)| dt.
- **Assumptions:** r piecewise smooth; f continuous on C.
- **Parameters:** the curve, f, the parametrization (including reversed).
- **Geometry:** a "curtain" of height f standing on the curve; its area is the integral when f ≥ 0.
- **Exact / approximate:** exact where the integrand has a closed form; otherwise quadrature.
- **Algorithms:** Gauss–Kronrod on each smooth piece.
- **Misconceptions:** forgetting |r′(t)|; expecting the sign to flip with direction.
- **Edge cases:** pieces of a curve; r′ = 0 at points.
- **Activity:** none.
- **Verification:** SymPy; the same value for reversed and re-parametrized curves.

### D3. Vector line integrals and work
- **Objectives:** ∫_C F · dr as the sum of tangential components; work; reversing direction flips the sign;
  circulation around a closed curve.
- **Prerequisites:** D1, D2.
- **Equations:** ∫_C F · dr = ∫_a^b F(r(t)) · r′(t) dt = ∫_C F · T ds.
- **Assumptions:** F continuous on C; C piecewise smooth and oriented.
- **Parameters:** the field, the path (drawn or preset), its direction.
- **Geometry:** the tangential component along the path, coloured by sign; the running total.
- **Exact / approximate:** exact where possible; otherwise quadrature.
- **Algorithms:** Gauss–Kronrod per piece.
- **Misconceptions:** confusing with D2; the work being independent of the path in every field.
- **Edge cases:** a path through a singular point of F (refused); closed paths.
- **Activity:** Work against the wind.
- **Verification:** SymPy; sign reversal; agreement of ∫ F · T ds with ∫ F · r′ dt.

### D4. Conservative fields and path independence
- **Objectives:** the fundamental theorem for line integrals; path independence ⇔ zero circulation ⇔ conservative
  (on a connected open region); the curl test and its condition; finding a potential.
- **Prerequisites:** D3, B4.
- **Equations:** ∫_C ∇f · dr = f(B) − f(A); F = ∇f has curl 0; curl F = 0 on a simply connected region implies F is
  conservative.
- **Assumptions:** §5.3.
- **Parameters:** the field, two paths with the same ends, the region.
- **Geometry:** two paths and their two integrals; the potential's contour map.
- **Exact / approximate:** potentials found symbolically for presets.
- **Algorithms:** integrating P in x, then matching ∂/∂y; quadrature for the line integrals.
- **Misconceptions:** zero curl always means conservative (the punctured plane, §5.2).
- **Edge cases:** the field (−y, x)/(x² + y²); a region with a hole.
- **Activity:** Is this field conservative?
- **Verification:** SymPy potentials (∇f = F); line integrals against f(B) − f(A).

---

## Package 3E: Surface integrals and the integral theorems

### E1. Parametric surfaces and normal vectors
- **Objectives:** r(u, v); grid lines; r_u, r_v and the normal r_u × r_v; orientation; a non-orientable surface.
- **Prerequisites:** A3, A6; Linearia *Determinants and volume* (the cross product).
- **Equations:** N = r_u × r_v; n = N/|N|.
- **Assumptions:** r continuously differentiable.
- **Parameters:** the surface (sphere, cylinder, torus, graph, Möbius strip), a point (u, v), the orientation.
- **Geometry:** the parameter rectangle mapped onto the surface; the normal moving with the point; a normal carried
  around the Möbius strip coming back reversed.
- **Exact / approximate:** symbolic normals.
- **Algorithms:** mesh from the parameter grid.
- **Misconceptions:** every surface has two sides; the normal's direction is unique.
- **Edge cases:** points where r_u × r_v = 0 (a sphere's poles, a cone's apex).
- **Activity:** none.
- **Verification:** SymPy normals; N · r_u = N · r_v = 0.

### E2. Surface area and scalar surface integrals
- **Objectives:** dS = |r_u × r_v| du dv; the area of a graph √(1 + f_x² + f_y²) dA; ∬_S f dS.
- **Prerequisites:** E1, C2, C6.
- **Equations:** Area = ∬_D |r_u × r_v| du dv; ∬_S f dS = ∬_D f(r(u, v)) |r_u × r_v| du dv.
- **Assumptions:** r one-to-one on the interior of D.
- **Parameters:** the surface, f, the parameter grid.
- **Geometry:** parallelograms r_u Δu × r_v Δv tiling the surface.
- **Exact / approximate:** exact for spheres (4πa²), cylinders, cones and simple graphs.
- **Algorithms:** iterated quadrature.
- **Misconceptions:** area depends on orientation; area equals the area of the parameter domain.
- **Edge cases:** parametrizations that cover part of the surface twice.
- **Activity:** none.
- **Verification:** SymPy.

### E3. Flux through an oriented surface
- **Objectives:** ∬_S F · n dS; what orientation means for the sign; closed surfaces and outward flux.
- **Prerequisites:** E2, D1.
- **Equations:** ∬_S F · n dS = ∬_D F(r(u, v)) · (r_u × r_v) du dv (with r_u × r_v pointing along the chosen
  orientation).
- **Assumptions:** S oriented; F continuous on S.
- **Parameters:** the field, the surface, the orientation.
- **Geometry:** arrows through the surface, coloured by the sign of F · n; a net with flow through it.
- **Exact / approximate:** exact where possible; otherwise quadrature.
- **Algorithms:** iterated quadrature.
- **Misconceptions:** flux is the surface area; larger surfaces always have more flux; the sign does not depend on
  orientation.
- **Edge cases:** F tangent to S (flux 0); a field singular on S (refused).
- **Activity:** What flows out.
- **Verification:** SymPy; the sign flips with the orientation.

### E4. Green's theorem
- **Objectives:** circulation form and flux form; the hypotheses; regions with holes.
- **Prerequisites:** D3, C2, D1.
- **Equations:** §5.3.
- **Assumptions:** §5.3, checked on the page.
- **Parameters:** the field, the region (with or without holes), the orientation.
- **Geometry:** a grid of small squares whose inner edges cancel; both sides of the equation with their estimates.
- **Exact / approximate:** both sides exact for polynomial fields over polygons and discs.
- **Algorithms:** both sides by independent quadrature.
- **Misconceptions:** the theorem applies to any closed curve; orientation does not matter.
- **Edge cases:** (−y, x)/(x² + y²) around the origin (a hypothesis fails; the sides disagree); holes.
- **Activity:** none (the flagship E5 builds on it).
- **Verification:** both sides against SymPy separately.

### E5. Stokes' theorem laboratory (flagship)
Specified in `06-flagships.md` §6.3.

### E6. The divergence theorem
- **Objectives:** outward flux through a closed surface equals the integral of the divergence inside; sources and
  sinks; the hypotheses.
- **Prerequisites:** E3, C5, D1.
- **Equations:** §5.3.
- **Assumptions:** §5.3, checked on the page.
- **Parameters:** the field, the solid (box, ball, cylinder), a small probe box.
- **Geometry:** small boxes whose shared faces cancel; flux through each face of a box.
- **Exact / approximate:** both sides exact for polynomial fields on boxes and balls.
- **Algorithms:** surface quadrature face by face; volume quadrature.
- **Misconceptions:** zero divergence means zero flux through every surface (not if a singularity is enclosed:
  F = r/|r|³ through a sphere about the origin gives 4π).
- **Edge cases:** the inverse-square field and spheres that do or do not enclose the origin.
- **Activity:** What flows out.
- **Verification:** both sides against SymPy separately.

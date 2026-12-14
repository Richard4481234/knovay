# 8. Mathematical specifications: package 3A (three-dimensional foundations)

**Status: specification for review, the first development package. Not implemented.** It assumes the groundwork of
`02-architecture.md` §2.3 (several labs in the build, the larger progress cap, expression trees, `view3d`) and the
conventions of `05-vector-calculus-principles.md`. Each explorer lists: inputs and their validation, presets with
values that tests check exactly, readouts (exact or ≈), algorithms with their tolerances, the drawing, investigations
(completed only by the learner's actions, as in Linearia), the link fragment, and the checks.

## 8.0 Common to every 3A explorer

- **Input.** Expressions through `expr.js` trees: numbers, + − × ÷ ^, implicit multiplication, sqrt, cbrt, abs, exp,
  ln, sin, cos, tan, asin, acos, atan, pi, e, and the explorer's variables. At most 200 characters, 120 tokens, depth
  24 (the existing limits). Errors name the problem ("Unknown name q; the variables here are x and y").
- **Numbers.** Fractions and decimals are exact (as in Linearia); π and functions of numbers make a result
  approximate unless a special value applies (sin(π/6) = 1/2 and the like, from a table of exact values for multiples
  of π/6 and π/4).
- **Readouts.** Exact values in simplest form with spoken words; approximate values with ≈, six significant figures,
  and how they were obtained.
- **Window.** x, y, z ∈ [−5, 5] by default, adjustable; values outside are clipped with a note, never silently.
- **View.** `view3d` with Linearia's camera controls; Front/Side/Top/Reset; axes and their positive directions
  always labelled; a "flat" 2D view where a 2D view says more (contour maps).
- **Accessibility.** Every drawing has a description that changes with it; every value shown in the drawing is also in
  text; every drag has a keyboard equivalent; a table view for sampled values.
- **Links.** Fragments: `#p=` points, `#f=` functions (URL-encoded text, parsed and checked), `#r=` curves
  (components separated by `;`), `#t=` intervals; a bad fragment is refused with a message and the page keeps its
  default.

## 8.1 A1. Coordinates and distance in space

- **Inputs.** Points P and Q: three coordinates each, exact entry or drag in the view (a dragged point moves in the
  plane parallel to the screen that contains it; Shift+arrow keys move it in z). Optional sphere: centre and radius R
  > 0.
- **Presets** (tested exactly): P = (1, 2, 2), Q = (0, 0, 0): |PQ| = 3. P = (1, 1, 1), Q = (2, 3, 4): |PQ| = √14.
  P = (−1, 2, 0), Q = (3, −2, 7): |PQ| = 9. A point in a coordinate plane, (2, 0, −3): "in the xz-plane, no octant".
  Sphere x² + y² + z² − 2x + 4z = 4: centre (1, 0, −2), radius 3 (completing the square, shown step by step).
- **Readouts.** Coordinates; octant (numbered I–VIII by the sign pattern, or the plane or axis it lies in); |PQ| exact
  (Linearia's square-free simplification); the midpoint; for the sphere, P inside / on / outside, decided exactly.
- **Drawing.** Both points with dashed drops to the xy-plane and the box with edges |Δx|, |Δy|, |Δz| whose diagonal is
  PQ; the sphere as a translucent mesh with its equator and a meridian.
- **Investigations.** (1) Find a point at distance exactly 5 from the origin with no zero coordinate (3, 4, 0 does not
  count). (2) Put P in octant VII. (3) Make a sphere through the origin with centre (1, 2, 2).
- **Checks.** Unit: distance and octant for all presets and 500 seeded random fractional pairs (exact); sphere
  completion for random integer coefficients. Python: distances squared exactly equal; membership exact.

## 8.2 A2. Functions of several variables

- **Inputs.** f(x, y) (typed or preset); window; probe point (x₀, y₀). Optionally f(x, y, z), shown by its level
  surfaces (A4's algorithm).
- **Domain.** Derived from the tree: each sqrt(u) adds u ≥ 0, ln(u) adds u > 0, division by u adds u ≠ 0, asin and
  acos add −1 ≤ u ≤ 1. Conditions shown in words and as inequalities; the domain shaded on the plane by sampling the
  conditions (not by trying to evaluate f).
- **Presets.** f = 4 − x² − y² (domain ℝ², range (−∞, 4]); f = √(9 − x² − y²) (domain the closed disc of radius 3,
  range [0, 3]); f = ln(x − y) (domain the half-plane y < x); f = 1/(x² + y²) (domain ℝ² minus the origin, range
  (0, ∞)); f = sin x cos y.
- **Readouts.** f(x₀, y₀) exact where possible; domain conditions; range, given exactly for presets and stated as
  "sampled range in the window" for typed functions (never claimed as the range).
- **Algorithms.** Surface mesh on an adaptive grid (base 64 × 64; cells refined up to 3 levels where the domain
  condition changes sign inside a cell or the surface's normal turns by more than 20° across it); values beyond the
  window clipped, the clipped part marked.
- **Investigations.** (1) Type a function whose domain is a disc. (2) Find a function whose graph has a hole above
  the origin. (3) Choose a probe where f = 0.
- **Checks.** Domain conditions against SymPy for presets and 200 generated expressions; values exact for polynomial
  presets at fractional points; no mesh vertex outside the domain.

## 8.3 A3. Interactive surfaces: traces and quadrics

- **Inputs.** Surface type (six quadrics, plus "graph of f" from A2); a, b, c ∈ [0.2, 5] (fractions allowed); trace
  family (x = k, y = k, z = k) and k.
- **Parametrizations** (exact, used for drawing): ellipsoid (a sin φ cos θ, b sin φ sin θ, c cos φ); hyperboloid of
  one sheet (a cosh s cos θ, b cosh s sin θ, c sinh s); of two sheets (a sinh s cos θ, b sinh s sin θ, ±c cosh s);
  cone (a s cos θ, b s sin θ, c s); elliptic paraboloid (a s cos θ, b s sin θ, c s²); hyperbolic paraboloid
  (x, y, c(y²/b² − x²/a²)).
- **Traces.** Substituting the plane into the equation gives a conic in the other two variables; its type
  (ellipse, circle, hyperbola, parabola, two lines, a point, empty) is decided exactly from the coefficients, and its
  equation shown in standard form.
- **Presets** (tested): x² + y² + z²/4 = 1 with z = 1: ellipse x² + y² = 3/4 (a circle of radius √3/2); z = x² + y²
  with x = 1: parabola z = y² + 1; x² + y² − z² = 1 with z = 0: unit circle, with x = 1: two lines y = ±z; the cone
  with z = 0: a point; −x² − y² + z² = 1 with z = 1/2: empty.
- **Drawing.** The surface (WebGL); the trace plane, translucent; the trace on the surface in a strong colour and, in
  a 2D inset, flattened with its equation; the depth buffer draws the plane–surface intersection correctly.
- **Investigations.** (1) Find a k where the trace is two lines. (2) Turn a hyperboloid of one sheet into one of two
  sheets by changing one sign. (3) Find a quadric whose traces in all three families are ellipses.
- **Checks.** Parametrizations satisfy their equations symbolically (SymPy simplify to 0); trace types for every
  preset and 300 random rational (a, b, c, k); the empty and degenerate cases.

## 8.4 A4. Contour maps and level curves

- **Inputs.** f(x, y); levels by count (5–30) or spacing; a highlighted level c (slider or typed); the probe; side by
  side or overlaid with the surface. For f(x, y, z): one level surface at a time.
- **Algorithm (2D).** Grid 128 × 128 over the window (adaptive to 256 where the gradient is large relative to the level
  spacing); marching squares; each edge crossing refined by Newton's method on the edge until |f − c| < 10⁻⁹ · max(1, |c|)
  or 20 iterations; ambiguous (saddle) cells resolved by the asymptotic decider (the value at the bilinear saddle point);
  segments joined into polylines. Cells where f is undefined are skipped and the gap drawn as a gap.
- **Algorithm (3D level surfaces).** Marching tetrahedra on a 48³ grid (64³ on desktop), vertices refined along edges
  as above, in a worker.
- **Presets.** f = x² + y² (circles, spacing shrinking as the slope grows); f = x² − y² (hyperbolas; at c = 0 two crossing
  lines); f = sin x sin y (a grid of peaks and pits); f = y − x² (parabolas); a "mountain" sum of three Gaussians with a
  saddle between peaks; f = x² + y² + z² for level surfaces (spheres).
- **Readouts.** The value at the probe; the levels; for the highlighted level, the number of curve pieces in the window
  ("3 pieces in the window"); spacing at the probe ("levels are 0.4 apart in height; here they are 0.12 apart on the map:
  steep").
- **Investigations.** (1) Find the saddle's level, where two contour lines cross. (2) Make the contour lines equally
  spaced (a plane). (3) Find where the surface is steepest from the map alone, then check on the surface.
- **Checks.** For every drawn vertex |f − c| ≤ 10⁻⁸ · scale; piece counts for presets at chosen levels (circle: 1;
  hyperbola at c ≠ 0: 2; at c = 0: the crossing reported); no segment crosses an excluded point.

## 8.5 A5. Parametric curves in space

- **Inputs.** r(t) = (x(t), y(t), z(t)) typed or preset; [a, b] with b > a; the moving point t; reparametrization
  buttons t → 2t (on [a/2, b/2]) and t → −t (reversed direction).
- **Presets.** Helix (cos t, sin t, t/4) on [0, 4π]; twisted cubic (t, t², t³) on [−1.2, 1.2]; a trefoil knot
  ((2 + cos 3t) cos 2t, (2 + cos 3t) sin 2t, sin 3t) on [0, 2π]; the intersection of the cylinder x² + y² = 1 with the
  plane z = 1 − y, r = (cos t, sin t, 1 − sin t); a curve with a cusp (t², t³, 0).
- **Algorithm.** Adaptive sampling: start with 64 intervals; split any interval where the angle between successive
  chords exceeds 3° or the chord is longer than 1/100 of the window, to a maximum of 4,096 points.
- **Drawing.** The curve as a tube (WebGL) with an arrow showing the direction of increasing t; the moving point and its
  shadows on the coordinate planes; the projections as curves on the walls of the box.
- **Investigations.** (1) Find a parametrization that traces the helix twice as fast. (2) Find the t where the twisted
  cubic crosses the plane x + y + z = 1. (3) Make a curve that lies on the cylinder x² + y² = 4.
- **Checks.** Points satisfy their components exactly (fractional t); the cylinder–plane curve satisfies both equations
  symbolically; reparametrized curves give the same point set (sampled), with reversed direction.

## 8.6 A6. Vector-valued functions: tangents and arc length

- **Inputs.** A curve from A5; t₀; h for the secant (h → 0 with a slider down to 10⁻⁶); [a, b] for the length; n chords
  for an inscribed polygon.
- **Readouts.** r′(t₀) symbolic and its value; the secant vector (r(t₀ + h) − r(t₀))/h and its distance from r′(t₀);
  |r′(t₀)| ("speed"); T(t₀); the polygon length L_n; the length L exactly where known, otherwise ≈ with an error
  estimate.
- **Exact lengths for presets.** Helix (cos t, sin t, t/4) on [0, 4π]: |r′| = √17/4, L = √17 π. (t, t², (2/3)t³) on
  [0, 1]: |r′| = 1 + 2t², L = 5/3. (2t, t², ln t) on [1, e]: |r′| = 2t + 1/t, L = e². Circle of radius 3 traced twice:
  L = 12π (and the page notes that a curve traced twice has twice the length of its trace).
- **Algorithms.** Lengths by adaptive Gauss–Kronrod (relative tolerance 10⁻¹⁰, at most 2,000 evaluations), split at
  points where r′ = 0.
- **Investigations.** (1) Find h small enough that the secant is within 0.01 of the tangent. (2) Show that L_n increases
  with n for the helix. (3) Find a parametrization of the same curve with a different speed and the same length.
- **Checks.** SymPy derivatives; the exact lengths above; quadrature against mpmath at 30 digits for 200 generated
  curves; length invariance under t → 2t and t → −t; L_n ≤ L for every n (inscribed polygons are never longer).

## 8.7 A7. Velocity, acceleration and curvature

- **Inputs.** A curve; t (moving point, with play/pause); the vectors shown (v, a, T, N, B, the two components of a);
  the osculating circle on or off.
- **Formulas shown and computed.** v = r′, a = r″, speed |v|, a_T = (v · a)/|v|, a_N = |v × a|/|v| = κ|v|²,
  κ = |r′ × r″|/|r′|³, T = v/|v|, N = (a − a_T T)/|a − a_T T| when a_N ≠ 0, B = T × N, τ = (r′ × r″) · r‴/|r′ × r″|².
- **Presets with exact values.** Helix (a cos t, a sin t, bt): κ = a/(a² + b²), τ = b/(a² + b²), constant speed
  √(a² + b²), a_T = 0. Circle of radius R: κ = 1/R. A line: κ = 0, N and B not defined (said so). Parabola (t, t², 0):
  κ = 2/(1 + 4t²)^{3/2}, largest at the vertex. Uniform circular motion at speed s on radius R: |a| = s²/R although the
  speed is constant.
- **Drawing.** The frame at the moving point; a's components along T and N; the osculating circle in the osculating
  plane; on request, the trail coloured by κ.
- **Investigations.** (1) Find a moment when the speed is constant but the acceleration is not zero. (2) Change b in the
  helix to make its curvature exactly 1/2 when a = 1. (3) Find where the parabola is most curved.
- **Checks.** κ by the cross-product formula and by |dT/ds| agree symbolically for presets and numerically (relative
  10⁻⁹) for 200 generated curves; T, N, B orthonormal to 10⁻¹²; a = a_T T + a_N N; exact preset values.

## 8.8 A8. Cylindrical and spherical coordinates

- **Inputs.** A point given in any of the three systems (the other two update); coordinate surfaces through it
  (cylinder r = c, half-plane θ = c, plane z = c; sphere ρ = c, half-plane θ = c, cone φ = c); a region builder
  (r ≤ a, θ₁ ≤ θ ≤ θ₂, z₁ ≤ z ≤ z₂, and the spherical equivalent) used later by C5.
- **Conventions.** As in §5.1; the page shows, in words, "φ is measured down from the positive z-axis; some physics
  books call this angle θ".
- **Presets with exact values.** (1, 1, √2) Cartesian = (√2, π/4, √2) cylindrical = (2, π/4, π/4) spherical.
  (0, 0, −3) = (0, θ undefined, −3) = (3, θ undefined, π). (−1, √3, 0) = (2, 2π/3, 0) = (2, 2π/3, π/2).
- **Algorithms.** θ = atan2(y, x) mapped to [0, 2π); φ = arccos(z/ρ) with the argument clamped to [−1, 1]; exact values
  for multiples of π/6 and π/4.
- **Investigations.** (1) Find a point with φ = π/4 and r = 1. (2) Describe the region between the cone φ = π/6 and
  the sphere ρ = 2 (the "ice-cream cone") by choosing bounds. (3) Find all points with ρ = r.
- **Checks.** Round trips to 10⁻¹² for 1,000 random points; exact conversions for all special angles against SymPy;
  undefined angles reported, never printed as 0.

## 8.9 Package-level checks

The 3A verification export (`10-verification-plan.md`) covers: distances and spheres (A1), domains and values (A2),
quadric parametrizations and traces (A3), contour residuals and piece counts (A4), curve points and reparametrization
(A5), derivatives and lengths (A6), curvature, torsion and frames (A7), conversions (A8). Every preset value above is a
fixed test. Planted errors: a distance off by one in the radicand, a trace type swapped, a contour vertex moved by
10⁻⁶, a length off by a relative 10⁻⁸, κ off by a relative 10⁻⁹, a frame vector not normalised, φ measured from the
xy-plane. Each must be caught.

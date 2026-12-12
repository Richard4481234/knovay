# 5. Mathematical principles for every Calculo 3D explorer

**Status: proposal.** These rules apply to every explorer and activity in `04-explorers.md`. They are written so
that a test or a reviewer can check them.

## 5.1 Conventions, stated on every page that uses them

- **Coordinates are right-handed**: x toward the viewer's right, y away, z up in the default view; the axes' labels
  and the positive directions are always drawn.
- **Cylindrical coordinates** (r, θ, z): x = r cos θ, y = r sin θ, with r ≥ 0 and θ in [0, 2π) unless a page says
  otherwise.
- **Spherical coordinates** (ρ, θ, φ), the convention of most US calculus textbooks: ρ ≥ 0 the distance from the
  origin, θ the angle in the xy-plane from the positive x-axis, φ ∈ [0, π] the angle **from the positive z-axis**;
  x = ρ sin φ cos θ, y = ρ sin φ sin θ, z = ρ cos φ, dV = ρ² sin φ dρ dφ dθ. Physics books often swap θ and φ; every
  spherical page says which letter is which, in words.
- **Orientation**: a closed plane curve is positively oriented when the region is on its left; a surface's
  orientation is a continuous choice of unit normal; the boundary of an oriented surface is oriented by the
  right-hand rule (walking along the boundary with your head in the direction of the normal, the surface is on your
  left); a closed surface is oriented outward unless a page says otherwise. The chosen orientation is always drawn.
- **Integration bounds** are shown as written in the iterated integral, inner first, with the region drawn and the
  current slice highlighted.

## 5.2 Distinctions the explorers must not blur

Each pair is taught explicitly, with an example where the two come apart.

| Easily confused | Kept apart by | Example where they differ |
|---|---|---|
| **A vector field and its streamlines** | the field gives a vector (direction **and** length) at every point; a streamline is a curve tangent to the field everywhere, and drawing it discards the length. Streamlines are drawn only from chosen starting points, so they are a sample. | F = (x, y) and G = (x, y)/(x² + y²) have the same streamlines (rays from the origin) but different lengths everywhere, and different divergence (2 against 0, away from the origin). |
| **Divergence and visual spreading** | divergence is outward flux per unit area (or volume) in the limit, div F = ∂P/∂x + ∂Q/∂y (+ ∂R/∂z). It is measured by a small box's net flux, not by how the arrows look. | F = (x, −y): streamlines spread apart in x and squeeze together in y; div F = 0. F = (x, 0): parallel streamlines; div F = 1 (the flow speeds up along them). |
| **Curl and the bending of a trajectory** | curl is circulation per unit area in the limit, a measure of local rotation (a small paddle wheel), not of how a single path bends. | F = (y, 0): straight streamlines, curl −1 (in the 2D sense ∂Q/∂x − ∂P/∂y). F = (−y, x)/(x² + y²): circular streamlines, curl 0 everywhere except the origin, where F is not defined. |
| **Scalar and vector line integrals** | ∫_C f ds weights arc length by f and does not depend on the direction of travel; ∫_C F · dr adds up the tangential component of F, and reversing C changes its sign. | Along the unit circle, ∫ 1 ds = 2π in either direction; ∫ (−y, x) · dr = 2π counterclockwise and −2π clockwise. |
| **Surface area and oriented flux** | ∬_S dS ≥ 0 and does not depend on orientation; ∬_S F · n dS depends on the orientation (its sign flips) and can be 0 for a large surface. | The unit sphere has area 4π; the flux of F = (0, 0, 1) through it is 0, through its upper hemisphere oriented upward it is π, and oriented downward −π. |
| **Local differential and global integral quantities** | div F and curl F are values at a point; flux and circulation are numbers for a whole surface or curve. The integral theorems connect them, and only under their hypotheses (§5.3). | F = (−y, x)/(x² + y²) has curl 0 at every point of the punctured plane, yet its circulation around the unit circle is 2π: Green's theorem does not apply, because the disc contains the origin, where F is not defined. |
| **Path independence and zero curl** | zero curl (with continuous partials) gives path independence only on a simply connected region. | The same field: curl 0, but not conservative on the punctured plane. On the plane minus the negative x-axis (simply connected) it is conservative, with potential θ. |
| **Iterated integrals and the double integral** | Fubini's theorem lets the order be swapped when f is integrable over the region (for example continuous on a closed rectangle); without that, the two iterated integrals can differ. | f = (x² − y²)/(x² + y²)² on (0, 1]²: ∫₀¹∫₀¹ f dy dx = π/4 but ∫₀¹∫₀¹ f dx dy = −π/4 (f is not integrable near the origin). |
| **Critical point and extremum** | ∇f = 0 is necessary for an interior extremum of a differentiable f, not sufficient; the second-derivative test can be inconclusive. | f = x² − y² (saddle); f = x⁴ + y⁴ and f = x⁴ − y⁴ both have det H = 0 at the origin, one a minimum, one neither. |
| **Partial derivatives and differentiability** | partial derivatives can exist at a point where f is not differentiable, or not even continuous. | f = xy/(x² + y²), f(0, 0) = 0: both partials at the origin are 0; f is not continuous there (along y = x it equals 1/2). |

## 5.3 Hypotheses of the integral theorems (stated on the pages, in full)

**Fundamental theorem for line integrals.** If C is a piecewise smooth curve from A to B and f has a continuous
gradient on an open set containing C, then ∫_C ∇f · dr = f(B) − f(A).

**Green's theorem.** Let D be a bounded region in the plane whose boundary C consists of finitely many piecewise
smooth simple closed curves, oriented so that D is on the left. If P and Q have continuous first partial derivatives
on an open set containing D and its boundary, then
∮_C P dx + Q dy = ∬_D (∂Q/∂x − ∂P/∂y) dA, and, with n the outward unit normal, ∮_C F · n ds = ∬_D (∂P/∂x + ∂Q/∂y) dA.
A region with holes is allowed; each inner boundary is then traversed clockwise.

**Stokes' theorem.** Let S be an oriented, piecewise smooth surface with unit normal n, bounded by finitely many
simple closed piecewise smooth curves C oriented by the right-hand rule (§5.1). If F has continuous first partial
derivatives on an open set containing S, then ∮_C F · dr = ∬_S (∇ × F) · n dS. The surface must be orientable (a
Möbius strip is not), and F must be smooth on the whole surface, not only near its boundary.

**Divergence theorem.** Let E be a bounded solid region whose boundary S is a closed, piecewise smooth surface (or
finitely many) oriented by the outward unit normal n. If F has continuous first partial derivatives on an open set
containing E and S, then ∯_S F · n dS = ∭_E ∇ · F dV.

These are the textbook-level statements; weaker hypotheses exist and are not needed here. Each theorem page has a
"When does it apply?" panel that checks the current example against the hypotheses and says which one fails, if any
(a field undefined somewhere inside, a surface that is not orientable, a boundary traversed the wrong way, a curve
that is not closed).

## 5.4 Numerical agreement is not a proof

Every theorem laboratory computes both sides **independently** (the line integral by quadrature along the curve, the
surface integral by quadrature over the parameter domain) and shows both with their error estimates. The page says
what the agreement shows: that, for this example, the two numbers agree to within the stated accuracy, which is what
the theorem predicts. It does not say that the agreement proves the theorem, and the explanation section gives the
reason the theorem is true (the argument by small rectangles or small boxes whose inner contributions cancel), marked
as a sketch where it is one. When the hypotheses fail, the laboratory still shows both sides, and they may disagree;
that disagreement is the lesson.

## 5.5 Singularities, discontinuities and approximation error

- A function or field that is undefined at a point (1/r, (−y, x)/r²) is drawn with the point marked and excluded; no
  arrow, surface patch or contour is drawn through it, and integrals that cross it are refused or reported as
  improper, with the reason.
- Piecewise definitions and jumps are drawn as jumps: a piece of geometry is drawn only where it can be shown to lie
  on one piece, and the rest is left out rather than joined by the renderer's interpolation. Sampling is finite, so
  the pages say what may be missed.
- Every approximate number shows how it was obtained (for example "≈ 3.14159, adaptive quadrature, estimated error
  below 10⁻⁸") and is never rounded to look exact. When a tolerance is not met, the page says so instead of showing a
  number.
- Meshes, sample grids and arrow grids are representations; where a feature is smaller than the mesh (a narrow peak,
  a fast oscillation), the page warns that the picture may miss it while the numbers do not.

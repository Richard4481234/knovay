# 6. Three flagship explorers

**Status: proposal.** The three flagships are laboratories, not calculators: the learner changes the objects, both
sides of each identity are computed independently and shown with their accuracy, and the hypotheses are checked on
the page. All three follow `05-vector-calculus-principles.md`.

## 6.1 Vector field laboratory (D1)

**Purpose.** Make local divergence and curl, flow, circulation, sources and sinks visible and measurable, and keep the
field, its streamlines and its derivatives apart.

**Learning objectives.**
1. Read a vector field from arrows, and know what a drawing of arrows hides (length scaling, sampling).
2. Distinguish the field from its streamlines; trace flow lines and particles and know they are integral curves.
3. Measure divergence as outward flux per unit area (volume) of a shrinking probe, and curl as circulation per unit
   area of a shrinking loop (in 3D, the component along the loop's normal).
4. Recognise sources, sinks, rotation and shear, and separate them from how the arrows look.

**Prerequisites.** B1 Partial derivatives, B3 Gradient, A6 Vector-valued functions; Calculo *Slope fields*.

**The experience.**
- **Field.** Presets in 2D: uniform, source (x, y), sink, rotation (−y, x), shear (y, 0), saddle (x, −y), vortex
  (−y, x)/(x² + y²), dipole, the gradient of a chosen f. In 3D: rotation about an axis, helical flow
  (−y, x, 0.3), the inverse-square field r/|r|³. Or typed components (P, Q[, R]) through the parser; parameters as
  sliders (for example a in (x, ay)).
- **Layers**, each switchable: arrows (true length, or equal length with magnitude by colour, labelled as such);
  streamlines from seeds the learner drops by tap or by Enter at the keyboard cursor; particles that move with the
  flow (start/pause, speed); a divergence map (colour, with legend and a symmetric scale around 0); in 3D, the curl
  vector at the probe.
- **Divergence probe.** A small circle (sphere in 3D) or square (cube) that the learner moves and shrinks. Shown: the
  arrows of F · n around its boundary, the net outward flux, the flux divided by the area (volume), and, beside it,
  div F at the centre. As the probe shrinks, the ratio approaches div F; the gap is shown with its size.
- **Curl probe.** A paddle wheel, spinning at half the local curl (the angular velocity of a fluid element in 2D is
  ½(∂Q/∂x − ∂P/∂y)); and a small loop with the circulation divided by its area, approaching the curl. In 3D the loop
  turns; its circulation per area is largest when its normal points along curl F, and equals the component
  (curl F) · n.
- **Built-in contrasts** (one click each): (x, −y), arrows spreading but divergence 0; (x, 0), parallel streamlines
  but divergence 1; (y, 0), straight streamlines but curl −1; the vortex, circular streamlines but curl 0 away from the
  origin.

**Mathematics.** div F = ∂P/∂x + ∂Q/∂y (+ ∂R/∂z); curl F = (∂R/∂y − ∂Q/∂z, ∂P/∂z − ∂R/∂x, ∂Q/∂x − ∂P/∂y), its third
component the scalar curl in 2D; div F(p) = lim (1/|V|) ∮_{∂V} F · n dS and (curl F)(p) · n = lim (1/|A|) ∮_{∂A} F · dr
as the probe shrinks to p. Assumption: F continuously differentiable where the probe sits; points where F is
undefined are marked and the probe refuses to enclose them (it says why).

**Exact and approximate.** div F and curl F symbolic (`sym.js`), exact at fractional points for rational fields;
probe fluxes and circulations by quadrature, with error estimates; streamlines and particles by Dormand–Prince with
a stated tolerance, stopping at singular points, at the window's edge or after a maximum length (and saying which).

**Accessibility.** A generated description of the field ("The field (−y, x) turns counterclockwise about the origin;
its length grows with the distance from the origin; divergence 0 everywhere; curl 2 everywhere."), built from the
symbolic analysis and sampling; a table of field values on a grid; all probe readouts as text; the probe and seeds
moved by arrow keys; animation paused under reduced motion until started.

**Verification.** div and curl against SymPy; the probe ratios' convergence (error falling like the probe's size
squared for smooth fields, checked on presets); streamlines against SciPy's `solve_ivp` at tight tolerance, and the
tangency residual |F × r′|/(|F||r′|) along each; the built-in contrasts' values exact.

**Guided activity.** "Is this field conservative?" (with D4).

## 6.2 Jacobian and coordinate transformation laboratory (C6)

**Purpose.** Connect Linearia's "the determinant is the area (volume) factor of a linear map" to changes of variables
in integrals: a smooth map is nearly linear on a small cell, and |det J| is the factor by which it scales that cell.

**Learning objectives.**
1. See a small (u, v)-cell's image as a curved quadrilateral, nearly the parallelogram spanned by T_u Δu and T_v Δv.
2. Read the Jacobian matrix J and |det J| as the local area (volume) factor, and its sign as orientation.
3. Use ∬_D f(x, y) dA = ∬_{D′} f(T(u, v)) |det J(u, v)| du dv and know its conditions.
4. Derive dA = r dr dθ and dV = ρ² sin φ dρ dφ dθ instead of memorising them.

**Prerequisites.** C3 Polar integrals, B2 Tangent planes; Linearia *Determinants and volume*, *Matrix
transformations*.

**The experience.**
- **Two panels side by side**: the (u, v)-plane with its grid and one highlighted cell the learner moves and resizes,
  and the (x, y)-plane with the image grid, the image of the cell (computed accurately) and the parallelogram of the
  linear approximation (drawn from J). Readouts: the image's area, |det J| Δu Δv, and their ratio, which approaches 1
  as the cell shrinks.
- **Maps**: linear maps (with a link that opens the same matrix in Linearia's *Matrix transformations* exactly),
  polar (r, θ) → (r cos θ, r sin θ), elliptical scaling, (u, v) → (u − v, u + v), a shear-rotation, a folding map
  (u, v) → (u², v); in 3D, cylindrical and spherical, with a cell becoming a curved box.
- **Integration mode**: a region D and an integrand f; both sides of the change-of-variables formula computed
  independently and shown with their estimates.
- **Orientation and folds**: the cell's corners are numbered so a reversal (det J < 0) is visible; where det J = 0
  the image cell collapses, and a non-injective map shows two cells with the same image.

**Mathematics.** J = ∂(x, y)/∂(u, v); area(T(cell)) = ∬_cell |det J| du dv exactly, and ≈ |det J(u₀, v₀)| Δu Δv for a
small cell. The change-of-variables theorem as stated on the page: T is one-to-one and continuously differentiable on
an open set containing D′ (apart from a set of area zero), det J ≠ 0 there (apart from a set of area zero), T(D′) = D,
and f is integrable on D. The page checks the presets against these conditions and names the one that fails (the
folding map is not one-to-one; polar coordinates have det J = 0 at r = 0, a set of area zero, which is allowed).

**Exact and approximate.** J and det J symbolic; areas of image cells exact for linear maps and polar cells
(½(r₂² − r₁²)Δθ); otherwise by quadrature of |det J| over the cell and, independently, by the area of a fine polygon
on the image's boundary.

**Accessibility.** The two panels described in words with the current numbers; the cell moved and resized from the
keyboard; the ratio's approach to 1 available as a table of cell sizes.

**Verification.** J and det J against SymPy; image areas by two independent methods; both sides of every preset
integral against SymPy's exact value; the area ratio's convergence (error falling with the cell size) checked.

**Guided activity.** "Unwrap the disc" (with C3).

## 6.3 Stokes' theorem laboratory (E5)

**Purpose.** Let the learner change a surface, its boundary and a field, and compare the circulation around the
boundary with the flux of the curl through the surface, with orientation and hypotheses always visible.

**Learning objectives.**
1. State Stokes' theorem with its hypotheses and orientation convention.
2. See that the flux of curl F is the same for every surface with the same oriented boundary (where F is smooth).
3. Orient a boundary from a surface's normal by the right-hand rule, and see what a mismatch does.
4. Understand why the theorem holds: small patches' circulations add up, inner edges cancel.
5. Recognise when it does not apply, and see the two sides disagree.

**Prerequisites.** E3 Flux, E4 Green's theorem (and through them D1, D3, E1).

**The experience.**
- **Surfaces with one boundary**: the unit circle in the plane z = 0 bounding a flat disc, the upper hemisphere, a
  family z = h(1 − x² − y²) whose height h the learner drags (including negative h, a bowl), and a tall "bag". The
  boundary can be tilted, stretched into an ellipse and moved; the surface family follows it.
- **Fields**: (−y, x, 0) (curl (0, 0, 2)); (z, x, y) (curl (1, 1, 1)); (y², xz, x + y); typed fields.
- **Orientation**: a normal toggle (up/down) and a boundary-direction toggle; the right-hand-rule walker on the
  boundary; when the two disagree, the page shows the two sides with opposite signs and says why.
- **Both sides, independently**: the circulation ∮_C F · dr by quadrature along the boundary's parametrization, and
  the flux ∬_S (curl F) · n dS by quadrature over the surface's parameter domain, each with its error estimate, the
  difference and whether it is within the combined error. Exact values where the presets allow (for (−y, x, 0) and
  the unit circle, both sides are 2π for every surface oriented upward).
- **Why it works**: the surface divided into small patches, each with its own small circulation; shared inner edges
  highlighted as they cancel; the outer edges alone remaining.
- **When it does not apply**: the field (−y, x, 0)/(x² + y²) is undefined on the whole z-axis, which every surface
  bounded by the unit circle must cross. Its circulation is 2π; its curl is 0 wherever it is defined. The page shows
  both, names the failed hypothesis (F not continuously differentiable on S), and does not call the result a
  contradiction. A Möbius strip shows why the surface must be orientable.

**Mathematics.** ∮_C F · dr = ∬_S (∇ × F) · n dS, with the hypotheses of `05-vector-calculus-principles.md` §5.3.
The agreement of two numbers for a chosen example is reported as consistent with the theorem, never as a proof
(§5.4).

**Exact and approximate.** curl symbolic; both sides exact for polynomial fields on the presets (SymPy-checked
values carried as constants in the tests, computed live by quadrature on the page); typed fields and deformed
surfaces by quadrature.

**Accessibility.** A description of the surface, the orientation ("normal pointing up; boundary traversed
counterclockwise seen from above") and both values; the deformation and toggles from the keyboard; the cancellation
explained in text as well as animation (no animation under reduced motion unless started).

**Verification.** Both sides against SymPy independently for every preset; the invariance across the surface family
(the flux for many h values equals the circulation); the sign rules for each orientation combination; the singular
field reported as outside the hypotheses, not as a failed check.

**Guided activity.** "Same boundary, different surfaces".

## 6.4 What makes them laboratories

Each flagship lets the learner build the situation (a field, a map, a surface), shows a local quantity and a global
one, computes the two sides of an identity by different methods and lets the learner see them agree or not, checks the
hypotheses and says which one fails, and connects to another explorer by an exact link. None of them only returns a
number.

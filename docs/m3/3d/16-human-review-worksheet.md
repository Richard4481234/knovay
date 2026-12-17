# 16. Human review worksheet (Milestone 3D)

For each item: do what the first column says on the page, compare with the second column, and tick or note. The
worked solutions after each table are there so that you can check the **mathematics**, not only the page. The
independent check (`13-verification-results.md`) computes the same values with SymPy; this sheet is for a person,
and it is the one thing in this package that could catch a shared misunderstanding between my engine and my checker.

Serve the preview (`10-preview.md`) or the branch's checkout — `python3 -m http.server 8766` — and open
`http://127.0.0.1:8766/calculo-3d/`.

---

## D1 Vector fields, divergence and curl

| Do | The page should show | ✓ / note |
|---|---|---|
| Open the page (first example: rotation, F = (−y, x)) | div F = 0 everywhere, **proved exactly**; curl F = 2; the flow line through the probe closes | |
| Choose "Shear flow" | curl F = −1, div F = 0 everywhere, and the flow lines are **straight** | |
| Choose "Singular vortex" | curl 0, proved exactly and not sampled; the domain says the origin is missing | |

- Rotation (−y, x): J = [[0, −1], [1, 0]], so div = 0 and curl = ∂Q/∂x − ∂P/∂y = 1 − (−1) = 2.
- Shear (y, 0): J = [[0, 1], [0, 0]], div = 0, curl = 0 − 1 = −1. Straight flow lines with nonzero curl is the whole
  point of the example: curl is not "does the flow go round".
- Vortex (−y, x)/(x² + y²): Q = x/(x²+y²), ∂Q/∂x = (y² − x²)/(x²+y²)²; P = −y/(x²+y²), ∂P/∂y = (y² − x²)/(x²+y²)².
  The difference is **identically** 0 on the domain, which is the plane without the origin.

## D2 Line integrals and work

| Do | The page should show | ✓ / note |
|---|---|---|
| Open the page (work of (−y, x, 0) round the unit circle) | 2π, exact | |
| Press "Reverse the path" | −2π; the arc length unchanged at 2π | |
| Press "Twice as fast" | Both integrals unchanged | |

- ∮ (−y, x) · dr on r = (cos t, sin t): the integrand is sin²t + cos²t = 1, so the work is 2π.
- Reversing negates ∫ F · dr and leaves ∫ f ds alone, because ‖r′‖ is a length.
- r(2t) on half the interval is the same curve: both integrals are geometric, not parametric.

## D3 Conservative fields and potentials

| Do | The page should show | ✓ / note |
|---|---|---|
| Open the page (a gradient field) | curl 0; a potential **found and verified**; paths A and B give the same work | |
| Choose "The vortex: curl 0, loop 2π" | curl 0 proved; the origin marked as missing; A and B differ; the loop gives 2π | |
| Type a wrong potential of your own | “Not a potential for this field”, with how it was decided | |

- Vortex: along an arc of radius r from angle 0 to θ the work is θ — the change in polar angle, independent of r.
  Going the other way round gives θ − 2π. The two routes differ by exactly 2π, which is the loop round the hole.
- Zero curl gives a potential only on a region with no holes; the plane minus a point has one.

## D4 Green's theorem

| Do | The page should show | ✓ / note |
|---|---|---|
| Open the page (rotation over the unit disc) | Both sides 2π; "agree", with the sentence that this is not a proof | |
| Choose "A polynomial over a triangle" | Both sides 1/6 | |
| Choose "The vortex inside a disc" | The hypotheses **do not** apply; the two sides are not compared | |

- Rotation over the unit disc: curl = 2, so the area side is 2 · π = 2π; the boundary side is the circle's 2π.
- The vortex is not defined at the origin, which is inside the disc, so Green's theorem does not apply there. The
  boundary integral is still 2π and the area integral of the curl is still 0 — the theorem is not violated, it
  simply does not apply.

## D5 Parametric surfaces

| Do | The page should show | ✓ / note |
|---|---|---|
| Open the page (the unit sphere at u = π/3, v = π/4) | ‖r_u × r_v‖ = **√3/2**; the point (√6/4, √6/4, 1/2); ∬ 1 dS ≈ 12.56637 | |
| Make the small rectangle as small as it goes | The measured patch and the prediction agree to three figures | |
| Set u₀ = 0 (the pole) | "No: r_u × r_v vanishes here", **and** that whether the surface has a corner is a separate question | |
| Choose "A cylinder covered twice" | The area is 8π: twice the cylinder's 4π | |

- Sphere r = (sin u cos v, sin u sin v, cos u): ‖r_u × r_v‖ = sin u, which at u = π/3 is √3/2. The point is
  (sin(π/3)cos(π/4), sin(π/3)sin(π/4), cos(π/3)) = (√6/4, √6/4, 1/2).
- ∬ sin u du dv over [0, π] × [0, 2π] = 2 · 2π = 4π ≈ 12.566371.
- The prediction is first order in the rectangle's side, so the relative error falls like h². At h = 0.05 on the
  sphere it is about 1.0 × 10⁻⁴, which is three figures, not four — the page says "three figures" for that reason.
- A cylinder with v running twice as far is covered twice, and ∬ 1 dS counts what is covered.

## D6 Surface integrals and flux

| Do | The page should show | ✓ / note |
|---|---|---|
| Open the page (flux of (x, y, z) out of the unit sphere) | ≈ 12.56637, i.e. 4π | |
| Tick "Turn the surface the other way out" | −4π; and ∬ ‖F‖ dS unchanged at 4π | |
| Choose "A field tangent to the cylinder" | **0, exact**, and ∬ ‖F‖ dS not zero | |
| Choose "A field that cancels" | 0 to the accuracy of the estimate, with the top of the sphere bright and the bottom red | |
| Choose "Through a cone" | π — the area of the cone's shadow, not of the cone | |

- Out of the unit sphere, F = (x, y, z) = r, so F · n = 1 and the flux is the area, 4π. (Three times the volume
  4π/3, as the divergence theorem would give with div F = 3.)
- (−y, x, 0) on the cylinder is tangent everywhere, so nothing crosses: every patch contributes exactly 0.
- (0, 0, 1) through the closed sphere: the top half gives +π and the bottom −π. Zero, for a different reason.
- (0, 0, 1) through the cone z = √(x²+y²), 0 ≤ r ≤ 1: F · (r_u × r_v) = u, and ∬ u du dv = π. The cone's own area is
  π√2.

## D7 Stokes' theorem

| Do | The page should show | ✓ / note |
|---|---|---|
| Open the page (rotation through the top half of a sphere) | Both sides ≈ 6.283185 = 2π; "agree" | |
| Choose the flat disc, the paraboloid and the cone in turn | **2π every time** | |
| Read the edge list | One edge is a single point (the pole); two are a seam; one is the equator, carrying all 2π | |
| Choose "A whole sphere" | No boundary at all; both sides 0, with a curl that is not 0 | |
| Tick "Turn the surface the other way out" | Both sides −2π, still agreeing | |

- curl(−y, x, 0) = (0, 0, 2). Through any cap over the unit disc, ∬ (0,0,2) · dS = 2 × the area of the shadow on the
  xy-plane = 2π, whatever the cap. The boundary integral is the circle's 2π.
- A closed surface has no boundary curve, so the right-hand side is 0, and therefore so is the left. The same follows
  from the divergence theorem, since div(curl F) = 0 identically.

## D8 The divergence theorem

| Do | The page should show | ✓ / note |
|---|---|---|
| Open the page (F = (x, y, z) out of the unit ball) | div F = 3; both sides 4π | |
| Choose the cylinder | Three pieces; the side and the top carry the flux, the bottom none; both sides 6π | |
| Read which pieces were turned over | The top cap and the side already face out; the bottom cap is turned over | |
| Choose "Zero as a sum of opposites" over the box | Both sides 8 — the box's volume, since div F = 1 | |
| Set the box's half-width to 2 | Both sides 32 | |

- Unit ball, div F = 3: ∭ 3 dV = 3 · 4π/3 = 4π, and ∯ F · dS = 4π as in D6.
- Cylinder R = 1, h = 2: ∭ 3 dV = 3 · 2π = 6π. The side gives 4π (F · n = 1 on a perimeter 2π by height 2), the top
  2π (F · n = 2 over area π), the bottom 0 (F = (x, y, 0) there, tangent to the cap).
- Box with F = (0, 0, z), div = 1: the flux is the volume. Half-width 1 and half-height 1 gives 2·2·2 = 8;
  half-width 2 gives 4·4·2 = 32.

---

## The four questions I would most like answered

1. **Is anything said wrongly?** Not computed wrongly — said wrongly. The explanations are where a
   misunderstanding would hide, and no amount of SymPy would find it.
2. **D5's distinction** between a singular parameterization and a singular surface: is it put clearly enough that a
   student will not come away thinking the sphere has a point at the pole?
3. **D7's edge list**: does naming the four edges, including the ones that are nothing, help or distract?
4. **D8's outward flags**: the page says which pieces had to be turned over. Is that the right amount of machinery
   to show, or should it just be outward without comment?

# 4A.0 — can the exact engine take surface integrals?

**Yes, for a bounded family, and the engine needs no new mathematics to do it. It is demonstrated below, not
estimated.** It is still deferred, because wiring it in is more than this package allows and it would change
the result of every surface integral in the lab.

## What was asked

Investigate whether the existing exact multiple-integration engine can be reused for a bounded subset of
surface integrals: for oriented flux, inspect the composed integrand **F(r(u,v)) · (r_u × r_v)** and, where it
is polynomial and the region is supported, integrate exactly. No unrestricted symbolic integration.

## What the exact engine already does

`regions.js` integrates exactly over its coordinate systems, and the systems with angles — polar, cylindrical,
spherical — carry the piece that matters here: an angle variable's sine and cosine become polynomial unknowns
tied by c² + s² = 1 (`pythagoras`), and exact integration is available when the angular bounds are multiples of
π/12. That is why 3C's polar and spherical integrals come back exact.

So the engine can already integrate **a polynomial in one length variable and in the sine and cosine of one
angle, over a rectangle in those two variables**. That is precisely the shape of a flux integrand over a
surface of revolution.

## The demonstration

The cone's slanting side, r(u, v) = (u cos v, u sin v, u) with u ∈ [0, 1], v ∈ [0, 2π] — the exact case
`verify:calc3d` reports as unresolved. The composed integrand is

```latex
F(r(u,v)) \cdot (r_u \times r_v) = u^3\left(\sin^2 v\cos v - \sin^3 v - \cos v + 1\right)
```

for F = (x², y², z²), and the polar system's own factor of r supplies one power of u, so the integrand handed
over is the same expression with u². Run through the existing `parseRegion` + `integrate`, unmodified:

| Case | Result | Time | Reference (SymPy) |
|---|---|---|---|
| cone, F = (x², y², z²) | **exact, π/2** | 6 ms | π/2 |
| cone, F = (xy, yz, zx) | **exact, −π/4** | 2 ms | −π/4 |

Both agree exactly with the independent reference. The first case took **4.9 seconds at the default budget** of 1.5 million evaluations and **207.9 seconds at 20 times that budget**. Both runs reported it unresolved.

The boundary behaves as it should. Outside the family, nothing is claimed: `exp(r)` falls back to a numerical
estimate, and `1/r` comes back unresolved rather than guessed.

## Why it is still deferred

What is missing is plumbing, not mathematics, but it is more plumbing than this package allows:

1. **Compose and classify the integrand.** `surfint.js` already builds `cross` symbolically, so the composition
   exists; what is new is deciding whether the result is a polynomial in one parameter and a trigonometric
   polynomial in the other, and refusing cleanly when it is not.
2. **An exact entry point that does not assume a coordinate system.** The demonstration above borrows the polar
   system, which works only because the cone's integrand happens to carry a factor of u for polar's Jacobian to
   absorb. A graph surface or a torus does not. Doing this properly needs a way into the exact layer that takes
   "a polynomial in (a, cos b, sin b) over a rectangle" with no Jacobian of its own — a small new surface on
   existing machinery, but a new one.
3. **It changes results across the lab.** Every flux and area in Calculo 3D is currently `approx`. Some would
   become `exact`, which is better but is a change to what learners see on pages that are live in public beta,
   and it needs its own verification pass and its own planted errors before it can be trusted.
4. **Scalar surface integrals mostly will not qualify.** The area element carries a square root — ‖r_u × r_v‖ —
   which is outside the family except where the root simplifies away. The authorization already restricts the
   scalar case to integrands that simplify into a supported family, and in practice that is a small set. The
   honest expectation is that flux benefits and scalar area usually does not.

So this is recorded as **demonstrated and ready to build**, with a working proof and a measured comparison,
rather than built here. The authorization's instruction was to keep the package narrow and to document and
defer if it does not fit cleanly; it does not fit cleanly, and now the deferral rests on evidence.

## What was not done

No tolerance was weakened and no evaluation budget was raised. The four unresolved cases are still unresolved,
and still reported as such.

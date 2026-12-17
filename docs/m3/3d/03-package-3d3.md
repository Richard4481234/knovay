# Milestone 3D, work package 3D.3 — parametric surfaces, surface integrals and flux

Branch `knovay-3/3d3-surfaces-and-flux`, from the 3D.2 head `039b234`. Nothing here is merged or deployed.

## What this package adds

| Piece | Files |
| --- | --- |
| The surface-integration engine | `assets/kv/calc/surfint.js` |
| D5, Parametric surfaces | `content/calculo-3d/parametric-surfaces.html`, `assets/kv/calc3d/parametric-surfaces.js` |
| D6, Surface integrals and flux | `content/calculo-3d/surface-integrals.html`, `assets/kv/calc3d/surface-integrals.js` |
| Registration | `content/calculo-3d/lab.json` (two explorers and two pathway entries, group "Vector calculus") |
| Checks | `tests/unit/calc3d-surface.test.mjs`, seven new tests in `tests/e2e/calc3d-3d.spec.mjs`, the surface sections of `tools/verify/calc3d-export.mjs`, `calc3d_check.py` and `calc3d_planted.py` |

## The engine

`surface(srcs, params)` builds r(u, v) from three component strings and keeps, as symbolic expressions:
r_u, r_v, r_u × r_v, ‖r_u × r_v‖² and ‖r_u × r_v‖, each with the conditions its own components carry. On top of
that:

- `at(srf, {u, v})` — the point, the two tangent vectors, the cross product and the stretch at one place, as exact
  values where the arithmetic allows and as numbers otherwise.
- `singularAt(srf, pt)` — whether r_u × r_v vanishes there. It answers about the **parameterization**, and says so:
  the sphere's poles and the flat disc's centre are singular parameters of perfectly smooth surfaces, while a cone's
  tip is a singular parameter of a surface that really does have a point. The explorer says the same in words, and
  neither claims the test can tell the two cases apart.
- `scalarSurface(srf, f, bounds)` — ∬ f dS, with `orientation: 'none'`.
- `area(srf, bounds)` — the same with f = 1: the area of **what the parameterization covers**, counting a piece
  covered twice twice over.
- `flux(srf, fld, bounds, {reversed})` — ∬ F · dS, with `orientation` either as parameterized or reversed.

Both integrals go through the same region machinery as the multiple-integral explorers (C1–C7): the parameters are
renamed x and y and the integrand is substituted **as an expression**, never written out as text and read back —
the mistake that produced "too many symbols" in 3D.2. A flux integrand is a polynomial when the field and the
surface are polynomial, so it is often exact; a scalar integrand carries a square root and is usually an estimate
with its error reported beside it. The pages always say which they have given.

## Verification

`npm run verify:calc3d` — export, independent check, planted errors.

| | Before 3D.3 | After |
| --- | --- | --- |
| Exact comparisons | 1,955 | **2,417** |
| Floating-point comparisons | 134 | **544** |
| Failures | 0 | **0** |
| Unresolved by the engine | 4 | 4 |
| Planted errors caught | 44 of 44 | **51 of 51** |

The sixteen surface cases are ten hand-picked surfaces (sphere, cylinder, graph, flat disc in polar parameters,
cone, paraboloid, torus, plane patch, a twisted polynomial patch, a cylinder covered twice) and six random
polynomial parameterizations from the fixed seed 20261216. Each is checked for r_u, r_v, r_u × r_v and
‖r_u × r_v‖² as symbolic expressions; for the point values, the stretch and the singular verdict at chosen
parameters; for three scalar integrands and four fluxes with their reversals; and for the area.

Nothing in the checker shares code with the engine. SymPy differentiates the component strings again from scratch,
forms the cross product itself, and integrates — exactly where it can, and by mpmath quadrature at 30 digits
otherwise. **A symbolic integration is given 20 seconds**; one that does not finish in that time is replaced by the
numerical truth, never by the engine's own answer. That limit is what brings the check down from about eight
minutes to about ninety seconds; it changes which of the two independent truths is used, and nothing else. The
run's counts above are identical with and without it.

The seven new planted errors are the mistakes this material invites: the cross product taken the other way round;
the stretch left as ‖r_u × r_v‖² instead of its square root; a scalar surface integral given an orientation; a flux
whose reversal keeps its sign; the plain area of the rectangle of parameters reported as the surface's area; a
singular point called regular; and F · n computed without the patch's area. All seven are caught, and so are the
forty-four from the earlier packages.

## What the pages are for

**D5, Parametric surfaces.** The two tangent vectors and their cross product are drawn at a chosen point, and a
small rectangle of parameters is drawn as the patch it becomes. The patch is also *measured* from the surface, by
summing ‖r_u × r_v‖ over a 24 × 24 grid inside that rectangle, and compared with the prediction
‖r_u × r_v‖ ΔuΔv. The two agree to three figures at the smallest rectangle the slider offers and drift apart as it
grows, which is the point: the area element is a first-order statement. The explanation separates a singular
parameterization from a singular surface, covers seams and double covering, and ends with orientation.

**D6, Surface integrals and flux.** Both integrals over the same surface, side by side, with the surface coloured by
what each piece contributes — bright where it contributes a lot, dark where it contributes little, red where the
contribution is negative, which only a flux can be. Reversing the surface shows the flux changing sign while the
scalar integral does not. The three investigations ask the learner to find a flux that is zero because the field is
tangent everywhere, and one that is zero because the contributions cancel: the colours tell those two apart, and the
page says plainly that a zero means different things in the two cases.

Nine presets, every one of them checked against its closed form: 4π out of the unit sphere, 0 through a cylinder for
a field that runs round it (exact), 0 for an upward field through a closed sphere (cancellation, reported as "0 to
the accuracy of this estimate" with the error beside it), 4π through the side of a cylinder (exact), 4π for the
sphere's area, π for z over a hemisphere, π through a flat disc, π through a cone (the area of its shadow, not of
the cone), and 8π² for a torus of radii 2 and 1.

## Other checks run

- `npm test` — 342 unit and content tests, all passing.
- `npm run check` — 309 registry items, 281 counted, 0 warnings, 41 lab explorers, 21 lessons.
- Browser tests on the desktop project: `calc3d-3d.spec.mjs` 20/20 (seven of them new), and
  `calc3d-3c.spec.mjs` + `calc3d-explorers.spec.mjs` 153 passing, 1 skipped — including the axe accessibility scans
  in light and dark on both new pages. Automated scans are not full accessibility compliance, and human
  screen-reader testing remains outstanding.

## Defects found and fixed in this package

1. `paramSurface`'s `colorAt` is given the **point in space**, not the parameters, so the first version of D6's
   colouring fed an array where a number belonged and painted the whole surface the ramp's dark end. The colour for
   each (u, v) is now recorded as the point is made.
2. `view.set(id, null)` throws: the view's `set` reads `obj.positions` straight away. Both pages now remove the
   object instead when there is nothing to draw. This was reached on every scalar preset of D6, where there is no
   field to draw.
3. The patch's agreement was reported as "the same to four figures" below a relative error of 10⁻⁴ and as a bare
   percentage above it, which left the smallest rectangle the slider offers (1.0 × 10⁻⁴ on the sphere) sitting just
   on the wrong side of the line. It now reports the number of figures the two actually share.

## Still open

- The by-hand device checklist (17 items) and a run on a phone, from 3C.
- Human screen-reader testing on the vector-calculus pages.
- The public wording that still says vector calculus is "planned for a future release" needs rewriting and approval
  before 3D ships.
- The production Firestore security review is tracked separately and is not part of this work. It is not complete.

## Next

Work package 3D.4: Stokes' theorem (D7), the divergence theorem (D8), the third activity, and the pathway and
cross-explorer integration.

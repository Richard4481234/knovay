# Milestone 3D, work package 3D.4 — Stokes' theorem, the divergence theorem, and the third activity

Branch `knovay-3/3d3-surfaces-and-flux`, continuing from 3D.3. Nothing here is merged or deployed.

## What this package adds

| Piece | Files |
| --- | --- |
| The theorem engine | `assets/kv/calc/stokes.js`; `fieldFrom` in `assets/kv/calc/vector.js` |
| D7, Stokes' theorem | `content/calculo-3d/stokes-theorem.html`, `assets/kv/calc3d/stokes-theorem.js` |
| D8, The divergence theorem | `content/calculo-3d/divergence-theorem.html`, `assets/kv/calc3d/divergence-theorem.js` |
| The third activity | `assets/kv/learn/sims/boundary.js`, `content/lessons/the-boundary-tells-the-story.json` |
| Registration | `content/calculo-3d/lab.json`, `assets/kv/learn/sims/manifest.js`, `assets/kv/learn/runtime.js` |
| Checks | `tests/unit/calc3d-stokes.test.mjs`, seven more tests in `tests/e2e/calc3d-3d.spec.mjs`, the Stokes and divergence sections of the three verification scripts |

## The engine

`boundary(srf, bounds)` returns the four edges of the rectangle of parameters, traced **anticlockwise**, carried onto
the surface. That order is what makes the orientations match: with the normal r<sub>u</sub> × r<sub>v</sub>, walking
the boundary that way keeps the surface on the left. Each edge is reported with its own expressions in t and with a
verdict:

- **a single point** — every component is free of t, so nothing is travelled along it (a sphere's pole);
- **a seam** — this edge and the one opposite trace the same curve in opposite directions, so the two cancel
  (v = 0 and v = 2π on a closed surface);
- an ordinary edge, with its own ∫ F · dr.

`stokes(srf, fld, bounds, {reversed})` computes the flux of the curl through the surface and the work round the
boundary **separately**, and compares them with `green.js`'s `compare`, which reports agreement as a check and never
as a proof. The curl field is built with the new `fieldFrom`, which takes expressions directly rather than writing
them out as text and reading them back — the failure mode that produced "too many symbols" in 3D.2.

`SOLIDS` describes five solids twice over, by hand and independently: once as a region for the triple integral
(Cartesian, cylindrical or spherical, through the same machinery as the triple-integral explorers), and once as a
list of parameterized boundary pieces, each with the flag that turns it outward. `divergenceTheorem` computes
∭ div F dV and ∯ F · dS from those two descriptions and compares them. The two descriptions share no code, which is
the point: if one were derived from the other the comparison would prove nothing.

`troubleOn` tests the hypotheses by interval arithmetic on boxes, as `green.js` does for the plane, and reports
boxes checked and boxes undecided rather than claiming a proof.

## Verification

`npm run verify:calc3d` — export, independent check, planted errors.

| | After 3D.3 | After 3D.4 |
| --- | --- | --- |
| Exact comparisons | 2,417 | **5,865** |
| Floating-point comparisons | 544 | **890** |
| Failures | 0 | **0** |
| Unresolved by the engine | 4 | 8 |
| Planted errors caught | 51 of 51 | **63 of 63** |

The matrix is 108 Stokes cases (nine surfaces × six fields × both orientations) and 56 divergence cases (eight
solids and sizes × seven fields), plus the activity's six.

Nothing in the checker shares code with the engine, and the two sides of each theorem are recomputed independently of
each other:

- the curl is differentiated again by SymPy from the field's sources;
- the flux of the curl is set up again from SymPy's own cross product;
- the four edges are rebuilt from the anticlockwise order and compared component by component with the engine's; the
  "single point" and "seam" verdicts are checked against SymPy, not taken on trust; each edge integral is computed on
  its own and the boundary side compared with their sum;
- the five solids are written out **again in the checker** as iterated integrals in SymPy, so the volume side is
  never compared with a value derived from the engine's own region;
- each boundary piece's flux is recomputed from its parameterization, and **the outward choice is checked
  geometrically**: stepping a short way along the chosen normal from a point of the face must leave the solid, and
  stepping the other way must stay inside it. That is 168 separate checks, and it is what caught the first version
  of the flags, in which ten of the sixteen faces faced the wrong way.

The twelve new planted errors are the mistakes this material invites: a sign wrong in the curl; the boundary traced
clockwise with the flux left alone; the surface turned over with only one side changing sign; a seam counted once
instead of cancelling; an edge that is a single point treated as a curve; a closed surface called open; one face of a
solid left facing inward; a volume read off a solid of another size; the boundary side counted twice; the curl
reported as the divergence; and, in the activity, a flux of the curl made to depend on the cap and a volume replaced
by the area of the disc. All twelve are caught, and so are the fifty-one from the earlier packages.

## The third activity

"The boundary tells the story" (`/learn/the-boundary-tells-the-story/`, 20 minutes) uses the caps
z = k(1 − x² − y²) over the unit disc, every one of which has the same boundary circle. The learner moves k, watches
the flux of the curl refuse to move, then closes the cap with the flat disc beneath it and switches to the
divergence theorem. Every quantity is in closed form and checked independently: the flux of the curl is 2π for the
spin field and 0 for the lift, the work round the circle the same, the solid's volume is π|k|/2, and the flux out of
the closed surface is that volume for a field whose divergence is 1.

The figure is a cross-section through y = 0: the chosen cap thick, the rest of the family faint, the two points where
all of them meet the plane marked in red, and the spin field drawn as ⊗ on the right and ⊙ on the left, since in
that slice it runs perpendicular to the page.

## Defects found and fixed in this package

Both of these were in earlier packages, not in 3D.4, and neither has ever been deployed.

1. **The guided activities of 3D.2 drew as black blobs.** `content/calculo-3d/lab.json` has a `pages.lessonSims`
   list, which is what makes a lesson page load the lab's stylesheets; `fluid` and `paths` were never added to it,
   so "Where does the fluid go?" and "Does the path matter?" rendered with none of the `c3-*` styles: no field
   arrows, and every open path filled solid black. The automated accessibility scans and the behaviour tests both
   passed throughout, because neither looks at pixels. Fixed by listing all three activity simulations.
2. **D4's budget slider did nothing.** `regions.integrate` takes its evaluation budget as `maxEval`; `green.js` and
   then `surfint.js` passed it as `budget`, which that function ignores, so every setting of the slider ran at the
   default 1,500,000. Fixed in both, and the slider now behaves as the page says: at its lowest setting a hard
   integrand is honestly reported as unresolved, and at its highest it resolves.
3. `view.set(id, null)` throws rather than removing the object — found in 3D.3 and avoided the same way here.

## Known limits, recorded rather than hidden

- Two of the fifty-six divergence cases (a cone with F = (x², y², z²) and with F = (xy, yz, zx)) end with the
  boundary side **unresolved**: the cubature reaches its tolerance but cannot afford the uniform refinement that
  would confirm it, and raising the budget does not help because the number of live pieces grows with it. The engine
  says so rather than reporting a number it cannot stand behind, the page shows that message, and the verification
  counts both as unresolved by the engine. Neither is used as a preset.
- The hypotheses test is interval arithmetic on a grid of boxes. It can say that no box it checked contains a point
  the field misses; it cannot prove there is none.
- Agreement between two numbers is not a proof of either theorem, and all three pages say so where they report it.

## Other checks run

- `npm test` — 353 unit and content tests, all passing.
- `npm run check` — 312 registry items, 283 counted, 0 warnings, 43 lab explorers, 22 lessons.
- Browser tests: `calc3d-3d.spec.mjs` 27/27 on desktop (fourteen of them new across 3D.3 and 3D.4); the desktop
  Calculo 3D suites 190 passing, 1 skipped; the mobile project 114 passing, including the axe scans in light and
  dark on both new explorers and the new activity. Automated scans are not full accessibility compliance, and human
  screen-reader testing remains outstanding.
- The phone-width test, which was a known flake on this two-CPU workspace and on `main` (`net::ERR_ABORTED` partway
  through a long run of navigations), now retries a navigation once when the harness aborts it, and has a longer
  timeout to match the number of pages. It is a harness fix, not a page fix.

## Still open

- The by-hand device checklist (17 items) and a run on a phone, from 3C.
- Human screen-reader testing on the vector-calculus pages.
- The public wording that still says vector calculus is "planned for a future release" needs rewriting and approval
  before 3D ships.
- The production Firestore security review is tracked separately and is not part of this work. It is not complete.

## Next

Milestone 3D is complete as eight explorers and three activities. What remains before a release candidate is the
pathway and cross-explorer integration, the public wording, and the eighteen deliverables of Part 11.

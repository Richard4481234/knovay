# 13. Independent mathematical verification (Milestone 3D)

`npm run verify:calc3d` — export the engine's answers, check them with SymPy and mpmath, then plant errors and
confirm the check catches each one.

```
calc3d: 5,865 exact checks, 890 floating-point checks, 0 heuristic checks,
        8 unresolved by the engine, 0 failures
planted errors: 63 of 63 caught
```

It runs in CI on every push (`.github/workflows/ci.yml`, "Calculo 3D mathematical verification"), and the run on the
branch head is green.

## 13.1 How it is independent

`tools/verify/calc3d_check.py` shares **no code** with the engine. SymPy reads the same source strings the explorer
was given and does the mathematics again from scratch; mpmath evaluates at 30 digits. Where a quantity can be
reached two ways, the check deliberately takes the other one:

| | the engine | the check |
|---|---|---|
| Jacobian, divergence, curl | differentiated by `sym.js` | differentiated again by SymPy from the component strings, and the divergence compared with the trace of SymPy's own Jacobian, the curl with its antisymmetric part |
| "identically zero?" | one quotient of polynomials over K | `simplify` on the whole expression |
| An exact value | in K, with its written form | must equal SymPy's exact value as a rational or algebraic number |
| An estimate | quadrature with an error | must lie inside the error the engine itself reported, against mpmath at 30 digits |
| A flow line | RK4 with step doubling | not reintegrated: at every reported point the polyline's tangent must be parallel to the field, every point must lie in the box and in the domain, and the stop reason must be justified by the data |
| A line integral | `lineint.js` | set up again from the curve and the field, exactly where SymPy can and numerically otherwise; orientation and reparameterization compared with that independent value, never with the engine's other answer |
| A surface's tangent vectors and cross product | `surfint.js` | differentiated again by SymPy and the cross product formed there |
| Stokes' two sides | flux of the curl; four edge integrals | both rebuilt separately — the edges from the anticlockwise order, each integral on its own, and the sum compared with the engine's boundary side |
| The solids of the divergence theorem | regions + boundary pieces | the five solids **written out again in the checker** as its own iterated integrals, so the volume side is never compared with anything derived from the engine's region |
| Which way a boundary piece faces | a flag set by hand per piece | checked geometrically: step a short way along the chosen normal from a point of the face, and you must leave the solid; step the other way and you must stay inside |

A symbolic integration in the check is given 20 to 25 seconds; one that does not finish is replaced by the
**numerical** truth, never by the engine's answer. That limit decides which of two independent truths is used and
nothing else: the counts above are identical with and without it.

## 13.2 What is covered

| area | exact | floating | what it is |
|---|---|---|---|
| fields | 1,444 | 0 | Jacobians, divergences, curls, symmetric and antisymmetric parts, values at points, over hand-picked and random polynomial fields |
| zero decided | 82 | 0 | the exact "identically zero?" verdict, including the vortex's curl |
| flow | 29 | 7 | tangents parallel to the field, points inside the box and the domain, stop reasons |
| line | 47 | 23 | integrands, forward, reversed, reparameterized, and the sum over the pieces |
| potential | 33 | 1 | the curl test, the construction, verification of right and wrong potentials, refusals |
| green | 81 | 30 | both forms, both sides, orientation, the hypotheses, and the refusal when they fail |
| surface | 400 | 324 | r_u, r_v, r_u × r_v, ‖·‖², values and the stretch at points, singular verdicts, areas, three scalar integrands and four fluxes with their reversals, over 16 surfaces including 6 random polynomial ones |
| stokes | 2,694 | 216 | the curl, both sides, the four edges' curves and verdicts, each edge's integral, the sum, and whether the surface is closed — 108 cases (9 surfaces × 6 fields × both orientations) |
| divergence | 418 | 82 | the divergence, the volume side, each face's flux, the outward choice, and the sum — 56 cases (8 solids and sizes × 7 fields) |
| activities | 6 | 101 | all three simulations' closed forms, recomputed by SymPy |

## 13.3 The 8 unresolved, and the 1 skipped

The engine declined to give a number nine times out of 6,763 comparisons. Each is counted as unresolved rather than
passed, and each is a real limit rather than a wrong answer:

- **2 divergence boundary sides and the 2 faces under them**: a cone with F = (x², y², z²) and with F = (xy, yz, zx).
  The cubature reaches its tolerance but cannot afford the uniform refinement that confirms it, and more budget does
  not help because the number of live pieces grows with it. The engine says so; the page shows that message.
- **1 Green's area integral** (and 1 skipped alongside it): the same situation in the plane.
- **2 potentials not found**: fields whose antiderivative is outside what `antiderivative` handles. The page says it
  could not build one, and does not claim the field is non-conservative.
- **1 antiderivative**: likewise.

## 13.4 The planted errors

Each mutation copies the engine's exported answers, changes one thing the way a bug would, and runs the check on
that area alone. **All 63 are caught.** The twelve added in 3D.4:

| mutation | what it stands for |
|---|---|
| a sign wrong in one component of the curl | the commonest slip in the curl formula |
| the boundary traced clockwise, the flux left alone | the orientation pairing broken on one side |
| the surface turned over with only one side changing sign | the same, the other way round |
| a seam counted once instead of cancelling | not noticing that two edges are the same curve |
| an edge that is a single point treated as a curve | integrating along a pole |
| a closed surface called open | missing that there is no boundary |
| one face of a solid left facing inward | the classic divergence-theorem mistake |
| a volume read off a solid of another size | the wrong region |
| the boundary side counted twice | double counting |
| the curl reported as the divergence | the two confused |
| the activity's flux of the curl made to depend on the cap | the thing the activity exists to disprove |
| the activity's volume replaced by the area of the disc | a volume taken for an area |

The earlier 51 cover the fields, the flow lines, the line integrals, the potentials, Green's theorem and the
surfaces, and are listed in `03-package-3d3.md` and `02-package-3d2.md`.

## 13.5 What this does not establish

- Agreement between the engine and SymPy is evidence that both implement the same mathematics, not that either is
  the mathematics. Where both could share a misunderstanding — a convention, a definition — a human review would
  catch it and this cannot. That is what `16-human-review-worksheet.md` is for.
- The check tests the **engine**. That the pages display what the engine returned is tested by the browser suites
  (`14-regression-results.md`), not here.
- Nothing here is a proof of Green's, Stokes' or the divergence theorem, and nothing on the pages says it is.

# 1. Implementation report

## 1.1 What was built

| | Explorer (URL under `/calculo-3d/`) | What a learner does there | Activity |
|---|---|---|---|
| C1 | Double integrals as volume (`double-integrals-volume/`) | Riemann sums as columns under a surface, exact for polynomials; the integral itself; sums on finer grids; a labelled Monte Carlo cross-check | |
| C2 | Iterated integrals and the order of integration (`iterated-integrals/`) | One region in both orders, up to three pieces each; whether the two descriptions are the same region; slices A(x₀); Fubini's counterexample, refused as a double integral and explained | Turn the order around |
| C3 | Double integrals in polar coordinates (`polar-double-integrals/`) | dA = r dr dθ from one polar cell; the unwrapped (θ, r) region; the integral with and without r; a Cartesian comparison for the examples | Unwrap the disc |
| C4 | Triple integrals (`triple-integrals/`) | Six orders of integration; the solid drawn from its faces; every order of an example computed separately; slices exact for polynomials | |
| C5 | Cylindrical and spherical integrals (`cylindrical-spherical-integrals/`) | dV from one volume element; the integral without the factor; the same solid in the other system | |
| C6 | The Jacobian and changes of variables (`jacobian-transformations/`) | A map T from D to T(D) on two flat maps; J and det J at a point, exactly; shrinking squares whose area ratio approaches \|det J\|; the sign of det J decided on D (fold or singular point); a search for points covered twice; the change of variables against a direct integral; Linearia's determinant lab for linear maps | |
| C7 | Volume, mass and centre of mass (`mass-centre-of-mass/`) | Laminas and solids in five coordinate systems; mass, moments, exact centres such as 4/(3π); centroids; symmetry checked for the density (exactly) and the body (on test points) | |

The two activities (`/learn/turn-the-order-around/`, 25 minutes; `/learn/unwrap-the-disc/`, 20 minutes) use the
existing eight-stage activity format and two new simulations, `order2` and `unwrap`. Their progress is kept in Calculo
3D's own browser store (`kv-learn:lessons:calculo-3d`), as 3A's and 3B's are; nothing is sent anywhere.

The hub at `/calculo-3d/` gains a group "Integration" holding C1–C7, as pathway steps 16–22. Because C7 is marked as an
application, the hub's "Jump to an explorer" heading now has the line "For a practical application, try *Volume, mass
and centre of mass*: the mass and the balance point of a plate or a solid whose density varies." Each older explorer's
"Keep going" section counts 22 steps. Search finds the new
pages ("double integral" finds C1), and its "planned" vocabulary now holds vector calculus alone.

## 1.2 The engine (new modules)

| Module | Lines | Role |
|---|---|---|
| `assets/kv/calc/poly.js` | 374 | Exact arithmetic in K = Q(√2, √3) and K[π]; polynomials over it; exact integrals over boxes, triangles, polygons, tetrahedra, polytopes and iterated regions; exact trigonometric integrals at multiples of π/12; exact ratios for centres of mass |
| `assets/kv/calc/cubature.js` | 272 | Adaptive cubature on the unit square and cube (Genz–Malik degree 7/5) with an error estimate, confirmation by a finer division, a narrow-feature test from interval enclosures, and a certified bound |
| `assets/kv/calc/regions.js` | 460 | Regions in five coordinate systems; checks of their bounds (decided with interval arithmetic); the integral over a region, exact first, numerical otherwise; improper integrals refused with a witness point; same-region comparisons |
| `assets/kv/calc3d/intcalc.js` | ≈ 175 | The explorers' computations that are not integrals over regions (C1's sums, C6's sign of det J, overlaps and measured areas, C7's symmetry), shared by the pages and the verification |
| `assets/kv/calc3d/integral-jobs.js`, `integral-worker.js` | ≈ 60 | One job format for the worker: integrals, region checks, C2's comparison, C6's measured area, C7's symmetry |
| `assets/kv/calc3d/intkit.js` | ≈ 210 | The pages' shared parts: bounds forms, progress and Cancel, results with their labels, drawings of regions and solids |

Changed existing modules: `calc3d/jobs.js` (progress and Cancel), `calc3d/explorer.js` (see §1.4),
`view3d/meshes.js` (a columns mesh for C1), `calc3d/calc3d.css` (3C styles, including dark mode).

## 1.3 What the pages never do

- **No number without its kind.** Every integral is labelled *exact*, *estimate* (with what the method believes its
  error is), *estimate with a certified bound*, *unresolved* or *not computed* (with the reason). The words are those of
  the proposal (§9.4).
- **No improper integral computed as an ordinary one.** Where the integrand is undefined or unbounded at a point of the
  region, the page says where and does not give a number (Fubini's counterexample, ln y on [0, 1]², 1/r on the disc).
- **No bounds silently corrected.** Crossing bounds, negative r or ρ, and φ outside [0, π] are reported with a point
  where they fail. C2 does not reverse typed bounds for the learner.
- **No example counts as an investigation.** Investigations complete only from the learner's own entries, as in 3A and
  3B.

## 1.4 Changes to shared code that affect older explorers

1. `explorer.js`, `expressionInput`: when a function field loses focus after typing, the browser fires a second
   `change` event. The field no longer recomputes when its text has not changed since it was last read. Found by the
   new Cancel test: clicking Cancel right after typing restarted the calculation that had just been cancelled. In the
   older explorers this only removes a duplicate recomputation; their tests pass unchanged.
2. `jobs.js`: progress messages and Cancel (which ends the worker). Requests without progress behave as before.

## 1.5 Corrections made during the work (beyond the first versions)

- `jacobianSign` now reports a determinant that is identically 0 (for example T(u, v) = (v, 1 + v)) as such ("T
  squashes D onto a curve"). It was reported as "≥ 0 with singular points". Found by the verification's random maps.
- Region checks, C7's symmetry, C6's measured area and C2's comparison moved from the page into the worker
  (`04-performance-report.md`). The answers are the same; the tests compare them.
- Two 3C style rules applied to the older explorers too: a full width for every `.c3-select` (A2, A3, A4 and others
  use that class) and C6's dashed purple `.c3-sing` (B6 and B7 use that class for their singular points). Both are now
  scoped to the 3C pages (`.c3-iselect`, `.c3-jsing`).
  - Found by comparing screenshots of the fifteen older explorers, two older activities and Linearia's determinant
    page, pixel by pixel, between `main` and the branch.
  - After the fix, every older explorer is identical to `main` down to its "Keep going" section. That section now says
    "Step n of 22" and lists the new explorers. The two activities and the Linearia page are identical.
- C7's text called the centre-of-mass marker "the orange dot" and the centroid "the black ring"; the 3D view draws
  them as ● and ○ in the label colour. The text now says "the dot (●)" and "the ring (○)".
- C6's map captions now name the line styles as well as the colours of the fold (solid red) and singular (dotted
  purple) curves, and the image map's caption describes them too.
- C1's table of sums on finer grids is computed in floating point. It shows 8 significant digits, and exact sums on a
  64 × 64 grid took up to 0.3 s of the page's time at 4× CPU. The readouts above it stay exact.

## 1.6 Tests added

- `tests/unit/calc3c.test.mjs` (18 tests): the engine, the job items, the explorers' shared computations, the
  activities' simulations.
- `tests/e2e/calc3d-3c.spec.mjs` (9 tests): each explorer's verified values as the page shows them, a keyboard path,
  a link that reopens the page as it was, Cancel, the activities.
- `tests/e2e/calc3d-explorers.spec.mjs`: now covers all 22 explorers (drawing in both backends, readouts, no errors,
  axe in light and dark, phone width). C6, which has no 3D view, is checked through its two flat maps.
- `tools/verify/calc3c-export.mjs`, `calc3c_check.py`, `calc3c_planted.py` and `npm run verify:calc3c`.
- `tools/perf/integrals-bench.mjs`.
- Updated for the new texts and pages: `tests/content/home-counts.test.mjs`, `tests/content/lessons.test.mjs`,
  `tests/unit/search.test.mjs`, `tests/e2e/site.spec.mjs`, and `tests/e2e/analytics.spec.mjs`. The analytics test
  searched for "double integral sums" as an example of a planned topic; double integrals now exist, so it uses
  "stokes theorem flux", which is still planned.

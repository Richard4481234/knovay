# 3. Verification results

## 3.1 How the check works

The same pattern as 3A and 3B: the engine's answers are exported by the pages' own modules, and a separate Python
program checks them with SymPy and mpmath, which share no code with the engine.

- `tools/verify/calc3c-export.mjs` (seed 20261214) runs the pages' code:
  - the integrals go through `integral-jobs.js`, exactly as the worker runs them;
  - C1's sums, C6's sign, overlap and areas, and C7's symmetry go through `intcalc.js`;
  - the activities go through their simulations.
  It writes about 220 KB of answers.
- `tools/verify/calc3c_check.py` recomputes each answer independently and, where possible, by a different method from
  the engine's (table below).
- `tools/verify/calc3c_planted.py` changes one answer at a time the way a bug would, and requires the check to fail.
- `npm run verify:calc3c` runs the three in turn (about 2 minutes here).

| What | Independent method |
|---|---|
| Trigonometric integrals at multiples of π/12 | SymPy's integration (the engine uses reduction formulas) |
| Integrals over triangles and polygons | Green's theorem: a line integral around the edge (the engine fans triangles) |
| Integrals over tetrahedra and polytopes | The divergence theorem: a flux through the faces (the engine maps simplices) |
| Exact integrals over regions | SymPy's iterated integral in the region's own coordinates, with r or ρ² sin φ written out by hand |
| Numerical integrals | mpmath at 20 or more digits, or SymPy's closed form. A certified bound must contain the value, and the estimate must cover the actual error; a miss is a failure, not a skip |
| Refusals | The integrand evaluated by SymPy at the engine's witness point must really be undefined; failing bounds are checked directly |
| Adversarial integrands | Closed forms with erf for the peaks; mpmath with breakpoints for the rest |
| Scale | Integrands times 10^k (k = ±7, ±14) and regions stretched by 1000 and 1/1000: exact results must scale exactly, numerical ones within their estimates |
| C2's "same region" | Exact moments (area, first and second moments) by SymPy, or mpmath at 25 digits when SymPy times out |
| C6's sign of det J | Exact values on a 41 × 41 grid, and mpmath's interval arithmetic for "throughout" |
| C6's overlaps | Both points inside D, far apart, with the same image, evaluated by SymPy |
| C6's integrals with \|det J\| | mpmath, split along the curve det J = 0 (found by exact root isolation), because tanh-sinh quadrature loses digits at the crease |
| C7's centres and symmetry | SymPy's masses and moments; a symmetry claim needs an unchanged density (SymPy) and an exactly zero moment |

## 3.2 Results

**2,401 comparisons, 0 failures**: 1,104 exact, 1,275 in floating point, 22 heuristic (the measured areas and the
shrinking squares, which are approximations by design). In 3 cases the engine declined, and those are correct refusals
to guess:

| Unresolved | Why |
|---|---|
| sin(50x)·cos(50y) on [0, 1]² | The two divisions never agree to 10⁻⁹ within 1.5 million evaluations |
| ∬ \|det J\| and the change of variables for one random fold | A crease along a slanted conic (`06-known-limitations.md` §6.1) |

By area, as the check prints them:

| Area | Exact | Float | Heuristic |
|---|---|---|---|
| Trigonometric integrals | 70 | | |
| Shapes (boxes, triangles, polygons, tetrahedra, polytopes) | 58 | | |
| Regions: 46 random exact cases in all five systems; 20 numerical cases (each: bound and estimate); 7 refusals and their witnesses | 100 | | |
| Adversarial integrands (7 computed: bound and estimate) | 14 | | |
| Scale | 18 | | |
| C1: 120 exact sums, 36 float sums, 13 integrals, the plane's midpoint claim | 140 | 36 | |
| C2: both orders, same region, Fubini's π/4 and −π/4 and the slice 4/5, the page's slice-by-slice illustration | 35 | 3 | |
| C3: with r, without r, Cartesian, and the stated exact values | 32 | | |
| C4: up to six orders per example | 21 | | |
| C5: with and without the factor, the other system, the volume elements | 30 | | |
| C6: det J, its value, its sign, overlaps, integrals, change of variables, multiplicity | 107 | 4 | 22 |
| C7: masses, moments, exact centres, symmetry | 78 | | |
| Activities | 396 | 1,232 | |
| Region checks the pages report | 5 | | |
| **Total** | **1,104** | **1,275** | **22** |

## 3.3 Planted errors: 48 of 48 caught

Each of the proposal's planted errors, and more, run against the area it belongs to:

| Planted error | Caught by |
|---|---|
| The factor r left out (exact, and numerical) | C3 with r |
| The order swapped without new bounds, claimed to be the same region | C2 same region |
| Two overlapping pieces claimed to be the tent; a true "same region" denied | C2 same region |
| The Jacobian without its absolute value (a reversing map; the fold) | C6 ∬\|det J\| |
| ρ² sin θ for ρ² sin φ; r² for r | C5 with the factor |
| The integral over D reported as the integral over T(D) | C6 direct, multiplicity |
| The fold's change of variables halved, as if T were one-to-one | C6 change of variables |
| A certified bound that misses the truth | regions (certified bound) |
| A value moved by three times its estimate | regions (estimate) |
| A narrow peak missed | adversarial |
| A √3 component's sign; a polygon off by 1/1000; a tetrahedron's sign; a region off by 10⁻⁹ relative; π replaced by 22/7 | trig, shapes, regions |
| Fubini's counterexample computed instead of refused; a refusal's witness where ln y is defined; crossing bounds integrated | regions (refusals) |
| A scaled value with a power of 10 lost; a stretched region scaled by L instead of L² | scale |
| A Riemann sum missing a column; a midpoint sum computed at the corners; the plane's claim broken | C1 |
| One of the six orders different | C4 |
| The ball in cylindrical coordinates without r | C5 the other system |
| det J wrong; its value at the point wrong | C6 det J |
| A fold called orientation-preserving; a fold called singular; a map called flattening when it is not | C6 sign |
| A fake overlap for a linear map; the twice-around overlap missed | C6 overlap |
| The shrinking squares 1% off; the counted-once area doubled | C6 (heuristic checks) |
| A centre 3/(4π) for 4/(3π); a numerical centre off by 10⁻⁴; the cone's mass with r² | C7 |
| A symmetry the density lacks; a symmetry the body lacks | C7 symmetry |
| An activity's slice length, a false "matches the region", strips at the wrong radius | activities |
| Crossing bounds accepted by the region check | checks |
| The page's Fubini illustration with the wrong sign | C2 Fubini illustration |

The check keeps its independent values in a cache beside the export (`calc3c.json.truths.json`), so that the planted
run reuses them instead of recomputing. Each mutation runs only the area it belongs to, so any failure is the planted
one.

## 3.4 Tests

- **Unit and content tests:** `npm test`, 302 tests, all passing, including the 18 new 3C unit tests.
  - One run, made while the browser suite was running on the same two cores, had 1 failure; the next three runs passed.
    The failing test was not recorded. It looks like a timing-sensitive test under load, but the cause was not found.
- **Build:** `npm run check`: registry OK (301 items), 35 lab explorers in all, 19 lessons.
- **Browser tests** (Playwright, Chrome, desktop, tablet and phone): the 3C tests, the explorer suite for all 22
  explorers, the 3B tests, site, labs, learn, CSP, home, visual snapshots and accessibility. Results are in §3.5.

## 3.5 Browser test results

The final local run (Chrome, two workers) on the committed code covered the 3C tests, the explorer suite (all 22
explorers), the 3B tests, the Calculo 3D reference tests, site, learn, labs, CSP, home, visual snapshots and
accessibility: **508 passed, 0 failed, 401 skipped**.

- The skips are by design: tests limited to one device project (desktop, tablet or phone), and the Canvas fallback
  checked on desktop only.
- The visual snapshots of the homepage and subject pages are unchanged.
- After that run, three small changes were tested by the tests that cover them, all passing: C6's captions, C7's
  marker words and the style scoping. Those were the 3C tests and the explorer suite for C6 and C7, and the unit
  tests.

**CI on the pushed branch** (GitHub Actions run 49253542824, on `knovay-3/3c-integrals`): all five jobs pass.

- The browser job runs every end-to-end test on desktop, tablet and phone.
- The Calculo 3D verification job now includes the 3C check. It reports 1,104 exact, 1,275 floating-point and 22
  heuristic checks, 3 unresolved by the engine and 0 failures, with 48 of 48 planted errors caught: the same result as
  here.
- The first CI run had found one failure outside the 3C tests. `analytics.spec.mjs` searched for "double integral
  sums" as an example of a *planned* topic, and double integrals now exist. The test now uses "stokes theorem flux".

**Older pages compared with `main`.** Each of the fifteen older explorers, two older activities and Linearia's
determinant page was screenshotted on `main` and on the branch, and the two were compared pixel by pixel.

- Every older explorer is identical down to its "Keep going" section, which now says "Step n of 22" and lists the new
  explorers.
- The activities and the Linearia page are identical.
- This comparison found two style rules that had leaked into older pages, both fixed (`01-implementation-report.md`
  §1.5).

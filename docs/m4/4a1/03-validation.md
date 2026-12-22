# Calculo 4A.1 · Validation report

Prepared December 20, 2026 on Windows. This report covers the private E1–E3 pages. It supplies no production or physical-phone result.

## Mathematical evidence

Run `python -I -B tools/verify/ode4a1_check.py`. The reference environment used Python 3.14.5, SymPy 1.14.0 and mpmath 1.3.0 at 50 decimal places. The handoff includes `qa/math.json` with 10,342 assertions across seven field cases, 40 IVPs and six differential forms. Many assertions check individual samples of the same curve.

- All 40 generated solutions satisfied their original equations and their starting values in independent symbolic substitution. All 15 integrating factor checks passed. The six finite-pole cases kept the connected branch.
- The field checks include a nonunique equilibrium, cancelled input restrictions, a singular line and y′ = −25y. Each direction and trajectory is compared with an analytic reference. Mathematical agreement here does not certify every input a user could type.
- Four constructed potentials passed independent gradient and level checks. The other forms test unequal mixed partials and nonzero circulation on the punctured plane.
- Fixed-step RK4 refinement on y′ = y reduced the discrepancy from 7.28 × 10⁻⁷ to 1.83 × 10⁻¹⁰ over three halvings. The run compared the analytic value at each computed x.
- All 10 deliberately corrupted outputs failed the intended checks. The run excluded 100 interpolated edge endpoints from direct RK4 accuracy comparisons. No requested reference case was silently dropped. Probe rejection at and beyond a pole is also covered in the unit and browser tests.
- A repeated numerical point near the puncture originally consumed the step budget. E3 now requires a regular tangent enclosure and subdivides a step that makes no progress. The regression covers both the vortex and a stationary line.

| Quantity | Maximum absolute discrepancy | Acceptance limit |
| --- | ---: | ---: |
| Direction angle in radians | 2.95 × 10⁻¹⁵ or less | 10⁻⁷ |
| E1 interior y | 7.28 × 10⁻⁹ or less | 4 × 10⁻⁶ |
| E1 fast decay y | 1.88 × 10⁻⁸ or less | 4 × 10⁻⁶ |
| E2 interior y | 1.58 × 10⁻⁶ or less | 4 × 10⁻⁶ |
| E2 probe | 4.95 × 10⁻¹⁶ or less | 10⁻⁹ |
| E3 level deviation | 1.95 × 10⁻⁸ or less | 4 × 10⁻⁶ |
| E3 loop integral | 4.77 × 10⁻¹⁶ or less | 10⁻¹¹ |

## Regression tests

The main site's unit and content suite passed all 450 tests with zero skips, including 13 new explorer tests. One heavily loaded run missed two pre-existing wall-clock assertions in the worker lifecycle suite, giving 448 passes. The affected cases were replacement after the grace period and the final-request deadline after forced replacement. Repeating the full suite with two concurrent test processes passed all 450. The 24 worker tests then passed in three consecutive standalone runs. The timing assertions, shared worker runner and deadlines are unchanged. Treat the timing sensitivity as a remaining testing risk.

The builder verified all generated files. Public counts remained at 312 registry items, 283 counted simulations, 43 lab explorers and 22 lessons. No existing public page changed.

## Browser behavior and accessibility

The targeted Playwright suite passed 27 tests, nine per project in Chrome 159.0.8154.110. The desktop viewport was 1440 × 900, the tablet 820 × 1180 and the phone profile Pixel 7. This includes three saved graph comparisons, narrow 320-pixel reflow checks, dark palette, SVG and Canvas, touch and pointer interactions, keyboard editing, invalid input, cancellation, latest-result handling, mathematical readouts, progress across reload and fallback without a worker or storage. The test explicitly emulates reduced motion and checks that the explorer has zero active animations. Desktop, 390-pixel and dark tablet capture files are included.

Native field labels and point groups, text equivalents, focus styles, live status and solid versus dashed paths provide alternatives to dragging and color. The offline file uses the same computation modules in a small local shell. File-origin testing in Chrome confirmed background computation, the E1 → E2 → E3 → E1 navigation sequence and no remote requests.

Playwright 1.62.1 was available locally. The project pins 1.66. The automated accessibility checks here cover specific controls and states. A full axe audit, screen-reader review, Safari, Firefox, Edge and physical phones remain open. The complete site-wide browser and Firebase suites were outside this targeted run. There is no new database code.

## Responsiveness

The packaged preview was served on loopback. Each explorer received 20 sequential changes to the starting x value with a warm worker. The measurement ends at the first animation frame after the latest result reaches the page. It includes dispatch, computation and DOM updates. It excludes initial page loading and physical display latency.

| Explorer | Median | 95th percentile | Maximum |
| --- | ---: | ---: | ---: |
| E1 | 25.5 ms | 36.8 ms | 39.6 ms |
| E2 | 29.0 ms | 37.4 ms | 50.1 ms |
| E3 | 31.8 ms | 43.7 ms | 68.2 ms |

The final route's sample had higher timings than the earlier development run, where the medians were 16.7 to 18.5 ms. The tests ran on a shared Windows computer. These are observations for one browser and workload. They do not predict phone performance or isolate the cause of variation. Raw values are in `qa/timings.json`. Re-run `node qa/measure.cjs` from the extracted ZIP with Python, Chrome and Playwright available to collect a new set in a temporary directory.

## Scope boundary

Local previews and source only. The three investigations are small explorer checks. The full activities, other five explorers, release integration, human and physical phone reviews and explicit publication approval remain on the 2.6 checklist. The classroom pilot stays deferred.

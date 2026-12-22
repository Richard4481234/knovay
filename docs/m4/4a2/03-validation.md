# Calculo 4A.2 validation · December 20, 2026

This report covers the five private explorers and the shared solver changes. The package includes raw results in `qa`. The source patches include the test suites. No production deployment was performed.

## Independent mathematical checks

Python 3.14.5 ran the exported JavaScript samples against SymPy 1.14.0 and mpmath 1.3.0. The checks count individual assertions, many of them at neighboring time samples. Each planted fault was required to trigger a failure.

| Scope | Assertions passed | Deliberately wrong results caught |
| --- | ---: | ---: |
| E1–E3, seven fields, 40 initial-value cases and six differential forms | 10,342 | 10 of 10 |
| E4–E5, 49 step-size cases and 24 motion cases | 148,857 | 12 of 12 |
| Total | 159,199 | 22 of 22 |

The earlier suite checks symbolic substitution, initial values, numerical traces, equilibrium solutions, nonuniqueness, singular barriers, gradient identities and circulation. The trace tolerance is 4 × 10⁻⁶ in absolute value. The direction-angle tolerance is 10⁻⁷ radians. Circulation uses 10⁻¹¹. The check excludes 102 linearly interpolated display endpoints from trajectory comparisons. See `regression.json` for absolute errors and refinement.

E4 uses independent high-precision Runge–Kutta tableaux, analytic references and exact multipliers. E5 propagates a four-component state containing position, velocity, cosine and sine with a matrix exponential. The latter checks 23,064 paired position and velocity samples plus force. Six representative second-order cases also have symbolic residual and initial-value checks. The two new explorers use 55 decimal digits in the reference calculations. The usual numerical acceptance rule is |computed − reference| / max(1, |reference|) ≤ 2 × 10⁻¹⁰. Characteristic root checks use separate absolute bounds of 10⁻¹¹ for the sum and 10⁻¹⁰ for the product and polynomial residual.

| Comparison | Largest scaled difference, rounded |
| --- | ---: |
| E4 values after stepping | 7.41 × 10⁻¹⁴ |
| E4 local errors | 2.16 × 10⁻¹³ |
| E4 global errors | 8.49 × 10⁻¹³ |
| E5 position | 1.01 × 10⁻¹² |
| E5 velocity | 2.30 × 10⁻¹² |

These figures measure agreement with independent computations of the same quantities. An unstable method can agree with its reference implementation and still be far from the true solution.

The smooth y′ = 0.8y example gave refinement orders of 0.949–0.974 for Euler, 1.972–1.986 for Heun and 3.970–3.985 for RK4. This example cannot establish general convergence. At 52 method samples the magnitude guard had already stopped the sequence. Absence was verified in each case. Local error at the initial point is undefined. Finite-escape checks required the grid to end before the pole. See `math.json` for the breakdown. Sampling leaves other input combinations untested.

## Automated coverage

- All 465 unit and content tests passed with zero skipped.
- All 48 explorer browser checks passed across desktop, tablet and emulated Pixel 7 layouts. Seven additional desktop checks passed on existing Calculo pages using the shared field and potential routines.
- Coverage includes labeled controls and graph descriptions, keyboard and touch input, reduced motion, dark theme, 320 px reflow, SVG and Canvas, five graph baselines, cancellation, worker and storage fallback, local progress and the receiving controls in Physica.
- The standalone HTML ran E1 → E2 → E3 → E4 → E5 → E1 in Chrome using local workers. The packaged local preview exercised all presets with no page errors, failed requests or unexpected remote requests. The phone launcher was tested on loopback only.
- The site build checks retained the existing registry, public counts and private route separation. The shared RK4 extraction leaves field normalization and adaptive stepping in the original solver.

This run used Node 24.16, Chrome 159.0.8154.110 for Windows and the locally available Playwright 1.62.1. The project-pinned Playwright 1.66 environment was unavailable. The browser run targeted the changed and related pages. Full site-wide browser coverage, other browser engines, a full axe scan, human screen-reader testing and physical phones remain open.

## Responsiveness

For each explorer, the packaged preview ran 20 edits on a warmed worker over loopback. Each measurement starts with input dispatch and ends at the first animation-frame callback after completion. It includes scheduling and rendering preparation. It does not measure final display presentation, touch hardware or network latency.

| Explorer | Median (ms) | P95 (ms) | Maximum (ms) |
| --- | ---: | ---: | ---: |
| E1 | 16.6 | 16.8 | 16.9 |
| E2 | 16.6 | 16.9 | 17.0 |
| E3 | 16.6 | 16.7 | 16.8 |
| E4 | 16.6 | 60.8 | 604.9 |
| E5 | 19.8 | 25.0 | 25.2 |

E4 showed one large delay. A follow-up using the same sequence over three fresh page loads recorded 60 edits. The median was 16.5 ms, P95 was 17.1 ms and the maximum was 17.8 ms. The maximum time through the completed DOM update was 10.4 ms. The first run did not separate that phase from the frame wait, so the original cause is unresolved. Retain both results and repeat on representative phones.

See `timings.json` and `e4-followup.json`. With Playwright and Chrome available, run `node qa/measure.cjs` and `node qa/followup.cjs` from the extracted package for fresh results in temporary folders.

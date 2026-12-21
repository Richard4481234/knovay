# Calculo 4A.3 validation · December 20, 2026

## Independent mathematics

The three independent checkers ran against the seven private explorers with Python 3.14.5, SymPy 1.14.0 and mpmath 1.3.0. Assertions include neighboring samples, checks of expected absences, symbolic identities and initial data. They are not counts of independent experiments.

| Package | Assertions passed | Planted errors detected | Raw results |
| --- | ---: | ---: | --- |
| E1–E3 | 10,342 | 10 of 10 | `regression.json` |
| E4–E5 | 148,857 | 12 of 12 | `motion.json` |
| E6–E7 | 150,068 | 16 of 16 | `math.json` |
| Total | 309,267 | 38 of 38 | |

The E6 suite reconstructs each truncated polynomial from its exact coefficients and substitutes it into the original equation. It checks all coefficient identities determined by the chosen order. It compares every plotted polynomial sample against a high-precision evaluation and every available reference sample against independently evaluated functions. The 39 fixtures cover 570 coefficients, 18,759 partial sums and 2,886 Airy values. Singular interval guards correctly withheld the reference at 2,027 positions. No Airy reference samples were skipped.

The E7 suite covers 49 fixtures. SymPy transforms each recovered signal and compares the result algebraically. It locates the rightmost pole after reducing the fraction, checks derivative data, verifies inverse identities, and substitutes all 14 initial-value solutions into their differential equations. The time delay is checked separately. mpmath uses independent quadrature for the finite window. Of 49 real probes, 39 have a convergent integral and 10 require a divergence warning with no infinite value. All 25,137 time samples were checked for both signal and weight.

E6 and E7 use 50 decimal digits in the independent numerical references. The reported quantity is the absolute difference divided by the larger of 1 and the absolute reference value. The values below are rounded.

| Check | Largest scaled difference | Limit |
| --- | ---: | ---: |
| E6 partial sum | 3.64 × 10⁻¹⁵ | 10⁻⁹ |
| E6 analytic reference | 9.84 × 10⁻¹⁵ | 10⁻⁹ |
| E6 Airy reference | 3.90 × 10⁻¹² | 3 × 10⁻⁸ |
| E6 displayed absolute difference | 3.55 × 10⁻⁹ | 3 × 10⁻⁸ for Airy, 10⁻⁹ otherwise |
| E7 finite integral | 3.98 × 10⁻¹⁶ | 3 × 10⁻⁸ |
| E7 convergent infinite integral | 6.25 × 10⁻¹⁷ | 3 × 10⁻¹⁰ |

The earlier suites excluded 102 interpolated display clipping endpoints from their trajectory test and verified the absence of 52 method values beyond a magnitude stop. The 4A.3 suite explicitly checks that unsupported radius decisions remain unresolved. Sampling cannot establish correctness for every possible input.

## Build and browser checks

- All 476 unit and content tests passed. None were cancelled or skipped.
- All 69 browser tests passed across desktop, tablet and emulated Pixel 7. The expanded seven-destination hub check also passed on all three layouts in a separate rerun.
- Browser coverage included all seven graph baselines, narrow reflow at 320 CSS pixels, dark theme, keyboard and touch controls, labeled inputs, accessible graph names, reduced motion, SVG, Canvas, cancellation, superseding requests, unavailable workers, storage fallback, local progress and Physica.
- The standalone HTML opened with remote requests blocked. All seven pages completed calculations in workers, and navigation returned to E1.
- The local package exercised every preset, including both new initial-value examples, all seven Canvas views, the Physica link and the phone launcher in loopback mode. There were no page errors, failed requests or unexpected external requests.
- Build verification identified an outdated stylesheet revision in the eight generated private pages. Regeneration changed only the stylesheet query string. Verification then passed. Public counts remained 312 registry entries, 283 counted, 43 explorers and 22 lessons.

Tests ran on Windows with Node 24.16, Chrome 159.0.8154.110 and the available Playwright 1.62.1. The pinned Playwright 1.66 setup was unavailable. This was a targeted browser suite. The full site release suite, cross-engine testing, full axe scan, manual screen-reader testing and physical phone review remain pending. No live deployment, physical measurement or classroom outcome is claimed.

## Timing on the packaged local site

Each page used 20 edits on a warmed worker over loopback. Time starts at input dispatch and ends at the first animation-frame callback following the result. These measurements include browser scheduling. They do not establish actual display presentation time or phone responsiveness.

| Explorer | Median (ms) | P95 (ms) | Maximum (ms) |
| --- | ---: | ---: | ---: |
| E1 | 21.00 | 25.9 | 27.4 |
| E2 | 18.05 | 28.5 | 29.6 |
| E3 | 16.70 | 19.8 | 19.8 |
| E4 | 16.60 | 17.7 | 20.7 |
| E5 | 16.65 | 19.1 | 20.6 |
| E6 | 16.60 | 22.5 | 27.5 |
| E7 | 16.55 | 20.0 | 20.7 |

The 604.9 ms E4 observation from 4A.2 did not recur here. Its cause is still unresolved. The sample is small and timing depends on host load. The archive includes the original samples in `qa/timings.json`. With Playwright, Chrome and Python available, run `node qa/measure.cjs` in the extracted folder to collect a fresh set in a temporary directory.

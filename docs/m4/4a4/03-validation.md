# Calculo 4A.4 · Validation on December 20, 2026

## Scope and results

The private pathway connects all eight explorers and three lessons. The public registry remains at 312 items, 283 counted. There are 43 public lab explorers and 22 public lessons. Build validation and verification of the generated pages passed. No public listing, sitemap, search index, advertisement, database operation or deployment was added.

| Independent suite | Mathematical assertions | Planted faults caught |
| --- | ---: | ---: |
| E1–E3 | 10,342 | 10 of 10 |
| E4–E5 | 148,857 | 12 of 12 |
| E6–E7 | 150,068 | 16 of 16 |
| E8 and activities | 49,355 | 12 of 12 |
| Total | 358,622 | 50 of 50 |

Counts include individual coordinates on the same trajectory and bounds on plotted samples. The Python reference environment used Python 3.14.5, SymPy 1.14.0 and mpmath 1.3.0. It runs outside the website. The reports identify specific checks and denominators.

### E8 and the three activities

The Node exporter produces results for 38 matrices and seed combinations, covering all 14 examples and additional rational, near-repeated, singular, nonnormal and rapidly separating systems. SymPy recomputes exact eigenvalues, eigenspace dimensions, rank and spectral conditions. Tests compare each real direction with its eigenvalue, nullclines with the matrix rows and omitted field arrows with true equilibria.

The reference computes exp(tA) at 64 decimal digits using mpmath. For each system, 42 of 481 physical times include the start, the first sample and the end. All four entries, both solution components and distance are compared. The error limit is \(2\cdot10^{-10}\max(1,|\mathrm{reference}|)\). This is sampled verification. It cannot establish a uniform relative error near a zero or guarantee the accuracy of a product made from rounded display values.

The reference covers 74 activity settings. It independently checks the logistic formula, the two numerical methods against powers of their amplification polynomials, exact endpoints and errors, and oscillator states propagated with a high-precision exponential. Bounds checks in unit tests cover all 160 allowed discrete control combinations. No designated comparison was skipped or unresolved in the 4A.4 checker. Its fault tests alter the classification, a generalized mode, eigenvectors, nullclines, the initial state, drift, a measurement, a method gain and other values, and require rejection.

### Earlier suites

- E1–E3 exclude 102 interpolated clipping endpoints when comparing trajectories. Absolute limits include 4 × 10⁻⁶ for traces, 10⁻⁷ radians for direction and 10⁻¹¹ for circulation.
- E4–E5 verify that 52 guarded method samples are absent after stopping. The usual scaled tolerance is 2 × 10⁻¹⁰. The root sum uses 10⁻¹¹ absolute and the product and residual use 10⁻¹⁰.
- E6 withholds the analytic reference at 2,027 positions outside its interval. E7 warns on 10 divergent probes. Typical scaled tolerances are 10⁻⁹ for series, 3 × 10⁻⁸ for Airy and finite integrals, and 3 × 10⁻¹⁰ for convergent infinite integrals. Previous mathematical and validation notes accompany the current reports.

## Interface and accessibility

All 482 unit and content tests passed with zero skips. The targeted Playwright suite passed 87 cases across desktop Chrome, an emulated tablet and an emulated phone. After improving phone line breaks and the standalone pathway, all 18 tests for E8 and the activities passed again, including a new local fallback and cancellation check. These 18 are a rerun of a subset. Desktop visual comparisons include a reference image for the phase portrait.

Tests exercise labelled controls, keyboard inspection, touch and pointer input, dark mode, 320-pixel reflow, SVG and Canvas, rapid edits, error recovery, local-only storage and blocking storage. Playback starts on request. Text descriptions, stability explanations, the matrix calculation and numerical readings accompany the diagram. The activity tests attempt early mastery, perform the simulations, record observations, answer practice and randomized mastery questions, reload and verify the pathway's count. An additional check covers mismatched trials and removing rows.

The standalone HTML ran all eight explorers with workers and no network fetches. All three activities reopened after saving predictions. The packaged website opened both Linearia destinations locally, exercised presets and showed no page errors, external requests or failed requests in the measured run. The phone launcher was tested on loopback only.

Repairs include separating the growth formula from E4's input bound, extending the plot for starts above 4, enforcing controlled comparisons, fixing progress links shared by explorers and lessons in the standalone file, and keeping each equation together on narrow displays.

## Performance

Warmed desktop Chrome on Windows, measured over loopback using 20 edits per explorer. Timing begins at input dispatch and ends at the first animation frame callback after the calculation finishes. The table uses the final packaged run. P95 is the nineteenth ordered sample.

| Explorer | Median (ms) | P95 (ms) | Maximum (ms) |
| --- | ---: | ---: | ---: |
| E1 | 16.60 | 16.8 | 17.2 |
| E2 | 16.60 | 17.0 | 20.7 |
| E3 | 16.60 | 16.9 | 17.9 |
| E4 | 16.60 | 17.3 | 22.0 |
| E5 | 16.55 | 16.8 | 16.8 |
| E6 | 16.60 | 16.9 | 17.7 |
| E7 | 16.55 | 17.0 | 17.5 |
| E8 | 16.60 | 16.8 | 17.2 |

A previous run recorded an E8 maximum of 57.7 ms. The historical 604.9 ms E4 observation from 4A.2 did not recur here. Host load and scheduling affect results. These timings exclude startup, actual screen presentation and real phone performance. Raw samples are in `qa/timings.json`. With local Chrome, Python and Playwright available, `node qa/measure.cjs` runs the harness in the extracted package.

## Pending release checks

Tests used Node 24.16.0, Chrome 159.0.8154.110 and the available Playwright 1.62.1. The pinned Playwright 1.66 setup and axe-core were unavailable in this environment. A full public-site release suite, automated axe audit, other browser engines, real iOS and Android phones, manual assistive technology and human math review remain pending. No classroom or production performance was measured. The private preview awaits explicit release approval.

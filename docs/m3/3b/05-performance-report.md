# 5. Performance report

**These are not device measurements.** Every number comes from this workspace: headless Chrome on Linux, with
software WebGL (SwiftShader) and no GPU, on two CPU cores. "4×" is Chrome's CPU throttling, used as a rough stand-in
for a slower phone. A real phone's graphics hardware and browser behave differently; report 6 says what device testing
still has to show.

## 5.1 What was changed, and why

The authorization asked for the 3A limitations to be addressed where practical: first A4's contour computations, then
slow example switching in A2 and the occasional delay in A5. Each change was profiled before and after (Chrome's CPU
profiler, 4× throttling), and the browser tests and the verification were rerun after it.

| Change | What it fixes |
|---|---|
| **A4: contour lines in a worker.** The grey levels are traced in a module worker (`contour-worker.js`), with one request in flight and the newest winning. They are kept until the function, the spacing or the detail changes. A new highlighted level traces one curve on the page. Without module workers, the same work runs on the page. | A new level at 4×: synchronous work 49 → 20 ms median, 72 → 31 ms p95 |
| **A2: the domain map decides blocks first.** A block on which every condition provably holds is shaded as a whole, and only other blocks are split, down to single cells (same picture: a pixel comparison of all ten examples differed only in anti-aliasing). The red curves where a denominator is 0 are sampled with that expression's own conditions, instead of a sampling test on every cell edge. | Examples with an excluded point (1/(x² + y²)): 250–410 ms → 75–200 ms to the drawn frame at 4× |
| **A5 and A7: a degenerate interval.** `sampleCurve` split every chord of length 0 (the turn test divided by 0), so at t equal to the start of the interval the traced part was sampled at 4096 identical points. A zero chord is now split only if r at its middle is a different point. | The outlier step: sync 151 ms p95 → 44 ms at 4× |
| **View: shared WebGL programs.** OGL compiled and linked new shaders for every new object (several ms each in software WebGL, on every slider step that rebuilds an object). Objects now share one program per kind. | A5's t slider at 4×: about −40% sync time |
| **View: reset instead of rebuild.** Where an explorer's window changes (a new example), the view is reset on the same canvas and WebGL context: same result as a new view, without creating a context. Used by 14 explorers. | B1's examples at 4×: 190 → about 105 ms to the drawn frame |
| **Layout shift.** The 3D view's place is kept before it is built. | CLS 0.16–0.19 → at most 0.024 (desktop), 0 at phone width |
| **Canvas fallback for B1–B7.** Curves are drawn as haloed lines, as A5–A7 already did, instead of thousands of tube triangles. | B7's Canvas frames at 4×: 83 → 5 ms; B6: 27 → 1 ms |
| **Caches.** Parsed functions and the maps' level curves are kept per example. Switching back to an example is cheap, and moving B7's point does not retrace the map's levels. | Revisits only. The first visit to an example costs what it did |

## 5.2 How it was measured

`tools/perf/explorers-bench.mjs`, extended to the 15 explorers:

- **Runs.** Each explorer was run with both backends (OGL, Canvas), at 1× and 4× CPU, two trials each. The tables
  give the median of the two trials' figures.
- **First frame.** From navigation to the 3D view's first drawn frame.
- **Load metrics.** These are observed on the page:
  - LCP, the largest contentful paint;
  - CLS, layout shifts without recent input;
  - TBT, the sum over tasks longer than 50 ms of their time beyond 50 ms. TBT is counted from the start of the page
    until 3 s after the first 3D frame, a wider window than Lighthouse's, so it can only count more.
- **JS per frame.** The view's own JavaScript time while it turns through 60 camera steps.
- **Interaction.** 20 repetitions of each explorer's main computation:
  - A1, A2 and B1–B7: a new example;
  - A3: a new plane;
  - A4: a new level;
  - A5 and A7: a new t;
  - A6: a new number of chords;
  - A8: a new example.

  *Sync* is the handler's own time. *To drawn frame* runs from the interaction until the view has drawn the result,
  so it includes waiting for the next frame (software WebGL) and any work finished asynchronously.
- **Network.** A slow-4G load (1.6 Mbit/s, 150 ms latency, cache off), at 1× and at 4× CPU: the slow-phone profile
  that 3A did not run.
- **Also measured:** A4's level surfaces in the worker, and recovery from a lost WebGL context.

No page error occurred in any of the 120 runs. B4 was measured under its first slug, `chain-rule`; it was renamed afterwards (report 11), with no change to its code.

## 5.3 Results

| Explorer | Backend | CPU | First frame (ms) | LCP (ms) | TBT (ms) | JS per frame, median / p95 (ms) | Sync work per interaction, median / p95 (ms) | Interaction to drawn frame, median / p95 (ms) | Heap (MB) |
|---|---|---|---|---|---|---|---|---|---|
| A1 coordinates-distance | OGL | 1× | 604 | 220 | 26 | 0.2 / 0.4 | 1.0 / 4.5 | 20.1 / 257.6 | 2.5 |
| A1 coordinates-distance | OGL | 4× | 800 | 284 | 97 | 1.2 / 3.3 | 6.7 / 13.1 | 43.1 / 74.3 | 2.5 |
| A1 coordinates-distance | Canvas | 1× | 498 | 172 | 0 | 0.3 / 1.1 | 1.1 / 4.5 | 10.0 / 16.5 | 2.3 |
| A1 coordinates-distance | Canvas | 4× | 704 | 270 | 30 | 0.6 / 1.9 | 5.0 / 11.8 | 31.1 / 51.1 | 2.3 |
| A2 functions-of-two-variables | OGL | 1× | 496 | 150 | 0 | 0.2 / 0.5 | 0.4 / 0.9 | 24.4 / 49.5 | 3.2 |
| A2 functions-of-two-variables | OGL | 4× | 814 | 260 | 118 | 0.4 / 1.9 | 1.9 / 3.3 | 56.5 / 142.1 | 3.2 |
| A2 functions-of-two-variables | Canvas | 1× | 448 | 148 | 0 | 0.5 / 1.4 | 0.5 / 1.1 | 17.2 / 39.7 | 3.1 |
| A2 functions-of-two-variables | Canvas | 4× | 806 | 290 | 53 | 2.0 / 8.8 | 2.7 / 6.5 | 63.9 / 206.4 | 3.1 |
| A3 traces-quadrics | OGL | 1× | 566 | 152 | 0 | 0.2 / 1.2 | 0.3 / 0.5 | 19.6 / 26.4 | 2.7 |
| A3 traces-quadrics | OGL | 4× | 907 | 276 | 124 | 1.2 / 2.3 | 1.5 / 2.2 | 44.5 / 79.2 | 2.7 |
| A3 traces-quadrics | Canvas | 1× | 650 | 230 | 0 | 0.9 / 3.4 | 0.3 / 1.1 | 13.7 / 25.2 | 2.5 |
| A3 traces-quadrics | Canvas | 4× | 804 | 258 | 15 | 1.6 / 8.2 | 1.0 / 1.6 | 26.9 / 37.4 | 2.5 |
| A4 contour-maps | OGL | 1× | 641 | 172 | 88 | 0.3 / 1.6 | 4.8 / 11.4 | 23.8 / 30.9 | 3.3 |
| A4 contour-maps | OGL | 4× | 1124 | 298 | 369 | 1.4 / 3.8 | 20.4 / 30.9 | 55.5 / 65.9 | 3.3 |
| A4 contour-maps | Canvas | 1× | 548 | 170 | 15 | 1.6 / 2.6 | 3.5 / 6.3 | 11.7 / 20.8 | 3.4 |
| A4 contour-maps | Canvas | 4× | 926 | 284 | 174 | 8.2 / 11.4 | 14.2 / 23.1 | 42.7 / 64.2 | 3.4 |
| A5 space-curves | OGL | 1× | 550 | 168 | 0 | 0.3 / 1.1 | 5.1 / 11.1 | 20.3 / 29.0 | 2.8 |
| A5 space-curves | OGL | 4× | 869 | 308 | 86 | 1.2 / 3.6 | 20.0 / 44.2 | 49.9 / 77.8 | 2.9 |
| A5 space-curves | Canvas | 1× | 524 | 172 | 0 | 0.5 / 1.8 | 4.4 / 8.1 | 9.2 / 15.4 | 2.6 |
| A5 space-curves | Canvas | 4× | 772 | 270 | 10 | 0.8 / 3.8 | 19.2 / 49.8 | 38.0 / 69.1 | 2.6 |
| A6 tangents-arc-length | OGL | 1× | 622 | 226 | 0 | 0.3 / 1.5 | 3.2 / 8.7 | 16.1 / 24.2 | 2.8 |
| A6 tangents-arc-length | OGL | 4× | 1040 | 314 | 135 | 1.4 / 3.8 | 12.4 / 29.9 | 39.6 / 55.5 | 2.8 |
| A6 tangents-arc-length | Canvas | 1× | 534 | 164 | 0 | 0.3 / 0.8 | 1.5 / 4.5 | 5.9 / 9.7 | 2.5 |
| A6 tangents-arc-length | Canvas | 4× | 694 | 234 | 0 | 0.5 / 2.3 | 5.8 / 13.5 | 16.9 / 25.3 | 2.5 |
| A7 velocity-curvature | OGL | 1× | 542 | 144 | 0 | 0.2 / 0.5 | 1.1 / 2.0 | 10.4 / 17.8 | 2.9 |
| A7 velocity-curvature | OGL | 4× | 744 | 236 | 40 | 0.2 / 2.4 | 5.1 / 10.9 | 24.8 / 35.9 | 2.9 |
| A7 velocity-curvature | Canvas | 1× | 486 | 148 | 0 | 0.2 / 0.7 | 1.1 / 2.0 | 5.7 / 17.3 | 2.6 |
| A7 velocity-curvature | Canvas | 4× | 734 | 278 | 0 | 0.4 / 4.1 | 4.5 / 10.8 | 22.3 / 41.8 | 2.6 |
| A8 cylindrical-spherical | OGL | 1× | 424 | 164 | 0 | 0.2 / 1.1 | 2.2 / 4.9 | 15.8 / 24.5 | 2.8 |
| A8 cylindrical-spherical | OGL | 4× | 604 | 244 | 60 | 0.9 / 3.0 | 10.8 / 24.5 | 39.2 / 55.0 | 2.8 |
| A8 cylindrical-spherical | Canvas | 1× | 434 | 162 | 0 | 0.5 / 1.0 | 1.6 / 3.7 | 7.3 / 14.4 | 2.6 |
| A8 cylindrical-spherical | Canvas | 4× | 566 | 272 | 36 | 0.6 / 3.2 | 6.3 / 15.3 | 25.2 / 43.3 | 2.6 |
| B1 partial-derivatives | OGL | 1× | 555 | 160 | 0 | 0.2 / 1.8 | 0.8 / 3.3 | 27.9 / 52.5 | 3.6 |
| B1 partial-derivatives | OGL | 4× | 947 | 280 | 123 | 1.2 / 3.0 | 4.0 / 12.1 | 79.7 / 136.8 | 3.6 |
| B1 partial-derivatives | Canvas | 1× | 544 | 160 | 0 | 0.5 / 1.1 | 0.6 / 2.4 | 14.5 / 29.4 | 3.6 |
| B1 partial-derivatives | Canvas | 4× | 720 | 242 | 12 | 1.4 / 6.3 | 3.3 / 11.8 | 52.5 / 94.2 | 3.6 |
| B2 tangent-planes | OGL | 1× | 552 | 146 | 0 | 0.2 / 0.9 | 0.8 / 2.5 | 25.8 / 45.9 | 3.4 |
| B2 tangent-planes | OGL | 4× | 968 | 288 | 148 | 1.5 / 4.2 | 4.2 / 12.3 | 68.0 / 99.8 | 3.5 |
| B2 tangent-planes | Canvas | 1× | 516 | 154 | 0 | 0.9 / 2.5 | 0.7 / 2.5 | 16.4 / 22.7 | 3.5 |
| B2 tangent-planes | Canvas | 4× | 764 | 272 | 18 | 2.2 / 7.4 | 4.1 / 13.2 | 52.2 / 76.9 | 3.5 |
| B3 gradient-directional | OGL | 1× | 670 | 206 | 58 | 0.2 / 1.6 | 1.0 / 2.3 | 28.3 / 94.8 | 4.3 |
| B3 gradient-directional | OGL | 4× | 1140 | 312 | 285 | 1.4 / 4.8 | 5.0 / 11.4 | 74.2 / 165.8 | 4.3 |
| B3 gradient-directional | Canvas | 1× | 614 | 178 | 23 | 1.0 / 2.7 | 1.0 / 2.2 | 16.4 / 80.2 | 4.2 |
| B3 gradient-directional | Canvas | 4× | 1004 | 294 | 149 | 1.9 / 7.2 | 3.7 / 8.2 | 44.0 / 172.4 | 4.2 |
| B4 multivariable-chain-rule | OGL | 1× | 654 | 178 | 42 | 0.2 / 0.7 | 2.7 / 5.7 | 32.2 / 89.9 | 4.1 |
| B4 multivariable-chain-rule | OGL | 4× | 915 | 274 | 196 | 1.2 / 3.0 | 7.2 / 17.8 | 54.5 / 170.6 | 4.1 |
| B4 multivariable-chain-rule | Canvas | 1× | 564 | 166 | 0 | 1.1 / 2.5 | 2.8 / 7.0 | 18.1 / 68.2 | 4.1 |
| B4 multivariable-chain-rule | Canvas | 4× | 878 | 288 | 100 | 4.3 / 7.9 | 9.8 / 17.6 | 49.0 / 148.3 | 4.1 |
| B5 hessian-critical-points | OGL | 1× | 659 | 172 | 60 | 0.3 / 1.1 | 0.9 / 3.0 | 36.0 / 81.8 | 4.7 |
| B5 hessian-critical-points | OGL | 4× | 1072 | 312 | 300 | 1.1 / 3.9 | 3.5 / 8.0 | 82.8 / 187.4 | 4.7 |
| B5 hessian-critical-points | Canvas | 1× | 637 | 178 | 35 | 1.8 / 3.9 | 0.8 / 3.0 | 23.4 / 77.0 | 4.8 |
| B5 hessian-critical-points | Canvas | 4× | 1064 | 278 | 266 | 6.7 / 10.6 | 3.2 / 9.4 | 82.6 / 180.1 | 4.8 |
| B6 extreme-values | OGL | 1× | 670 | 170 | 62 | 0.3 / 2.0 | 7.0 / 19.0 | 51.1 / 98.8 | 4.0 |
| B6 extreme-values | OGL | 4× | 1064 | 288 | 290 | 1.5 / 3.8 | 25.1 / 65.7 | 146.4 / 247.9 | 4.0 |
| B6 extreme-values | Canvas | 1× | 584 | 164 | 2 | 0.8 / 2.1 | 6.4 / 18.7 | 21.1 / 72.0 | 3.8 |
| B6 extreme-values | Canvas | 4× | 858 | 240 | 142 | 1.0 / 6.5 | 25.9 / 66.7 | 84.1 / 197.6 | 3.8 |
| B7 lagrange-multipliers | OGL | 1× | 622 | 176 | 24 | 0.3 / 1.4 | 5.2 / 33.3 | 37.5 / 70.1 | 4.1 |
| B7 lagrange-multipliers | OGL | 4× | 1101 | 324 | 316 | 1.6 / 5.0 | 18.5 / 83.2 | 85.2 / 165.2 | 4.1 |
| B7 lagrange-multipliers | Canvas | 1× | 566 | 174 | 14 | 1.4 / 2.8 | 5.1 / 32.7 | 20.5 / 48.1 | 4.0 |
| B7 lagrange-multipliers | Canvas | 4× | 1010 | 312 | 207 | 5.0 / 8.6 | 19.4 / 90.7 | 55.9 / 137.4 | 4.0 |

**Load on the slow-phone profile** (slow 4G; 1× and 4× CPU):

| Explorer | First frame, slow 4G (ms) 1× / 4× | LCP (ms) 1× / 4× | CLS | TBT (ms) 1× / 4× | Transfer (KB) |
|---|---|---|---|---|---|
| A1 coordinates-distance | 2089 / 2289 | 692 / 820 | 0.0127 | 0 / 82 | 210 |
| A2 functions-of-two-variables | 1964 / 2203 | 704 / 820 | 0.0162 | 0 / 84 | 207 |
| A3 traces-quadrics | 2197 / 2498 | 700 / 856 | 0.0174 | 0 / 110 | 227 |
| A4 contour-maps | 2063 / 2552 | 688 / 816 | 0.0178 | 62 / 328 | 254 |
| A5 space-curves | 2174 / 2392 | 724 / 800 | 0.0078 | 0 / 81 | 225 |
| A6 tangents-arc-length | 2154 / 2389 | 676 / 816 | 0.0079 | 0 / 74 | 226 |
| A7 velocity-curvature | 2199 / 2425 | 700 / 828 | 0.0167 | 0 / 77 | 227 |
| A8 cylindrical-spherical | 1835 / 2024 | 728 / 856 | 0.0021 | 0 / 77 | 199 |
| B1 partial-derivatives | 2281 / 2546 | 692 / 864 | 0.0082 | 2 / 142 | 244 |
| B2 tangent-planes | 2266 / 2510 | 728 / 888 | 0.0087 | 4 / 108 | 243 |
| B3 gradient-directional | 2281 / 2641 | 716 / 816 | 0.0087 | 37 / 303 | 243 |
| B4 multivariable-chain-rule | 2300 / 2675 | 712 / 828 | 0.0093 | 39 / 174 | 245 |
| B5 hessian-critical-points | 2317 / 2638 | 688 / 856 | 0.0124 | 74 / 250 | 243 |
| B6 extreme-values | 2313 / 2754 | 704 / 820 | 0.0095 | 46 / 283 | 244 |
| B7 lagrange-multipliers | 2244 / 2641 | 708 / 884 | 0.0119 | 0 / 245 | 244 |

- **A4's level surfaces** (worker, OGL, 1×): 24³ cubes in 261 ms, 48³ in 404 ms, 64³ in 656 ms, with progress and
  Cancel. The page stays responsive.
- **WebGL context loss:** every explorer recovered on OGL, in 15–194 ms.

**Before and after, for the explorers the authorization named** (3A's benchmark against this one; same machine, same
method):

| Explorer | Backend | CPU | Sync per interaction, 3A → 3B (median / p95, ms) | To drawn frame, 3A → 3B (median / p95, ms) | JS per frame p95, 3A → 3B (ms) |
|---|---|---|---|---|---|
| A2 | OGL | 1× | 0.4 / 1 → 0.4 / 0.9 | 29.8 / 87.7 → 24.4 / 49.5 | 0.5 → 0.5 |
| A2 | OGL | 4× | 1.8 / 3.9 → 1.9 / 3.3 | 72.8 / 254.9 → 56.5 / 142.1 | 2.3 → 1.9 |
| A2 | Canvas | 1× | 0.4 / 1 → 0.5 / 1.1 | 18 / 65.6 → 17.2 / 39.7 | 1.6 → 1.4 |
| A2 | Canvas | 4× | 2 / 4.6 → 2.7 / 6.5 | 54.2 / 267 → 63.9 / 206.4 | 4.7 → 8.8 |
| A4 | OGL | 1× | 11.7 / 19.6 → 4.8 / 11.4 | 34.4 / 40.5 → 23.8 / 30.9 | 0.6 → 1.6 |
| A4 | OGL | 4× | 49.4 / 71.6 → 20.4 / 30.9 | 80.9 / 108.1 → 55.5 / 65.9 | 2.5 → 3.8 |
| A4 | Canvas | 1× | 5.3 / 9.3 → 3.5 / 6.3 | 12.5 / 24.6 → 11.7 / 20.8 | 2.9 → 2.6 |
| A4 | Canvas | 4× | 21.9 / 30.4 → 14.2 / 23.1 | 47.7 / 62.8 → 42.7 / 64.2 | 10.8 → 11.4 |
| A5 | OGL | 1× | 6.8 / 37.5 → 5.1 / 11.1 | 26.3 / 57 → 20.3 / 29.0 | 0.5 → 1.1 |
| A5 | OGL | 4× | 24.5 / 151.4 → 20.0 / 44.2 | 53.1 / 180 → 49.9 / 77.8 | 2.1 → 3.6 |
| A5 | Canvas | 1× | 3.1 / 18.7 → 4.4 / 8.1 | 7.5 / 23.9 → 9.2 / 15.4 | 1.4 → 1.8 |
| A5 | Canvas | 4× | 14.7 / 64.4 → 19.2 / 49.8 | 29.9 / 81.9 → 38.0 / 69.1 | 5.1 → 3.8 |
| A7 | OGL | 1× | 2 / 3.2 → 1.1 / 2.0 | 13.5 / 22.8 → 10.4 / 17.8 | 0.4 → 0.5 |
| A7 | OGL | 4× | 8.2 / 14.5 → 5.1 / 10.9 | 33.3 / 43.1 → 24.8 / 35.9 | 2.2 → 2.4 |
| A7 | Canvas | 1× | 1 / 2 → 1.1 / 2.0 | 5.4 / 17.7 → 5.7 / 17.3 | 0.5 → 0.7 |
| A7 | Canvas | 4× | 3.9 / 9.5 → 4.5 / 10.8 | 16.9 / 28.3 → 22.3 / 41.8 | 2 → 4.1 |

## 5.4 Budgets

| Budget | Result here | Verdict |
|---|---|---|
| Largest contentful paint ≤ 2.5 s on the slow-phone profile | 0.68–0.89 s for every explorer (slow 4G, 1× and 4× CPU); the first 3D frame follows at 1.8–2.8 s | met |
| Cumulative layout shift ≤ 0.1 | at most 0.024 (median 0.013) | met (was 0.16–0.19) |
| Total blocking time | 0–88 ms at 1× CPU; 0–369 ms at 4×, above 200 ms for A4 OGL (369), B7 OGL (316), B5 OGL (300), B6 OGL (291), B3 OGL (285), B5 Canvas (266) and B7 Canvas (207): the first computation of each page (the contour map, critical points, Lagrange solutions, the region search) | above 200 ms at 4× for five explorers |
| JS per frame ≤ 8 ms p95 on the slowed CPU, Canvas included | ≤ 5 ms everywhere with OGL; Canvas at 4× is over for A4 (11.4), B5 (10.6), A2 (8.8), B7 (8.6), A3 (8.2) | met with OGL; Canvas fallback at 4× over for five explorers (A4 was over in 3A too) |
| Response to input ≤ 200 ms p95 (target ≤ 100 ms) | at 1× all within 100 ms except one outlier (A1 OGL: one interaction of 40 took 471 ms; the others ≤ 44 ms); at 4× within 200 ms except B6 OGL (248) and A2 Canvas (206); between 100 and 200 ms at 4×: A2 OGL, B1, B3–B5, B6 Canvas, B7 | not met for B6 OGL and A2 Canvas at 4× |
| Long computations ≤ 50 ms on the main thread at once | met by A1–A8 and B1–B5 at 4×; B6 (66–67 ms p95) and B7 (83–91 ms p95) at 4×, when a new example's candidates or Lagrange solutions are computed | not met for B6 and B7 at 4× |

## 5.5 Interpretation, with its limits

At normal CPU speed every explorer is quick here: a new example is drawn within about 100 ms, and turning costs under
2 ms of JavaScript per frame. The changes removed the three 3A problems the authorization named (A4's synchronous
contours, A2's slow examples, A5's outlier) and the layout shift.

What remains is at 4× throttling, and mostly in the new optimization explorers:
- B6's region search and B7's Lagrange solving run synchronously when a new example is chosen (66–91 ms p95).
- TBT at load is above 200 ms for the 3B explorers that search at start-up.
- The Canvas fallback's frames for A4 and B5 are slightly above 8 ms.

The obvious next steps are:
- move B6's search and B7's solving into the worker pattern of A4, or split them into slices;
- defer the first search until after the first frame.

These were not done in 3B, because they change when results appear, and whether a real phone behaves like 4×
throttling with software WebGL is what device testing must show first. The numbers here neither replace nor predict
it.

The full per-run data is in `bench-results.json`.

# 4. Performance: before and after

## 4.1 What changed

| Change | Explorers | Effect on the main thread |
|---|---|---|
| **B6's region search and B7's Lagrange solving in a worker** (`opt-worker.js`, run by `jobs.js`) | B6, B7 | the search and the solving (and λ's rate, the grid check and the boundary's range) leave the page |
| **The contour maps' grey levels in a worker** (`map-worker.js`, through `SvgMap.levels`) | B3, B5, B6, B7 | the map's grid and up to 16 level curves leave the page; the map is redrawn when they arrive |
| **First computations split into tasks** (`nextTask`), with an overtaken update stopping at its next step | A4, B3, B5, B6, B7 | the view, the readouts, the surface, the critical points and the levels no longer run as one long task |
| **Fewer redraws:** a worker's result redraws only the marks, the curve and the map, never the surface | B6, B7 | one surface build per example instead of two |
| **B6's surface** decides f's domain by its conditions, as every other surface does, instead of sampling each cell edge for jumps | B6 | several times less work for the surface |
| **The fine-detail test skipped where it is never reported** (`sampleGraph(..., { detail: false })`) | A4, B1–B7 surfaces, the maps | one interval enclosure per cell fewer |
| **B7's constraint drawn with 300 points instead of 600** (within 10⁻⁴ of a circle of radius 1.5) | B7 | half the tube triangles |

**What was not changed:**

- No tolerance, sample count used in a mathematical result, or search was reduced. The workers run the same
  functions, and the tests compare their results with the page's (report 3).
- The only drawing resolution reduced is B7's constraint tube, which is a picture.

## 4.2 How it was measured

The same benchmark as 3B (`tools/perf/explorers-bench.mjs`): headless Chrome with software WebGL (SwiftShader /
llvmpipe), CPU slowed 4× by Chrome's throttling. For each run it records:

- total blocking time (TBT) until 3 s after the first 3D frame;
- the longest task;
- 20 example changes: the handler's own time (sync), and the time until the view has drawn the result;
- JavaScript time per frame while the view turns through 60 steps;
- LCP and CLS;
- a slow-4G load with the cache off.

The benchmark gained one thing: `KV_PORT` and `KV_CPUS`, so that two checkouts can be measured back to back.

**The two runs.**

1. *Back to back* (§4.3), the before/after evidence. For each of A4, B3, B5, B6, B7 and two untouched control
   explorers (A1, B2), the 3B checkout (`fdfe4dc`, on its own server) was measured first, and then the 3B.1 checkout,
   in the same session, at 4×, two trials each. B7 was measured again in the same way after its last change (300
   points, the curve in its own task). The runs are in `bench-ab.json`.
2. *All 15 explorers* (§4.4) with the full 3B protocol (1× and 4×, OGL and Canvas, two trials), in
   `bench-results.json`. This run was made before B7's last change. Measurements differ between sessions by tens of
   milliseconds: the untouched explorers' figures here differ from the 3B report's by up to ±60 ms. The controls in
   §4.3, measured back to back, show no such change, so the comparison with 3B is §4.3's.

## 4.3 Back to back, 4× CPU (medians of two trials)

| Explorer | Backend | TBT before → after (ms) | Longest task | Sync p95 | To drawn frame p95 | JS per frame p95 | First frame | LCP | CLS |
|---|---|---|---|---|---|---|---|---|---|
| A4 | OGL | 544 → **66** | 416 → 80 | 40 → 70 | 86 → 111 | 4.4 → 3.8 | 1490 → 962 | 356 → 390 | 0.0114 |
| A4 | Canvas | 236 → **18** | 254 → 66 | 32 → 25 | 86 → 78 | 14 → 11 | 1016 → 784 | 324 → 304 | 0.0114 |
| B3 | OGL | 280 → **71** | 300 → 111 | 12 → 22 | 252 → 75 | 5.1 → 6.0 | 1198 → 866 | 376 → 330 | 0.0126 |
| B3 | Canvas | 240 → **2** | 257 → 52 | 13 → 15 | 272 → 48 | 30 → 8.8 | 1208 → 880 | 388 → 346 | 0.0126 |
| B5 | OGL | 368 → **106** | 358 → 101 | 11 → 11 | 236 → 148 | 4.6 → 3.8 | 1270 → 1028 | 372 → 360 | 0.0183 |
| B5 | Canvas | 318 → **53** | 309 → 82 | 12 → 8.7 | 286 → 87 | 15 → 16 | 1211 → 873 | 348 → 288 | 0.0183 |
| B6 | OGL | 302 → **146** | 290 → 106 | 91 → 31 | 333 → 108 | 4.7 → 4.5 | 1170 → 1116 | 340 → 338 | 0.0134 |
| B6 | Canvas | 392 → **39** | 280 → 70 | 82 → 29 | 214 → 94 | 9.2 → 8.0 | 1290 → 900 | 356 → 296 | 0.0134 |
| B7 | OGL | 362 → **180** | 278 → 99 | 107 → 50 | 207 → 182 | 7.0 → 5.6 | 1218 → 1284 | 340 → 432 | 0.0155 |
| B7 | Canvas | 232 → **57** | 249 → 88 | 108 → 49 | 176 → 168 | 12 → 12 | 1192 → 1043 | 434 → 368 | 0.0155 |
| A1 (control) | OGL | 178 → 174 | 159 → 145 | 15 → 15 | 74 → 94 | 3.8 → 3.0 | 988 → 968 | 310 → 324 | 0.0002 |
| A1 (control) | Canvas | 53 → 98 | 102 → 110 | 13 → 18 | 56 → 87 | 2.3 → 3.1 | 830 → 1007 | 328 → 386 | 0.0002 |
| B2 (control) | OGL | 144 → 138 | 181 → 164 | 17 → 22 | 120 → 121 | 4.3 → 3.8 | 1026 → 1007 | 308 → 300 | 0.0128 |
| B2 (control) | Canvas | 105 → 33 | 94 → 72 | 16 → 13 | 95 → 128 | 12 → 10 | 908 → 858 | 302 → 306 | 0.0128 |

Times in ms; "Sync p95" is the handler's own time for an example change. No page error occurred in any run, and every
interaction produced a new frame.

**Reading the table.**

- TBT fell by 54–98% for the five explorers.
- B6's and B7's synchronous work per example fell from about 90–110 ms to 30–50 ms.
- B3's and B5's time to the drawn frame fell by about two thirds.
- The two controls moved by amounts of the size seen between trials (A1's Canvas TBT 53 → 98, B2's Canvas 105 → 33):
  that is the measurement's noise in this environment.

**B7 after the final change** (`bench-b7-final.json`, three trials). The last change cleared B7's contour map, its graph
of f along the constraint, and the P readouts while a new problem is calculated, so that the previous problem's
drawings are never shown with the new one. It was measured again with the same benchmark at 1× and 4×:

| B7, 4× | TBT | Longest task | To frame p95 | Input p95 | JS/frame p95 |
|---|---|---|---|---|---|
| OGL | 137 | 89 | 197 | 47 | 5.7 |
| Canvas | 40 | 88 | 160 | 41 | **14.4 ✗** |

At 1× every B7 figure is within budget (TBT 0, to frame p95 ≤ 77 ms). The Canvas JavaScript per frame is over budget at
4×, as for the other explorers in §4.5 (item 1). This run is from a different session than the table above, so it is
not a before/after comparison.

## 4.4 All fifteen explorers, 4× CPU (after; medians of two trials)

Budgets as your brief set them. ✗ marks a figure over its budget.

| Explorer | Backend | TBT (≤ 200) | Sync p95 (≤ 50) | To drawn frame p95 (≤ 200) | JS per frame p95 (≤ 8) | LCP (≤ 2500) | CLS (≤ 0.1) |
|---|---|---|---|---|---|---|---|
| A1 coordinates-distance | OGL / Canvas | 145 / 98 | 21 / 12 | 85 / 65 | 6.2 / 3.8 | 406 / 272 | 0.0002 |
| A2 functions-of-two-variables | OGL / Canvas | 151 / 41 | 8.6 / 5.0 | **227 ✗** / 150 | 4.1 / 6.5 | 290 / 294 | 0.0234 |
| A3 traces-quadrics | OGL / Canvas | 154 / 57 | 5.2 / 5.4 | 76 / 67 | 3.9 / **12.2 ✗** | 294 / 282 | 0.0145 |
| A4 contour-maps | OGL / Canvas | 47 / 43 | 45 / 33 | 84 / 77 | 4.9 / **14.8 ✗** | 288 / 286 | 0.0114 |
| A5 space-curves | OGL / Canvas | 141 / 37 | **73 ✗** / 43 | 116 / 70 | 3.9 / 7.5 | 278 / 278 | 0.0100 |
| A6 tangents-arc-length | OGL / Canvas | 183 / 22 | 46 / 20 | 93 / 43 | 5.4 / 4.6 | 322 / 282 | 0.0100 |
| A7 velocity-curvature | OGL / Canvas | 84 / 41 | 19 / 16 | 53 / 47 | 5.8 / 4.6 | 290 / 324 | 0.0223 |
| A8 cylindrical-spherical | OGL / Canvas | 136 / 39 | 40 / 30 | 69 / 59 | 5.2 / 6.8 | 260 / 314 | 0.0083 |
| B1 partial-derivatives | OGL / Canvas | 127 / 108 | 19 / 17 | 166 / 130 | 4.5 / 7.1 | 272 / 358 | 0.0121 |
| B2 tangent-planes | OGL / Canvas | **217 ✗** / 100 | 19 / 15 | 129 / 133 | 5.8 / **12.3 ✗** | 322 / 308 | 0.0128 |
| B3 gradient-directional | OGL / Canvas | 50 / 12 | 17 / 20 | 120 / 147 | 4.7 / **9.2 ✗** | 374 / 350 | 0.0126 |
| B4 multivariable-chain-rule | OGL / Canvas | **267 ✗** / 145 | 39 / 25 | **229 ✗** / 165 | 5.3 / **9.1 ✗** | 344 / 304 | 0.0133 |
| B5 hessian-critical-points | OGL / Canvas | 114 / 65 | 17 / 6.6 | 79 / 80 | 5.0 / **13.8 ✗** | 332 / 318 | 0.0183 |
| B6 extreme-values | OGL / Canvas | 107 / 54 | 34 / 35 | 168 / 103 | 4.7 / **9.8 ✗** | 278 / 370 | 0.0134 |
| B7 lagrange-multipliers (before its last change; §4.3 for after) | OGL / Canvas | 160 / 48 | 45 / 41 | **217 ✗** / 192 | 4.6 / **12.4 ✗** | 324 / 356 | 0.0155 |

**Slow 4G, cache off, 4× CPU** (back-to-back run, after): LCP 0.83–0.98 s, CLS ≤ 0.018, first frame 2.4–2.9 s for
the seven explorers measured.

- Transfer grew for the explorers that now use workers: B6 and B7 244 → 473 KB, and B3 and B5 243 → 348 KB. With the
  cache off, each worker fetches its own copy of the modules it imports.
- In a browser with its cache on, the worker's imports are the same addresses the page has already loaded. I have not
  measured that case.
- At 1× CPU every explorer is within every budget, the Canvas fallback included (`bench-results.json`). In the full
  run's 30 slow-4G loads (1× and 4×), the largest LCP is 0.93 s and the largest CLS 0.018.

## 4.5 Remaining budget failures, reported as measured

1. **JavaScript per frame on the Canvas fallback, at 4×:** A3, A4, B2–B7, from 9.1 to 14.8 ms p95 (budget 8).
   - This is the cost of drawing the scene in 2D without WebGL, at 4× slowdown, and was over budget in 3B too.
   - With WebGL (OGL) every explorer is within budget (≤ 6.2 ms).
   - Lowering it would mean drawing fewer triangles in the fallback, which changes the pictures. I have not done that
     without your decision.
2. **Time to the drawn frame on OGL at 4×:** A2 (227 ms) and B4 (229 ms) over 200 ms. B7 was 217 before its last
   change and 182 after, measured back to back, and 197 in the final run (§4.3), under 200 but close to it.
   - A2 and B4 were not in the list of explorers to change, and are unchanged since 3B.
   - B4's TBT, 267 ms in this run, is also over budget (196 ms in 3B, under its earlier slug).
3. **The longest task** is still 52–111 ms for the five changed explorers (budget: 50 ms per task). The remaining long
   tasks are:
   - creating the 3D view (WebGL program set-up);
   - building one surface;
   - handling a worker's result in B6 and B7 (filling tables and readouts).

   Splitting those further would need the surface built in a worker too.
4. **Sync work per example:** A5's 73 ms (3A, unchanged); B7's p95 is 50 ms, at the budget.
5. **B2's OGL TBT** was 217 ms in the full run and 138–144 ms back to back. I report it as varying around the budget.

**What these measurements are not.** They are not phone measurements. Software WebGL on a server, slowed by
throttling, is a stand-in that favours neither OGL nor Canvas consistently. Report 6 explains how to measure on real
devices.

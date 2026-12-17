# 4. Performance report (Milestone 3A, workspace measurements)

**These are not device measurements.** They were taken in this cloud workspace: headless Chrome, software-rendered
WebGL (SwiftShader, no GPU), two CPU cores. The only physical-device result is your Windows/Chrome/Intel run, which is
in report 5 and is not mixed with these. Frame *intervals* here say little about real graphics hardware; main-thread
JavaScript time per frame, interaction time and computation time are the comparable figures. No frame rate is claimed
for any device from these numbers.

Raw data: `bench-results.json` (written by `tools/perf/explorers-bench.mjs`, run 2026-12-13 02:23 UTC, three trials of
each explorer × backend × CPU setting; the medians below are medians over the three trials). "4× CPU" is Chrome's CPU
throttling, a stand-in for a slow phone; it slows the page's main thread, and possibly not a worker.

## 4.1 What was measured

- **First frame**: from navigation until the 3D view has drawn once (local server, no network throttling).
- **Frame JS**: main-thread JavaScript per frame while the view turns through 60 camera steps, from the view's own
  timing (median and 95th percentile).
- **Interaction**: 20 repetitions of each explorer's main computation (A1 and A2: a new example; A3: a new plane
  position; A4: a new level; A5 and A7: a new t; A6: a new number of chords; A8: a new example). *Sync* is the
  handler's own time; *to frame* runs until the view has drawn the result, so it includes waiting for the next frame.
- **Level surfaces** (A4): grids of 24, 48 and 64 in the worker.
- **Recovery**: a simulated WebGL context loss and restore on each explorer (OGL, 1× CPU).
- **Load on slow 4G**: 1.6 Mbit/s, 150 ms latency, cache off, 1× CPU, one trial: time to first frame and bytes
  transferred.

## 4.2 Results

| Explorer | Backend | CPU | First frame (ms) | Frame JS median / p95 (ms) | Interaction sync median / p95 (ms) | To frame median / p95 (ms) | Heap (MB) |
|---|---|---|---|---|---|---|---|
| A1 coordinates | OGL | 1× | 527 | 0.2 / 0.9 | 0.9 / 9.0 | 24.8 / 60.7 | 2.6 |
| | OGL | 4× | 717 | 0.4 / 2.3 | 3.7 / 24.0 | 56.4 / 144.6 | 2.6 |
| | Canvas | 1× | 482 | 0.2 / 0.5 | 0.9 / 3.9 | 8.6 / 22.2 | 2.3 |
| | Canvas | 4× | 744 | 0.4 / 2.4 | 5.8 / 13.4 | 32.1 / 62.9 | 2.3 |
| A2 functions | OGL | 1× | 532 | 0.2 / 0.5 | 0.4 / 1.0 | 29.8 / 87.7 | 3.0 |
| | OGL | 4× | 772 | 0.7 / 2.3 | 1.8 / 3.9 | 72.8 / **254.9** | 3.0 |
| | Canvas | 1× | 465 | 0.5 / 1.6 | 0.4 / 1.0 | 18.0 / 65.6 | 3.0 |
| | Canvas | 4× | 682 | 0.6 / 4.7 | 2.0 / 4.6 | 54.2 / **267.0** | 3.0 |
| A3 quadrics | OGL | 1× | 584 | 0.2 / 0.5 | 0.3 / 0.5 | 24.6 / 34.9 | 2.7 |
| | OGL | 4× | 894 | 0.9 / 2.6 | 1.0 / 2.0 | 48.0 / 75.9 | 2.7 |
| | Canvas | 1× | 536 | 0.8 / 2.1 | 0.3 / 0.6 | 9.1 / 20.2 | 2.5 |
| | Canvas | 4× | 748 | 2.9 / 7.9 | 1.0 / 2.3 | 24.9 / 41.5 | 2.5 |
| A4 contours | OGL | 1× | 643 | 0.3 / 0.6 | 11.7 / 19.6 | 34.4 / 40.5 | 3.2 |
| | OGL | 4× | 1206 | 0.9 / 2.5 | 49.4 / **71.6** | 80.9 / 108.1 | 3.2 |
| | Canvas | 1× | 548 | 1.6 / 2.9 | 5.3 / 9.3 | 12.5 / 24.6 | 3.3 |
| | Canvas | 4× | 909 | 7.6 / **10.8** | 21.9 / 30.4 | 47.7 / 62.8 | 3.3 |
| A5 curves | OGL | 1× | 537 | 0.3 / 0.5 | 6.8 / 37.5 | 26.3 / 57.0 | 2.9 |
| | OGL | 4× | 790 | 0.8 / 2.1 | 24.5 / **151.4** | 53.1 / 180.0 | 2.9 |
| | Canvas | 1× | 496 | 0.4 / 1.4 | 3.1 / 18.7 | 7.5 / 23.9 | 2.6 |
| | Canvas | 4× | 753 | 0.5 / 5.1 | 14.7 / **64.4** | 29.9 / 81.9 | 2.6 |
| A6 arc length | OGL | 1× | 510 | 0.2 / 0.4 | 3.1 / 9.1 | 13.9 / 18.4 | 2.8 |
| | OGL | 4× | 842 | 1.1 / 3.7 | 12.8 / 29.9 | 34.3 / 50.6 | 2.8 |
| | Canvas | 1× | 494 | 0.3 / 0.6 | 1.0 / 3.2 | 5.2 / 11.6 | 2.5 |
| | Canvas | 4× | 709 | 0.9 / 3.7 | 4.3 / 11.2 | 14.2 / 23.8 | 2.5 |
| A7 curvature | OGL | 1× | 537 | 0.2 / 0.4 | 2.0 / 3.2 | 13.5 / 22.8 | 2.8 |
| | OGL | 4× | 749 | 0.9 / 2.2 | 8.2 / 14.5 | 33.3 / 43.1 | 2.8 |
| | Canvas | 1× | 515 | 0.3 / 0.5 | 1.0 / 2.0 | 5.4 / 17.7 | 2.5 |
| | Canvas | 4× | 710 | 0.9 / 2.0 | 3.9 / 9.5 | 16.9 / 28.3 | 2.5 |
| A8 coordinates | OGL | 1× | 397 | 0.3 / 1.6 | 4.5 / 8.3 | 24.0 / 36.6 | 2.5 |
| | OGL | 4× | 652 | 0.9 / 3.7 | 18.5 / 31.5 | 52.0 / 68.3 | 2.8 |
| | Canvas | 1× | 428 | 0.5 / 2.4 | 1.5 / 3.7 | 7.9 / 13.9 | 2.3 |
| | Canvas | 4× | 555 | 1.9 / 5.5 | 6.2 / 12.8 | 25.5 / 42.8 | 2.5 |

No page error was recorded in any of the 96 runs. Every OGL run drew with OGL and every Canvas run with Canvas.

**Level surfaces (A4, worker, the default x² + y² + z² = 4; wall time from the change until the result is shown):**

| Backend | CPU | 24³ | 48³ | 64³ |
|---|---|---|---|---|
| OGL | 1× | 269 ms | 421 ms | 617 ms |
| OGL | 4× | 341 ms | 568 ms | 799 ms |
| Canvas | 1× | 267 ms | 433 ms | 556 ms |
| Canvas | 4× | 409 ms | 838 ms | 928 ms |

The page stays responsive during these (the computation is off the main thread; Cancel works, and a browser test
checks it).

**Recovery from a WebGL context loss** (OGL, 1× CPU): every explorer restored on OGL, in 45–140 ms (A2 140 ms, the
rest 45–78 ms). The 3A.0 browser tests (on the reference pages, which use the same view) check the fallback to Canvas when a context
is never restored.

**Load on slow 4G** (1× CPU): first frame 1.8–2.2 s; 171–209 KB transferred per explorer (compressed). Three.js is
never downloaded by an explorer.

## 4.3 Against the budgets in `../11-performance-accessibility.md`

| Budget | Result here | Verdict |
|---|---|---|
| Main-thread JS per frame while turning ≤ 8 ms on the slowed CPU, Canvas fallback included | ≤ 4.7 ms p95 everywhere except **A4's Canvas fallback at 4×: 7.6 ms median, 10.8 ms p95** | met except A4 Canvas at 4× (p95) |
| Response to input ≤ 200 ms at p95 (target ≤ 100 ms) | ≤ 108 ms p95 everywhere except **A2 at 4×: 255 ms (OGL) and 267 ms (Canvas)** for a new example, and A5 OGL 4× at 180 ms and A1 OGL 4× at 145 ms (within the budget, over the target) | not met for A2 at 4× |
| Long computations never more than 50 ms on the main thread at once | level surfaces in the worker (the main-thread fallback works in 8 ms slices); but **A4's new level at 4× takes 49 ms median, 72 ms p95** synchronously (contours and crossings), and **A5's new t at 4× OGL 151 ms p95** (one slow outlier step: median 25 ms) | not met for A4 and A5 at 4× |
| Load (largest contentful paint) ≤ 2.5 s on the slow-phone profile | first *frame* 1.8–2.2 s on slow 4G at 1× CPU; LCP, layout shift and total blocking time were **not measured**, and the combined slow-4G + 4× CPU profile was not run | not established |
| Default mesh sizes | as specified (view3d's detail sets) | met |

**Interpretation, with its limits.** On this machine every explorer turns smoothly in both backends and responds well
within the budgets at normal CPU speed. At 4× throttling, three things exceed a budget: A2's new examples (the
domain map and a new surface are rebuilt; partly the waiting for a software-WebGL frame), A4's level changes
(synchronous contour tracing) and A4's Canvas fallback drawing. These are the first candidates for work if your
mobile tests show the same: moving contour tracing to the worker, and lighter Canvas meshes for A4. Whether a real
phone behaves like 4× throttling with software WebGL is exactly what the representative mobile testing has to show;
these numbers neither replace nor predict it.

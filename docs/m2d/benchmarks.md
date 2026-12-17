# Benchmarks: Linearia, Milestone 2D (brief §15)

Measured 11 and 12 December 2026 with the same profiles as Milestones 2B and 2C (`docs/m2c/benchmarks.md`), served
locally with every outside host blocked. "Phone" is an emulated 390 × 844 phone with slow 4G (150 ms latency,
1.6 Mbit/s) and the CPU slowed 4×; "desktop" is 1440 × 900 with no throttling. These are emulations, not real devices.
Raw results are in `benchmarks/`. Commands are at the end.

## 1. Page load

Medians of three runs on the final code (`tools/perf/harness.js perf tools/perf/pages-la2d.json`). LCP: largest
contentful paint. CLS: layout shift. TBT: total blocking time. INP: the delay of one typical interaction (switching
to 3D, a preset, a stage of an activity).

| Page | Profile | LCP ms | CLS | TBT ms | INP ms | Transfer KB | Requests |
|---|---|---|---|---|---|---|---|
| Linearia hub | desktop | 176 | 0 | 0 | — | 107 | 13 |
|  | phone | 832 | 0 | 0 | — | 107 | 13 |
| Orthogonality and projections | desktop | 184 | 0.001 | 0 | 12 | 145 | 22 |
|  | phone | 856 | 0 | 44 | 54 | 145 | 22 |
| Gram–Schmidt and QR | desktop | 204 | 0.0025 | 0 | 3 | 145 | 22 |
|  | phone | 872 | 0 | 58 | 10 | 145 | 22 |
| Least squares | desktop | 172 | 0.0007 | 0 | 13 | 149 | 22 |
|  | phone | 860 | 0 | 58 | 12 | 149 | 22 |
| **The singular value decomposition** | desktop | 180 | 0.0007 | 0 | 13 | 146 | 22 |
|  | phone | 836 | 0 | 41 | 7 | 146 | 22 |
| Low-rank approximation | desktop | 200 | 0.0072 | 0 | 12 | 125 | 19 |
|  | phone | 848 | 0 | 0 | 9 | 125 | 19 |
| Determinants and volume | desktop | 176 | 0 | 0 | 10 | 131 | 22 |
|  | phone | 828 | 0 | 0 | 10 | 131 | 22 |
| Activity: how close can you get? | desktop | 192 | 0 | 0 | 4 | 192 | 30 |
|  | phone | 844 | 0 | 0 | 39 | 192 | 31 |
| Activity: undo the tilt | desktop | 164 | 0.0002 | 0 | 2 | 195 | 31 |
|  | phone | 832 | 0 | 0 | 47 | 196 | 32 |
| Activity: which directions matter most? | desktop | 188 | 0.0012 | 0 | 3 | 191 | 30 |
|  | phone | 872 | 0 | 49 | 90 | 192 | 31 |
| Activity: when volume disappears | desktop | 164 | 0.0064 | 0 | 1 | 193 | 32 |
|  | phone | 828 | 0 | 0 | 48 | 194 | 33 |

All are inside the "good" thresholds (LCP under 2.5 s, CLS under 0.1, TBT under 200 ms, INP under 200 ms). For
comparison, 2C's pages measured 0.79 to 0.84 s LCP on the phone with CLS at most 0.037.

### What the first run showed, and what changed

The first 2D load run, before the fixes below, measured CLS of about **0.19 on the phone for the activities** (the web
fonts arrived after the first paint and the text reflowed) and **0.02 to 0.05 on the explorers** (panels that scripts
filled in after the first paint). Both were within the 0.1 threshold for explorers but not for activities. That run's
raw log was overwritten by the next run; the values are from the notes taken at the time.

| Cause | Fix | After |
|---|---|---|
| fonts swapping on activity pages | Linearia activities preload the same two fonts as the explorer pages (as decided in 2C for Linearia pages only) | 0 on the phone |
| explorer panels growing when scripts run | space reserved for each panel before scripts run (removed once they have), preset buttons written into the page instead of by script, fixed canvas size for pictures | at most 0.0072 |

## 2. Responsiveness on the slow phone

Latency from the input event to the next painted frame, with the page's own controls
(`tools/perf/la2d-sims.js`; `benchmarks/responsiveness.json`). n is the number of events measured.

| Page | Input | n | Median ms | 95th percentile ms | Max ms |
|---|---|---|---|---|---|
| Orthogonality and projections | arrow keys on v | 30 | 28 | 36 | 36 |
| | touch drag of v | 30 | 28 | 39 | 44 |
| | arrow keys turning the 3D view | 30 | 17 | 21 | 23 |
| | typing an entry | 5 | 26 | 29 | 29 |
| Gram–Schmidt and QR | Next step | 6 | 28 | 29 | 29 |
| | typing an entry | 5 | 28 | 31 | 31 |
| Least squares | arrow keys on a data point | 30 | 28 | 33 | 34 |
| | touch drag of a data point | 30 | 30 | 38 | 48 |
| | Add a point | 7 | 35 | 36 | 36 |
| SVD | typing an entry | 5 | 21 | 31 | 31 |
| | step animation (2 × 2) | 60 fps | | 16.8 (frame) | |
| Low-rank approximation | rank slider, arrow keys | 60 | 23 | 27 | 30 |
| | frames while the worker computes | 12 | | 17 (frame) | 17 |
| Determinants and volume | column slider, arrow keys | 32 | 22 | 31 | 34 |
| | dragging the 3D view | 30 | 16 | 29 | 32 |
| | typing an entry | 5 | 18 | 21 | 21 |
| Activity: how close can you get? | arrow keys on the main slider | 57 | 19 | 29 | 32 |
| Activity: undo the tilt | the same | 57 | 18 | 27 | 35 |
| Activity: which directions matter most? | the same | 60 | 17 | 25 | 26 |
| Activity: when volume disappears | the same | 46 | 18 | 31 | 36 |

Single clicks (presets, switching views, Show the result, the geometry view, matrix mode, 12 points with a parabola)
painted within 20 to 58 ms. Every input painted within 50 ms (one frame at 20 fps) at the 95th percentile.

**Low-rank pictures.** From choosing the built-in picture (96 × 96) to its first result: 585 ms, of which the SVD in the
worker took 101 ms (21 Jacobi sweeps); the noisy picture: 214 ms. While the worker computes, the page keeps painting
frames within 17 ms. **Caution:** the CPU slow-down is applied to the page; it may not apply to the worker, so on a
real slow phone the SVD itself may take several times longer. The page stays responsive either way and shows progress
and a Stop button.

## 3. Engine timings (Node.js, this machine, no throttling)

`benchmarks/engine.json`; averages over repeated runs.

| Computation | ms |
|---|---|
| SVD of a 64 × 64 matrix (one-sided Jacobi) | 15.7 |
| SVD of 96 × 96 (the built-in picture's size) | 74.7 |
| SVD of 128 × 128 (the largest picture allowed) | 149.3 |
| Exact least squares, 12 points, parabola | 0.52 |
| Exact QR with square roots, 4 × 4 | 0.15 |
| Exact projection onto 2 vectors in ℝ⁴ | 0.08 |
| 3 × 3 determinant three ways, with fractions | 0.05 |
| SVD of 3 × 3 | 0.02 |

The exact computations on the explorers' sizes take well under a millisecond, so no exact result is approximated for
speed. The 128-pixel limit on pictures keeps the worst SVD around 0.15 s here; the limit is stated on the page.

## 4. Code size

| File | Bytes | gzip | at 2C (598132c) |
|---|---|---|---|
| `ortho.js` (new) | 15 429 | 5 606 | |
| `numeric.js` | 13 830 | 5 133 | 7 223 |
| `space3.js` | 10 253 | 4 087 | 9 611 |
| `proj.js` (new) | 25 385 | 8 588 | |
| `gs.js` (new) | 24 713 | 9 007 | |
| `lsq.js` (new) | 37 116 | 12 321 | |
| `svdx.js` (new) | 26 809 | 9 310 | |
| `lowrank.js` (new) | 21 822 | 7 927 | |
| `lowrankmath.js` (new) | 948 | 580 | |
| `svd-worker.js` (new) | 782 | 457 | |
| `det3.js` (new) | 11 064 | 4 202 | |
| `det3math.js` (new) | 2 564 | 1 185 | |
| `cubeimage.js` (new) | 2 696 | 1 172 | |
| `hub.js` (new) | 1 566 | 787 | |
| `la.css` | 43 758 | 9 758 | 34 522 |
| `models.js` | 19 147 | 7 035 | 11 136 |
| `fit2.js` (new) | 10 033 | 4 007 | |
| `gs2.js` (new) | 9 643 | 3 901 | |
| `svd2.js` (new) | 9 952 | 3 964 | |
| `vol3.js` (new) | 4 841 | 2 084 | |

An explorer page loads its own script and the shared modules it imports: 58 to 81 KB of compressed script for the
new explorers, about 100 KB for the activities (the lesson framework plus Linearia's modules). Total transfer per page,
including fonts and styles, is in §1. No new dependency: no math library, no 3D library, no image library.

## 5. Commands

```sh
cd tools/perf && python3 serve.py sites.json 8443 &       # local copy of all five sites
node tools/perf/harness.js perf tools/perf/pages-la2d.json /tmp/out          # §1
node tools/perf/la2d-sims.js /tmp/out/responsiveness.json                    # §2
node tools/perf/learn-axe.js tools/perf/pages-la2d.json /tmp/out/axe.json    # accessibility.md
```

# 3. Performance: one bounded pass, before and after

**All figures come from this workspace's headless Chrome** (Linux, two CPU cores shared with other work,
software-rendered WebGL, files served locally without compression). None is a device measurement. "4×" is Chrome's CPU
slowdown, a rough stand-in for a mid-range phone.

**Before** is commit `050e7d7`: 3C plus the 3C.1 mathematics and visual changes, just before the pass. **After** is
`7854c06`, the pass. Later commits add announcements, focus handling, texts, and C6's reuse of the sign when only f or
the point changes; none of them adds work to the measured paths. Both were served
side by side and measured one after the other with the same script (`tools/perf/integrals-bench.mjs`). Raw results:
`bench/*.json`; tables: `python3 bench/summarize.py`.

## 3.1 What the pass changed

1. **C6's sign decision and overlap search moved to the worker.** They decide whether |det J| can be replaced by
   ±det J, so the integrals wait for them: the page draws the maps, the point and the square at once and says
   "Deciding the sign of det J on D…"; the worker returns the sign and the overlap; then the integrals run. When only f
   or the point changes, the last sign and overlap are kept (no worker round, no new announcement). The verification
   now takes the sign from the same worker job and checks that it equals the direct computation.
2. **Region fills as one polygon.** C2's and C3's maps filled a region with 48 × 48 small quadrilaterals (a
   2,304-part SVG path). It is now one polygon, the image of the unit square's boundary, filled with SVG's nonzero
   rule. For a region the checks accept this covers exactly the same points (see the comment on `fillPath` in `intkit.js`). The
   old way remains as a fallback when the boundary has a point that is not finite.
3. **C2's slice on its own layer.** Moving the slider redrew the whole region map; now it redraws only the orange
   segment. C2's first drawing ran the region fill twice; now once.
4. **Long tasks split.** The 3D view's set-up and its meshes run in separate tasks (C1–C5, C7), and C2 and C3 draw their
   maps before their 3D views, in separate tasks. The work is the same; the browser can respond in between.
5. **No Intl formatting at load.** Thousands separators used `toLocaleString`, whose first use costs tens of
   milliseconds on a slow device. Replaced by a plain function.

Tolerances, budgets and the mathematics were not changed.

## 3.2 Load, examples and turning at 4× (3 trials; medians unless marked)

| Page | Load TBT (ms) | Longest load task (worst trial) | Longest task during an example (worst) | Slowest example to results (worst) | First picture | JS per frame, median (p95 worst) |
|---|---|---|---|---|---|---|
| C1 | 213 → **134** | 155 → 140 | 106 → 92 | 305 → 261 | 963 → 794 | 2 (7) → 1 (6) |
| C2 | 490 → **170** | 334 → 151 | 195 → **54** | 305 → 221 | 1309 → 934 | 2 (5) → 1 (3) |
| C3 | 232 → **133** | 222 → 121 | 109 → 60 | 523 → 418 | 934 → 909 | 1 (3) → 1 (3) |
| C4 | 131 → 89 | 134 → 133 | 58 → 80 | 1056 → 972 | 725 → 741 | 1 (4) → 1 (4) |
| C5 | 169 → 170 | 163 → 188 | 88 → 86 | 379 → 440 ¹ | 837 → 935 | 2 (5) → 1 (6) |
| C6 | 182 → **114** | 247 → 175 | 123 → 119 | 287 → 306 ² | 733 → 718 | — (no 3D view) |
| C7 | 116 → 107 | 166 → 142 | 77 → 66 | 140 → 165 | 819 → 883 | 1 (3) → 1 (3) |

At 1×: load TBT 0–20 ms before and 0 after on every page; the longest load task 0–71 ms before and 0–52 ms after; no
long task during any example after the pass (up to 107 ms before, on C2). LCP ≤ 0.29 s at 1× and ≤ 0.71 s at 4×
(C6, whose largest element is text; 0.30 s or less elsewhere). CLS ≤ 0.07 everywhere, unchanged.

¹ C5 was measured again, 3 trials each, one right after the other: the slowest example took 406–428 ms before and
351–420 ms after (`bench/c5-repeat-*.json`). The difference in the table is noise, which is large on two shared cores.

² C6's results come about 20–40 ms later, as expected: the sign is decided in the worker before the integrals start.
The page itself responds sooner.

## 3.3 Rapid input at 4× (2 trials; worst)

Real, trusted input with no waiting: every example clicked in turn; C2's and C4's slice slider stepped 20 times by
keyboard; `x*y + 1` typed into f one character every 30 ms. "Slowest input" is the longest input-to-paint time
(Event Timing).

| Page | Examples: slowest input / longest task | Slider: slowest input / longest task | Typing: slowest input / longest task | Ends showing the last input |
|---|---|---|---|---|
| C1 | 176 / 116 → 144 / 84 | — | 24 / 0 → 32 / 0 | yes → yes |
| C2 | 240 / 196 → **112 / 85** | 144 / 96 → 120 / 72 | 24 / 99 → 24 / 57 | yes → yes |
| C3 | 216 / 170 → **120 / 96** | — | 24 / 102 → 24 / 0 | yes → yes |
| C4 | 136 / 82 → 136 / 86 | 128 / 58 → 136 / 65 | 24 / 0 → 24 / 0 | yes → yes |
| C5 | 152 / 100 → 160 / 150 | — | 24 / 50 → 32 / 0 | yes → yes |
| C6 | 272 / 228 → **200 / 171** | — | 48 / 129 → 64 / 89 | yes → yes |
| C7 | 136 / 97 → 184 / 122 | — | 24 / 0 → 24 / 65 | yes → yes |

"Ends showing the last input" means that after the burst the f field and the page's link hold the last value and no
calculation is still running. On every page, a late answer to an earlier input was never shown.

## 3.4 What remains over the budgets

The budgets are your 3B.1 ones, at 4×: TBT ≤ 200 ms, tasks ≤ 50 ms, JavaScript per frame ≤ 8 ms, LCP ≤ 2.5 s,
CLS ≤ 0.1.

- **Met, as medians:** load TBT on every page (89–170 ms; C2 was 490). Single trials reached 238 ms (C5) and 207 ms
  (C1, in the rapid-input runs). JavaScript per frame with WebGL, LCP and CLS are met in every trial.
- **Not met: single tasks over 50 ms.**
  - At load, 121–188 ms: creating the 3D view (WebGL context and shaders, about 25–30 ms at 1×) and its first meshes.
  - During examples, 54–119 ms: a new 3D view for each new window, the meshes, and C6's map drawing (contours with an
    enclosure test per segment, and the 144 image cells added in §4).
  - Splitting further would mean building meshes in a worker, a change to the shared 3D view that this pass did not
    make.
- **Not met: the Canvas fallback** (§3.5), as for the 3B pages.

## 3.5 The Canvas fallback (`?renderer=canvas`; 2 trials)

| Page | 4×: first picture | 4×: load TBT | 4×: JS per frame, median (p95 worst) | 1×: JS per frame, median (p95 worst) |
|---|---|---|---|---|
| C1 | 790 → 754 | 103 → 102 | 4 (14) → 4 (14) | 2 (5) → 2 (5) |
| C2 | 980 → 905 | 247 → 154 | 11 (19) → 11 (22) | 2 (3) → 3 (5) |
| C3 | 1060 → 980 | 232 → 186 | 9 (14) → 8 (12) | 2 (5) → 2 (4) |
| C4 | 788 → 750 | 130 → 112 | 16 (34) → 16 (28) | 4 (9) → 5 (9) |
| C5 | 1012 → 1030 | 200 → 276 | 25 (41) → 26 (73) ³ | 6 (9) → 6 (10) |
| C7 | 908 → 838 | 183 → 210 | 27 (42) → 27 (44) | 9 (13) → 8 (14) |

The Canvas drawing is software rasterization in JavaScript: at 4× it is over 8 ms per frame on C2–C5 and C7, so turning
the view is not smooth on a slow device without WebGL. At 1× it is under 9 ms median. The device check measures it on
real devices (it is ticked by default). ³ One trial's p95; the other was 31 ms.

## 3.6 Slow network and cache (simulated slow 4G: 150 ms latency, 1.6 Mbit/s; 4×; 2 trials)

| Page | Cold cache: first picture | Cold: LCP | Cold: load TBT | Warm cache: first picture | Warm: load TBT |
|---|---|---|---|---|---|
| C1 | 4354 → 4396 | 1570 → 1552 | 212 → 186 | 589 → 592 | 68 → 44 |
| C2 | 4243 → 4418 | 1538 → 1644 | 302 → 218 | 708 → 760 | 159 → 69 |
| C3 | 4186 → 4294 | 1522 → 1502 | 192 → 92 | 543 → 550 | 62 → 10 |
| C4 | 4171 → 4120 | 1554 → 1548 | 155 → 82 | 561 → 488 | 60 → 10 |
| C5 | 4350 → 4224 | 1584 → 1588 | 328 → 180 | 570 → 675 | 76 → 64 |
| C6 | 3938 → 4033 | 3976 → 4062 | 176 → 118 | 463 → 518 | 76 → 76 |
| C7 | 4161 → 4160 | 1530 → 1564 | 122 → 114 | 482 → 620 | 30 → 15 |

On a cold cache the first 3D picture takes about 4.2 s on slow 4G. The page's text (LCP) appears at about 1.5 s, and
C6's maps at about 4 s. The cost is the transfer: about 670 KB here, uncompressed. GitHub Pages serves these files
compressed, typically to a third or less, which was not measured here. With a warm cache everything is under 0.8 s.
The pass does not change transfer size (+4 KB).

## 3.7 The 3C figures reconciled

3C's report gave the slowest example (C4, the exponential over the tetrahedron) as 2.85 s at 4× and about 2.5 s at
1×. Its limitations file said "about 5 s at 4×", which matched none of its own measurements. In 3C.1 the same example
takes **0.97–1.06 s at 4× and 0.79 s at 1×** (worst of 3 trials), before and after the pass alike, so the gain is not
the pass's.

The cause, measured directly in the engine (Node, no browser, no slowdown; `bench/c4time.mjs`, `bench/c4parts.mjs`,
`logs/benchmarks/c4-engine-timing.txt`). The 3C commit `16ed330` and the release candidate were run alternately, the
same job each time: the region check and the six orders of exp(x + y + z) at tolerance 10⁻⁸.

| | 3C (`16ed330`) | 3C.1 (`13a9f17`; the engine is the same in `fcce37d`) |
|---|---|---|
| The whole job (4 runs) | 2,560–2,921 ms | 935–985 ms |
| The tetrahedron's region check alone | 325 ms | 1 ms |
| One integral of exp(x + y + z), with its region check | 486 ms | 186 ms |
| One exact integral (x·y), with its region check | 296 ms | 2 ms |
| Result | ≈ 0.359140914226198, "certified" [0.34455, 0.37339] | the same estimate; interval bound [0.34455, 0.37339]; region proved exactly |

The region check was most of the time: in 3C its conditions were decided with interval arithmetic over subdivided
cells. In 3C.1 they are polynomials, proved exactly by Bernstein coefficients. The estimate is identical to all digits.

# 6. Performance and memory (Milestone 3D)

**Sections 6.1 to 6.6 are not device measurements.** Every figure in them comes from this workspace's headless
Chrome: two CPU cores, software-rendered WebGL (no GPU), served locally without compression, cache off. "4×" is
Chrome's CPU throttling, standing in for a slow phone, as in 3B.1 and 3C.

**§6.7 is different**: it is a Windows laptop with a real GPU, measured on 16 December. **No phone or tablet has
been measured**; the device check is ready for that and is described in `08-device-testing.md`.

Tools: `tools/perf/vector-bench.mjs` (the 3C tool with 3D's pages), two trials at 1× and 4×, OGL only.
Raw results: `bench-full.json` and `bench-rapid.json` in the milestone's working folder.

## 6.1 What matters here

The eight explorers compute surface and volume integrals, line integrals along four boundary edges, and the two
theorems' sides. Each of those is a few hundred milliseconds of arithmetic. The standard set in 3C is that **the
page stays usable while it works**, so the question is not how long an integral takes but how long the main thread
is blocked.

D5–D8 run their work in a worker (`calc3d/vector-worker.js`), as C1–C7 do. D1–D4 compute on the page: they were
built before that runner existed and their arithmetic is lighter.

## 6.2 Loading and working, median of two trials

| | first frame 1× | first frame 4× | LCP 4× | CLS | blocking during load 4× | an example 4× | longest task meanwhile 4× | frame JS p95 4× | heap |
|---|---|---|---|---|---|---|---|---|---|
| D1 vector fields | 330 ms | 679 ms | 256 ms | 0.019 | 208 ms | 102 ms | **797 ms** | 3.3 ms | 2.8 MB |
| D2 line integrals | 208 ms | 675 ms | 228 ms | 0.033 | 148 ms | 55 ms | 0 ms | 3.2 ms | 2.8 MB |
| D3 conservative fields | 202 ms | 512 ms | 224 ms | 0.056 | 101 ms | 64 ms | 74 ms | – | 2.6 MB |
| D4 Green's theorem | 192 ms | 524 ms | 232 ms | 0.048 | 102 ms | 76 ms | **303 ms** | – | 2.8 MB |
| D5 parametric surfaces | 230 ms | 808 ms | 278 ms | 0.024 | 263 ms | 166 ms | 60 ms | 5.6 ms | 2.8 MB |
| D6 surface integrals | 244 ms | 652 ms | 224 ms | 0.026 | 120 ms | 322 ms | 0 ms | 3.7 ms | 2.7 MB |
| D7 Stokes' theorem | 222 ms | 618 ms | 238 ms | 0.013 | 148 ms | 198 ms | 71 ms | 6.1 ms | 2.8 MB |
| D8 divergence theorem | 254 ms | 586 ms | 218 ms | 0.026 | 113 ms | 216 ms | 67 ms | 4.5 ms | 2.7 MB |

"An example 4×" is the time from choosing an example until its results are shown, the computation included. D6's
322 ms and D8's 216 ms are **waiting, not blocking**: the longest task on the main thread meanwhile is 0 ms and
67 ms. Transfer is 720–795 KB per page, cold, uncompressed.

## 6.3 Input while the page is working

Three bursts of real input with no waiting between them: every example clicked one after another, the slider
stepped twenty times by keyboard, and an expression typed a character at a time. The figure is the longest input
event — from the input to the next paint — at 4×.

| page | examples | longest task | typing | slider |
|---|---|---|---|---|
| D1 | **536 ms** | 510 ms | 80 ms | – |
| D2 | 64 ms | 0 ms | 48 ms | – |
| D3 | 80 ms | 57 ms | 48 ms | – |
| D4 | **304 ms** | 292 ms | **280 ms** | 248 ms |
| D5 | 136 ms | 68 ms | 96 ms | 104 ms |
| D6 | 56 ms | 0 ms | 32 ms | – |
| D7 | 24 ms | 54 ms | 40 ms | – |
| D8 | 48 ms | 0 ms | 40 ms | – |

In every case the page ended showing the state of the **last** input, never an answer to an earlier one.

## 6.4 What was changed because of these measurements

Before the worker was wired in, choosing each example in turn produced, on this machine at 1×:

| | long tasks, before | worst, before | long tasks, after | worst, after |
|---|---|---|---|---|
| D5 parametric surfaces | 6 | 185 ms | **0** | **0 ms** |
| D6 surface integrals | 9 | 490 ms | **0** | **0 ms** |
| D7 Stokes' theorem | 4 | 335 ms | **0** | **0 ms** |
| D8 divergence theorem | 4 | 591 ms | **0** | **0 ms** |

Two other changes came from the same measurements. D6 computed the reversed flux a second time; it is the same
integral with the integrand negated, so it is now derived, which removed about 120 ms of arithmetic per example.
And the integrand is no longer compiled on the page to colour the surface: the worker returns it sampled on a grid,
which is both cheaper and safer, since writing a large expression out and reading it back is what produced the "too
many symbols" failure in 3D.2.

## 6.5 The two pages that still block, and what they cost

*(Measured on real hardware in §6.7, D1's longest task is 83 ms, not 0.8 s; see "What this run corrects in §6.5".)*

**D1, vector fields: up to 0.8 s at 4× when an example changes.** This is not arithmetic — the curl, the
divergence and the flow lines together take about 20 ms. It is the arrows: a field in space is drawn on a 9 × 9 × 9
grid, which is 729 arrows and about 15,000 triangles, rebuilt from scratch. Three things already limit it: the grid
size is a control on the page, the drawing profile reduces it where WebGL is unavailable, and it happens once per
change rather than per frame. Turning the view afterwards costs 3.3 ms per frame at 4×.

**D4, Green's theorem: up to 0.3 s at 4×.** Its two area integrals run on the page. Moving them to the runner that
D5–D8 now use would remove this, as it did there.

Neither is a defect, and neither was introduced by 3D.3 or 3D.4. I have not changed D1's arrow count or moved D4's
integrals, because both would change a page you have already accepted — D1's drawing in 3D.1 and D4's behaviour in
3D.2. If you would like either done, it is a small change and I will make it.

## 6.6 Memory

Heap after a forced collection: 2.6–2.8 MB per page, which is the same as the 3C pages (2.5–3.0 MB). Going through
**every example on a page three times over** and collecting again returns the heap to exactly where it started on
D4, D5, D6 and D7, so nothing accumulates per example. The worker is one per page and is ended by Cancel.

The laptop reported 9–35 MB per page (D5 35, D4 29, D7 26, the rest 9–19). Those are single readings of
`usedJSHeapSize` taken wherever the collector happened to be, not comparable figures, and the repeated-example test
above is the one that would show a leak. None does.

## 6.7 Measured on real hardware

A Windows laptop, 16 December: Chrome 156, Intel integrated graphics (ANGLE/D3D11), 14 threads, 16 GB, window
835 × 682, pixel ratio 1.25, through the claude.ai copy of the device check. Still **not a phone**, but a real
machine with a real GPU, and the first figures in this package that are not this cloud workspace's.

An earlier run the same evening was spent mostly with the window in the background — the check said so for nine of
the twenty pages, and those figures were discarded. The run below was made with the window in front and carries no
such warning on any page.

### Every page, with WebGL

| | first picture | second visit | turning | an example | slowest calculation | longest task meanwhile | reset |
|---|---|---|---|---|---|---|---|
| D1 vector fields | 1365 ms | 281 ms | 60.6 f/s, 0.3 ms | 17 ms | 144 ms | 83 ms | pass, 31 ms |
| D2 line integrals | 668 ms | 249 ms | 60.7 f/s, 0.3 ms | 17 ms | 61 ms | 0 ms | pass, 28 ms |
| D3 conservative fields | 990 ms | 173 ms | flat | under 16 ms | 63 ms | 0 ms | n/a |
| D4 Green's theorem | 1003 ms | 237 ms | flat | under 16 ms | 101 ms | 0 ms | n/a |
| D5 parametric surfaces | 312 ms | 333 ms | 60.1 f/s, 0.3 ms | 17 ms | 292 ms | 0 ms | pass, 27 ms |
| D6 surface integrals | 317 ms | 236 ms | 60.4 f/s, 0.3 ms | 198 ms | 338 ms | 0 ms | pass, 30 ms |
| D7 Stokes' theorem | 404 ms | 289 ms | 60.5 f/s, 0.3 ms | 68 ms | 284 ms | 0 ms | pass, 26 ms |
| D8 divergence theorem | 338 ms | 179 ms | 60.6 f/s, 0.3 ms | 102 ms | 436 ms | 0 ms | pass, 19 ms |
| A1 / A2 / A3 | 705 / 345 / 300 ms | – | – | one step of a control: under 16 ms on each | – | – | n/a |

Every page drew its first picture inside 1.4 s and turned at 60 frames per second with 0.3 ms of JavaScript a
frame. Every page fitted the screen, every 3D view came back from a simulated graphics reset inside 31 ms, and
**no page reported a single error**. D6's Cancel stopped a calculation in under 16 ms. Rapid taps ended showing the
last example on all eleven.

### Without WebGL (the Canvas fallback), before and after the fix below

| | before | after |
|---|---|---|
| D1 | — (not valid in that run) | 60.7 f/s, 0.6 ms a frame |
| D2 | 60.3 f/s, 2.7 ms | 60.7 f/s, 2.2 ms |
| D5 | **23 f/s, 13.4 ms** | **60.6 f/s, 1.1 ms** |
| D6 | 38.3 f/s, 8.4 ms | 60.4 f/s, 0.9 ms |
| D7 | 33.3 f/s, 10.2 ms | 60.7 f/s, 1.2 ms |
| D8 | 60.1 f/s, 5.7 ms | 60.7 f/s, 1.1 ms |

### The defect those two runs found

All four new pages asked the drawing profile for `detail.surfaceSteps`, which does not exist — the key is
`detail.surface`. The fallback value of 40 was used in place of the 16 the profile asks for without WebGL, so a
surface was drawn with **six times** the triangles it should have had, and D5's parameter grid and patch at full
detail besides. On WebGL it went unnoticed, because 40 is near the 48 that profile asks for.

Fixed in all four, with D5's grid lines and patch and D7's boundary tubes now following the profile too. The laptop
confirms it: D5 from 13.4 ms of JavaScript a frame to 1.1 ms, and every page now at 60 frames per second without
WebGL. Nothing in this workspace had caught it, because this machine reached 60 either way.

### Two things to watch, neither a defect

- **D6 answers a tap in 198 ms**, the slowest of the eight, because the work goes to the worker and the result comes
  back. It is under the 0.2 s target and nothing blocks meanwhile, but it is the one page where the wait is
  noticeable.
- **D1 takes 1365 ms to its first picture**, the slowest of the eleven and the only one over a second. It is the
  first page the check opens, so it pays for the engine's first download; its second visit is 281 ms.

### What this run corrects in §6.5

§6.5 reported D1 blocking for up to 0.8 s at 4× CPU throttling here. On real hardware the longest task while
changing an example is **83 ms**, and rapid taps produce two tasks of 82 ms and 36 ms. The 4× figure overstated it:
throttling the CPU of a two-core cloud machine with software WebGL is a harsher test than a real laptop. D1 remains
the heaviest of the eight to redraw, and that is now measured rather than extrapolated.

## 6.8 What has not been measured

- **A phone or a tablet.** §6.7 is a Windows laptop; nothing has been measured on a touch device.
- Safari and Firefox: this workspace has only Chromium. Long tasks are not reported by Safari or Firefox at all,
  which the device check says where it reports them.
- A slow network. The figures above are local and uncompressed; `KV_NET=slow4g` is available in the tool and has
  not been run for 3D.

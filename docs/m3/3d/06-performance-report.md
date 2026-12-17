# 6. Performance and memory (Milestone 3D)

**These are not device measurements.** Every figure comes from this workspace's headless Chrome: two CPU cores,
software-rendered WebGL (no GPU), served locally without compression, cache off. "4×" is Chrome's CPU throttling,
standing in for a slow phone, as in 3B.1 and 3C. **The 3D pages have not been measured on a phone or a tablet**; the
device check is ready for that and is described in `08-device-testing.md`.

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

Heap after a forced collection: 2.6–2.8 MB per page, which is the same as the 3C pages (2.5–3.0 MB). Opening every
example in turn on each page and then collecting again returned to within 0.2 MB of the starting figure, so nothing
accumulates per example. The worker is one per page and is ended by Cancel.

## 6.7 The first run on real hardware, and the defect it found

16 December, a Windows laptop (Chrome 156, Intel integrated graphics, 14 threads, 16 GB) through the claude.ai copy
of the device check. **Most of the run is not valid**: the window was in the background for much of it — 62 minutes
on D5 alone — and the check said so for nine of the twenty pages. A hidden page is not drawn and its timers are
slowed to about one tick a second, which is where figures like "settled in 93998 ms" come from. That part needs
running again with the window in front.

What was valid found one real defect. The **Canvas fallback** — the drawing used where WebGL is unavailable:

| | the run | here, before | here, after |
|---|---|---|---|
| D5 parametric surfaces | **23 frames/s**, 13.4 ms of JavaScript a frame | 3.6 ms a frame | **1.2 ms a frame** |
| D7 Stokes' theorem | 33.3 frames/s, 10.2 ms | | |
| D6 surface integrals | 38.3 frames/s, 8.4 ms | | |

The cause: all four new pages asked the drawing profile for `detail.surfaceSteps`, which does not exist — the key is
`detail.surface`. The fallback value of 40 was used instead of the 16 the profile asks for without WebGL, so a
surface was drawn with **six times** the triangles it should have had, and D5's parameter grid and patch were drawn
at full detail as well. On WebGL it went unnoticed, because 40 is near the 48 that profile asks for.

Fixed in all four pages, with D5's grid lines and patch and D7's boundary tubes now following the profile too.
Measured again with the check's own turn-and-zoom test on D5 without WebGL: 3.6 ms of JavaScript a frame before,
**1.2 ms after**. This machine reached 60 frames/s either way, which is why nothing here had caught it; the laptop
at 13.4 ms a frame did not.

## 6.8 What has not been measured

- Any physical device. No phone, no tablet, no machine with a real GPU.
- Safari and Firefox: this workspace has only Chromium. Long tasks are not reported by Safari or Firefox at all,
  which the device check says where it reports them.
- A slow network. The figures above are local and uncompressed; `KV_NET=slow4g` is available in the tool and has
  not been run for 3D.

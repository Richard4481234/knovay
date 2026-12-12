# 7. Performance and memory benchmarks

**Where these numbers come from:** this cloud workspace. It has no graphics card. WebGL is software-rendered
(`ANGLE (Mesa, Vulkan … llvmpipe)`), and "4× CPU" is Chrome's CPU throttling with a pixel ratio of 2. **These are not
physical-device measurements**: those are pending (report 11).

- **Main-thread JavaScript per frame** depends little on the GPU, so it is the figure to compare.
- **Frame intervals** are limited here by software rasterisation and understate what a real GPU does.

**Method:** `tools/perf/view3d-bench.js` with the scenes in `dev/view3d-bench/`.
- Each configuration was measured in 5 fresh page loads with the cache disabled. Each load turns the scene once round
  in 90 frames, then picks, moves the camera and drags; context loss and create/destroy cycles are measured in the
  first 3 loads.
- Medians and 95th percentiles are over all frames of all trials.
- Raw data, including every frame: `bench-results.json`.

## 7.1 Scenes

| Scene | Triangles | What it exercises |
|---|---|---|
| intersect | 8,704 | saddle 64 × 64 and a translucent tangent plane crossing it |
| field | 24,000 | 1,000 arrows (10 × 10 × 10) |
| curves | 69,920 | trefoil and helix as tubes, adaptively sampled |
| labels | 8,704 | the intersect scene plus 40 labels and 5 draggable points (overlay cost) |

## 7.2 Main-thread JavaScript per frame (ms): median / 95th percentile

| Scene | OGL, normal CPU | three.js, normal CPU | OGL, 4× slower | three.js, 4× slower | Canvas 2D, normal CPU | Canvas 2D, 4× slower |
|---|---|---|---|---|---|---|
| intersect | 0.4 / 0.9 | 0.4 / 1.1 | 1.8 / 4.3 | 2.1 / 4.5 | 18.1 / 25.2 | 82.7 / 110.1 |
| field | 0.4 / 0.6 | 0.5 / 0.9 | 1.7 / 3.7 | 2.1 / 4.6 | 67.4 / 84.4 | 582.6 / 652.1 |
| curves | 0.4 / 0.7 | 0.5 / 0.9 | 1.7 / 3.6 | 2.0 / 4.4 | not run | not run |
| labels | 0.6 / 1.0 | 0.6 / 1.2 | 2.7 / 6.3 | 2.9 / 6.2 | not run | not run |
| intersect at 20 × 20 (1,312 triangles) | | | | | 2.6 / 5.3 | 10.1 / 16.9 |

- **Budget** (proposal, `../11-performance-accessibility.md`): at most 8 ms per frame at 4×. Both WebGL libraries meet
  it in every scene, with room to spare. The spread between trials is small: for example, OGL intersect at 4× had trial
  medians of 1.6–2.1 ms.

**Frame interval in this workspace** (median, ms; software rasterisation):

| Scene | OGL, normal CPU | three.js, normal CPU | OGL, 4× slower | three.js, 4× slower |
|---|---|---|---|---|
| intersect | 16.7 | 16.7 | 52.3 | 63.0 |
| field | 26.5 | 27.4 | 73.3 | 83.4 |
| curves | 37.1 | 37.6 | 72.9 | 85.0 |
| labels | 16.7 | 16.7 | 54.9 | 66.7 |

## 7.3 Loading, memory, interaction, recovery

| Measure | OGL | three.js | Canvas 2D |
|---|---|---|---|
| Download: view core, backend and library (gzipped) | 28.8 KB | 148.7 KB | 15.5 KB |
| First frame, slow 4G (1.6 Mbit/s, 150 ms latency), median of 3 | 1,453 ms | 2,075 ms | 1,363 ms |
| First frame, local, normal CPU (median, intersect) | 214 ms | 185 ms | 190 ms |
| JS heap with a scene (median) | 2.2–2.6 MB | 3.4–4.0 MB | 2.1–2.3 MB |
| Heap growth after 10 create/destroy cycles | 0.23 MB | 0.52 MB | 0.12 MB |
| One create/destroy cycle (median) | 44.5 ms | 39.4 ms | 41.8 ms |
| Context loss to the next frame (median), normal / 4× | 59 / 258 ms | 63 / 266 ms | — |
| Picking a point (95th percentile), normal / 4× | 2.4 / 10.1 ms | 3.8 / 10.2 ms | 4.2 / 8.2 ms |
| Dragging a point, one move and its frame (95th percentile), normal / 4× | 2.6 / 8.8 ms | 1.8 / 9.4 ms | — |
| Camera change and frame (95th percentile), normal / 4× | 0.3 / 1.0 ms | 0.4 / 1.6 ms | 36.6 / 334.5 ms |

A longer test (the browser test "creating and destroying views repeatedly") ran 45 alternating OGL and three.js
cycles: heap growth under 4 MB and no context warnings.

## 7.4 The Canvas 2D fallback

At full detail the fallback is far over budget at 4×: 83 ms per frame for the saddle and 583 ms for the arrow field.
The view now gives pages lighter meshes when it falls back (`view.detail`):
- surfaces 16 × 16;
- contour grids 24 × 24;
- 4 arrows per side;
- 4-sided tubes;
- coarser curves.

The reference pages use these meshes and redraw when the backend changes. Measured on the reference pages at 4× and
pixel ratio 2 (3 loads × 40 frames, `fallback-detail-results.json`):

| Page (fallback) | Median | 95th percentile |
|---|---|---|
| Surface | 6.0 ms | 13.6 ms |
| Tangent plane | 8.3 ms | 18.7 ms |
| Vector field | 9.2 ms | 18.1 ms |
| Contour map | 13.1 ms | 22.3 ms |
| Space curve | 13.4 ms | 21.5 ms |

The surface and the tangent plane meet the 8 ms target. The field is near it. The contour map and the curve do not:
each contour segment and tube triangle is sorted separately. Drawing contour lines in one pass after the surface, in
the fallback only, is a 3A task.

**Update (report 14 §14.8):** the Canvas backend was reworked. Measured again in one session, in this workspace, with
the same profile:
- JavaScript medians while turning: 0.4–6.6 ms.
- Frame intervals: 16.6–18.1 ms.
- The single full-resolution frame when a surface page settles: 8.0–9.9 ms.

Data: `fallback-v2-results.json`.

## 7.5 The device test page in this workspace

As a check that the device page works, it was run here, from a local file. Both WebGL libraries were "within budget"
on all three scenes (39–60 frames per second, 0.3–0.4 ms of JavaScript per frame), and the Canvas fallback at full
detail was "over budget", as above. This is **not** a device result.

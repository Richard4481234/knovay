# 3. Rendering technology comparison

**Status: proposal, with measurements from small prototypes (`prototypes/`). No renderer has been added to the
site.**

## 3.1 What the renderer must do

Calculus III needs pictures that Linearia did not: smooth surfaces z = f(x, y) and parametric surfaces, often two
that cross (a surface and its tangent plane, a surface and a constraint, a region bounded by two surfaces); level
curves drawn on them; space curves with moving frames; fields of hundreds of arrows in 3D; flow lines and moving
particles; oriented normals and boundary arrows. All of it must turn smoothly under a finger on a modest phone, stay
mathematically honest (what is in front must be drawn in front), and stay usable without sight and without a mouse.

## 3.2 The options

1. **Extend the existing SVG renderer** (`space3.js`): every patch and arrow is an SVG element, sorted back to front
   (the painter's algorithm).
2. **A lightweight Canvas 2D renderer**: the same projection and sorting, drawn with the 2D canvas API.
3. **WebGL with an existing library**: the graphics card rasterises triangles with a depth buffer. Two libraries were
   tried: three.js (widely used; GeoProof already ships an older version for its solids) and OGL (a small library).
4. **A hybrid**: WebGL for the dense geometry, and an SVG/HTML layer on top for what must be text or must take focus
   (axis labels, values, draggable points), with Canvas 2D as the fallback when WebGL is not available.

## 3.3 The prototypes

The same scene in every renderer, from one shared module (`prototypes/scene.js`), with the same orthographic camera
(yaw and pitch, as in `space3.js`):

- a surface z = sin x · cos y on [−3, 3]², as a grid of 20 × 20, 40 × 40 or 80 × 80 patches, shaded by height and
  by the angle to the light;
- the saddle z = (x² − y²)/3 with its tangent plane at (0.6, 0.5), which crosses the surface;
- a 3D vector field F = (−y + 0.2x, x + 0.2y, 0.3 sin z) on a grid of 6³, 8³ or 10³ arrows.

Each prototype exposes `renderAt(yaw, pitch)`. A Playwright script turns the view once around in 90 frames and
records the time spent in JavaScript per frame and the interval between frames, at normal speed and with the CPU
slowed 4× (with a device pixel ratio of 2, like a phone).

**The limit of these measurements.** This workspace has no graphics card: WebGL runs on Mesa's software rasteriser
(llvmpipe), and the Canvas 2D and SVG rasterisation are also done on the CPU. Frame rates therefore understate what a
phone with a GPU would do, most of all for WebGL at a pixel ratio of 2, and they are not a fair comparison between
renderers. The **JavaScript time per frame** is fair: it is the time the page's main thread is busy, which is what
makes input feel slow, and it does not depend on the GPU. Real-device testing is part of Milestone 3A
(`11-performance-accessibility.md`).

## 3.4 Results

**Main-thread JavaScript per frame, median: normal CPU / 4× slower CPU.**

| Renderer | 400 patches | 1,600 patches | 6,400 patches |
|---|---|---|---|
| SVG | 2.1 / 9.4 ms | 8.0 / 40.1 ms | 39.4 / 153.9 ms |
| Canvas 2D | 0.9 / 1.0 ms | 4.3 / 14.8 ms | 15.0 / 76.1 ms |
| WebGL, three.js | 0.2 / 1.1 ms | 0.2 / 1.1 ms | 0.2 / 1.1 ms |
| WebGL, OGL | 0.1 / 0.6 ms | 0.2 / 0.7 ms | 0.1 / 0.7 ms |
| Hybrid (three.js + SVG overlay) | 0.2 / 1.3 ms | 0.3 / 1.4 ms | 0.3 / 1.4 ms |

| Renderer | 216 arrows | 512 arrows | 1,000 arrows |
|---|---|---|---|
| SVG | 1.0 / 3.8 ms | 3.0 / 9.4 ms | 4.8 / 18.2 ms |
| Canvas 2D | 0.4 / 0.4 ms | 0.7 / 0.7 ms | 1.4 / 1.2 ms |
| WebGL, three.js | 0.2 / 1.1 ms | 0.2 / 1.4 ms | 0.2 / 1.1 ms |
| Hybrid (three.js + SVG overlay) | 0.3 / 1.6 ms | 0.2 / 1.4 ms | 0.3 / 1.7 ms |

(The OGL prototype was built for the surface only.) For a frame to keep up at 60 frames a second there are about
16 ms in all; on the slowed CPU, SVG uses 40 ms of main thread at 1,600 patches and Canvas 2D 15 ms, while WebGL
stays near 1 ms whatever the size, because the work moves to the graphics card.

**Frame rate in this workspace (normal / 4× slower CPU at pixel ratio 2), software rasterisation for all.** Surfaces:
SVG 60/60, 60/15, 15/4; Canvas 2D 60/30, 60/12, 30/4; three.js 60/20, 60/20, 60/15; OGL 60/30, 60/30, 60/20, for 400,
1,600 and 6,400 patches. On the slowed CPU every WebGL figure is limited by software filling 1.6 million pixels per
frame, not by the scene; a GPU removes that limit. All data: `prototypes/perf-results.json`.

**Mathematical accuracy: what is in front.** The saddle and its tangent plane meet along two straight lines through
the point of tangency (for z = (x² − y²)/3 the difference between surface and plane is a product of two linear
factors). The depth buffer draws exactly that; the painter's algorithm, which sorts whole patches by their average
depth, draws a jagged, wrong boundary, at every mesh size tried, because one patch can be partly in front of and
partly behind another.

![The saddle and its tangent plane: SVG and Canvas 2D (painter's algorithm) draw a jagged, wrong crossing; WebGL with three.js and with OGL draws the two straight lines along which they meet](prototypes/tangent-plane-occlusion.webp)

This is not cosmetic. Tangent planes, Lagrange multipliers (a level curve touching a constraint), regions between
two surfaces and the Stokes laboratory's surfaces all depend on seeing where surfaces meet.

**Dependency size (minified; gzipped).**

| Option | Size | Licence |
|---|---|---|
| SVG (`space3.js` and `plane.js`) | 20 KB; 8 KB | Knovay's own |
| Canvas 2D renderer | a few KB (the prototype's drawing code is under 3 KB) | Knovay's own |
| three.js 0.187.0, only what the prototype imports (bundled with esbuild) | 538 KB; 134 KB | MIT |
| three.js r128 as GeoProof ships it (whole library) | 589 KB; 145 KB | MIT |
| OGL 1.0.11, what the prototype imports | 49 KB; 14 KB | Unlicense (public domain) |

three.js does not shrink much when only part of it is used, because its renderer pulls in most of the library. On
the slow-4G profile used for Knovay's benchmarks (1.6 Mbit/s), 134 KB is roughly 0.7 s of extra download on the first 3D page
(cached afterwards); 14 KB is a tenth of that.

## 3.5 Comparison

| Criterion | SVG | Canvas 2D | WebGL (library) | Hybrid |
|---|---|---|---|---|
| Correct occlusion of crossing surfaces | No (painter's algorithm) | No (painter's algorithm) | Yes (depth buffer) | Yes |
| Main-thread cost as scenes grow | grows fastest | grows | flat | flat |
| Smooth on a slow phone at 1,600 patches | No (40 ms/frame on the slowed CPU) | Borderline (15 ms) | Expected yes; to be confirmed on devices | Expected yes |
| Text, labels, focusable handles | Native | Must be redrawn; nothing focusable | Nothing in the DOM | Native, in the overlay |
| Screen readers | DOM exists but 1,600 polygons mean nothing; needs the same text alternatives | Needs text alternatives | Needs text alternatives | Text alternatives plus focusable overlay |
| Works when WebGL is unavailable | Yes | Yes | No: needs a fallback | Yes, through its Canvas 2D fallback |
| Mobile | Fine for small scenes | Fine for moderate scenes | Supported by current mobile browsers; can be unavailable (blocked GPUs, hardware acceleration off, some managed school devices) or lost (context loss) | As WebGL, with the fallback |
| Dependency | none | none | 14–134 KB gzipped | as WebGL |
| Maintainability | Known code | Small new code | A library to pin, vendor and update; shaders if OGL | Two layers to keep in step (one camera function, shared) |
| Implementation effort | Low for light scenes; high to make large scenes fast | Moderate | Moderate | Moderate to high |

## 3.6 Recommendation

**A hybrid renderer behind one small internal interface (`view3d`), with WebGL for surfaces and dense fields, an
SVG/HTML overlay for everything that is text or takes focus, and Canvas 2D as the fallback; Linearia's SVG view kept
for light scenes.**

- **Why WebGL for the geometry:** it is the only option that draws crossing surfaces correctly, and its main-thread
  cost does not grow with the scene. Both are measured above, not assumed.
- **Why the overlay:** labels, values and draggable points must be real text and real focusable controls; SVG gives
  that for free. The prototype's overlay held only the axes and their labels and added about 0.1 ms per frame; an
  overlay with points and readouts will cost more and is measured in 3A.0.
- **Why a fallback:** WebGL can be missing or lost. The Canvas 2D fallback draws the same scene with the painter's
  algorithm and says, on the page, that crossings may be drawn inexactly; every number and description stays exact,
  because none of them comes from the picture.
- **Which library (decision 3 in `README.md`):** OGL is recommended for size (14 KB against 134 KB) and because the
  needs are modest (meshes, lines, instanced arrows, transparency; no loaders, shadows or post-processing). three.js is
  the alternative if you prefer the far larger community and documentation at about ten times the download. Either
  way the library is vendored at a pinned version (no CDN, as for GeoProof's three.js), loaded only on 3D pages, and
  hidden behind `view3d`, so it can be replaced without touching an explorer. The choice is not made because GeoProof
  already ships three.js: that copy is an older version (r128) and would not be shared.

What this leaves to confirm in Milestone 3A, before more than two explorers are built on it: frame times on real
phones (an older Android and an iPhone) and a school Chromebook, behaviour when WebGL is disabled, and context loss
and recovery.

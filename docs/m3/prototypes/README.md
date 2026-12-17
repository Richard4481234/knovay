# Rendering prototypes

Throwaway prototypes for `../03-rendering.md`. They are not part of the site: `docs/` is excluded from the Jekyll
build, nothing here is linked from a page, and the two library bundles are not committed.

## Files

| File | What it is |
|---|---|
| `scene.js` | The shared scene: a surface z = sin x · cos y (or the saddle z = (x² − y²)/3 with its tangent plane at (0.6, 0.5)), a 3D vector field, the camera (yaw and pitch, orthographic, as in `space3.js`) and the colours. Every renderer draws from it. |
| `svg.html` | SVG with the painter's algorithm, as `space3.js` does. |
| `canvas.html` | Canvas 2D with the painter's algorithm. |
| `webgl.html`, `webgl-src.js` | WebGL with three.js 0.187.0. `?hybrid=1` adds an SVG overlay (the axes and their labels, projected with the same camera) on top of the WebGL canvas; the real overlay would also hold focusable points and readouts. |
| `ogl.html`, `ogl-src.js` | WebGL with OGL 1.0.11, surface scene only. |
| `build.sh` | Fetches the pinned libraries and esbuild into a temporary folder and writes `webgl.bundle.js` and `ogl.bundle.js` here. |
| `measure.js` | The measurement script (Playwright). |
| `perf-results.json` | The 54 measurements quoted in `03-rendering.md`. |
| `tangent-plane-occlusion.webp`, `vector-field-hybrid.webp` | Screenshots used in `03-rendering.md`. |

## Running them

```sh
sh build.sh                       # needs npm and network access to the npm registry
python3 -m http.server 8790       # in this folder
# open http://127.0.0.1:8790/svg.html?scene=surface&n=40&surface=wave (or canvas, webgl, ogl; scene=field&n=8;
# surface=saddle&plane=1 for the saddle and its tangent plane; webgl.html?...&hybrid=1 for the overlay)
node measure.js perf-results.json # PLAYWRIGHT=/path/to/playwright and CHROME=/path/to/chrome if not found
```

## Method

Each page draws the scene, sets `window.ready`, and exposes `renderAt(yaw, pitch)` and `info` (number of primitives
and DOM nodes). `measure.js` opens each renderer and scene size in a 700 × 700 page, then turns the view once around
in 90 animation frames, recording for each frame the time spent in `renderAt` (main-thread JavaScript) and the
interval since the previous frame. It does this at normal CPU speed with a pixel ratio of 1, and with the CPU slowed
4× (Chrome's CPU throttling) and a pixel ratio of 2, as a stand-in for a phone. It reports medians and 95th
percentiles, the frame rate implied by the median interval, the JavaScript heap and the load time.

## Limits

- The machine has no graphics card. WebGL ran on Mesa's software rasteriser (llvmpipe), so frame intervals understate
  what a phone's GPU would do, most of all at a pixel ratio of 2, and they are not a fair comparison between
  renderers. The main-thread JavaScript time per frame does not depend on the GPU and is the comparable figure.
- CPU throttling is not a real phone: memory, thermal limits and GPU drivers differ. Real-device tests are the first
  gate of Milestone 3A (`../11-performance-accessibility.md` §11.3).
- One run per configuration, 90 frames each; small differences (a few tenths of a millisecond) are noise.
- The prototypes leave out what the real renderer will need: picking, keyboard control, descriptions, context-loss
  recovery and the Canvas fallback switch. Their code is for measurement and is not proposed for reuse as it is.

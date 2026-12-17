# 3. OGL and three.js: feature-equivalent comparison

Both libraries were built into the same 3D view (`assets/kv/view3d/`) as interchangeable backends. They receive the
same triangles and lines, built on the CPU by `meshes.js`, and draw them with the same two GLSL shaders
(`shaders.js`) in the order the view gives. So every feature below is implemented for both, and the benchmark compares
equal work (report 7). Measurements come from this workspace, without a GPU.

## 3.1 Features the brief lists (Part 3B)

| Feature | OGL 1.0.11 | three.js 0.187.0 | How it was checked |
|---|---|---|---|
| Intersecting surfaces and tangent planes | yes: depth buffer | yes: depth buffer | Saddle and tangent plane drawn by both. They meet along two straight lines through P; the pictures differ only at anti-aliased edges (§3.3) |
| Transparent geometry | yes: blending, no depth writes, drawn after opaque, back to front | the same | the translucent plane in both; the order comes from the view, not the library |
| Dense vector fields | yes: 1,000 arrows, 24,000 triangles | yes | benchmark scene "field" |
| Parametric curves | yes: tubes, 69,920 triangles | yes | benchmark scene "curves"; reference page |
| Interactive point selection and dragging | yes | yes | written once in the core (CPU picking, HTML points), so identical by construction; browser tests |
| Mathematical labels and SVG overlays | yes | yes | written once in the core; benchmark scene "labels" (40 labels, 5 points) |
| Camera rotation, zoom and reset | yes | yes | written once in the core; both receive the same matrices |
| Keyboard and touch controls | yes | yes | written once in the core; browser tests |
| WebGL context loss and recovery | yes: rebuilt on a fresh canvas from the view's own copy of the scene | yes, the same | browser tests (simulated reset; a loss never restored falls back to Canvas 2D); benchmark |
| Repeated creation and destruction | yes: buffers and programs deleted, context released | yes: `dispose()` and `forceContextLoss()` | 45 alternating create/destroy cycles, heap growth under 4 MB and no context warnings (test); benchmark |
| Canvas fallback | yes | yes | both fall back when WebGL is missing, fails or is lost |

## 3.2 Where they differ

| | OGL 1.0.11 | three.js 0.187.0 |
|---|---|---|
| Download (view core + backend + library, gzipped) | **28.8 KB** | 148.7 KB |
| Library alone, gzipped | 13.4 KB | 132.8 KB |
| First frame on a slow-4G profile (median of 3) | **1.45 s** | 2.08 s |
| JS heap with a scene (median) | **2.2–2.6 MB** | 3.4–4.0 MB |
| Main-thread JS per frame, 4× slowed CPU (medians, four scenes) | **1.7–2.7 ms** | 2.0–2.9 ms |
| WebGL 1 (older devices and some managed setups) | **yes**: falls back to a WebGL 1 context | **no**: 0.187 requires WebGL 2, so such devices would get the Canvas fallback |
| Backend code in Knovay | 56 lines (49 of code) | 54 lines (48 of code) |
| Documentation and community | small (a minimal library; its source is short and readable) | very large |
| Licence | Unlicense (public domain) | MIT |
| Release cadence | slow, a stable small API | monthly; interfaces change between releases |
| Features unused here that come with the library | few | many (loaders, materials, post-processing), which is why it is ten times the size |

## 3.3 Do they draw the same picture?

Screenshots of the same scene from both, compared pixel by pixel:

| Scene | Pixels differing by more than 16 levels | By more than 64 levels |
|---|---|---|
| Saddle and tangent plane | 2.1% | 0.6% |
| Dense arrow field | 13.8% | 8.4% |
| Trefoil and helix tubes | 4.9% | 1.9% |

The differences are at the edges of shapes (anti-aliasing of thin geometry), not in the geometry, the colours or
what is in front. The dense arrow field, made of many thin shafts, is almost all edges. The Canvas fallback differs
from either by about the same amount, and three.js and Canvas differ from each other by about as much as each differs
from OGL.

## 3.4 What neither library does here

Neither draws text, takes keyboard focus, picks points or describes the scene. Those are the core's job, in HTML,
SVG and JavaScript, so they are identical whichever library is chosen, and they keep working on the Canvas
fallback.

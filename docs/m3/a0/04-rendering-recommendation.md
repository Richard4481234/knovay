# 4. Rendering library recommendation

**Recommendation: OGL, confirmed provisionally,** with three.js kept as the alternative behind the same interface.
This is subject to the real-device round (report 11).

## 4.1 Why

The brief said not to choose OGL for its size alone. On the measured criteria:

| Criterion | Result | Decides? |
|---|---|---|
| Functional equivalence | Equal: every feature in the brief works in both (report 3) | no |
| Mathematical accuracy of the picture | Equal: both use a depth buffer; differences are anti-aliasing at edges | no |
| Main-thread time per frame | Equal within noise: 0.4–0.6 ms at normal CPU for both; 1.7–2.7 ms (OGL) against 2.0–2.9 ms (three.js) at 4×, both far inside the 8 ms budget | no |
| Context loss, recovery, creation and destruction | Equal: 59 and 63 ms from loss to the next frame; 45 and 39 ms per create/destroy cycle | no |
| Memory | OGL lower by about 1 MB of JS heap (2.2–2.6 against 3.4–4.0 MB) | slightly |
| Devices with WebGL 1 only | **OGL draws with WebGL there; three.js 0.187 cannot and would drop to Canvas 2D**, which is slower and inexact where surfaces cross | **yes**, if such devices exist among learners; the device round will tell |
| Loading | OGL's view loads about 0.6 s sooner on slow 4G (1.45 s against 2.08 s to the first frame) | yes, for first visits on poor connections |
| Maintainability | Knovay's code is the same size for both (about 50 lines of code each). three.js has far more documentation and help; OGL is small enough to read whole and changes rarely | slightly three.js |
| Replaceability | Equal: one file of about 50 lines behind a five-function interface | no |

OGL wins on the two criteria that affect learners: devices with WebGL 1 only, and loading time. It ties on
everything measured inside the page. three.js's advantage, its community, matters less because Knovay uses only
buffers, two shaders and draw calls.

## 4.2 What would change the recommendation

- **A real device where OGL draws wrongly or fails and three.js works** (driver bugs differ between libraries'
  WebGL use). The device page tests both on every device for this reason.
- **Needs in Milestones 3B–3E that OGL lacks and three.js has,** such as text in the 3D scene, shadows or complex
  materials. None is planned; labels stay in HTML for accessibility.

## 4.3 What to do next if you agree

1. Keep OGL as the default (it already is: `DEFAULT_BACKEND = 'ogl'`).
2. After the device round, remove three.js from the branch: `backend-three.js`, `assets/kv/vendor/three/`, and the
   `three` entry in `BACKENDS`. Keep its benchmark rows in these reports.
3. Keep the Canvas 2D fallback, with the lighter meshes measured in report 7 (§7.4).

## 4.4 The limits of this evidence

Every figure comes from a server processor with software WebGL (Mesa llvmpipe through ANGLE). The CPU slowdown
is Chrome's throttling, not a phone. Frame intervals here are limited by software rasterisation and say little about
a real GPU. Main-thread JavaScript time is the comparable figure, and on it the two libraries are equal. Nothing here
was measured on a physical device.

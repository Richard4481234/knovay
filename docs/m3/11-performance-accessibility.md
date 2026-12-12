# 11. Performance and accessibility requirements

**Status: proposal.** Requirements every Calculo 3D page must meet before it is released, measured the way Knovay
already measures (`tools/perf/harness.js`, axe-core, browser tests), plus real devices, which earlier milestones did
not have.

## 11.1 Performance

| Measure | Requirement | How measured |
|---|---|---|
| Largest contentful paint, slow-phone profile (4× CPU, slow 4G) | ≤ 2.5 s; target ≤ 1.2 s | harness, 3 runs, median |
| Layout shift | ≤ 0.1; target 0 | harness |
| Total blocking time at load | ≤ 200 ms | harness |
| Response to input (pointer or key to next paint) | ≤ 200 ms at the 95th percentile; target ≤ 100 ms | harness interaction test |
| Main-thread JavaScript per frame while turning the view | ≤ 8 ms on the slowed CPU (half a 60 fps frame), in the Canvas 2D fallback too | `view3d` instrumentation, as in the prototypes |
| Frame rate while turning, real mid-range phone | ≥ 30 fps for the default scene | real device (§11.3) |
| JavaScript downloaded by a 3D page (gzipped, first visit) | ≤ 120 KB beyond the shared site scripts, the WebGL library included (met with OGL at 14 KB; three.js alone is 134 KB, so choosing it means raising this to about 250 KB) | build report |
| Long computations (3D integrals, many streamlines, level surfaces) | in a Web Worker, with progress and Stop; never more than 50 ms on the main thread at once | browser test with workers disabled (fallback in slices, as Linearia's picture SVD) |
| Default mesh sizes | with WebGL: surfaces ≤ 64 × 64 patches, arrows ≤ 512, streamlines ≤ 40; in the Canvas 2D fallback, surfaces ≤ 20 × 20 (measured 1.0 ms per frame on the slowed CPU; 40 × 40 took 14.8 ms); more on request with a note | engine defaults |
| Memory | no growth over 5 minutes of turning and editing (no leaked meshes or contexts) | browser test of the JS heap |

## 11.2 Accessibility

| Requirement | Detail |
|---|---|
| WCAG 2.2 AA, automated | axe-core, every impact level, light and dark, desktop and phone: 0 violations |
| Every drawing described | a text description generated from the mathematics (not from pixels), updated when the drawing changes, reachable by screen readers (the view's `aria-describedby`) |
| Every value in text | every number in a drawing is also in a text readout, with spoken forms for exact values ("the square root of 17, over 4") and for formulas |
| Data tables | each surface, curve and field available as a table of sampled values, in addition to the description |
| Keyboard | every point, slider, probe, seed and camera move operable from the keyboard; visible focus everywhere (the inset ring of Linearia and the strip) |
| No reliance on colour | signs, orientations and levels also shown by shape, pattern or label |
| Motion | no automatic rotation or animation without a start control; `prefers-reduced-motion` respected; animations can be paused |
| WebGL unavailable or lost | the Canvas 2D fallback with a note; the descriptions, tables and readouts unaffected |
| Touch | targets at least 24 × 24 px (44 × 44 where space allows); one-finger turn, two-finger zoom, and buttons for both |
| Zoom and text size | usable at 200 % zoom and at 320 px width, with no sideways page scrolling |

## 11.3 Real devices (new for Milestone 3)

Before more than two explorers depend on `view3d`, and again before each package's release, test on: an older Android
phone (around four years old, mid-range), a recent iPhone, a school-type Chromebook, and a Windows laptop with
integrated graphics, in Chrome, Safari and Edge as applicable; with WebGL turned off once; with VoiceOver, TalkBack and
NVDA for one explorer each. Record only what was observed, on the device, in the package report; none of this has been
done yet.

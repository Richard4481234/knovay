# 4A.0 — what each check actually measures

The authorization asks for this distinction to be written down: which checks look at **what was drawn**, which
look at **the geometry or state behind it**, and which are **a person's judgement**. They are not
interchangeable, and a page can pass every check in the first two columns and still be wrong.

## Rendering output: pixels that were actually drawn

| Check | File | What it looks at |
|---|---|---|
| A picture is drawn, with variation in it | `visual-3d.spec.mjs` | A sample of the canvas, taken **inside the view's render callback** — a WebGL drawing buffer is cleared once composited, so reading it afterwards returns a uniform nothing |
| Flat SVG pages, light and dark | `visual-3d.spec.mjs` | Pinned screenshots, on desktop only. These pages draw in SVG, which renders the same everywhere |
| Light and dark really differ | `visual-3d.spec.mjs` | Computed background and text colours, and their relative luminance |

That is the whole of it: **three of the thirty-two visual and performance checks look at drawn output.** A
WebGL scene rendered in software varies between machines, so pinning more of them would be either too loose to
catch anything or too tight to stay green.

## Geometry and application state: what the page built, not what appeared

| Check | What it looks at |
|---|---|
| Field arrows present and spread through space | The geometry D1 hands the view, and its bounding box |
| Coloured surfaces really vary | The surface's own **per-vertex colours**, intercepted at `view.set` |
| Canvas fallback detail | The vertex count the page builds, against what the Canvas profile asks for |
| Orientation symbols | The positions of the symbols in A3's SVG, and that the caption states the convention |
| Overflow at 320 and 390 px | The document's own `scrollWidth`, and which elements exceed it |
| Cancellation, stale results, rapid changes, worker use | Page attributes, readout text, and the runner's counters |
| Frame rate and main-thread blocking | Timing of `requestAnimationFrame`, as loose floors |
| Worker lifecycle | `kvJobs.spawns`, `.terminations`, `.sent` |
| Readouts readable while marked "previous settings" | The colours axe computes for the readouts **during a calculation** — a state the ordinary accessibility scans never see, because they look at a page once it has settled |

**What this cannot tell you.** Geometry being correct is not the same as the picture looking right. A surface
can carry perfectly varied vertex colours and still be invisible behind another object, mis-lit, or drawn off
screen. Two of these checks were nevertheless proved against real defects by planting those defects again
(`02-regression-added.md`), which is the strongest evidence available without a person looking.

## Timings: what they are not

Every timing in the automated suite comes from a browser rendering WebGL in software on a shared machine.
**No figure from it describes a phone, and none may be quoted as if it did.** The frame-rate and blocking
checks are floors chosen to catch a structural regression — six times the geometry, work moved back onto the
main thread — not measurements of speed.

The one exception is the before-and-after responsiveness figures in `12-report.md`, which are measured under
identical conditions on the same machine and are reported as a **ratio and a difference**, not as device
performance.

## A person's judgement: what nothing above replaces

| | Count | State |
|---|---|---|
| By-hand device questions | 38 | untested |
| Mathematical review steps | 51 | untested |
| Screen-reader items | 8 | untested |
| Physical-phone benchmarks | 18 pages | untested |

Every presentation defect that reached production in Milestone 3D — a surface painted one flat colour, two
activity figures drawn as black shapes, a symbol on the wrong side, a page wider than the screen — passed 736
browser tests and was caught by a person looking or by real hardware. The checks above now cover those
specific shapes. They do not cover the next one.

## One rule the suite enforces on itself

The performance suite **cannot silently skip a cancellation check**. An earlier version looked for one page's
input box and skipped when it was absent, so D7 was never tested — the same gap that left 3D's cancellation
check written for 3C's pages and never executed. `startHeavy()` now throws if a page offers no control that
starts a cancellable calculation, so such a page fails rather than quietly passing. The same rule is why the
tight-burst worker test was **deleted** rather than kept: with every protection stripped out of the runner it
still passed, so it was asserting something that was never at risk.

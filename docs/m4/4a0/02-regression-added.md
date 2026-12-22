# 4A.0 — the regression checks added

Milestone 3D's defects fell into two groups. Every mathematical error was caught by machinery. Every
presentation error — a surface painted one flat colour, two activity figures drawn as black shapes, a symbol on
the wrong side, a page wider than the screen, the Canvas fallback building six times the geometry it should —
was caught by a person looking, or not at all until the device check. 736 browser tests passed throughout.

These 32 checks close that gap where it can be closed.

## Visual (`tests/e2e/visual-3d.spec.mjs`, 21 checks)

Mostly not screenshots. A WebGL scene rendered in software varies between machines, so a pinned image would be
either too loose to catch a flat-coloured surface or too tight to stay green. Each check looks at the property
that actually broke, with a fixed camera and the page's first example so the scene is deterministic.

| Defect class | How it is caught |
|---|---|
| Missing field arrows | The geometry D1 builds, and that it spans a volume rather than collapsing to a point |
| Unexpected colours | The surface's own per-vertex colours on D6 and D8 |
| Blank graphics | A sample of the drawn canvas: more than one colour, something lit, no colour owning 98% |
| Missing or malformed surfaces | Geometry built, finite, spanning more than a point |
| Incorrect Canvas detail | What the page builds, against what the Canvas profile asks for |
| Orientation symbols | Which side of A3's figure each symbol sits on, and that the caption states the convention |
| Overflow at 320 and 390 px | All eight 3D pages, at both widths, naming the offending elements |
| Light and dark | The two flat SVG pages pinned as images, plus that dark really is darker |

### Two of them were proved against the real defects

A check that passes on good code and also on broken code is worth nothing. Both checks aimed at a known 3D
defect were tested by planting it again:

- **Canvas detail.** Putting `view.detail.surfaceSteps || 40` back into D5 made the check fail at **1,681
  vertices against a bound of 722** — exactly the 40 × 40 figure of the original defect.
- **Flat-coloured surface.** Planting a constant `colorAt` into D6 was **not caught** by the first version,
  which sampled the whole canvas: the axes, floor and background keep the colour count up. That version passed
  on broken code and was worthless. It was replaced by one that reads the surface's own vertex colours, which
  reports *"surface is painted one flat colour across all 1,681 vertices"*. The canvas-wide sample is kept for
  the weaker property it does cover — that something was drawn — and the file says so.

## Performance (`tests/e2e/perf-3d.spec.mjs`, 11 checks)

**These say nothing about a phone.** The test browser renders WebGL in software on a shared machine. The file
says so at the top, and no figure from it may be quoted as device performance. Only the device check on real
hardware establishes that.

What they do establish is the part that is not a timing:

| Property | Pages |
|---|---|
| A cancelled calculation stops, and stays stopped | D6, D7, D8 |
| A superseded calculation's late answer never replaces the newer one | D6 |
| Rapid taps end showing the last example | D5, D6, D8 |
| The main thread answers while a heavy integral runs, and Cancel stays reachable | D6 |
| A worker is actually started | D6 |

Two genuine timings — frame rate and main-thread blocking — are pinned at deliberately loose floors (250 ms
between frames; 1.5 s to a frame) that catch a structural regression such as six times the geometry, and are
not read as measurements of speed.

### One thing fixed while writing them

The first version of the cancellation check looked for D6's free-text surface box and **skipped silently** when
it was absent, so D7 never ran — the same gap that left 3D's cancellation check written for 3C's pages and never
executed on a 3D page at all. There is now no skip: a page that cannot be made to calculate fails. Each page is
also asked which readouts it has, rather than assuming one page's ids hold on another.

## The harness itself (`tests/unit/device-check-kit.test.mjs`, 26 checks)

Nothing tested the device-check kit, and two of its runs were lost to defects in it rather than in the site.
One test per way it has failed or could fail: activity URLs, hidden-tab accounting, the five states, the
cancellation flag, question ids, and storage keys. Two real defects were found by writing them, both recorded
in `06-harness-defects.md`.

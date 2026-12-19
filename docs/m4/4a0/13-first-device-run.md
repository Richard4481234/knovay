# The first run of the 4A.0 dashboard

Reported 19 December 2026, 02:02 UTC. **A Windows computer**: Chrome 156, 1536 × 864, WebGL on Intel integrated
graphics — the same configuration as the laptop of every earlier device check.

## What it says, as reported

| | |
|---|---|
| Passed | 17 |
| Failed | 1 |
| Invalid | 0 |
| Untested | 97 |
| Skipped | 0 |

**The one failure was in the check, not in the page.** See below. **Still no phone and no tablet** has been
measured: this is a computer, so the gap that has stood since 3C is unchanged.

## The automatic benchmarks

Thirty-one measurements across the eighteen pages: every page once, and thirteen explorers a second time on
the Canvas fallback — one of those, C6, wrongly (see below). Nothing was measured while the tab was hidden.

| | |
|---|---|
| Slowest first picture | **C1 at 1,633 ms**, then D1 1,411 ms, A1 1,162 ms, D3 1,160 ms, C5 1,144 ms |
| Fastest | C4 (Canvas) 272 ms |
| Frame rate, WebGL | **59.9–60.2 fps** on all twelve explorers that have a 3D view |
| Frame rate, Canvas fallback | 59.5–60.2 fps on nine of the same twelve; D2 58.1 fps; **C7 45.5 fps**; **C5 30.3 fps** |

The two flat pages measured correctly (D3, D4) and the three activities report a first picture and no frame
rate.

Two things worth noting, neither a failure:

- **C5 on the Canvas fallback: 30.3 fps.** That is the slowest figure in the run and sits on the 30 fps
  target rather than comfortably above it. C5 is cylindrical and spherical integrals, which draws the most
  geometry of the 3C pages. On a phone without WebGL it would be slower. Worth a look if the phone run
  confirms it.
- **C7 on the Canvas fallback: 45.5 fps.** Below 60 but well clear of the target.

The first-picture times are all inside the 2.5 s target, with C1 the closest at 1,633 ms.

### Beside the earlier checks on this laptop

This is the configuration the earlier device checks ran on, so those two figures can be set beside theirs
(`docs/m3/3c3/README.md`, 15 December):

| | 3C.3 check, 15 Dec | This run |
|---|---|---|
| C5 on the Canvas fallback | 30.3 fps | 30.3 fps |
| C7 on the Canvas fallback | 60.3 fps | 45.5 fps |

**C5's figure is not new.** It is the same to a decimal place, and its cause was identified then: the browser
painting C5's semi-transparent solid, with about 8 ms of JavaScript in each frame. It is still the page to watch
on a phone without WebGL.

**C7's is lower than it was, and that has not been investigated.** Both checks time the same 160 frames of
turning and zooming, but not in the same frame: the 3C.3 check ran in a window 835 × 690, and the text export
that was sent for this run does not include the size of its window (the JSON export does). On the Canvas
fallback a frame costs more the more pixels it covers, so a larger window alone could account for it; so could
a change in the page since 15 December; and this laptop has given one unexplained low figure for C7 before
(`docs/m3/3c2/README.md`). One run cannot separate these. The figure is above the 30 fps target. A second run
on the same laptop, sent as JSON, would say whether it repeats.

## The failure, which was mine

C6 — The Jacobian and changes of variables — was reported **failed on both renderers**, with no first picture.

C6 has no 3D view. It draws two SVG frames. The route called it a 3D explorer, so the check waited thirty
seconds for a frame that could never come, reported a working page as broken, and then repeated the whole
thing in Canvas mode.

Checked directly: the page draws 25 elements in each frame, reports π exactly, states `det J ≥ 0 on D (proved
exactly)`, fits the screen, offers seven presets and raises no script error. **C6 works.**

Fixed, and recorded in `06-harness-defects.md` as harness defect C: the runner now detects whether a page has
a 3D view instead of trusting the route, the Canvas pass is added only where there is a view to switch, and a
test pins the route's flags against the pages so the two cannot drift apart again.

**This is the third harness defect found in 4A.0, and the first found by a real device.** It is also the
reason the dashboard distinguishes a check's verdict from a page's quality: the dashboard said C6 failed, and
the dashboard was wrong.

## What is still untested

97 of the 115 checks. Every one of them is a question only a person can answer:

| | Count | State |
|---|---|---|
| By-hand questions | 38 | untested |
| Mathematical review steps | 51 | untested |
| The four closing questions | 4 | unanswered |
| Screen-reader items | 8 | untested |
| Phone benchmarks | 18 pages | **untested** |
| Tablet benchmarks | 18 pages | **untested** |

## What this run does and does not establish

**Does:** that seventeen of the eighteen pages load, draw and fit when the dashboard measures them on real
hardware with Intel integrated graphics, and that the Canvas fallback there holds 58–60 fps on ten of the
twelve pages measured, with C7 at 45.5 and C5 at 30.3.

**Does not:** anything about a phone or a tablet, or about a second computer — this is the configuration every
earlier device check ran on. Nor anything about whether the pages are *correct* or *understandable*, which is
what the 38 questions and 51 worksheet steps are for.

## Next

Re-run on the same computer if you want C6's real numbers, which takes a minute now that the check is fixed —
or skip it, since C6 has been checked directly and works. The phone run is the one that matters.

## Corrected, 19 December

This document first called the machine "a Windows desktop" and said the run showed the pages working "on a
second real machine with different graphics from the 3D laptop — an Intel integrated GPU rather than a discrete
one". Neither statement had any support, and both were my error. The export does not say what kind of computer
it is; the 3D laptop's graphics were Intel integrated graphics too (`docs/m3/3d/08-device-testing.md`, 8.5); and
the two exports report the same browser, screen and graphics hardware. It also counted eleven Canvas
measurements where the export has twelve, and passed over D2's 58.1 fps.

The measurements themselves are the export's own and are unchanged. What changes is what they are evidence of:
**one Windows laptop, measured again**, not a second machine.

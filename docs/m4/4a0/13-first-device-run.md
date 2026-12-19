# The first run of the 4A.0 dashboard

Reported 19 December 2026, 02:02 UTC. **A Windows desktop**, Chrome 156, 1536 × 864, WebGL on Intel integrated
graphics.

## What it says, as reported

| | |
|---|---|
| Passed | 17 |
| Failed | 1 |
| Invalid | 0 |
| Untested | 97 |
| Skipped | 0 |

**The one failure was in the check, not in the page.** See below. **Still no phone and no tablet** has been
measured: this is a desktop, so the gap that has stood since 3C is unchanged.

## The automatic benchmarks

Thirty-one measurements across the eighteen pages, each 3D page measured twice — once with WebGL and once on
the Canvas fallback. Every page drew, every page turned, nothing was measured while the tab was hidden.

| | |
|---|---|
| Slowest first picture | **C1 at 1,633 ms**, then D1 1,411 ms, A1 1,162 ms, D3 1,160 ms, C5 1,144 ms |
| Fastest | C4 (Canvas) 272 ms |
| Frame rate, WebGL | **59.9–60.2 fps on every page** |
| Frame rate, Canvas fallback | 60 fps on nine of eleven; **C7 45.5 fps**; **C5 30.3 fps** |

Two things worth noting, neither a failure:

- **C5 on the Canvas fallback: 30.3 fps.** That is the slowest figure in the run and sits on the 30 fps
  target rather than comfortably above it. C5 is cylindrical and spherical integrals, which draws the most
  geometry of the 3C pages. On a phone without WebGL it would be slower. Worth a look if the phone run
  confirms it.
- **C7 on the Canvas fallback: 45.5 fps.** Below 60 but well clear of the target.

The first-picture times are all inside the 2.5 s target, with C1 the closest at 1,633 ms.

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

**Does:** that the eighteen pages load, draw, turn and fit on a second real machine with different graphics
from the 3D laptop — an Intel integrated GPU rather than a discrete one — and that the Canvas fallback holds
60 fps on nine of eleven pages there.

**Does not:** anything about a phone or a tablet. Nor anything about whether the pages are *correct* or
*understandable*, which is what the 38 questions and 51 worksheet steps are for.

## Next

Re-run on the same desktop if you want C6's real numbers, which takes a minute now that the check is fixed —
or skip it, since C6 has been checked directly and works. The phone run is the one that matters.

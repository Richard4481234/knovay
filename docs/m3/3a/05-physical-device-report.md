# 5. Physical-device report

**Status: one device tested, by the owner. Every other device is untested.** This report records the owner's own
measurement as it was given to us, without generalising it, and lists what is still to be tested. It is separate from
the workspace measurements in report 4, which are not device measurements.

## 5.1 The tested device: Windows, Chrome, Intel graphics

**Source.** The owner's message "Knovay — Physical-Device Results and Milestone 3A Authorization" (12 December 2026).
The owner ran the device test page from Milestone 3A.0 (`dev/device-test/`, built into a single file by
`tools/perf/device-test-build.sh`) on their own hardware and reported the results below. The raw summary that the
page copies was mentioned in the message but **no file was attached**, so the figures here are the owner's summary,
copied exactly; the raw rows are not in this report. If the raw summary is supplied later, it will be added unchanged
beside this section.

**What was measured.** The device test page draws the three 3A.0 benchmark scenes (a surface crossed by a plane, a
vector field, and curves with labels) with the OGL backend, runs nine automatic benchmarks, and asks eleven checks by
hand. It was not run on the Milestone 3A explorers, which did not exist yet.

| Item | Owner's result |
|---|---|
| Device | Windows computer with Intel graphics |
| Browser | Google Chrome |
| Frame rate | 59.9–60.2 frames per second (the display's refresh rate) |
| Main-thread JavaScript per frame, median | 0.2–0.3 ms |
| Picking a point, 95th percentile (largest of the scenes) | 3.1 ms |
| Dragging a point, 95th percentile (largest of the scenes) | 17.1 ms |
| Recovery after a simulated graphics reset (largest) | 27.8 ms |
| Heap growth after creating and destroying the view | 0 MB |
| Budget | all three scenes within budget |
| Automatic benchmarks | all 9 passed |
| Checks by hand | all 11 working |

**Decision taken on this evidence (the owner's).** OGL is approved as the primary rendering backend, with the Canvas
2D drawing as the fallback. The three.js comparison backend is kept until representative mobile testing is complete.
The explorers built in Milestone 3A use OGL by default and the Canvas fallback when WebGL is unavailable or the
address asks for it (`?renderer=canvas`); they never load three.js (a browser test checks that no three.js file is
requested by any explorer page). The three.js backend remains reachable only from the 3A.0 reference pages
(`dev/calculo-3d-reference/`, `?renderer=three`) and the device test page.

**What this result does not show.** It is one Windows computer with Intel graphics in Chrome. It says nothing about
other GPUs, other browsers (Edge, Safari, Firefox), Chromebooks, phones or tablets, older hardware, or the Milestone
3A explorers themselves. It is not evidence of mobile compatibility.

## 5.2 Untested devices

| Device | Browser | Status |
|---|---|---|
| Windows laptop with integrated graphics | Chrome | **tested by the owner (3A.0 device page)**, see 5.1 |
| Windows laptop with integrated graphics | Edge | untested |
| School Chromebook (managed, if possible) | Chrome | untested |
| Older Android phone (about four years old) | Chrome | untested |
| Recent iPhone | Safari | untested (the owner plans to test it) |
| iPad | Safari | untested |
| Any device | Firefox | untested |
| Any device, the Milestone 3A explorers and activities | any | untested |

**Representative mobile testing remains a requirement for the public beta release** (the owner's instruction). No
page in this milestone claims mobile compatibility: the explorers have been exercised in a phone-sized emulated
browser in this workspace (report 3 and report 4), which is not a phone.

## 5.3 How to test the explorers on a device

The private preview (review package, `preview/`) contains the eight explorers, the hub, the two activities and the
device test page. Two ways to open it on a device:

- **From a computer on the same Wi-Fi:** in `preview/`, run `python3 -m http.server 8000`, then open
  `http://<the computer's address>:8000/dev/calculo-3d/` on the device. This is closest to how the real site loads.
  If an explorer shows the simpler drawing, the note under its view says why; record it.
- **The device test page** (`dev/device-test/`) as before, for the rendering measurements.

For each device, record for each explorer: does it draw (OGL or the simpler drawing, as the page's note says); can the
view be turned by touch; do the examples, inputs and investigations work; is anything cut off at that screen size;
and, for **Contour maps and level surfaces**, how long the level surface takes at the default grid (the page prints
it). The worksheet in `docs/m3/a0/11-device-testing-worksheet.md` still applies to the device page.
